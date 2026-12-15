# Streetweight

> **This is a vibecoded project, made for fun.** Most of the code was written together with AI assistants.
> Don't expect a polished commercial game: expect a big, slightly chaotic browser sandbox that is fun to poke at.

Streetweight is a third-person crime and action sandbox that runs in the browser. You get an island town with
streets, houses, shops, traffic, people and police. You can walk, sprint, take cover, shoot, drive cars, ride
motorbikes, race and play a story. It is built with plain JavaScript and [three.js](https://threejs.org/).
There is no build step, no bundler and no server code, so you open `index.html` and play.

**▶ Play in the browser: <https://zuhagames.github.io/Streetweight/>** (once GitHub Pages is on, see below)

What changed between versions: [CHANGELOG.md](CHANGELOG.md).

---

## Contents

- [How to play](#how-to-play)
- [Game modes](#game-modes)
- [Controls](#controls)
- [Graphics and performance](#graphics-and-performance)
- [Playing on a phone or tablet](#playing-on-a-phone-or-tablet)
- [Project structure](#project-structure)
- [Working on the code](#working-on-the-code)
- [Troubleshooting](#troubleshooting)
- [Credits](#credits)

---

## How to play

### Option 1: just open it

Download or clone the repository and double-click **`index.html`**. That's all.

Browsers do not allow a page opened from disk (`file://`) to hand local image and sound files to WebGL, which is
why the ground and houses used to render **black**. The game now handles this itself. When it sees it was opened
from disk, it loads `js/data/assets-embedded.js`, which holds every texture and sound in the page, and textures
and sounds work offline.

### Option 2: serve it (loads faster)

When the game is served over http(s), it loads the real files from `assets/` and skips the ~9 MB embedded copy.
Any static file server works:

```bash
python3 -m http.server 8080
```

Then open <http://localhost:8080>.

### Option 3: GitHub Pages (play from a link)

The repository is ready for GitHub Pages: it is all static files, and `.nojekyll` tells Pages to serve them as they
are. To turn it on (once), go to **Settings → Pages**. Under **Build and deployment**, pick **Source: Deploy from a
branch**, then **Branch: `main`**, folder **`/ (root)`**, and **Save**. A minute later the game is live at
`https://zuhagames.github.io/Streetweight/`, and every push to `main` updates it.

### Requirements

- A browser with WebGL 2: current Chrome, Edge, Firefox or Safari.
- Desktop: keyboard and mouse. Phones and tablets get touch controls.
- Online modes need an internet connection. They use [PeerJS](https://peerjs.com/), which is loaded from unpkg
  when you start one.

---

## Game modes

| Mode              | What it is                                                                                                        |
| ----------------- | ----------------------------------------------------------------------------------------------------------------- |
| **Story**         | Your brother is gone and both bridges are closed. Eleven chapters of a crime story, with choices that follow you. |
| **Free mode**     | No missions, no hitmen, endless ammo. The island is yours to use as you like.                                     |
| **Contract**      | Five tasks around town while a sniper and their partners hunt you.                                                |
| **Modes**         | Races against five computer drivers. See [Race modes](#race-modes) below.                                         |
| **Duels**         | Looks for another player for ten seconds. If nobody turns up, a bot takes the other side.                         |
| **Play online**   | Joins the closest lobby with a free place.                                                                        |
| **Private lobby** | Share a 6-digit PIN with friends. Roam the island together or fight a duel, first to five rounds.                 |

The menu also has a **Player model** editor, a weapon **shop**, and **Settings** for sound, graphics, controls,
gameplay and HUD.

### Race modes

**Modes** opens a page with a card for every race. Point at a card (or tap it once on a phone) to see your stats
for that mode: races, wins, podiums, best finish, best race time, best lap, and your saved ghost. Takedown also
shows your takedowns. Open a card to pick a vehicle before the start.

| Mode              | Vehicles                                            | What it is                                                                                          |
| ----------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| **Motocross**     | MX 450, Light Bee X, Ultra Bee                      | Three laps of the long headland circuit. Tabletops, whoops, a step-up and two doubles.              |
| **Street race**   | Sport 600, Naked 800                                | Two laps of the Coast Road on road bikes.                                                           |
| **Supercar race** | Supercar, Brawler GT                                | Two laps of the Coast Road in supercars. A clean race: crashes only cost you time.                  |
| **Takedown**      | Sedan, Taxi, Interceptor, Van, Supercar, Brawler GT | Two laps where contact is the point. Ram rivals into walls to wreck them, and they will try it too. |
| **Hill Circuit**  | Sedan, Taxi, Interceptor, Van, Supercar, Brawler GT | Three laps against five drivers: coast, up Lookout Drive and back down, home through town.          |

- **Vehicle picker:** each vehicle shows its top speed, acceleration, handling and weight. Pick a paint, and turn
  your ghost on or off. The game remembers your choice for each mode.
- **Ghost:** finish with a new best time and the run is saved. Next time a see-through copy of you rides along,
  and the HUD shows how far ahead (green) or behind (red) of it you are.
- **Takedown:** a rival you hit hard, or push into a wall, is wrecked and drops back. Takedowns, drifting and
  air time fill the **boost** bar: hold **Shift** to use it. Wrecked cars come back on the track a little behind.
- **R** puts you back on the track. After the finish you can race again, change the vehicle, or go back to the
  modes page.

### Races on the island

In Free mode the races start where they are. A gold beam by the Coast Road start line (R on the map) offers the
street race, the supercar race and Takedown, and one at the motocross park offers motocross. Press F there, pick
an event and a vehicle, and race. After the finish, **Back to the city** returns you to Free mode beside the
vehicle you came in, with the prize money in your wallet. Your level (under the money) grows with every race and
every dollar you earn.

### Mod shop and garages

In Story, Free mode and online, the island has a mod shop and two garages, all marked on the map.

- **Island Customs** (orange **C**, east of town on the Coast Road): drive in, stop and press **F**. Repaint the
  vehicle in 16 colours, pick a finish (gloss, metallic, matte or chrome), and fit engine, brakes, tyres and
  armour upgrades in three stages each. A damaged car can be repaired here. Bikes get paint, engine, brakes and
  tyres. Not while the police are after you.
- **Garages** (blue **GR**, by the harbour and on the headland): drive in and press **F** to park the vehicle. It is
  kept with its paint and upgrades, up to six vehicles. On foot, press **F** in any garage to take one out.

---

## Controls

### Keyboard and mouse (defaults)

Every action can be rebound in **Settings → Controls**.

| Action                            | Key                              |
| --------------------------------- | -------------------------------- |
| Achievements and daily challenges | `J` (graphics switch: `Shift+J`) |
| Move                              | `W` `A` `S` `D`                  |
| Sprint                            | `Left Shift`                     |
| Jump                              | `Space`                          |
| Crouch / Prone                    | `C` / `Z`                        |
| Take cover                        | `G`                              |
| Use / enter or leave a car        | `F`                              |
| Shoot / Aim                       | Left mouse / Right mouse         |
| Reload                            | `R`                              |
| Switch shoulder side              | `V`                              |
| Lean left / right                 | `Q` / `E`                        |
| Weapon wheel (hold)               | `Tab`                            |
| Guns                              | `1` – `5`                        |
| Medkit / painkillers / bandage    | `6` / `7` / `8`                  |
| Holster                           | `9`                              |
| Weapon shop (Duel only)           | `B`                              |
| Map                               | `M`                              |
| Pause menu                        | `Esc`                            |

### Photo mode

Press `P` (rebindable) in Free mode, Story or a race to pause the game, hide the HUD and fly a free camera
(`WASD`, mouse, `Q`/`E` down and up, `Shift` faster, up to 40 m from your character). The panel at the bottom left
sets field of view, brightness and a filter (`H` hides it). `Space` or "Take picture" saves
`streetweight-YYYYMMDD-HHMMSS.png`; `Esc` or `P` leaves. On a phone use the Photo button next to the map button:
drag to look, pinch to move, arrows for up and down.

### Vehicles

| Action                       | Key          |
| ---------------------------- | ------------ |
| Throttle / brake and reverse | `W` / `S`    |
| Steer                        | `A` / `D`    |
| Handbrake / drift            | `Space`      |
| Wheelie / stunt (motorbikes) | `Left Shift` |
| Get out                      | `F`          |
| Back on the track (races)    | `R`          |

---

## Graphics and performance

### Presets

**Settings → Graphics** has seven presets, from fastest to prettiest:

| Preset          | Meant for                                                                |
| --------------- | ------------------------------------------------------------------------ |
| **esport**      | Lowest latency: no post effects, lowest resolution, short view distance. |
| **potato**      | Very old laptops and integrated graphics.                                |
| **performance** | Low-end PCs and phones (the default on weak machines). No normal maps.   |
| **balanced**    | The default on most computers.                                           |
| **high**        | A decent dedicated GPU.                                                  |
| **ultra**       | A strong GPU.                                                            |
| **max**         | Everything on.                                                           |

Shadows, bloom, ambient occlusion and motion blur can also be switched on their own.

### What the game does to stay smooth on low-end machines

- **Weak machine detection.** On the first run, a device that reports 4 GB of memory or less, or 4 CPU cores or
  fewer, starts on the **performance** preset with shadows, bloom, AO and blur off. The choice is saved, and a
  preset you pick yourself is never overridden.
- **Adaptive resolution.** `js/game/62-performance.js` watches the frame time. If the game runs below ~40 fps for a
  few seconds, it lowers the render resolution step by step, down to 60%. It raises the resolution again when
  there is headroom.
- **Automatic preset drop.** If resolution scaling is not enough, it moves down one preset at a time. This only
  happens while you are on an automatically chosen preset, never on one you picked.
- **Occlusion and frustum culling.** Cars and people hidden behind buildings, or outside the view, are not drawn.
- **Cheaper post-processing.** The temporal anti-aliasing resolve pass is skipped entirely when TAA and AO are off.
- **No normal maps on low presets.** This saves texture bandwidth and shader work.
- **Missing textures never go black.** If a texture fails to load, a neutral grey (or flat normal) stands in for
  it, and the console says why.

### FPS counter

**Settings → Graphics → Show FPS counter** shows the frame rate and frame time under your money. Below them are
the preset in use and, when the adaptive system has lowered it, the render resolution (for example
`performance · 85% res`). Include that line when you report a performance problem.

---

## Playing on a phone or tablet

The game detects touch devices and switches to a dedicated layout:

- **Left thumb:** a floating joystick. It starts wherever your thumb lands on the left side of the screen.
- **Right thumb:** drag on the right side to look around. The large button in the corner is **Fire** on foot and
  **Gas** in a vehicle.
- **Button arc** around the big button, with icons:
  - On foot: Run, Jump, Reload and Aim, plus smaller Prone, Crouch, Dive, Cover, Use and Guns buttons.
  - In a car or on a bike: Brake, Drift, Exit and Fire, plus Stunt and Reset when they are useful, Aim and Guns.
- **Context buttons** (lean, sights, shoulder, trunk, taxi...) pop up above the cluster only when they apply.
- **HUD for small screens:** health and the minimap sit top left, money and ammo top right. Tap the minimap for the
  big map (pinch to zoom). Tap the ammo panel for the weapon wheel.
- **Menus** scroll on short landscape screens and the buttons are large enough to hit with a thumb.
- **Touch settings:** Settings has a **Touch** tab on phones: button size (S, M, L), opacity, a left-handed layout
  (stick on the right, buttons on the left) and camera sensitivity. They apply at once and are kept in the browser.
- **Pixel budget:** phones render at a capped resolution that follows the adaptive scale. Shadows update every
  other frame.

Landscape works best.

---

## Project structure

```
index.html                  the page: HUD markup, base styles and the list of scripts in load order
assets/
  textures/                 ground, wall, roof and prop textures (*_d colour, *_n normal), decals/
  sounds/                   footsteps, ambience, doors, crashes...   guns/  gunshots and reloads
  images/                   UI pictures
js/
  vendor/                   three.js r128 and its examples (GLTFLoader, SkeletonUtils, post-processing)
  data/                     generated or embedded data: asset tables, character and prop models (base64 GLB),
                            core sounds, ground and bin textures, icons
  game/                     the game itself, 63 files, loaded in numeric order
tools/
  build-assets.mjs          rebuilds js/data/asset-paths.js and js/data/assets-embedded.js from assets/
```

### The game files (`js/game/`)

The game uses classic `<script>` tags and globals, with no modules or bundler. The files load in numeric order, and
a later file often extends an earlier one by wrapping a global function:

```js
{
  const base = minimap;
  minimap = function () {
    base();
    // ...extra drawing
  };
}
```

So **the order in `index.html` matters**. Roughly:

| Files   | What they do                                                                                                                      |
| ------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `01–08` | Core: player and animation, post-processing, ragdolls, sound/IK/cover/combat, city, people and police, cars, camera and main loop |
| `09–13` | HUD and shooting, textures and ladders, car models, control helpers, duel arena                                                   |
| `14–15` | Graphics presets (`GFX`, `GQ`) and the settings screen                                                                            |
| `16–23` | The island: terrain, buildings, shops, bins, layout, far city, bridges, minimap and big map                                       |
| `24`    | The menu and screen UI                                                                                                            |
| `25–39` | Car damage, people, avatars, traffic, combat and aiming, police tactics, weapon and medicine models, moves, slow motion, sound    |
| `40–46` | Jobs, contract mode, blood, cutscenes, story, map                                                                                 |
| `47–51` | Menu scenery, island lighting, interior light, contact shadows, main menu and online play                                         |
| `52–59` | Free mode, motorbikes, races, street life, supercars, car entry, player editor                                                    |
| `60`    | Phone and tablet controls and layout                                                                                              |
| `61`    | Day and night                                                                                                                     |
| `62`    | Performance: culling, adaptive resolution, automatic preset                                                                       |
| `63–65` | Race ghost, the race modes page and vehicle picker, online races and shared motorbikes                                            |

---

## Working on the code

There is no build step for the game itself. Edit a file in `js/game/`, reload the page, and the change is live.

### Branches

- **`main`** is the finished, tested version. It is what GitHub Pages serves.
- **`dev`** is where new versions are made. Work goes there first and is merged into `main` once it is ready.

### Checks

```bash
npm run check
```

This runs `tools/check.mjs` and then Prettier in check mode. `tools/check.mjs` checks that every script in
`index.html` exists with the exact letter case (GitHub Pages is case-sensitive) and that every game file parses.
It also checks that the generated asset tables match `assets/` and that every asset path exists. GitHub Actions
runs the same checks on every push and pull request to `main` and `dev` (`.github/workflows/check.yml`). A red
cross next to a commit on GitHub means one of them failed.

### After changing anything in `assets/`

The asset tables are generated. Run:

```bash
node tools/build-assets.mjs
```

This writes `js/data/asset-paths.js` (file paths, used over http) and `js/data/assets-embedded.js` (the same files
as base64, used from `file://`). Commit both.

### Formatting

The game code is formatted with [Prettier](https://prettier.io/) (`.prettierrc.json`). Vendor code, data blobs and
assets are ignored (`.prettierignore`).

```bash
npx prettier --write js/game tools
```

A `package.json` has the same commands as scripts: `npm run assets`, `npm run format` and `npm run check`.

### Studio board (Zuha Games)

Streetweight is built by the Zuha Games studio, split into departments (Graphics, Level Design, Gameplay,
UI & Mobile, Platform, QA). Each department works on its own `studio/<dept>` branch. The lead reviews and merges
it into `dev`. The studio board shows who works on what and what is done:

```bash
npm run studio
```

Then open http://127.0.0.1:4000. The board reads `studio/status/*.json` and refreshes every 5 seconds. Update it
from the command line:

```bash
node tools/studio.mjs set ui state=working task="Touch settings"
node tools/studio.mjs item ui "Bug 14: map close button" done
node tools/studio.mjs log ui "Fixed the map close button"
node tools/studio.mjs snapshot
```

`snapshot` writes `studio/board.html`, a single file that opens without the server. The studio rules are in
`CLAUDE.md`.

### Debugging tips

- Open the browser console (F12). Load problems are logged there, for example a texture that fell back to grey.
- `SET` holds the saved settings (`localStorage['sw-set']`). Run `localStorage.clear()` in the console to start fresh.
- `GFX.set('balanced')` switches the preset from the console.

---

## Troubleshooting

| Problem                                   | Fix                                                                                                                                      |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Ground and houses are black               | Use the latest version (this is fixed). If you added textures, run `node tools/build-assets.mjs`.                                        |
| Low frame rate                            | Pick **performance** or **potato** in Settings → Graphics, and turn off shadows and AO.                                                  |
| The game picked a low preset on a fast PC | Choose a preset yourself. Your choice is kept from then on.                                                                              |
| The page stays on "Building the island…"  | Check the console. The first load parses about 30–40 MB of models and embedded data, which can take a while on slow machines and phones. |
| Online modes don't connect                | They need internet access and use WebRTC; some school and office networks block it.                                                      |

---

## Credits

- **[three.js](https://threejs.org/)** r128 (MIT), with its GLTFLoader, SkeletonUtils and post-processing examples.
- **[PeerJS](https://peerjs.com/)** (MIT) for the peer-to-peer online play.
- **Ground, wall and prop textures:** CC0 from [Poly Haven](https://polyhaven.com/).
- Character rigs use the Mixamo skeleton layout.
- The code was vibecoded with AI assistants, for fun.

If you own an asset in this repository and want it credited differently or removed, please open an issue.

## Gamepad and install

Plug in an Xbox or PlayStation pad: left stick moves, right stick looks, RT shoots or accelerates, LT aims or brakes, A jumps (handbrake in a car), B crouches (leaves the car), X interacts, Y enters or exits a car, LB holds the weapon wheel, RB cycles weapons, D-pad picks slots 1-4, Start pauses. In menus use the D-pad or left stick, A to click and B to go back. On https the game can be installed as an app and then works offline; add `?nosw` to the address to turn the service worker off while developing.
