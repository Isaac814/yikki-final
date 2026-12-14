# Yikki — random video dating

An Omegle-style stranger roulette built for dating: one tap pairs you with someone new for a live
peer-to-peer video call or a text chat, matched by shared interests. Skip instantly, keep the people
who click, and see an "It's a match" moment when they keep you too.

## What's inside

- **Onboarding** — name, age (18+), gender, who you'd like to meet, 2–6 interests, a short bio and a
  meeting style. Stored in `localStorage`; no account needed.
- **Live matchmaking** — a WebSocket queue pairs compatible strangers by strongest shared-interest
  overlap, with a longest-waiting fallback so nobody stalls. Gender preferences are mutual.
- **Real-time video** — WebRTC peer-to-peer video/audio with STUN traversal, camera/mic toggles that
  swap tracks without renegotiating, ICE restart on failure, and a visible "reconnecting" state.
- **Real-time chat** — messages, typing indicators and icebreakers relayed over the same socket. The
  chat runs beside the video call, or becomes the whole room in text-only mode.
- **Dating loop** — Skip requeues you instantly; Keep is mutual and triggers the match celebration
  with shared interests; Leave ends the session; Report blocks the stranger for the session.
- **Presence** — live online / searching / in-conversation counts, streamed to every client.

## Stack

- React 19 + Vite + Tailwind v4 (`client/`)
- Express + tRPC starter (`server/`), with the realtime hub attached to the same HTTP server
- `ws` WebSocket server for matchmaking, signalling and chat (`server/realtime/hub.ts`)
- Shared wire protocol and profile types (`shared/realtime.ts`)

No database is required: profiles live on the device and rooms are ephemeral by design.

## Run it

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

The WebSocket endpoint is `/api/ws` on the same origin, so it works through the platform preview
proxy without extra configuration.

## Realtime protocol (summary)

Client → server: `queue`, `cancel`, `next`, `leave`, `signal`, `chat`, `typing`, `like`, `report`.
Server → client: `hello`, `presence`, `queued`, `matched`, `signal`, `chat`, `typing`, `peer-left`,
`peer-liked`, `mutual`, `reported`, `error`.

The server validates profiles, sanitises and rate-limits chat, relays WebRTC offers/answers/ICE
candidates, and keeps blocked pairs apart for the session.

## Testing scripts

- `node scripts/ws-smoke.mjs` — two socket clients: match, chat, like, signal relay.
- `node scripts/bot.mjs` — a second "person" that queues, chats and requeues (handy for local demos).
- `python3 scripts/e2e_video.py` — two headless browsers with fake cameras: full WebRTC video,
  chat, mutual match and skip (set `URL` inside the file to your preview host).
- `python3 scripts/e2e_mobile.py` — the same flow at a 390×844 mobile viewport, including the chat
  sheet and unread badge.

## Known limits

- WebRTC uses public STUN servers only. On symmetric NATs or strict corporate firewalls a TURN relay
  is needed; the UI surfaces a "connection is struggling" state when that happens.
- Match history, blocks and presence are per server process and reset on restart.
- Moderation is user-driven (report/block); there is no automated content review.
