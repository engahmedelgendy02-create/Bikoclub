# Shared BIKO avatar runtime — review only
Both Turbo Clash and Castle Keys use the same stable semantic motion IDs and
manifest. No regenerated or substituted character geometry. Biko uses the
existing expressive-rig-v14.glb (Git blob 29dd37258291c9ed5fe6bd7b5d33b6d7b342b0a3),
which is available in public/biko in the repository. The existing face remains
**review-only**, not owner-approved final. The five remaining roster entries
(Bika, Biki, Biso, Koko, Petra) deliberately have no model URI until the actual
rigged assets and identity approvals arrive. No duplicate Biko mesh as fallback.

28 authored procedural profiles use up to 12 mapped real bones and 13 of the
existing facial morph targets; the GLB contains 16 morphs and no embedded clips.
This does not claim 28 motion-capture clips, physical IK, final face quality or
a complete 1000-clip library. Optional native clip mapping is via `clips` in
manifest entries. Configure stable ID, status, same-origin local model path,
forward orientation, exact bone map, clip mapping and max size. An admin
integration must validate entries before exposing them; the actual admin upload,
approval and API are not implemented here.

Turbo: opt-in WebGL, selected driver only, chase/side/front camera and live
reaction to the engine's steer/boost/hop/hit/spin/slow/finish state. Other drivers
retain the original art. Castle: opt-in 256×256 single-avatar compositing over
the existing scene, four camera angles, run/dash/dodge/look-back/jump/stumble/
celebrate state mapping. Other characters retain original art. No auto model
downloads. Both fall back to original art without paid services; max 8 MB per
rig (Biko 4.5 MB). No model upload, merge or deployment.

QA: `node test.mjs ../../public/biko/expressive-rig-v14.glb` samples each
profile at five timestamps, checks bone and morph names against the actual GLB,
and checks game state transitions. Bundle and run `test-runtime.mjs` as shown in
its header. On Dec 20 the actual GLB parser and rotation test passed with
texture decoding stubbed; Turbo engine 65 + 37 checks passed, Castle engine
suite passed. Chromium binary unavailable in current execution environment;
no new screenshots, visual approval or real device performance results are
claimed. Test front/side/rear, face, wing/seat clipping, touch, 320–430 px,
Arabic/English and context loss on actual Chrome before approving.
