# BIKO shared multiplayer — review prototype (2026-12-20)

This isolated branch starts from Turbo Clash V3 commit
`2cb38130c826381ef059d2f341020a41b0a4410b`. It does not change the existing
Turbo or Castle review branches, publish a site/upload private models, connect
real child accounts, spend money or register a released game.

## Run locally
From the cloned repository:
```sh
cd review/shared-multiplayer
# Node >=22; ws locked to the existing tested 8.18.0. Review dependency audit
# and update before production. Install with npm ci in a normal dev environment.
npm ci
npm test
npm start
```
Open the displayed **local** URL (default http://127.0.0.1:8787) in two browser
tabs on the same computer. Create a private race, copy the generated invitation
code, join in the other tab, choose Ready in both. Steering, brake and drift
drive distinct racers in the same authoritative simulation. The review renderer
uses existing BIKO character portraits and a simple top-down track, **not the
finished 3D game renderer**. A disconnected client can reconnect from the same
open page within 30 s; the secret is in page memory and intentionally not
persisted. The browser UI is served and syntax-checked, but was not visually
tested: Chromium executable is unavailable in this execution environment.

## Implemented
- WebSocket server bound only to loopback; same-origin browser check, text
  payload limit, configurable connection/room/seat budgets, per-peer input rate
  limit, backpressure, heartbeat and expiry. This is a local review harness,
  **not** a complete production authentication or security implementation.
- Cryptographically random 10-hex invite code, separate opaque resume token per
  seat (stored hashed on the server), private room with no browse/list endpoint,
  2–4 seats, ready gate, lock roster during race, disconnect grace, expiry and
  explicit leave. No names, email, image upload, custom text or persistent data.
- Server-authoritative motion and standings; client sends only bounded,
  sequenced steer/brake/drift input. Stale/disconnected input brakes safely.
  Shared course IDs/lengths, profile speed limits and curvature are from Turbo
  V3. Basic multiplayer bump, drift boost and finish results are real.
- Fixed 20 Hz simulation target with bounded catch-up and reported skipped
  steps; 10 Hz full snapshot target and acknowledged input sequence.
- Limited predefined social messages (hello/ready/nice/thanks/again).
- Explicit game-adapter registry: `courses/profiles/characters` allowlists,
  `create({course,profile,seats})`, `tick(state,dt,inputs)`,
  `snapshot(state)`, and `state.finished`. The shared lobby lifecycle does
  not claim Castle multiplayer exists until a cooperative authoritative
  adapter is implemented. Unknown game IDs are rejected.
- Arabic/English review UI, touch/keyboard controls, live standings, ready,
  invite and reconnect.

## Tests and actual local load measurements
10 tests pass, including real WebSocket connections, private invite/ready,
room isolation, per-player movement, finish, cheat/schema/sequence rejection,
reconnect, room/token expiry, no free-text messages, 2–4 configurable seats,
stale inputs and HTTP review assets. No actual children/accounts were used.

Run:
```sh
ROOMS=500 DURATION_MS=15000 CLIENT_WORKERS=4 node qa/load.mjs
```
The load test starts an independent gateway process and four client generator
processes on **the same host**, opens 1,000 actual WebSocket connections, creates
500 rooms, makes all players ready, and sends realistic input to the real
authoritative race adapter for ~15 seconds. Results in
`qa/load-500-room-final.txt` (current implementation) and
`qa/load-500-room-4-generators.txt` (earlier run).
The older one-generator variant is included for comparison
(`qa/load-one-generator.mjs`; separate-process result in
`qa/load-500-room-separate-process.txt`).

Final run: **1,000 live synthetic clients, 500 active rooms**, 291,500 inputs
(19.43 per player per second), 87,090 state snapshots, no disconnect,
rejected input or dropped snapshot reported. Sampled input acknowledgement
p95 **361 ms** (not network-only RTT); p95 snapshot interval 378 ms; server
232 of ~310 expected simulation ticks, 79 skipped ticks, 133 MiB server RSS.
Earlier four-generator run: 281,000 inputs (18.73/s/player), p95 ack 245 ms,
298 of ~310 ticks, 13 skipped, 178 MiB RSS. **Connection-count baseline reached;
final real-time performance baseline NOT passed.** Shared-host CPU contention
and variability are evident; 15-second local synthetic tests are not proof of
internet latency, full gameplay, sustained production throughput, or mobile
performance.

## Next integration gates (separate review)
1. Profile gateway throughput and implement compact frame deltas, interpolate
   render snapshots, test on separate client/load hosts. Add room shard
   assignment, per-room workers, distributed connection/room quotas, and actual
   scale tests with long-duration workloads and disconnect/failure injection.
2. Full Turbo game bridge: preserve V3 world visuals, exact vehicle physics,
   per-seat item pickup/pranks/gear/lights/roles/finish; validate each mechanic
   deterministically, then consume authoritative snapshots in the existing 3D
   renderer. The lightweight adapter deliberately does not simulate every V3
   mechanic.
3. Castle adapter: server-authoritative room puzzle/keys/actions/guard and
   cooperation. Never duplicate rewards; maintain per-game rules.
4. Production identity from Codex (verified parent/child permissions, room
   membership and private invite flow), appropriate privacy review,
   secure TLS gateway, audit/dependency review, persistence/restart,
   distributed anti-abuse/anti-cheat and capacity monitoring/cost cap.
   No real rewards, purchases, accounts or public chat from this demo.
5. Real phone/browser QA (320/375/430, AR/EN, accessibility, reconnect,
   visual identity, WebGL/GPU performance), then owner review before merge or
   deployment. No production capacity or safety certification claimed.
