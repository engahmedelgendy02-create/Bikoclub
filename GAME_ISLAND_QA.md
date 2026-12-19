# Issue #3 — Game Island QA

Cinematic mobile catalog, original approved artwork and logo, featured first visible game in owner-defined order, actual game cards, play links, search and Speed/Puzzles/Coloring filters. Original game engines, admin, room, cinema, home and navigation unchanged. Existing artwork is used as covers, not claimed as game screenshots.

## Actual browser test
Six Chrome iframe viewport cases: 320×568, 375×667 and 430×932 in AR/EN. All six pass: seven real cards, covers loaded, targets at least 44px, correct filters and no horizontal overflow (desktop scrollbar reduces client width by 15px). Three game paths clicked: Arabic Maze movement counter 0→1; Arabic Coloring classic palette changed fill from ivory to red; English Memory first of twelve cards flipped open. Coloring filter returned Biko's Studio only; English search for star flight returned Star Flight only. No full game/score regression or live owner-console mutation was performed; existing owner catalog visibility and ordering logic retained.

Reproduce by temporarily copying qa/game-island-qa.html to public/arcade-qa.html and opening it in local Chrome. Raw results in qa/game-island-results.json. Screenshots BIKO-game-island-{320,375,430}-{ar,en}.jpg shared with the owner separately. No physical handset test, merge or deployment.
