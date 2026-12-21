# LOW WATT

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

The four capture checkpoints at `?shot=1` through `?shot=4` freeze the in-game renderer. Remove the query to play.

The offline renderer uses [Three.js r180](https://github.com/mrdoob/three.js/tree/r180) under [MIT](game/vendor/three.LICENSE.txt). The hand-in utility uses the unmodified make.fun game kit library in `vendor/`.

Built for [make.fun](https://make.fun/bounty/best-horror-game-20261220-1600).
