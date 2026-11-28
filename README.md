# Gobble Run — The Great Thanksgiving Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/trimokunn-collab/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/trimokunn-collab/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Thanksgiving is coming and Farmer Jed wants you on the table. **Gobble Run** is a
side-view escape runner: sprint through the farmyard, the barn and the kitchen,
dodge the oven and the carving knife, jump the chairs and rolling pins, wade the
gravy, hide in the haystacks, snatch the corn — and reach the fence at 1,500 m.

## How it plays

- **Move:** ← → or A / D (hold → to sprint, ← to slow down)
- **Jump:** Space / ↑ / W, or click the canvas
- **Slide & hide:** ↓ / S — slide under high knives, and hold ↓ beside a haystack to hide while the farmer searches
- **Pause:** P or Esc · **Mute:** M · **Restart:** R · on-screen buttons work too

The farmer chases from the left: sprinting and corn open the gap, slowing down and
hits close it. Three lives. Hit an oven, a knife, a rolling pin or a chair and you
lose one — lose them all, or let the farmer catch you, and you are dinner. Reach
1,500 m and you are over the fence and free.

## What is inside

- `game/index.html` — the page; `game/style.css` — page chrome
- `game/game.js` — states, physics, spawning, collisions, HUD, screens
- `game/art.js` — every sprite drawn with canvas shapes (turkey, farmer, oven, knife, farmyard, barn, kitchen)
- `game/audio.js` — every sound synthesized live with WebAudio (gobble, jump, corn, fanfare)
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` via the vendored make.fun library
- `vendor/makefun-game.ts` — the kit's library, unchanged

No libraries, no network, no assets: open `game/index.html` from any static server
and play. Serve it locally with `node serve.ts` if you have the kit, or any static
server pointed at `game/`.

## Entry

- Competition: [turkey-run-game-01](https://make.fun/c/turkey-run-game-01)
- Prize: $250 shared by the 20 best entries ($50 / $35 / $25 / $10 / $7)
- Entries close: Sunday 29 November 2026, 09:00 WIB
- Result: Tuesday 15 December 2026

License: MIT (see `LICENSE`).
