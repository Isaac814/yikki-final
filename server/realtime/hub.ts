import type { Server as HttpServer } from "http";
import { WebSocket, WebSocketServer } from "ws";
import {
  isCompatible,
  MAX_CHAT_LENGTH,
  MAX_INTERESTS,
  INTERESTS,
  requiresPremiumPreference,
  sharedInterests,
  type ClientMessage,
  type Mode,
  type Profile,
  type ServerMessage,
} from "../../shared/realtime";

interface Client {
  id: string;
  userId: number | null;
  ws: WebSocket;
  profile: Profile | null;
  mode: Mode;
  prioritize: boolean;
  room: Room | null;
  blocked: Set<string>;
  alive: boolean;
  queueSince: number;
  tokens: number;
  lastRefill: number;
}

interface Room {
  id: string;
  mode: Mode;
  a: Client;
  b: Client;
  shared: string[];
  likes: Set<string>;
  mutual: boolean;
  startedAt: number;
}

const MAX_MESSAGE_BYTES = 64 * 1024;
const CHAT_WINDOW_MS = 10_000;
const CHAT_LIMIT = 30;
const REPORT_REASONS = new Set([
  "Nudity or sexual content",
  "Harassment or hate",
  "They look under 18",
  "Spam or advertising",
  "Something else",
]);

interface RealtimeOptions {
  verifyTicket: (ticket: string | undefined) => Promise<number | null>;
  hasPremium: (userId: number) => Promise<boolean>;
  persistReport: (report: {
    reporterUserId: number | null;
    targetUserId: number | null;
    targetName: string;
    reason: string;
  }) => Promise<void>;
}

function randomId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
}

function cleanProfile(raw: unknown): Profile | null {
  if (!raw || typeof raw !== "object") return null;
  const p = raw as Record<string, unknown>;
  const name = typeof p.name === "string" ? p.name.trim().slice(0, 24) : "";
  const age = typeof p.age === "number" ? Math.floor(p.age) : 0;
  if (name.length < 1 || age < 18 || age > 99) return null;

  const gender = ["woman", "man", "nonbinary", "secret"].includes(
    String(p.gender)
  )
    ? (p.gender as Profile["gender"])
    : "secret";
  const lookingFor = ["everyone", "women", "men", "nonbinary"].includes(
    String(p.lookingFor)
  )
    ? (p.lookingFor as Profile["lookingFor"])
    : "everyone";
  const bio = typeof p.bio === "string" ? p.bio.trim().slice(0, 160) : "";
  const known = new Set<string>(INTERESTS);
  const interests = Array.isArray(p.interests)
    ? Array.from(
        new Set(
          p.interests.filter(
            (i): i is string => typeof i === "string" && known.has(i)
          )
        )
      ).slice(0, MAX_INTERESTS)
    : [];

  return { name, age, gender, lookingFor, bio, interests };
}

export function attachRealtime(server: HttpServer, options: RealtimeOptions) {
  const wss = new WebSocketServer({ noServer: true });
  const clients = new Map<string, Client>();
  const waiting: Client[] = [];
  const rooms = new Map<string, Room>();
  let presenceTimer: NodeJS.Timeout | null = null;

  server.on("upgrade", (req, socket, head) => {
    let pathname = "";
    try {
      pathname = new URL(req.url ?? "/", "http://localhost").pathname;
    } catch {
      return;
    }
    // Only claim our endpoint; anything else (e.g. Vite HMR) is left untouched.
    if (pathname !== "/api/ws") return;
    void (async () => {
      const ticket =
        new URL(req.url ?? "/", "http://localhost").searchParams.get(
          "ticket"
        ) ?? undefined;
      const userId = ticket ? await options.verifyTicket(ticket) : null;
      if (ticket && !userId) {
        socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
        socket.destroy();
        return;
      }
      (
        req as typeof req & { authenticatedUserId?: number | null }
      ).authenticatedUserId = userId;
      wss.handleUpgrade(req, socket, head, ws =>
        wss.emit("connection", ws, req)
      );
    })().catch(() => socket.destroy());
  });

  function send(client: Client, msg: ServerMessage) {
    if (client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(JSON.stringify(msg));
    }
  }

  function presence(): ServerMessage {
    let queuedVideo = 0;
    let queuedText = 0;
    for (const c of waiting) {
      if (c.mode === "video") queuedVideo++;
      else queuedText++;
    }
    const inCalls = new Set<string>();
    for (const r of rooms.values()) {
      inCalls.add(r.a.id);
      inCalls.add(r.b.id);
    }
    return {
      type: "presence",
      online: clients.size,
      queuedVideo,
      queuedText,
      inCalls: inCalls.size,
    };
  }

  function broadcastPresence() {
    if (presenceTimer) return;
    presenceTimer = setTimeout(() => {
      presenceTimer = null;
      const msg = presence();
      for (const c of clients.values()) send(c, msg);
    }, 150);
  }

  function removeFromQueue(client: Client) {
    const idx = waiting.indexOf(client);
    if (idx !== -1) waiting.splice(idx, 1);
  }

  function leaveRoom(
    client: Client,
    reason: "skip" | "leave" | "disconnect" | "blocked"
  ) {
    const room = client.room;
    if (!room) return;
    const other = room.a === client ? room.b : room.a;
    client.room = null;
    other.room = null;
    rooms.delete(room.id);
    send(other, { type: "peer-left", reason });
    broadcastPresence();
  }

  function pickCandidate(client: Client): Client | null {
    const eligible = waiting.filter(
      c =>
        c !== client &&
        c.mode === client.mode &&
        c.ws.readyState === WebSocket.OPEN &&
        !client.blocked.has(c.id) &&
        !c.blocked.has(client.id) &&
        !!c.profile &&
        !!client.profile &&
        isCompatible(client.profile, c.profile)
    );
    if (eligible.length === 0) return null;

    const overlapOf = (c: Client) =>
      sharedInterests(client.profile!.interests, c.profile!.interests).length;

    // Prefer the strongest shared-interest overlap; fall back to whoever has
    // waited longest so nobody sits in the queue when the pool is thin.
    const longestWaiting = eligible.reduce(
      (oldest, c) => (c.queueSince < oldest.queueSince ? c : oldest),
      eligible[0]
    );
    if (!client.prioritize) return longestWaiting;

    let best = eligible[0];
    for (const c of eligible) {
      if (overlapOf(c) > overlapOf(best)) best = c;
    }
    return overlapOf(best) > 0 ? best : longestWaiting;
  }

  function startRoom(a: Client, b: Client): Room {
    removeFromQueue(a);
    removeFromQueue(b);
    const room: Room = {
      id: randomId("room"),
      mode: a.mode,
      a,
      b,
      shared: sharedInterests(a.profile!.interests, b.profile!.interests),
      likes: new Set(),
      mutual: false,
      startedAt: Date.now(),
    };
    a.room = room;
    b.room = room;
    rooms.set(room.id, room);

    send(a, {
      type: "matched",
      roomId: room.id,
      peer: b.profile!,
      mode: room.mode,
      initiator: true,
      sharedInterests: room.shared,
    });
    send(b, {
      type: "matched",
      roomId: room.id,
      peer: a.profile!,
      mode: room.mode,
      initiator: false,
      sharedInterests: room.shared,
    });
    broadcastPresence();
    return room;
  }

  async function eligibleForQueue(client: Client): Promise<boolean> {
    if (!client.profile || !requiresPremiumPreference(client.profile))
      return true;
    if (!client.userId) {
      send(client, {
        type: "error",
        message:
          "Sign in to your account and activate Premium to use this preference.",
      });
      return false;
    }
    try {
      if (await options.hasPremium(client.userId)) return true;
    } catch {
      // Fail closed when persisted entitlement cannot be checked.
    }
    send(client, {
      type: "error",
      message:
        "An active Premium subscription is required for this preference.",
    });
    return false;
  }

  async function enqueue(client: Client) {
    if (!client.profile) {
      send(client, {
        type: "error",
        message: "Set up your profile before matching.",
      });
      return;
    }
    if (!(await eligibleForQueue(client))) return;
    leaveRoom(client, "skip");
    removeFromQueue(client);
    client.queueSince = Date.now();
    const partner = pickCandidate(client);
    if (partner) {
      startRoom(client, partner);
      return;
    }
    waiting.push(client);
    send(client, { type: "queued" });
    broadcastPresence();
  }

  function relay(from: Client, msg: ServerMessage) {
    const room = from.room;
    if (!room) return;
    const other = room.a === from ? room.b : room.a;
    send(other, msg);
  }

  async function handle(client: Client, raw: string) {
    if (raw.length > MAX_MESSAGE_BYTES) return;
    let msg: ClientMessage;
    try {
      msg = JSON.parse(raw) as ClientMessage;
    } catch {
      return;
    }
    if (!msg || typeof msg !== "object" || typeof msg.type !== "string") return;

    switch (msg.type) {
      case "queue": {
        const profile = cleanProfile(msg.profile);
        if (!profile) {
          send(client, {
            type: "error",
            message: "That profile needs a name and an age of 18 or over.",
          });
          return;
        }
        client.profile = profile;
        client.mode = msg.mode === "text" ? "text" : "video";
        client.prioritize = msg.prioritizeInterests !== false;
        enqueue(client);
        return;
      }
      case "cancel": {
        removeFromQueue(client);
        broadcastPresence();
        return;
      }
      case "next": {
        if (!(await eligibleForQueue(client))) return;
        removeFromQueue(client);
        client.queueSince = Date.now();
        const partner = pickCandidate(client);
        if (partner) {
          leaveRoom(client, "skip");
          startRoom(client, partner);
        } else {
          leaveRoom(client, "skip");
          waiting.push(client);
          send(client, { type: "queued" });
          broadcastPresence();
        }
        return;
      }
      case "leave": {
        removeFromQueue(client);
        leaveRoom(client, "leave");
        broadcastPresence();
        return;
      }
      case "signal": {
        relay(client, { type: "signal", data: msg.data });
        return;
      }
      case "chat": {
        const room = client.room;
        if (!room || typeof msg.text !== "string") return;
        const now = Date.now();
        if (now - client.lastRefill > CHAT_WINDOW_MS) {
          client.tokens = CHAT_LIMIT;
          client.lastRefill = now;
        }
        if (client.tokens <= 0) {
          send(client, {
            type: "error",
            message: "Slow down a little — too many messages.",
          });
          return;
        }
        client.tokens -= 1;
        const text = msg.text
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, MAX_CHAT_LENGTH);
        if (!text) return;
        relay(client, { type: "chat", text, at: now });
        return;
      }
      case "typing": {
        relay(client, { type: "typing", typing: !!msg.typing });
        return;
      }
      case "like": {
        const room = client.room;
        if (!room || room.mutual) return;
        room.likes.add(client.id);
        if (room.likes.size >= 2) {
          room.mutual = true;
          send(room.a, {
            type: "mutual",
            peer: room.b.profile!,
            sharedInterests: room.shared,
          });
          send(room.b, {
            type: "mutual",
            peer: room.a.profile!,
            sharedInterests: room.shared,
          });
        } else {
          relay(client, { type: "peer-liked" });
        }
        return;
      }
      case "report": {
        const room = client.room;
        if (!room) return;
        const other = room.a === client ? room.b : room.a;
        const submittedReason =
          typeof msg.reason === "string" ? msg.reason.trim() : "";
        const reason = REPORT_REASONS.has(submittedReason)
          ? submittedReason
          : "Something else";
        try {
          await options.persistReport({
            reporterUserId: client.userId,
            targetUserId: other.userId,
            targetName: other.profile?.name ?? "Unknown",
            reason,
          });
          send(client, { type: "reported" });
        } catch (error) {
          console.error("Failed to persist user report:", error);
          send(client, {
            type: "error",
            message:
              "We could not save your report just now. You were still disconnected from this person.",
          });
        }
        client.blocked.add(other.id);
        leaveRoom(client, "blocked");
        broadcastPresence();
        return;
      }
      default:
        return;
    }
  }

  wss.on("connection", (ws, req) => {
    const userId =
      (req as typeof req & { authenticatedUserId?: number | null })
        .authenticatedUserId ?? null;
    const client: Client = {
      id: randomId("u"),
      userId,
      ws,
      profile: null,
      mode: "video",
      prioritize: true,
      room: null,
      blocked: new Set(),
      alive: true,
      queueSince: Date.now(),
      tokens: CHAT_LIMIT,
      lastRefill: Date.now(),
    };
    clients.set(client.id, client);
    send(client, { type: "hello", clientId: client.id });
    send(client, presence());
    broadcastPresence();

    ws.on("pong", () => {
      client.alive = true;
    });
    ws.on("message", data => {
      void handle(client, data.toString());
    });
    ws.on("close", () => {
      removeFromQueue(client);
      leaveRoom(client, "disconnect");
      clients.delete(client.id);
      broadcastPresence();
    });
    ws.on("error", () => {
      try {
        ws.terminate();
      } catch {
        /* ignore */
      }
    });
  });

  const heartbeat = setInterval(() => {
    for (const client of clients.values()) {
      if (!client.alive) {
        client.ws.terminate();
        continue;
      }
      client.alive = false;
      try {
        client.ws.ping();
      } catch {
        /* ignore */
      }
    }
  }, 30_000);
  heartbeat.unref?.();

  wss.on("close", () => clearInterval(heartbeat));
  return wss;
}
