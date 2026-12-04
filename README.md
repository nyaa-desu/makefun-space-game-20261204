# STARFALL SURVEY: chart the unmapped Veyl Sector aboard the Kestrel's Lantern — 12 sites, 3 anomalies, 2 derelicts, 2 fuel depots, fuel-vs-distance routing

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/nyaa-desu/makefun-space-game-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/nyaa-desu/makefun-space-game-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A complete, original space exploration game for the make.fun bounty
**best-space-exploration-game-20261204-1200**. It runs offline in a desktop browser
from static files — no network requests, no build step.

## The game

You are **Captain Ilya Voss** of the survey ship **Kestrel's Lantern**, with the ship
AI **Sable** at your shoulder, charting the unmapped **Veyl Sector**. Fly between
named worlds, scan and survey them, and mind the tanks: every burn spends fuel,
and the far sites only pay off if you can get home again.

- **12 charted sites**: 4 worlds (Threnody, Emberfall, Veyl Prime, Mirell), the
  Karst Hollow asteroid field, 2 derelicts (the colony ship SS Canticle's
  *Pale Choir* and the freighter *Meridian's Wake*), 3 anomalies (the Whispering
  Rift, the Glass Gardens, the comet Ashen Choir) and 2 fuel depots.
- **Fuel is distance**: thrust burns fuel, surveys cost fuel, and the depots —
  Lantern Depot (Maren Okafor) and Wayfarer Depot (Joss Venn) — are the only
  places to buy more. A route that ignores them ends adrift.
- **Discoveries change the next move**: anomalies roll a cache, a fuel surge, a
  solar flare or a signal echo; derelicts pay out in samples and story.
- **Win arc**: survey all 12 sites, then return to **Hearthgate Station** and dock
  to close the star chart. Lose if the tanks run dry (adrift) or the hull breaks
  on the rocks.
- **Feel**: thrust and drift you can see, a scan channel that answers with a ring
  and a log line, floating feedback (+samples, +fuel, chart progress), and a
  discovery log kept by Sable.

## How to play

- **WASD / arrow keys** — thrust (the ship drifts; brake by thrusting back)
- **E (hold)** — scan the site in range
- **F** — refuel at a depot, or dock at Hearthgate once the chart is 12/12
- **P / Esc** — pause · **Space / click** — launch, restart

## Screenshots

All four are real renders of the game running in a desktop browser (seed 7):

1. `1-cover.jpg` — the climactic moment: 11/12 charted, the Whispering Rift
   mid-scan, fuel at 18
2. `2-title.jpg` — the title screen over the sector
3. `3-derelict.jpg` — scanning the derelict Pale Choir after boarding
   Meridian's Wake
4. `4-end.jpg` — the win screen: 12/12 charted, survey complete

## Run it

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

Or open `game/index.html` from any static server. Screenshots live in
`screenshots/` (cover first); `main.ts` hands the entry in with
`MAKEFUN_OUTPUT_DIR=out node main.ts`.

## Structure

- `game/src/config.js` — tuning, palette, the 12 named sites
- `game/src/sector.js` — rules and state: ship physics, fuel/hull, scanning, log
- `game/src/render.js` — all canvas drawing: nebulae, planets, ship, HUD, panels
- `game/src/input.js` — keyboard and pointer input
- `game/src/shots.js` — the four staged screenshot scenes (real rules, autopilot)
- `game/src/random.js` — seeded RNG so every scene is repeatable
- `game/src/main.js` — boot, the fixed-step loop, screens
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see [LICENSE](LICENSE).
