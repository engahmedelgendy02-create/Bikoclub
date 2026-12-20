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
- Cryptographically random 10-hex standalone invite code (12 hex when sharded: 2 fixed routing digits plus 10 random digits), separate opaque resume token per
  seat (stored hashed on the server), private room with no browse/list endpoint,
  2–4 seats, ready gate, lock roster during race, disconnect grace, expiry and
  explicit leave. No names, email, image upload, custom text or persistent data.
- Server-authoritative motion and standings; client sends only bounded,
  sequenced steer/brake/drift input. Stale/disconnected input brakes safely.
  Shared course IDs/lengths, profile speed limits and curvature are from Turbo
  V3. Basic multiplayer bump, drift boost and finish results are real.
- Fixed 20 Hz simulation target with bounded catch-up and reported skipped
  steps; 10 Hz compact dynamic frame target and acknowledged input sequence. Full state on lifecycle transitions; missed frames do not corrupt later frames.
- Limited predefined social messages (hello/ready/nice/thanks/again).
- Explicit game-adapter registry: `courses/profiles/characters` allowlists,
  `create({course,profile,seats})`, `tick(state,dt,inputs)`,
  `snapshot(state)`, and `state.finished`. The shared lobby lifecycle does
  not claim Castle multiplayer exists until a cooperative authoritative
  adapter is implemented. Unknown game IDs are rejected.
- Optional independent room-worker processes, with either a shared local relay or direct local routing (benchmark and review mode only). A stopped worker loses its own in-memory rooms, not those running on other workers. No live migration or automatic recovery.
- Arabic/English review UI, touch/keyboard controls, live standings, ready,
  invite and reconnect.

## Tests and actual local load measurements
16 tests pass, including real WebSocket connections, private invite/ready,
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
`qa/load-500-room-final.txt` (V1 implementation) and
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

## V2 compact frames and room shards
Run single-process or one local edge with independent workers:
```sh
npm start
ROOM_SHARDS=4 npm run start:cluster
ROOM_SHARDS=4 DIRECT_SHARDS=1 npm run start:cluster
```
The default cluster tunnels each WebSocket to its room worker through a single
loopback edge. Direct mode is an explicitly optional local experiment: the
review server provides a mapping of shard IDs to loopback worker URLs, workers
require the review HTTP origin and disable HTTP pages, and the browser connects
to its selected worker rather than forwarding every message through the edge.
Neither mode is production authentication; a local non-browser client can
supply an Origin header. The edge mode additionally uses an internal per-worker
secret to deny direct bypass. No public host or remote endpoints are configured.
Quotas are divided across workers; there is no shared persistent storage,
dynamic balancing, transparent recovery or cross-host deployment in V2.

A normalized 2-player example in the protocol test is 117 bytes rather than
669 bytes of JSON (82.5% reduction; excludes WebSocket/TCP overhead). Each frame
is independently decodable from the last full roster/static state and carries
complete dynamic values, not a chain of deltas. Render-only interpolation
does not change authoritative simulation, standing or acknowledgement.

Reproduce each V2 1,000-connection test on one host:
```sh
ROOMS=500 DURATION_MS=15000 CLIENT_WORKERS=4 ROOM_SHARDS=1 node qa/load.mjs
ROOMS=500 DURATION_MS=15000 CLIENT_WORKERS=4 ROOM_SHARDS=4 node qa/load.mjs
ROOMS=500 DURATION_MS=15000 CLIENT_WORKERS=4 ROOM_SHARDS=4 DIRECT_SHARDS=1 node qa/load.mjs
```
Results: `qa/load-v2-single-500.txt`, `qa/load-v2-sharded-500.txt`,
and `qa/load-v2-direct-500.txt`. Each run uses 500 private two-seat rooms, four
load generators and approximately 20 inputs/second per peer for 15 seconds.
The runs were sequential on the same shared host; results vary with contention.
All numbers are measured local synthetic traffic, not actual children or full
3D gameplay. Worker RSS excludes relay RSS (shown separately); aggregate shard
ticks are the sum across workers, not a higher per-room simulation rate.
Input acknowledgement includes server work and snapshot cadence, not just ping.

| 500 rooms / 1,000 peers | Inputs/s/peer | Ack p95 | Snapshot p95 | Ticks / expected | Skipped ticks | Worker RSS / edge RSS |
|---|---:|---:|---:|---:|---:|---:|
| V1 final (historical) | 19.43 | 361 ms | 378 ms | 232/310 | 79 | 133 MiB / — |
| V2 single | 19.52 | 298 ms | 252 ms | 272/310 | 39 | 132.3 MiB / — |
| V2 four workers + relay | 19.03 | 508 ms | 333 ms | 1251/1256 | 0 | 285.6 MiB / 104.5 MiB |
| V2 four direct workers | 17.50 | 224 ms | 169 ms | 1234/1240 | 16 | 339.7 MiB / 38.8 MiB |

All three V2 runs completed 500 active rooms and 1,000 actual connected local
WebSockets with zero reported input rejections, dropped frames or client errors.
The relay maintains the simulation schedule but bottlenecks input delivery;
its edge used 15.39 CPU seconds during the benchmark vs 0.59 in the direct
run. Direct mode lowered measured p95 acknowledgement by 38% vs the V1 final
run, with a lower delivered input rate (17.50 vs 19.43/s/peer) and higher worker
RSS. Direct is promising but not a controlled proof of throughput improvement:
the client generators also encountered host contention. No 15-second run
establishes a production real-time SLA. Retain all three measurements rather
than selecting only the best metric. A working 1,000-connection baseline is not
a guarantee of 1,000 smooth real-world players. The 1,000 test count is a
baseline, not an architectural target cap.

## Next integration gates (separate review)
1. Choose a production transport only after testing on independent clients and
   hosts, longer runs, load balancing, loss/jitter, restarts and failure
   injection. The single relay is a measured bottleneck at this load. Add
   distributed room placement, quotas, persistence, and monitoring.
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
