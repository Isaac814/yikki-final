import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { PeerSession } from "@/lib/peer";
import { realtime, type SocketStatus } from "@/lib/realtime";
import type {
  Mode,
  PeerLeftReason,
  Profile,
  ServerMessage,
} from "@shared/realtime";

export type Phase = "landing" | "onboarding" | "lobby" | "queued" | "in-call";
export type ConnectionState = "idle" | "connecting" | "connected" | "unstable";

export interface ChatMessage {
  id: string;
  from: "self" | "peer" | "system";
  text: string;
  at: number;
}

export interface Presence {
  online: number;
  queuedVideo: number;
  queuedText: number;
  inCalls: number;
}

const PROFILE_KEY = "ember.profile.v1";
const PREF_KEY = "ember.prefs.v1";

const VIDEO_CONSTRAINTS: MediaTrackConstraints = {
  facingMode: "user",
  width: { ideal: 1280 },
  height: { ideal: 720 },
  frameRate: { ideal: 30, max: 30 },
};
const AUDIO_CONSTRAINTS: MediaTrackConstraints = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
};

function readProfile(): Profile | null {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Profile;
    if (!parsed?.name || !parsed?.age) return null;
    return parsed;
  } catch {
    return null;
  }
}

function readPrefs(): { mode: Mode; prioritize: boolean } {
  try {
    const raw = localStorage.getItem(PREF_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { mode?: Mode; prioritize?: boolean };
      return {
        mode: parsed.mode === "text" ? "text" : "video",
        prioritize: parsed.prioritize !== false,
      };
    }
  } catch {
    /* ignore */
  }
  return { mode: "video", prioritize: true };
}

let messageSeq = 0;
const nextId = () =>
  `m${Date.now().toString(36)}${(messageSeq++).toString(36)}`;

export function useEmber() {
  const initialPrefs = useRef(readPrefs());
  const [phase, setPhaseState] = useState<Phase>(() =>
    readProfile() ? "lobby" : "landing"
  );
  const [profile, setProfile] = useState<Profile | null>(() => readProfile());
  const [mode, setModeState] = useState<Mode>(initialPrefs.current.mode);
  const [prioritize, setPrioritizeState] = useState(
    initialPrefs.current.prioritize
  );
  const [editing, setEditing] = useState(false);

  const [socketStatus, setSocketStatus] = useState<SocketStatus>("connecting");
  const [presence, setPresence] = useState<Presence>({
    online: 0,
    queuedVideo: 0,
    queuedText: 0,
    inCalls: 0,
  });

  const [peer, setPeer] = useState<Profile | null>(null);
  const [shared, setShared] = useState<string[]>([]);
  const [roomMode, setRoomMode] = useState<Mode>("video");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [peerTyping, setPeerTyping] = useState(false);
  const [connection, setConnection] = useState<ConnectionState>("idle");
  const [peerLeft, setPeerLeft] = useState<PeerLeftReason | null>(null);
  const [peerLiked, setPeerLiked] = useState(false);
  const [likedSelf, setLikedSelf] = useState(false);
  const [mutual, setMutual] = useState<{
    peer: Profile;
    sharedInterests: string[];
  } | null>(null);
  const [queueSince, setQueueSince] = useState<number>(0);

  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [camOn, setCamOn] = useState(false);
  const [micOn, setMicOn] = useState(false);
  const [mediaError, setMediaError] = useState<
    "denied" | "unavailable" | "unsupported" | null
  >(null);

  const phaseRef = useRef<Phase>(phase);
  const profileRef = useRef<Profile | null>(profile);
  const modeRef = useRef<Mode>(mode);
  const prioritizeRef = useRef<boolean>(prioritize);
  const localRef = useRef<MediaStream | null>(null);
  const peerRef = useRef<PeerSession | null>(null);
  const connectTimer = useRef<number | null>(null);
  const recoveryTimer = useRef<number | null>(null);
  const mediaErrorRef = useRef<"denied" | "unavailable" | "unsupported" | null>(
    null
  );

  useEffect(() => {
    mediaErrorRef.current = mediaError;
  }, [mediaError]);

  const setPhase = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhaseState(next);
  }, []);

  const setMode = useCallback((next: Mode) => {
    modeRef.current = next;
    setModeState(next);
  }, []);

  const setPrioritize = useCallback((next: boolean) => {
    prioritizeRef.current = next;
    setPrioritizeState(next);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify({ mode, prioritize }));
    } catch {
      /* ignore */
    }
  }, [mode, prioritize]);

  const clearConnectTimer = () => {
    if (connectTimer.current !== null) {
      window.clearTimeout(connectTimer.current);
      connectTimer.current = null;
    }
    if (recoveryTimer.current !== null) {
      window.clearTimeout(recoveryTimer.current);
      recoveryTimer.current = null;
    }
  };

  const closePeer = useCallback(() => {
    clearConnectTimer();
    peerRef.current?.close();
    peerRef.current = null;
    setRemoteStream(null);
    setConnection("idle");
  }, []);

  const stopCamera = useCallback(() => {
    localRef.current?.getTracks().forEach(track => track.stop());
    localRef.current = null;
    setLocalStream(null);
    setCamOn(false);
    setMicOn(false);
  }, []);

  const ensureCamera = useCallback(async (): Promise<MediaStream | null> => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setMediaError("unsupported");
      return null;
    }
    const existing = localRef.current;
    if (existing && existing.getVideoTracks().length > 0) return existing;

    if (!existing) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: VIDEO_CONSTRAINTS,
          audio: AUDIO_CONSTRAINTS,
        });
        localRef.current = stream;
        setLocalStream(stream);
        setCamOn(stream.getVideoTracks().length > 0);
        setMicOn(stream.getAudioTracks().length > 0);
        setMediaError(null);
        return stream;
      } catch (err) {
        const name = err instanceof DOMException ? err.name : "";
        setMediaError(
          name === "NotAllowedError" || name === "SecurityError"
            ? "denied"
            : "unavailable"
        );
        return null;
      }
    }

    try {
      const video = await navigator.mediaDevices.getUserMedia({
        video: VIDEO_CONSTRAINTS,
      });
      const track = video.getVideoTracks()[0];
      if (track) existing.addTrack(track);
      setLocalStream(new MediaStream(existing.getTracks()));
      setCamOn(true);
      setMediaError(null);
      return existing;
    } catch (err) {
      const name = err instanceof DOMException ? err.name : "";
      setMediaError(
        name === "NotAllowedError" || name === "SecurityError"
          ? "denied"
          : "unavailable"
      );
      return null;
    }
  }, []);

  const resetRoom = useCallback(() => {
    closePeer();
    setPeer(null);
    setShared([]);
    setMessages([]);
    setPeerTyping(false);
    setPeerLeft(null);
    setPeerLiked(false);
    setLikedSelf(false);
    setMutual(null);
  }, [closePeer]);

  const appendMessage = useCallback(
    (from: ChatMessage["from"], text: string) => {
      setMessages(prev => [
        ...prev.slice(-200),
        { id: nextId(), from, text, at: Date.now() },
      ]);
    },
    []
  );

  const startPeer = useCallback(
    (initiator: boolean) => {
      closePeer();
      const session = new PeerSession(localRef.current, initiator, data => {
        realtime.send({ type: "signal", data });
      });
      session.onStream = stream => {
        clearConnectTimer();
        setRemoteStream(stream);
        setConnection("connected");
      };
      session.onState = state => {
        if (state === "connected") {
          clearConnectTimer();
          setConnection("connected");
          return;
        }
        if (state === "disconnected" || state === "failed") {
          if (recoveryTimer.current !== null) {
            window.clearTimeout(recoveryTimer.current);
          }
          recoveryTimer.current = window.setTimeout(() => {
            recoveryTimer.current = null;
            if (
              peerRef.current === session &&
              (session.pc.connectionState === "disconnected" ||
                session.pc.connectionState === "failed")
            ) {
              setConnection("unstable");
            }
          }, 8000);
        }
      };
      peerRef.current = session;
      setConnection("connecting");
      clearConnectTimer();
      connectTimer.current = window.setTimeout(() => {
        connectTimer.current = null;
        if (
          peerRef.current === session &&
          session.pc.connectionState !== "connected"
        ) {
          setConnection("unstable");
        }
      }, 25000);
    },
    [closePeer]
  );

  const handleMessage = useCallback(
    (msg: ServerMessage) => {
      switch (msg.type) {
        case "presence":
          setPresence({
            online: msg.online,
            queuedVideo: msg.queuedVideo,
            queuedText: msg.queuedText,
            inCalls: msg.inCalls,
          });
          return;
        case "queued":
          resetRoom();
          setPhase("queued");
          setQueueSince(Date.now());
          return;
        case "matched": {
          resetRoom();
          setPeer(msg.peer);
          setShared(msg.sharedInterests);
          setRoomMode(msg.mode);
          setMessages([
            {
              id: nextId(),
              from: "system",
              text:
                msg.mode === "video"
                  ? `You're connected with ${msg.peer.name}. Say hi.`
                  : `You're chatting with ${msg.peer.name}. Say hi.`,
              at: Date.now(),
            },
          ]);
          if (msg.mode === "video") {
            setPhase("in-call");
            startPeer(msg.initiator);
          } else {
            setPhase("in-call");
            setConnection("idle");
          }
          return;
        }
        case "signal":
          void peerRef.current?.handleSignal(msg.data);
          return;
        case "chat":
          appendMessage("peer", msg.text);
          setPeerTyping(false);
          return;
        case "typing":
          setPeerTyping(msg.typing);
          return;
        case "peer-left":
          closePeer();
          setPeerLeft(msg.reason);
          setPeerTyping(false);
          setMutual(null);
          return;
        case "peer-liked":
          setPeerLiked(true);
          return;
        case "mutual":
          setMutual({ peer: msg.peer, sharedInterests: msg.sharedInterests });
          setPeerLiked(true);
          setLikedSelf(true);
          return;
        case "reported":
          toast.success(
            "Reported and blocked. You won't meet them again this session."
          );
          return;
        case "error":
          toast.error(msg.message);
          return;
        default:
          return;
      }
    },
    [appendMessage, closePeer, resetRoom, setPhase, startPeer]
  );

  const handleRef = useRef(handleMessage);
  handleRef.current = handleMessage;

  useEffect(() => {
    realtime.start();
    const offMessage = realtime.onMessage(msg => handleRef.current(msg));
    const offStatus = realtime.onStatus(status => {
      setSocketStatus(status);
      if (
        status === "open" &&
        phaseRef.current === "queued" &&
        profileRef.current
      ) {
        realtime.send({
          type: "queue",
          profile: profileRef.current,
          mode: modeRef.current,
          prioritizeInterests: prioritizeRef.current,
        });
      }
    });
    return () => {
      offMessage();
      offStatus();
    };
  }, [setPhase]);

  useEffect(() => {
    return () => {
      closePeer();
      localRef.current?.getTracks().forEach(track => track.stop());
    };
  }, [closePeer]);

  const saveProfile = useCallback((next: Profile) => {
    setProfile(next);
    profileRef.current = next;
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }, []);

  const finishOnboarding = useCallback(
    (next: Profile) => {
      saveProfile(next);
      setEditing(false);
      setPhase("lobby");
    },
    [saveProfile, setPhase]
  );

  const findSomeone = useCallback(
    async (overrideMode?: Mode) => {
      if (!profile) {
        setPhase("onboarding");
        return false;
      }
      const target = overrideMode ?? modeRef.current;
      setMode(target);
      if (target === "video") {
        const stream = await ensureCamera();
        if (!stream) return false;
      } else {
        stopCamera();
      }
      resetRoom();
      realtime.send({
        type: "queue",
        profile,
        mode: target,
        prioritizeInterests: prioritizeRef.current,
      });
      setPhase("queued");
      setQueueSince(Date.now());
      return true;
    },
    [ensureCamera, profile, resetRoom, setMode, setPhase, stopCamera]
  );

  const cancelQueue = useCallback(() => {
    realtime.send({ type: "cancel" });
    setPhase("lobby");
  }, [setPhase]);

  const skip = useCallback(() => {
    closePeer();
    setPeer(null);
    setPeerLeft(null);
    setPeerTyping(false);
    setMessages([]);
    setShared([]);
    setMutual(null);
    setPeerLiked(false);
    setLikedSelf(false);
    realtime.send({ type: "next" });
    setPhase("queued");
    setQueueSince(Date.now());
  }, [closePeer, setPhase]);

  const leave = useCallback(() => {
    realtime.send({ type: "leave" });
    resetRoom();
    setPhase("lobby");
  }, [resetRoom, setPhase]);

  const backToLobby = useCallback(() => {
    realtime.send({ type: "leave" });
    resetRoom();
    setPhase("lobby");
  }, [resetRoom, setPhase]);

  const sendChat = useCallback(
    (text: string) => {
      const clean = text.trim();
      if (!clean) return;
      realtime.send({ type: "chat", text: clean });
      appendMessage("self", clean);
    },
    [appendMessage]
  );

  const sendTyping = useCallback((typing: boolean) => {
    realtime.send({ type: "typing", typing });
  }, []);

  const like = useCallback(() => {
    if (likedSelf) return;
    realtime.send({ type: "like" });
    setLikedSelf(true);
  }, [likedSelf]);

  const report = useCallback(
    (reason: string) => {
      realtime.send({ type: "report", reason });
      resetRoom();
      setPhase("lobby");
    },
    [resetRoom, setPhase]
  );

  const toggleMic = useCallback(() => {
    const stream = localRef.current;
    if (!stream) return;
    const next = !micOn;
    stream.getAudioTracks().forEach(track => {
      track.enabled = next;
    });
    setMicOn(next);
  }, [micOn]);

  const toggleCamera = useCallback(async () => {
    const stream = localRef.current;
    const session = peerRef.current;
    if (!stream) {
      await ensureCamera();
      return;
    }
    const videoTrack = stream.getVideoTracks()[0];
    const sender = session?.videoSender ?? null;
    if (videoTrack) {
      videoTrack.stop();
      stream.removeTrack(videoTrack);
      setCamOn(false);
      setLocalStream(new MediaStream(stream.getTracks()));
      if (sender) await sender.replaceTrack(null).catch(() => undefined);
      return;
    }
    try {
      const fresh = await navigator.mediaDevices.getUserMedia({
        video: VIDEO_CONSTRAINTS,
      });
      const track = fresh.getVideoTracks()[0];
      if (!track) return;
      stream.addTrack(track);
      setCamOn(true);
      setLocalStream(new MediaStream(stream.getTracks()));
      if (sender) await sender.replaceTrack(track).catch(() => undefined);
    } catch (err) {
      const name = err instanceof DOMException ? err.name : "";
      setMediaError(name === "NotAllowedError" ? "denied" : "unavailable");
    }
  }, [ensureCamera]);

  const retryCamera = useCallback(async () => {
    setMediaError(null);
    return ensureCamera();
  }, [ensureCamera]);

  const prepareCamera = useCallback(async () => {
    if (modeRef.current !== "video") return;
    if (localRef.current?.getVideoTracks().length) return;
    if (mediaErrorRef.current) return;
    await ensureCamera();
  }, [ensureCamera]);

  const dismissMutual = useCallback(() => setMutual(null), []);

  return {
    phase,
    setPhase,
    profile,
    saveProfile,
    editing,
    setEditing,
    finishOnboarding,
    mode,
    setMode,
    prioritize,
    setPrioritize,
    socketStatus,
    presence,
    peer,
    shared,
    roomMode,
    messages,
    peerTyping,
    connection,
    peerLeft,
    peerLiked,
    likedSelf,
    mutual,
    queueSince,
    localStream,
    remoteStream,
    camOn,
    micOn,
    mediaError,
    findSomeone,
    cancelQueue,
    skip,
    leave,
    backToLobby,
    sendChat,
    sendTyping,
    like,
    report,
    toggleMic,
    toggleCamera,
    retryCamera,
    prepareCamera,
    stopCamera,
    dismissMutual,
  };
}

export type EmberState = ReturnType<typeof useEmber>;
