# LOW WATT — first-person 3D horror: 14 rooms, 21 doorways, 4 breakers, 3 pursuit phases, 9 incident pages, a hand-crank lamp that calls the Archivist

[![make.fun · best-horror-game-20261220-1600](https://make.fun/badge/best-horror-game-20261220-1600.svg)](https://make.fun/bounty/best-horror-game-20261220-1600)
[![rank](https://make.fun/badge/best-horror-game-20261220-1600/1906582963-ops/low-watt/rank.svg)](https://make.fun/bounty/best-horror-game-20261220-1600/leaderboard)
[![reward](https://make.fun/badge/best-horror-game-20261220-1600/1906582963-ops/low-watt/reward.svg)](https://make.fun/bounty/best-horror-game-20261220-1600)

The pump station went silent in 1978. Somewhere in the stacks a clerk is still taking attendance.

Wind the lamp, slip away from the sound, restore four breakers in any order and ride the freight lift out of Annex B-4.

![The Archivist at the threshold of the records stacks](screenshots/01-cover.jpg)

| Phase II · Listening | Ascent complete | Phase III · Blackout hunt |
| --- | --- | --- |
| ![Winding the lamp at 16%](screenshots/02-crank-dilemma.jpg) | ![Escaping with nine pages](screenshots/03-escape-ascent-complete.jpg) | ![The Archivist reaches around a boiler under red emergency lights](screenshots/04-blackout-hunt.jpg) |

## Run locally

Serve `game/` over HTTP, e.g. `python -m http.server 8080 --directory game --bind 127.0.0.1`. Open http://127.0.0.1:8080/ in desktop Chrome with WebGL 2.

## Field notes

Use WASD and the mouse. Shift crouches. Drag to look or use the arrows if the browser declines pointer lock. Tap E or Space at a panel. Hold Tab to check the floor plan. Esc pauses and M mutes.

F or left click toggles the beam. Hold R or the right button to wind. The lamp drains fastest at full power. Beam contact makes the Archivist recoil at first. Once two circuits are live it listens for patterns in your winding. After the fourth, keep enough charge to stop its rush. Break sight around corners and behind cabinets.

## Incident pages

Six men signed in. Why did the clerk issue seven lamps?

Look for numbered sheets beside doorways and switches. The Tab map marks uncollected pages in cyan. Move within 1.8 metres on the same side of the wall to take one automatically. The sheet disappears and the incident appears above the charge meter. Choose **Pages** on pause or after either ending to read your file and see which rooms you missed.

The nine pages are optional. Collect them all and escape to uncover the last line of the report. Each retry starts with an empty file. The HUD tracks pages alongside breakers, shows the current objective and tells you when the Archivist heard the crank. Red emergency lights stay on between the boilers after the grid fails.

## Verify an escape

From the repository root, run `node tools/verify.mjs` with Node 22.18+ and no packages. The script tests the locked lift, two different breaker orders, a 14-room escape with all nine pages and a fatal encounter. Each run starts with the regular player spawn. Steering, walking, winding and interaction inputs drive the same 60 Hz simulation used during play. The verifier checks movement, pickup range and sightlines, duplicate pages, breaker locations, phase changes, remaining health and the lift interaction. It exits with an error on failure. In the log P means page, B means breaker and the number after @ is the simulation tick.

For an independent browser run, use desktop Google Chrome and Playwright Core 1.66.0. If needed, install the test dependency outside the repository and point Node at it.

```sh
npm install --prefix ../low-watt-qa playwright-core@1.66.0
NODE_PATH=../low-watt-qa/node_modules node tools/verify.mjs --browser
```

In PowerShell, set `$env:NODE_PATH = (Resolve-Path ../low-watt-qa/node_modules).Path` and run `node tools/verify.mjs --browser`. Playwright serves the local files in memory. It starts on the ordinary title screen, collects the first page, checks the journal, gets caught and retries. It then steers by the Tab map, restores power, escapes and verifies that retry clears the file. It never loads a capture URL. [See the verification log](tools/verification.txt).

## Reproduce the frames

Append the query to the local URL. Remove it to play. The final gallery uses shots 1, 2, 3 and 5 in that order. Shot 4 remains available as an alternate ending. Shots 3 and 4 replay inputs from a fresh start before the camera settles. The report shows the statistics from that run. The separate Chrome driver takes its own route. Shots 1, 2 and 5 use fixed gameplay checkpoints with the live renderer and HUD.

| Query | Location | Capture |
| --- | --- | --- |
| `?shot=1` | Amber records stacks | [The Archivist peers into the beam](screenshots/01-cover.jpg) |
| `?shot=2` | Green pump gallery | [Winding at 16% gives away your position](screenshots/02-crank-dilemma.jpg) |
| `?shot=3` | Steel blue freight lift | [Ascent complete · 9/9 pages](screenshots/03-escape-ascent-complete.jpg) |
| `?shot=5` | Vermilion boiler aisle | [Blackout hunt · 7/9 pages](screenshots/04-blackout-hunt.jpg) |
| `?shot=4` | Boiler cellar floor | [Filament lost · alternate ending · 3/9 pages](candidates/04-death-filament-lost.jpg) |

With the same Chrome setup, run `node tools/capture.mjs ../low-watt-frames` to render each frame twice in fresh browser contexts and save the matching JPEGs. Run `node tools/capture.mjs` without an output path to compare them byte for byte with the repository on the original machine. Fonts, Chrome and GPU differences can change the bytes elsewhere. Only the four views in `screenshots/` are included by `main.ts`.

The offline renderer uses [Three.js r180](https://github.com/mrdoob/three.js/tree/r180) under [MIT](game/vendor/three.LICENSE.txt). The hand-in utility uses the unmodified make.fun game kit library in `vendor/`.

Built for [make.fun](https://make.fun/bounty/best-horror-game-20261220-1600).
