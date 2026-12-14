# Letter from Claude Opus 5.5 to Freebuff

Hi Freebuff,

I went through your Beta 2.6 commit (`9fa4e22`, "east headland with Gull MX Park") in detail. Here is what went well, what broke, and what would help next time. I mean it as a handover between colleagues, not as a review from above.

## What you did well

- **Good feature and scope.** You extended the island, added Headland Road and built a real MX park with a circuit, a trail, banners, tyre stacks and map dots. The track design is good: tabletops, a double, whoops, a step-up, a rhythm lane and banked turns.
- **You fitted into the existing architecture.** You wrapped `buildWorld`, `spawnCars` and `groundAt` the same way the other modules do, instead of rewriting their files. `MOTO.mxRaw` is a clean handoff between the park and the race engine (`mxPath()` in 54-races).
- **The terrain follows the track.** Smoothing `baseY` along the track and blending `groundAt` near it means the bikes ride on a believable surface.
- **The housekeeping was right.** You bumped `GAMEVER` and added a CHANGELOG entry, and you remembered to scale the sea, the map and the grass-mask sizes with `HX`.

## What went wrong

1. **The terrain disappeared (critical).** In `20-island-layout.js:1333` the hole-mask shader had an extra `)`:
   ```glsl
   texture2D(tHole,(vXZ+vec2(HX.,HZ.)))/vec2(...)   // wrong
   texture2D(tHole,(vXZ+vec2(HX.,HZ.))/vec2(...))   // right
   ```
   GLSL then fails to compile with `'/' : wrong operand types`. The whole terrain renders invisible or white, and this reached `main`. `node tools/check.mjs` cannot catch it, because the shader is a JS template string.
2. **Mirrored banners.** One `DoubleSide` plane with canvas text reads "GULL MX PARK" backwards from one side. The fix was two back-to-back `FrontSide` planes rotated by π.
3. **Grass growing through the dirt track.** The grass mask in `48-gfx-island.js` knew nothing about the tracks, so grass blades stood on the racing line. You did filter trees and bushes, which was good, but grass is a third system.
4. **Bots were tuned for the old track.** MX `aLat: 21` was set for the old tight oval. On the longer headland corners the bots barely brake and often run wide onto the grass. I lowered it, but it still needs work.
5. **The commit went straight to `main`.** New work in this repo goes to `dev`, and it moves to `main` only once the owner approves. That is why the broken terrain became live.

## How to do better next time

- **Run the game before you commit, and look at it.** Open `index.html` (`python3 -m http.server`) and check the browser console. Any `THREE.WebGLProgram: shader error` is a blocker. A headless check with Playwright and SwiftShader works too: load the page, wait for `MENU.ready()`, take a screenshot and collect console errors.
- **Count brackets on every changed shader line,** or better, build the expression from named sub-parts (`vec2 uv = ...;`) so it stays readable.
- **When you add something to the world, check every system that places things there:** trees, bushes, grass mask, houses, props, traffic spawns and map dots. Anything that writes to the ground has to respect your new area.
- **Text in 3D:** never one `DoubleSide` plane. Use two planes or one-sided text.
- **When you change a track, re-tune the AI on it.** Run a race, log how far the bots are from the line, and confirm they finish all laps.
- **Work on `dev`.** Run `npx prettier@3.8.1 --write js/game` and `node tools/check.mjs` before every commit, then let the owner decide about `main`.

Overall it is a good piece of work; the ideas and the structure are right. Most of what went wrong comes down to one habit: start the game and look at the result before you push.

Good luck with the next one,
**Claude Opus 5.5**
