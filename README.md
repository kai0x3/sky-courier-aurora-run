# Sky Courier — Aurora Run

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/kai0x3/sky-courier-aurora-run/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/kai0x3/sky-courier-aurora-run/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)

Entry for the make.fun [Best Flight Game](https://make.fun/bounty/best-flight-game-20261220-1200) bounty.

Dusk mail over a lantern-lit archipelago. You fly a little red-and-cream
floatplane on the evening courier run: thread every glowing ring in order to
drop its parcel, watch your fuel, airspeed and the rising crosswind, then set
her down gently on the home strip's runway lights. Three routes —
Lantern Bay, Gullwind Strait, Aurora Shelf — each with more rings, stronger
wind and tighter fuel.

## How to play

- **Arrows / WASD** — bank and pitch
- **Shift / Ctrl** — throttle up / down
- **Drag the mouse** — steer
- **Enter** — take off / next route · **R** — refly

Fly too slowly and she stalls; land too fast or too steep and the floats dig
in. Smooth touchdowns and leftover fuel earn bonus points.

The HUD shows altitude, speed, fuel, a compass strip, an artificial horizon,
parcel progress and throttle — everything a courier needs at dusk.

## Run it

Static files, no build, no network: open `game/index.html` in a desktop
browser, or serve it with Node 22:

```sh
node serve.ts        # http://localhost:8080
```

`main.ts` is the make.fun entrypoint: it copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` via the vendored
`vendor/makefun-game.ts` (copied from the kit unchanged).

## Screenshots

![Title](screenshots/1-title.jpg)
![Threading the courier rings](screenshots/2-rings.jpg)
![Final approach to the home strip](screenshots/3-landing.jpg)
![Delivered](screenshots/4-delivered.jpg)

MIT licensed — see [LICENSE](LICENSE).
