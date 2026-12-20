# BIKO game progression and store — local integration review

Open `review/shared-game-store/index.html` via a same-origin static server
(`python -m http.server 8080` from the repository root, then
`http://localhost:8080/review/shared-game-store/`). The adjacent Turbo Clash
and Castle Keys game pages use the same store, local balance and catalog.
No new assets, backend credentials, payment, deployment, external orders,
or parent/child accounts. This is **not** a production economy.

## Progression rules

| Game | Stage | Unlock: preceding stage + game mastery |
|---|---|---|
| Turbo | Coral Coast | free |
| Turbo | Sunstone Canyon | 1 star |
| Turbo | Frostpeak Circuit | 3 stars |
| Turbo | Moonlight Valley | 5 stars |
| Castle | Waterfall bridge | free |
| Castle | Biso passage | 1 star |
| Castle | Castle courtyard | 3 stars |

Three-star ratings are retained as the best per level (not cumulative
replays); achievements cannot be bought or spent. Turbo Grand Prix rewards a
full finish, Gold 3/Silver 2/Bronze 1 (two completed missions also award 2).
Other modes require successful objectives. Castle requires a won stage with
two keys; third key or full health adds one star, shortcut/tricked chase adds
another. The final rescue puzzle must also finish. Replaying previously
completed stages is allowed, including improvement of lower ratings.
Each eligible stage completion earns 2 coins plus 4 per newly earned star.
Run receipts reject duplicate callbacks in the local prototype; historical
race-pickup points and existing paint unlocks are retained separately. The
thresholds and prices are initial playtest proposals, not monetization decisions.

## Store and interaction

Eleven sample SKUs across both games, one shared earned coin balance and
separate explicitly simulated parent gift credits (max 100), inventory,
owned permanent upgrades and cosmetic equipment. Game stars gate catalog
availability; no item is required to complete any stage. Replays remain free.
Coin purchases affect existing engine variables (fuel +30, shield, turbo,
heart, chase charge); optional permanent starting shield or chase charge.
The gift-credit-only items are cosmetic: Turbo visual boost trails and
Castle HUD badges. The only gift top-up is a labeled non-money test control
on the standalone review hub. No purchase request in active play uses gift
credits; Biko's optional small active-game card uses earned coins/stock only,
contains free guidance first and is dismissible without pausing. Automatic
context tip once per attempt at low fuel or low health, plus on-demand help.
The game-level shop opens from the non-active menu. No countdown, ads,
chance-based sales, real payment, physical products in the child's game,
or paid gates. Arabic and English shop UI; original Turbo interface is English.

## Planned site integration and security gate

Stable catalog keys from `economy.mjs`, `turbo` and `castle` game IDs,
same-origin adult handoff to `/club-shop.html?lang=ar|en` (Dot branch
`work/dot-shop-handoff`, base reviewed at 5d8ec28); not a production
storefront checkout. The central game catalog is separate from physical
product fulfillment and should be linked from published Game Island and
adult main store after approval. Main store manages story/episode placements;
partner SKU/fulfillment/delivery/returns/payment must stay server-side.
No request goes to a supplier or payment processor from this prototype.

For production, replace localStorage with an authenticated server-owned per-child
ledger, parent relationship, allowed preloaded gift balance/cap, spending
permissions, idempotency keys, server-verified game results and atomic debit /
entitlement grant. Validate product prices and eligibility on backend only;
localStorage and receipt history are deliberately non-authoritative, subject
to client tampering and multi-tab races. No real currency may be credited
from this preview. No formal supplier or payment binding.

## Verification

`node --test review/shared-game-store/test.mjs` covers progression, gates,
receipts, shared balance, inventory, cosmetic equip, invalid inputs, result
ratings and actual game engine effects. Test fixture is local only.
Both existing games' engine and rendering-contract regression tests retained.
No actual browser/mobile/WebGL verification: existing environment lacks
a working browser executable. Verify at 320–430 px, including touch,
modal focus, RTL and active helper placement, before launch.
