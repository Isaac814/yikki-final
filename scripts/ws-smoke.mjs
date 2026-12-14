import WebSocket from "ws";

const URL = process.env.WS_URL || "ws://localhost:3000/api/ws";

function makeClient(label, profile, mode) {
  const ws = new WebSocket(URL);
  const log = [];
  ws.on("message", raw => {
    const msg = JSON.parse(raw.toString());
    log.push(msg);
    console.log(`[${label}] <-`, JSON.stringify(msg).slice(0, 220));
    if (msg.type === "matched") {
      ws.send(JSON.stringify({ type: "chat", text: `hi from ${label}` }));
      ws.send(JSON.stringify({ type: "like" }));
      if (label === "A")
        setTimeout(
          () =>
            ws.send(
              JSON.stringify({
                type: "signal",
                data: { kind: "offer", sdp: "fake" },
              })
            ),
          60
        );
    }
    if (msg.type === "signal") {
      ws.send(
        JSON.stringify({
          type: "signal",
          data: { kind: "answer", sdp: "fake" },
        })
      );
    }
  });
  ws.on("open", () => {
    console.log(`[${label}] open`);
    ws.send(
      JSON.stringify({
        type: "queue",
        profile,
        mode,
        prioritizeInterests: true,
      })
    );
  });
  ws.on("error", e => console.log(`[${label}] error`, e.message));
  return { ws, log };
}

const profileA = {
  name: "Ava",
  age: 27,
  gender: "woman",
  lookingFor: "everyone",
  bio: "hi",
  interests: ["Coffee", "Ramen"],
};
const profileB = {
  name: "Ben",
  age: 29,
  gender: "man",
  lookingFor: "women",
  bio: "hey",
  interests: ["Ramen", "Hiking"],
};

const a = makeClient("A", profileA, "video");
setTimeout(() => makeClient("B", profileB, "video"), 300);

setTimeout(() => {
  const typesA = a.log.map(m => m.type);
  console.log("\nA received:", typesA.join(", "));
  const ok =
    typesA.includes("hello") &&
    typesA.includes("presence") &&
    typesA.includes("queued") &&
    typesA.includes("matched") &&
    typesA.includes("chat") &&
    typesA.includes("peer-liked") &&
    typesA.includes("mutual") &&
    typesA.includes("signal");
  console.log(ok ? "SMOKE_OK" : "SMOKE_FAIL");
  process.exit(ok ? 0 : 1);
}, 1600);
