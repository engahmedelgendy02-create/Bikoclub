# Game Studio — Issue #8 review handoff (19 Dec 2026)

## Implemented
Standalone `/game-studio/index.html` (AR, or `?lang=en`). Only approved existing Biko artwork, logo and scenery. Three playable puzzles: navigate a 5×5 island, collect three crystals, reach exit (24-move shortest path); memorize four symbols and repeat, with unlimited review/retry; solve a nine-lantern toggle puzzle. Four touch-compatible movement controls and arrow keys, standard keyboard-operable buttons. Three local cosmetic rewards (Compass, Moonlight, Golden Wing), final golden aura, reset/replay. No account, tracking, payments, nudges to children, or persistent achievement claim. The grown-ups disclosure opens the real club-shop link; the shop's existing adult interstitial is not identity verification. Stable relative URLs, no paid assets. No change to Home, Arcade, Shop, owner API or character rig.

## Actual results
- Node `node public/game-studio/engine.test.mjs`: PASS (maze solvable, blocked edges, three distinct crystal pickups, win only at gate; wrong sequence reset and correct sequence; all lights solved).
- `node --check public/game-studio/game.mjs`: PASS.
- `git diff --check`: PASS on local source.
- Browser automation could not run in this environment: Chromium executable missing; cloud Chrome refused connection to local preview; therefore **no successful browser viewport run or screenshots claimed**. Actual mobile rendering and touch/keyboard integration are NOT certified. Run QA fixture and capture real screenshots before release.

## Reproduce
From an isolated worktree, temporarily copy `qa/game-studio/qa.html` to `public/game-studio/qa.html`, serve `public/` locally, open `/game-studio/qa.html`. Fixture tests 320/375/430 AR/EN, keyboard event, blocked movement, full puzzles, wrong sequence, rewards/replay, shop link. It reports structured browser results (DOM button clicks; physical touch still separate). Also run `node qa/game-studio/browser-test.cjs` with Playwright/Chromium installed and server running; set CHROME and BIKO_TEST_URL as needed. Remove temporary QA copy before deployment. Test in actual Samsung Chrome/iPhone Safari before release. No merge/deploy.

## Coordination / combined QA
Independent branch from aa6614d; no overlapping game-studio paths with Home, Arcade, Cinema, PWA, owner or Shop. The owner layout API presently only covers four core Home gates and optional Quest; cannot edit game assets yet. Do not imply CMS supports that. Proposed integration after Codex/Dot approval: stable game ID `floating-island`, allowlisted route `/game-studio/index.html`, approved cover from `/club-scene/gate-quest.webp`, Biko sprite `/biko/front.webp`, bilingual title, visibility, order, category and completion event contract. Server-owned draft/publish and cover registry; no arbitrary URLs or code; do not wire client completion to public leaderboard until server validation and consent. Link from Arcade only after integration test; preserve #7. Store placement via # Dot existing parent interstitial, no invented products. No changes to the Super Admin schema here.

Home adapter review: current Home strong labels are action verbs and sublabels are destination names. To retain clarity, propose defaults (AR/EN) قابل بيكو / Meet Biko, شاهد / Watch, العب / Play, اقرأ / Read, and مسار المغامرة / Adventure Trail; keep Quest in its separate existing position below core grid. The adapter edits strong and cover only and requires core route/parent match; agreed label defaults must be updated by Codex before enabling. Shop and admin both modify public/club-media/club-content-ui.js; reconcile by file owner before creating combined QA candidate. Engagement is an isolated fixture, not a deployed service. Combined acceptance: homepage routes, multilingual state, game finish & retry, published vs private draft, owner restore, anonymous 401/non-owner 403, parent interstitial, media/navigation/PWA routes. No production migration or merge.

## Future concepts (not implemented or offered to users)
- Adventure Worlds: cards and map fed by approved catalog, six or more themed worlds only as content is approved; no imaginary episodes.
- Interactive Story: one existing approved story with two author-selected branching choices; each ending links to actual content.
- Hall of Heroes: private read-only display of verified engagement achievements, no duplicate scoring.
- Avatar Studio: choose existing characters with approved accessories only; preview, reset, no child pictures.
- Magic Portal: optional four-view pyramid reflection of approved media, not hologram hardware; retain room implementation.
