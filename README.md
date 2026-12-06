# voidlight-01

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/andikusumah78/voidlight-01/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/andikusumah78/voidlight-01/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**VOIDLIGHT — Chart the Dark Sector.** A 2D space exploration game: fly the survey ship *Kestrel* across a 2400×1800 sector, chart all eight worlds (five planets, two derelict stations, one violet anomaly), scoop salvage from the asteroid belt, and mind the fuel tank — thrust burns it, stations refill it, and running dry leaves you adrift.

## How it plays

- **WASD / arrows** — thrust (the ship keeps its drift, so flying is about planning a burn)
- **Mouse click** — set a course; the ship steers itself there
- **SPACE** — scan pulse: reveals uncharted worlds inside the ring
- **E (hold)** — dock at a station to refuel, or salvage a derelict wreck
- **P** — pause · **R** — refuel and fly again after going adrift
- **Win** — chart all 8 worlds · **Lose** — fuel hits 0

Fuel, salvage, credits and worlds charted are always on the HUD; every discovery lands in the survey log with a mission-clock timestamp.

## Run it

```sh
node serve.ts        # then open http://localhost:8080/
```

Or open `game/index.html` directly in a desktop browser (no network needed — every file is local). Screenshot states: `?shot=start|play|scan|end&seed=7`.

## Build the hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, stdlib only) copies `game/` and `screenshots/` to the output dir and writes `dossier.json` with the vendored make.fun library. Run it twice — both runs must write identical bytes.

## Layout

- `game/src/config.js` — tuning, world names and rewards
- `game/src/world.js` — seeded sector: 8 worlds, asteroid belt, starfield
- `game/src/ship.js` — thrust, drag and fuel
- `game/src/input.js` — keyboard + mouse into a thrust vector
- `game/src/render.js` — all canvas drawing (planets, ship, scan, minimap, overlays)
- `game/src/shots.js` — fixed screenshot states
- `game/src/main.js` — game loop, charting, docking, HUD
- `game/src/log.js`, `game/src/audio.js` — survey log, synthesized blips
- `vendor/makefun-game.ts` — the make.fun dossier library (unchanged)
