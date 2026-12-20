# BIKO CLUB — Turbo Clash V2 review branch

**Independent offline review build, not deployed or merged.** Based on Ahmed's supplied Biko_Club_All_In_One.md. Run a static HTTP server in this directory, then open index.html. No network except fetching its own local assets. No logins, advertisements, purchases, public multiplayer, public chat, or child personal data.

## V2 changes
- Cinema-inspired scenery and roadside prop sprites for Coral Coast, Sunstone Canyon, Frostpeak Circuit and Moonlight Valley, integrated into actual gameplay. New rear-facing kart sprites derived from approved kart sheet 47366 plus the unchanged approved character rear-pose sprites. Karts are image-derived rear-view art, not verified rigged models. Koko uses the purple gear kart based on the fifth vehicle in the sheet; that association requires owner confirmation. Petra/6th kart still pending approved individual model.
- Camera follows curves; world terrain profiles differ and repeat periodically on lap 2. This is a forward-running arcade representation of repeated track geometry, not a closed-loop racing mesh. Real item pickups, finish position, fuel, brake, steering and ten comic items remain.
- Drift while steering, release after charging for boost. Brake by holding the same control without steering. Keyboard arrows/A/D and Down/S/Shift, Space item, P parcel. Touch arrows or drag across the course. Slipstream from actual relative racer positioning.
- Optional gates, real jumps, alternate **Sky Lanes** that physically diverge into outer lanes, apply a speed advantage and rejoin, and different world hazards with advance lane warnings and forgiving Junior mode. Rival tactics, reactions, bounded particles, procedural sound (opt-in only). Seeded layout changes between races. Biko's contextual help is authored text, not generative AI or character voice.
- Grand Prix, Badge Chase, Hot Potato, four manual ability profiles, three optional skill challenges, race results and medals. Earned cosmetic boost-trail colors unlock at local star thresholds with no real money, expiry or consumption. Browser collection is anonymous device-local only; it is not the production account/reward ledger.
- Clear mobile garage, world covers, stage selection, sticky race CTA, HUD competitor positions, lane warnings, drift/challenge meters. Styles are English per game brief.
- Default software perspective renderer designed for light startup. Optional device-local Three.js 0.187.0 renderer, bundled from installed project dependency (not the original requested r160); grouped road ribbons, bounded actors, scene props, gates, sky lanes, 3D procedural kart meshes and 2D character billboards, fallback if context unavailable. No heavy AI models or CDN downloads.

## Art and future admin integration
- Original character identity/pose crops from Ahmed's supplied sheets 47396, 47393, 47394, 47395, 47397 (Biko/Bika/Biki/Biso/Koko) and original approved logo. No outside characters.
- Generated original scenery and prop atlases (2026-12-20) cropped into local `world-*.webp` / `prop-*.webp`; generated rear-kart atlas based on supplied vehicle sheet 47366 cropped into `kart-*.webp`. These are new graphical assets proposed for review; the original approved character images are unchanged. Full approved 3D/rig assets, designer signoff and actual mobile visual review remain necessary.
- `assets/art-manifest.json` is the v1 editable roster-image manifest, loaded/validated on startup with safe local filename paths and original-image fallback. `assets/tuning.mjs` centralizes world behavior, racer pace/quip, gate/hazard cadence and unlock thresholds. The Super Admin can later mirror this schema, serve approved versioned images, and publish validated config. No change to actual Admin UI or production permissions yet. No parent auth, shop or server-point integration in this branch; local stars must not be trusted for real rewards. Parent-only commerce, private authenticated multiplayer and server-ledger are separate future integration.

## Verification
- `node qa/test.mjs` 65 baseline checks; `node qa/test-v2.mjs` 37 additional checks. All 102 passed (48 world × mode × profile completions, 10 tool effects, new geometry/gates/hazards/sky routes, drift/slipstream/rank/progression/manifest). `qa/results.txt`.
- `node qa/render-v2.cjs` with @napi-rs/canvas renders actual engine-driven software frames at 390×680, Hot Potato at 320×568 and drift at 430×760. Four environments, gate approach, actual Sky Lane and drift. Results and native-only timings in `qa/render-results.txt`; these are **not browser screenshots or mobile performance measurements**.
- All JS syntax checked, all HTML JS lookup IDs present, local assets checked. Chromium wrapper had no executable, and isolated cloud browser could not connect to local-only preview. Actual Chrome mobile 320–430 layout/touch/WebGL/audio and sustained device performance unverified. No workaround or public deployment. Need device/browser QA before integration.
- Quality is visibly improved but not a finished commercial 3D racer. Actual skeletal animation, rigged vehicles, richer endgame, proper single closed-loop track, Petra, full music/voice assets, accessibility/age usability review, real online rooms, and secure server integration remain open.

## Rebuild optional Three bundle
`esbuild assets/three-renderer.mjs --bundle --format=esm --minify --outfile=assets/three-renderer.bundle.mjs --legal-comments=inline`. MIT license in assets/THREE-LICENSE.txt.

## Visual polish V4 — proportion, track and lighting review
- Shared `assets/track-visual.mjs` provides review proportions: Koko at 48% of
  Biko's body height (same as Castle review), a raised seat position for Koko,
  92% Bika, 88% Biki, 90% Biso. Kart dimensions and physics unchanged. The
  trailing-camera visibility rule avoids large cropped rivals blocking the
  view; standings/AI/physics unchanged.
- Distinct coast/desert/snow/valley palettes, road and shoulder material
  definition, continuous curb edges, world-anchored grain and haze, softer
  transition to existing background art, less repetitive scenery placement.
  Ground shadow follows the actual road under jumps; sprite brake lights
  attach to the car rear, lighting tint affects body/driver before light glow.
- Sky Lane now follows its true entry/exit and authoritative lane positions
  at projected segment endpoints. Both renderers clear the route's rail
  corridor, keep props out of the branch and show an uninterrupted ribbon.
- Optional Three.js renderer uses matching palette, world-space repeatable
  asphalt texture with UVs, buffered road ribbons and bounded instanced rails;
  share driver scale and seating with software renderer. Bundle rebuilt from
  installed Three dependency. No external texture downloads or private model
  uploads. WebGL runtime remains unverified because no browser executable.
- `node --test qa/test-track-visual.mjs` passes four renderer contract tests
  (material palettes, precise sky geometry and rail/prop clearance, texture
  determinism, actual software draw sizes and no state mutation). Existing
  65 baseline + 37 V2 + 8 driving checks still pass. Native render scripts:
  `node qa/render-v2.cjs`, `node qa/render-driving.cjs`, and
  `node qa/render-polish.cjs` (Koko driving coast, desert sunset, snow night,
  valley). These are actual native canvas frames, NOT WebGL or phone captures.
- Current quality is still software 2.5D with optional 3D review geometry and
  existing candidate rigs, not the final commercial graphics. World imagery
  remains the existing painted backdrops with lighting tint (not new night
  environments). True closed-loop geometry, rig/vehicle accuracy, animations,
  sustained mobile performance and final camera/lighting QA remain open.
  No merge, deployment, gameplay rule or production account changes.
- Native render-only 35-frame local sample after distance-based detail trimming:
  median 11.8 ms / p95 17.4 ms (earlier untrimmed sample 15.5 / 31.0 ms).
  Historical V2 local sample was 7.1 / 15.8 ms, so the richer renderer is not
  proven faster overall; these short shared-host measurements are variable,
  exclude input/browser/GPU work, and do not establish mobile FPS.

## V5 — individual seated-driver fit, all five karts
Owner feedback: the 48% standing-height ratio made Koko far too small in
Turbo Clash. Castle's approved standing-character ratio remains untouched.
- All five original rear sprites now use kart-width-derived seated height,
  per-kart cockpit lip/seat coordinates and the same transform as the kart.
  The cockpit lip occludes the lower body, so drivers appear behind the
  spoiler rather than floating or standing on it. No character artwork,
  kart dimensions, hitboxes, physics, gear, economy or progression changes.
- Koko retains a narrower silhouette/crest but is not a miniature. All five
  fits were reviewed at the same camera distance and scenery. Optional
  procedural WebGL sprite/rig scales and parcel height adjusted independently;
  WebGL/mobile runtime still needs device validation.
- Rival-name/parcel anchors clear taller heads; the chase-camera fade
  starts sooner so a close trailing opponent cannot ghost across the lower
  screen. Player remains fully opaque.
- Reproducible native Canvas comparison:
  `NODE_PATH=... node qa/render-roster.cjs`. Five isolated actual game frames
  (same pose/camera) plus labeled comparison. Running `qa/render-polish.cjs`
  verifies active-race frames across day/sunset/night. These are native
  Canvas game-render captures, not live browser/device/WebGL screenshots.
- 65 baseline, 37 V2, 8 driving and 5 visual checks passed; original assets,
  gameplay, branch-only review and no-deploy restriction retained.
