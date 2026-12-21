# LOW WATT — 14 rooms, 4 breakers, 3 pursuit phases, a hand-crank lamp that calls the Archivist

[![make.fun · best-horror-game-20261220-1600](https://make.fun/badge/best-horror-game-20261220-1600.svg)](https://make.fun/bounty/best-horror-game-20261220-1600)
[![rank](https://make.fun/badge/best-horror-game-20261220-1600/1906582963-ops/low-watt/rank.svg)](https://make.fun/bounty/best-horror-game-20261220-1600/leaderboard)
[![reward](https://make.fun/badge/best-horror-game-20261220-1600/1906582963-ops/low-watt/reward.svg)](https://make.fun/bounty/best-horror-game-20261220-1600)

The pump station went silent in 1978. Somewhere in the stacks a clerk is still taking attendance.

Wind the lamp, slip away from the sound, restore four breakers in any order and ride the freight lift out of Annex B-4.

## Run locally

Serve `game/` over HTTP, e.g. `python -m http.server 8080 --directory game --bind 127.0.0.1`. Open http://127.0.0.1:8080/ in desktop Chrome with WebGL 2.

## Field notes

Use WASD and the mouse. Shift crouches. Drag to look or use the arrows if the browser declines pointer lock. Tap E or Space at a panel. Hold Tab to check the floor plan. Esc pauses and M mutes.

F or left click toggles the beam. Hold R or the right button to wind. The lamp drains fastest at full power. Beam contact makes the Archivist recoil at first. Once two circuits are live it listens for patterns in your winding. After the fourth, keep enough charge to stop its rush. Break sight around corners and behind cabinets.

## Verify an escape

From the repository root, run `node tools/verify.mjs` with Node 22.18+ and no packages. The script tests the locked lift, two different breaker orders and a fatal encounter. Each run starts with the regular player spawn. Steering, walking, winding and interaction inputs drive the same 60 Hz simulation used during play. The verifier checks movement, breaker locations, phase changes, remaining health and the lift interaction. It exits with an error on failure. The numbers after @ in the log are simulation ticks.

For an independent browser run, use desktop Google Chrome and Playwright Core 1.66.0. If needed, install the test dependency outside the repository and point Node at it.

```sh
npm install --prefix ../low-watt-qa playwright-core@1.66.0
NODE_PATH=../low-watt-qa/node_modules node tools/verify.mjs --browser
```

In PowerShell, set `$env:NODE_PATH = (Resolve-Path ../low-watt-qa/node_modules).Path` and run `node tools/verify.mjs --browser`. Playwright serves the local files in memory. It starts on the ordinary title screen, steers by the Tab map, presses the prompted controls, reads the ending and retries. It never loads a capture URL. [See the verification log](tools/verification.txt).

## Four views of the annex

In v3 the beam catches more dust near the lens, and less of the Archivist shows past the door jamb. The field of view opens up between the pumps. Winding makes charge and noise easier to read. When the lamp falls, the emergency wash lights the boiler tanks and the wet floor in red. The routes, enemy behaviour and ending conditions are unchanged.

| Capture | Where | What happens |
| --- | --- | --- |
| [01](screenshots/01-cover.jpg) | Amber records stacks | The Archivist peers into the beam. |
| [02](screenshots/02-crank-dilemma.jpg) | Green pump gallery | Winding at 16% charge gives away your position. |
| [03](screenshots/03-escape-ascent-complete.jpg) | Steel blue freight lift | The gate closes after the fourth breaker. |
| [04](screenshots/04-death-filament-lost.jpg) | Vermilion boiler cellar | The lamp falls after the last hit. |

Open `?shot=1` or `?shot=2` for a frozen gameplay checkpoint. The two ending views, `?shot=3` and `?shot=4`, run the simulation from a fresh start before rendering the final frame. Their statistics come from those runs. The separate Chrome driver takes its own route, so its time can differ. Remove the query to play.

The offline renderer uses [Three.js r180](https://github.com/mrdoob/three.js/tree/r180) under [MIT](game/vendor/three.LICENSE.txt). The hand-in utility uses the unmodified make.fun game kit library in `vendor/`.

Built for [make.fun](https://make.fun/bounty/best-horror-game-20261220-1600).
