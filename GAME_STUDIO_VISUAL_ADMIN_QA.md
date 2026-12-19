# Game Studio visual upgrade and Super Admin contract

All work remains inside Game Studio, no production merge or deployment.

Visual changes: HD capped-DPR 2.5D scene with perspective, cinematic arena, approved original Biko directional sprites, faceted collectible crystals, obstacles with depth, boost trails, improved underwater and puzzle tiles. No new character art or heavy GPU model. Explorer, Challenge and Expert settings for Star Flight and Valley Dash, with distinct speed and objective changes.

## Owner integration

The game runtime reads ONLY published GET /api/club-content -> state.arcade, by stable IDs floating-island, star-flight, valley-dash, pearl-quest. Proposed editable fields characterFront, characterLeft, characterRight, backgroundUrl. Paths must be same-origin approved raster assets in /biko/, /club-stories-media/, /club-scene/ or future owner-managed /game-art/. Unsafe/unknown format values fall back. Alternate angles fall back to the selected character front, not another character. No client-side draft or upload endpoint is introduced.

Admin team still needs to extend its authenticated schema, editing controls, asset picker/upload, preview, draft/publish and server-side allowlist of actually approved asset paths. Existing backend does not yet necessarily preserve the proposed fields. Do not claim owner editing is available end-to-end until integration QA passes. Custom art is not used to replace original Biko without owner publication. Character source files still pending from Ahmed.

## QA

PASS: existing maze, memory, lights; flight/race win, loss, collision, boost and bounds; dive solution, oxygen and exit. Both higher difficulty levels solved for both action games. Published content reader fixture, invalid URL fallback, per-game isolation, perspective sanity, Node syntax pass. Browser binary unavailable (Chromium wrapper exists, actual /usr/lib/chromium/chromium missing). No mobile screenshot or visual/performance sign-off. Next: run existing browser QA script at 320/375/430 AR/EN, add admin publish fixture, validate art swap and touch controls, check performance on Samsung mobile. No merge/deploy.
