# Changelog

All notable changes to Streetweight. New work happens on the `dev` branch and lands on `main` when it is
finished and tested.

## Unreleased (dev)

- Vista Real missions 2 to 4 (House Always Wins, Harbour Run, Slack Tide): fetch the ledger from the casino vault, run it to the yacht, and choose its fate at the warehouse (Czech translated).

- Vista Real at night: glow halos on lamps and neon signs (one draw call) and a small pool of real lights that follows the player (4 on high and up, 2 on balanced, none on performance and below).
- Vista Real (work in progress): the mainland city across the west bridge becomes a place to walk and drive on in Free mode (the story mode after the ending). Found the real cause of the Bridge Sprint failure: an invisible world edge pushed cars back 38 m off the main island; fixed. Island ground, building colliders, a building kit and the first mission "Open Road".

- Vista Real marina and harbour: quay with piers, 12 boats and 2 yachts, restaurant, harbour office, boat house, fuel station, container yard with quay cranes and a cargo ship, and a walk-in warehouse; the road from the hub gets kerbs, a centre line and lamps.
- Vista Real waterfront: bridge landing plaza with a fountain, toll plaza and a neon VISTA REAL gateway, the main road to the hub with kerbs, lamps and palm planters, marquees and red carpets on the casino strip, and Casino Royale Vista, a casino you can walk into (gaming floor, bar, vault).
- Czech language (Settings > Language, or the main menu): about 1,200 translated texts across menus, races, HUD, mod shop, achievements and the whole story. Phone: Trophies button and Achievements and Photo mode in the pause menu.

- Czech language (Čeština): a runtime translation layer (`78-lang.js`) with a language switch in Settings (new Language tab) and on the main menu. Default follows the browser; it is saved in `sw-lang` and applies at once. Menus, settings, races, HUD, subtitles, mod shop, achievements and the story are translated; text drawn on a canvas (shop shelves, signs) stays English.
- Phones: a Trophies button (Achievements) beside Map and Pause, and Achievements and Photo mode in the pause menu.

- Bridge Sprint (still off): the whole closure across the deck is now cleared for the sprint, and the corner from the Coast Road onto the bridge has a floor and an outer rail, so a car no longer drops into the sea there. A real test drive still sinks through the deck about 60 m onto the bridge; the sprint stays hidden until that is found.

- Integrated graphics (Intel UHD/Iris, AMD APUs) start on the Performance preset with shadows and effects off. If a shader fails or the GPU drops the context, the game saves the lightest settings and reloads once instead of a black screen.
- Studio board: Updates table (budget vs cost of each update), costs also in Kč, every chat's ledger.

- **Stunt Run (Free mode, on a bike):** 2 minutes of scored jumps with a x1 to x8 combo; top 5 scores saved, money and
  XP reward. Start it from the Achievements screen. `js/game/76-stunts.js`, `window.STUNTRUN`. Two new achievements.
- **Races start on the island:** in Free mode two start points (gold beams, R on the map) stand by the Coast Road
  start line and at the motocross park. Walk or drive in, press F, pick an event and a vehicle, and the race runs
  right there. "Back to the city" after the finish puts you next to the vehicle you came in, and the prize
  ($120 to $2100 by place and event) goes into your wallet.
- **Player level:** one level and XP bar for the whole game, shown under the money. XP comes from races in any mode
  (more for a better place, a win or a record) and from money earned in Free, Story and Online.
- **Heat Run (Free mode):** start a 3, 4 or 5 star police chase from the Achievements screen and survive as long as
  you can; milestones pay money and XP, best times are saved. `js/game/75-heat-run.js`, `window.HEATRUN`. Two new
  achievements. Achievement toasts moved below the money and level badge.
- **Achievements and daily challenges:** 23 achievements and 3 daily challenges (new every local midnight) with
  money and XP rewards, a corner toast, and a screen on the main menu or the J key. Graphics switch moved to
  Shift+J. New file `js/game/71-achievements.js` and a shared event bus, `window.SWEV`.
- Gamepad support (standard mapping): sticks, triggers, buttons, d-pad weapon slots, menu navigation, a connected toast and stick sensitivity / invert Y in Settings.
- Installable PWA: web manifest, icons and an offline service worker (add ?nosw to skip it).

- **Photo mode:** P (or the Photo button on a phone) pauses the game, hides the HUD and opens a free camera within
  40 m of the player, with field of view, brightness and filter controls. Space or the shutter saves a PNG.
- **Beta bug fixes (UI and phones):** the bike speedometer sits at the top on phones, clear of the touch buttons;
  touch button labels wrap or shrink and the buttons keep a wider gap; "Main menu" and "Modes" after a solo race go
  back to the menu without reloading the page; the open map hides the HUD hints that overlapped its Close hint;
  old centre texts no longer show behind the weapon wheel; story subtitles have a darker backing and shadow; the
  BUSTED slab can no longer stay on screen if an arrest is cut short.
- **Touch settings:** on phones, Settings has a Touch tab: button size (S, M, L), opacity, left-handed layout and
  camera sensitivity. They are saved in the browser and apply at once.
- New race mode (77-tracks.js): Hill Circuit (3 laps with rivals, up Lookout Drive). A Bridge Sprint time trial is built but held back until it is proven on a real drive.

- **Mod shop and garages in the open world:** Island Customs on the Coast Road repaints vehicles (16 colours,
  gloss, metallic, matte or chrome), fits engine, brakes, tyres and armour upgrades in three stages each, and
  repairs damaged cars. Two garages (by the harbour and on the headland) keep up to six vehicles with their paint
  and upgrades, saved in the browser. All three are on the map.
- **Faster top presets:** High, Ultra and Maximum keep drawing above screen resolution, but within a pixel budget
  (Maximum at most about 6.6 megapixels). Before, Maximum on a 4K screen with 150 % scaling drew about
  5000 x 2800 pixels with every effect on. Grass blades use a cheap 4-tap sun shadow instead of the full soft
  shadow, and Maximum uses 12 shadow taps instead of 20.
- **Arcade motorbike handling:** much more grip in corners and quicker steering. In the air A/D now steer the
  bike (it turns together with its flight path, so it lands straight). Whips, tailwhips and barspins moved to
  Shift + A / D (hold Stunt and steer on a phone). Small bumps no longer throw you off: flips only start on a real
  jump, and only a landing on your head, sideways or from a huge drop crashes. Bumping into things throws the
  rider only at higher speed.
- **Online races in a private lobby:** the host picks Street race, Supercar race, Takedown or Motocross as the lobby
  mode. Every player picks a vehicle in the lobby (Change) and races it against the others; positions and results
  are shared live. Takedowns work between players. After the finish the host starts the next race.
- Other players' motorbikes are now visible online (before, only cars were shared).
- Takedown: the car that rams drives on; only the car that is hit is wrecked.

- **Race modes page:** Modes now opens a page with a card per race. Point at a card (or tap it once on a phone)
  to see a table of your stats for it: races, wins, podiums, best finish, best race, best lap and your ghost.
- **Vehicle picker:** before a race you pick a vehicle allowed in that mode (street → road bikes only, motocross →
  dirt bikes, and so on), with its top speed, acceleration, handling and weight, a paint and the ghost switch.
  After a race, **Change vehicle** opens it again without leaving the track.
- **Race ghost:** a new best time saves your run, and the next race shows it as a see-through vehicle with a live
  ahead/behind gap in the HUD.
- **New mode: Supercar race.** Two laps of the Coast Road in supercars against five computer drivers.
- **New mode: Takedown.** A race where you wreck rivals by ramming them or pushing them into walls. Takedowns,
  drifts and jumps fill a boost bar (Shift). Rivals try to take you down too.
- **Removed the parkour props:** the floating climb tower near the spawn, the steel ledges on house walls and the
  planks between roofs are gone.
- Races hide the gun HUD, and on phones the Fire, Aim and Guns buttons.
- **GitHub Pages ready:** `.nojekyll` added, so Pages serves the game as-is. See README → How to play.
- **Automatic checks:** every push and pull request to `main` and `dev` runs `tools/check.mjs` and Prettier on
  GitHub Actions. They check that every file in `index.html` exists with the exact case and that every game file
  parses. They also check that the generated asset tables match `assets/` and that every asset path exists.
  Run the same checks locally with `npm run check`.
- **FPS counter** (Settings → Graphics → Show FPS counter): moved off the health bar. It now also shows the frame
  time, the current preset and the render resolution the adaptive performance system is using.
- `CHANGELOG.md` (this file).

## Beta 2.6 (14 December 2026)

- **The island grew east.** A new headland sits east of the Coast Road, reached by a new road (Headland Road).
  It has its own shore, beaches, trees and a hill, so the island now runs from the west shore to the far east.
- **Gull MX Park.** The headland holds a long dirt circuit (425 m, three laps in race mode) with a tabletop, a
  double, a step-up, a rhythm lane, whoops, a big double and three banked turns. An enduro trail (233 m) runs over
  the north-east hill. Marker pegs, tyre stacks, a start gate and banners stand around the circuit.
- **A paddock** at the end of Headland Road: gravel yard, team tents, a timing tower, containers, flags, a road
  sign and a few parked bikes.
- **Motocross race** now runs on the new circuit (three laps). The old oval stays as a practice track.
- Big map, minimap, grass, sea and terrain now cover the larger island (the world grid grew from 600 x 500 m to
  972 x 500 m).

## Beta 2.5 (14 December 2026)

- **Black terrain and houses fixed.** When the game is opened straight from disk (double-clicked `index.html`),
  it now loads every texture and sound from an embedded copy (`js/data/assets-embedded.js`), because browsers
  block local image files in WebGL. A texture that still fails to load shows neutral grey instead of black.
- **Low-end PCs:**
  - Weak machines start on the Performance preset only on the first run. A preset you pick yourself is kept.
  - Performance, Potato and Esport drop normal maps.
  - The TAA pass is skipped when TAA and AO are off.
  - Adaptive render resolution, occlusion and frustum culling, and an automatic preset drop that only applies to
    presets the game chose itself.
- **Phones and tablets:**
  - New touch controls: a floating joystick, and an arc of icon buttons around Fire (on foot) or Gas (in a
    vehicle).
  - Gas and brake pedals, and context buttons that appear only when they apply.
  - HUD laid out for short landscape screens, and menus that scroll.
  - Fixed the 3D view covering the minimap.
- **Vehicle damage panel:** real top-down outlines of the car (with four wheels) and of the motorbike, instead of
  boxes.
- **Sound:** engine loops no longer throw an error after a slow frame.
- **Code:**
  - The project is split into `js/vendor`, `js/data` and `js/game` (62 files with descriptive names, in load
    order), with assets in `assets/`.
  - The game code is formatted with Prettier.
  - `tools/build-assets.mjs` generates the asset tables.
- Detailed README, `package.json` scripts and `.gitignore`.

## Beta 2.4

- Keep the sky dome inside the camera far plane, and restore the long island draw distance.

## Beta 2.3

- Weak-PC profile: a small machine starts on Performance, without shadows, bloom and ambient light, with fewer
  parked cars and bikes and every 1024 texture at half size.
- The island is built in steps, so the tab responds while it loads.

## Beta 2.2

- No longer one 42 MB HTML file. The page is small, the code is in `js/`, and textures, sounds and the gun preview
  are real files.
- Balanced is the default preset, and a very slow PC steps down one preset by itself.

## Beta 2.1

- Occlusion culling for cars and people, frustum culling, adaptive resolution.
- A guard that stops bodies from staying in a T-pose.
- The player model editor swaps the hero at once.
