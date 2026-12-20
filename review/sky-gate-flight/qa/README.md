# Castle Keys review slice (not production)
Base: 059a7227467a4ce0aef07e6d4746f50f3104dee7. The existing logo, rear Biko and castle painting are extracted byte-for-byte from the original HTML. Biki/Biso/Koko sprite crops use the owner's approved turnaround sheets 47394.jpg, 47395.jpg, 47397.jpg respectively; edges are made transparent. No substitute characters.
Run from a static HTTP server (ES modules). Keyboard, touch swipe and large buttons. Three stages, two routes, three speeds; exploration has no damage. Warning shadow locks Koko target and rock can break Biso's barrier. Each route reaches a checkpoint, requiring two keys for completion. Stage three goal rescues Biki. Retry resumes checkpoint when enough keys remain attainable. No account/server/store/admin changes.
Test: `node qa/test.mjs` verifies 18 combinations (3 stages × 3 modes × 2 routes), exploration damage immunity and standard damage. Native canvas frame captures are actual renderer output at 390×620, not browser screenshots. Chromium executable unavailable, so real-device layout, sound and touch browser test remain pending. WebAudio is a synthesized waterfall effect, not recorded audio. Biko rear sprite has separate alternating leg crops, body lean and bounce; this is a 2.5D prototype, not a skeletal 3D model, and Koko/Biso are sprite animations. Each route is ~15–35 seconds at the current speed, not a finished commercial game. No merge or deployment requested.

## Route planner and rescue update
- Six interactive waypoints, touch drag or tap, optional manual play. The engine executes the chosen lane at a specific distance; manual lane input overrides it until the next waypoint. No route is guaranteed: the rock still needs to hit Biso's barrier to open the shortcut. Jump remains manually controlled.
- Hint moved entirely outside the canvas. Biso now guards a lane on stages two and three and steals a key when the player collides (Explore is protected).
- Final stage requires Biki to hold the latch before Biko can unlock the gate with his keys; premature unlock fails without penalty. This is a small sequential puzzle, not full character free movement.
- 18 prior scenarios, six drawn-route scenarios, manual override and invalid plan tests pass. Browser executable still unavailable; actual drag, screen sizing and visual verification remain pending. The screenshots from the previous iteration remain unchanged.

## Approved interaction expansion
- Four manually selected play profiles (age ranges are suggested only, not age data): Junior auto-jump and auto-cross with Explore immunity, Explorer bridge timing and two-actor room puzzle, Adventurer weather and key guard/decoy, Master faster bridge timing. Difficulty speed is still a separate setting; Junior forces Explore.
- Ring the bell during Koko's approach to redirect the rock to the middle, irrespective of Biko's lane. One use per stage. Decoy pulls Biso to the lane opposite the player's intended lane before the guard encounter. The animated bridge stops forward progress until its rotation aligns; Junior automatically crosses. Biki's green/amber flag signals route availability. Rain slows forward/steering response and wind modifies lateral position; weather changes gameplay. The context-sensitive Ask Biko hints are deterministic and do not solve puzzles automatically.
- Final rescue has controllable Biki and Biko, each moving along three cells, latch must be held before Biko unlocks; Junior uses two-action sequence. Three campaign endings from actual route choices, not monetized or persisted.
- All legacy tests, 24 new profile × stage × route scenarios, weather/outcome checks and syntax pass. Native renderer captures flag, bridge, rain attached; no browser/real-device claim. Art remains 2.5D; soundtrack and character voices are not original recordings. Age suitability is a design proposal pending child/parent usability review.
- No shared APIs, production account ledger, shop, or admin touched. No deployment or merge.

## Live pursuit update
Adventurer and Master, stages 2 and 3: Biso's x and following distance evolve from a delayed path trace. Biko can juke him by changing lanes, check behind (pose cue/2.5D lean and distance indicator), and use one earned dash per collected key (no payments), temporarily increasing forward speed and distance. While Koko targets a lane, a one-use decoy can lure Biso into the rock zone; the engine checks Biso's actual world-position crossing and lane. Successful trap causes a non-graphic comic stumble, bonus score and removes the upcoming guard. Failed or careless chase can lose a key (never in Explore); the road stays playable. A guard can still chase a separate later decoy if present.
`pursuitPose(s)` exposes Biko/Biso/Koko world positions and action names for a future approved 3D renderer, without depending on any 3D assets. Existing approved sprite assets unchanged. This is still 2.5D; look-back only tilts Biko, not actual skeletal head turning. Native renderer captures in pursuit.jpg/tricked.jpg. The tests verify 2 stages' trap success and guard removal, plus actual increased dash speed/distance and charge consumption. Real-device touch/visual/audio validation pending. No merge/deploy.

## Character proportions and grounded path review
- Koko's proposed body scale is now 48% of Biko's at equal projected distance;
  maintain a 28–65 world-unit lead even past the rock trap. The bird no longer
  expands into a foreground-sized obstacle; motion selection uses the actual
  fly/throw state. Biki and Biso have consistent proposed ratios (88% and 90%).
  The sprite path and padded 3D-canvas path use the same requested body scale.
  These exact ratios are review proposals (not owner-approved model dimensions).
- Stone deck has depth faces, per-tile bevel/seam shading and consistent edge
  highlights. Rail posts use the same route spans as the projected deck, skip
  the unfixed bridge, and no longer follow an invisible centerline at a fork.
- `node --test qa/test-render-scale.mjs` exercises ratio and lead bounds, actual
  sprite draw and mocked rig-canvas draw calls, and locked/open/selected route
  geometry. Native captures compare the same deterministic pursuit/trap state
  before/after. Existing engine and action-motion tests still pass. No change
  to collision, key, chase or stage rules; no new private assets committed.
- This is still a 2.5D renderer with optional review rig. The native captures
  are not mobile browser screenshots; actual WebGL rig silhouette, clip and
  touch performance need review. Full 3D level geometry, consistent roster
  fidelity, lighting and textures remain future work. No deployment.
