# Shared BIKO avatar runtime — review only

Both Turbo Clash and Castle Keys use the same stable semantic motion IDs and
manifest. No regenerated or substituted character geometry. Biko uses the
existing expressive-rig-v14.glb (Git blob 29dd37258291c9ed5fe6bd7b5d33b6d7b342b0a3).
The existing face remains **review-only**, not owner-approved final. Bika, Biki,
Biso, Koko and Petra deliberately remain without model URIs until actual
rigged assets and identity approvals arrive. No duplicate Biko mesh as fallback.

## Review lab — AR / EN
Open `review/shared-avatars/lab.html` on a local static copy of either review
branch (serve the repository root, including public/biko). Both game review
pages link to it. Select category, motion, character, front/side/rear/3/4 camera,
playback speed, reduced movement, pause or replay; one-shots can optionally
repeat. The missing-character selection reports the missing asset instead of
showing Biko under a different name. No data collection or paid calls.
The lab is a separate review tool, not a released Super Admin upload or API.

48 distinct authored procedural profiles (20 added), each with a stable ID,
bilingual label, category, duration and loop/one-shot semantics. The runtime
uses up to 12 mapped real bones and 11 facial targets from the GLB's 16 targets.
The actual model has no embedded animation clips. These are not 48 imported
motion capture clips and do not count as verified final production motion clips.
Motion clock resets per action, clamps long gaps, blends bone rotation,
facial weights, root offsets and yaw, and plays a landing recovery after jump
when returning to locomotion. Face blink timing is independent of action changes.
Optional native clip mapping is via `clips` in manifest entries; native clip
crossfade remains unverified until the supplied rig contains actual clips.

Turbo: opt-in WebGL, selected driver only, chase/side/front camera and live
reaction to race steer/boost/hop/hit/spin/slow/finish state. Other drivers retain
their existing art. Castle: opt-in 256×256 single-avatar compositing over the
existing scene, four camera angles, run/dash/dodge/look-back/jump/stumble/
celebrate state mapping. Other characters retain their existing art. Both fall
back to original art without paid services; max 8 MB per rig (Biko 4.5 MB).
No model upload, merge or deployment.

## QA — 2026-12-20
- `node test.mjs ../../public/biko/expressive-rig-v14.glb`: all 48 sampled
  profiles map to actual skeleton/morph names, state priority and no fake rigs.
- `node test-catalog.mjs`: 48 distinct sampled profiles, loops, one-shots,
  bounded procedural joint/morph values, phase and landing clock.
- Bundle `test-runtime.mjs` and `test-all-rig.mjs` with esbuild:
  `esbuild test-all-rig.mjs --bundle --platform=node --format=esm --outfile=/tmp/biko-all-rig.mjs`;
  then `node /tmp/biko-all-rig.mjs manifest.json ../../public/biko/expressive-rig-v14.glb`.
  Real GLB parser/animation passed with texture decoding stubbed. Actual skinned
  bounds sampled 144 times across all profiles; max normalized dimension 1.026.
  This is NOT a visual clipping, texture, IK or GPU performance test.
- Turbo 65 + 37 engine checks; Castle 37 engine checks passed.
- Rebuilt the game bundles and lab bundle using the same installed Three.js.

Chromium executable unavailable in execution environment. Browser UI, touch,
mobile screen sizes, final face matching, actual wing/seat clipping, GPU
performance, frame rate and five other rigs remain untested. Review in Chrome
before any publishing. Root/limb motion describes procedural gestures, not
physically constrained IK. No verified external clip count is claimed.
