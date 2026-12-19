# BIKO room CPU clarity, review only

Base: owner-described review commit c326d6f, with exact local source equivalent 58b61cc. The patch applies to 58b61cc and changes only public/club-media/biko-cpu-renderer.mjs. No site publication, outside service, new model, changes to textures, layout or voice. 75% default and touch handling unchanged.

## Observations and scope
The input renderer already uses bilinear texture sampling and its capped room buffer starts at 560px, with 480/400px after sustained slow frames. Candidate retains these tiers, adds one guarded 700px max tier to a non-compact room at DPR >=2 after 22 counter increments on <=12ms paints, and abandons the boost after 3 slow >23ms frames (no boost reattempt in that engine instance). Portal/compact behavior unchanged. The patch also adds bounded, depth-aware repair only for one/two pixel holes fully bracketed along both axes. Thin exterior silhouettes are not filled.

## Actual private Chromium browser, source route at 375 CSS pixels
The test fixture used original club-biko.html (including original scripts, default and 3D controls), patched renderer, local assets only, and a 375px iframe. Script-set renderer DPR=2; Chrome's actual compositor DPR was 1. Desktop Chrome, not a phone.
- Regular timing: canvas loaded and painted at 560x294 for 23 initial frames, then at 700x367 (211 rendered frames recorded at observation). After a Wave click the stage remained live, and zoom remained 75%.
- Forced slow timing: temporary fixture added 27ms of CPU work to CPU canvas uploads. Actual buffer sequence was 560x294 for 6 frames, 480x252 for 6 frames, then 400x210 and at least 49 frames after Right turn. Browser frame visibly showed angled Biko while 75% remained. No detached canvas, new poster, or page failure.
- Fixture instrumentation is not part of patch. No handset, Android compositor, thermals/battery, FPS target or live-site test.

## Node real raster diagnostics
Real renderer geometry, not placeholders. p50 / p95 milliseconds, excludes browser composition and GPU costs. Orbit and five gesture angles included.
| CSS viewport / requested raster DPR | Baseline | 560 safe candidate | High candidate |
|---|---:|---:|---:|
| 320 / 2 | 6.40 / 8.37 | 5.86 / 7.67 | 7.37 / 8.48 |
| 320 / 3 | 6.01 / 6.78 | 5.95 / 7.11 | 10.85 / 15.84 |
| 375 / 2 | 5.53 / 7.42 | 4.92 / 6.68 | 7.63 / 9.22 |
| 375 / 3 | 5.24 / 8.55 | 5.06 / 7.37 | 8.71 / 13.76 |

The high-tier eye/mask crop RGB mean absolute error versus same-rig oversampled reference was 3.53→2.42 and 3.95→2.67 at 375 (31–32% lower); 320/DPR2 2.82→2.60 and DPR3 3.13→3.17. These are image sampling measurements, not a claim that perceived clarity always improves. View eye-mask-crops.png for same pose.

## Residual eye/mask dots: geometry, not just pixels
At the same 700px and pose, comparing the existing 12k geometry with both its runtime texture and the original 1024 texture looked effectively the same at the eye rims. The untouched original 50,000-triangle geometry more clearly preserved the original eyes and mask with that same original texture. This isolates the most noticeable residual dots to how the original face was decimated, not resolution or voice. Putting the entire original mesh into Android's CPU route is NOT recommended: Node median/p95 were 14.62/53.67ms for 50k vs 6.71/10.48ms for the current LOD in this separate single-pose diagnostic. Follow-on should be a separately validated face-preserving LOD of the same original mesh. No asset changed. See source-asset-diagnostic.png.

Validated patch apply, JS syntax, deterministic fast/slow/no second boost rules, and original assets unchanged in the clone.
