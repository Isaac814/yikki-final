import WebSocket from "ws";

const URL = process.env.WS_URL || "ws://localhost:3000/api/ws";
const MODE = process.env.BOT_MODE || "text";
const NAME = process.env.BOT_NAME || "Ben";

const profile = {
  name: NAME,
  age: 29,
  gender: "man",
  lookingFor: "women",
  bio: "Ramen hunter. Vinyl hoarder. Ask me about the best bowl in town.",
  interests: ["Ramen", "Hiking", "Vinyl", "Coffee"],
};

const ws = new WebSocket(URL);
const send = msg => ws.send(JSON.stringify(msg));

ws.on("open", () => {
  console.log("bot connected, queueing");
  send({ type: "queue", profile, mode: MODE, prioritizeInterests: true });
});

ws.on("message", raw => {
  const msg = JSON.parse(raw.toString());
  if (msg.type === "presence") return;
  console.log("bot <-", JSON.stringify(msg).slice(0, 200));

  if (msg.type === "matched") {
    setTimeout(() => send({ type: "typing", typing: true }), 1200);
    setTimeout(() => {
      send({ type: "typing", typing: false });
      send({
        type: "chat",
        text: `Hey ${msg.peer.name}! Ramen and vinyl — where do I sign?`,
      });
    }, 2600);
  }
  if (msg.type === "chat") {
    setTimeout(
      () =>
        send({
          type: "chat",
          text: "Ha! Okay, your turn — best ramen in town?",
        }),
      1400
    );
  }
  if (msg.type === "peer-left") {
    console.log("bot: peer left, requeueing in 800ms");
    setTimeout(
      () =>
        send({ type: "queue", profile, mode: MODE, prioritizeInterests: true }),
      800
    );
  }
});

ws.on("error", err => console.log("bot error", err.message));
setInterval(() => {}, 5000);
