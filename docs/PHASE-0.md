# Plaza Strike — Phase 0 technical audit

Baseline: `3a17285`. Scope: current playable game, including the standalone build.
Source findings describe implemented behavior; verification coverage is listed separately.

## Decision

**Keep the custom WebGL2 renderer for now.** The existing simulation, collision and
map can evolve independently of a graphics library. There is no comparative GPU
benchmark establishing a faster engine. Revisit this decision before investing in
custom GLB loading, skeletal animation or large-scale streaming.

| Option | Visual capability and performance | Effort, maintenance and compatibility |
| --- | --- | --- |
| A. Extend current renderer | Direct control of shaders, batching and adaptive quality. PBR, animation and streaming require new work. | Lowest immediate cost. Preserves WebGL2, software rendering, Pages and offline packaging. Custom tooling becomes more expensive as asset complexity grows. |
| B. Incremental Three.js/WebGL2 | Standard materials, glTF loaders, skinning and instancing. Speed depends on batching, shadows and scene complexity. | Medium to high integration cost. Existing triangles could feed `BufferGeometry`; keep gameplay, compare one representative district first. Bundle dependencies locally for Pages and offline use; maintain the fallback separately. |
| C. Babylon.js | PBR, animation, loaders and scene management available. No measured advantage here. | Higher integration scope for overlapping scene and engine responsibilities. Static hosting feasible; offline size, startup and fallback need validation. |

Use the same camera route, visual targets, asset sizes, frame timings and memory
measurements when comparing approaches. Keep the existing path until a replacement
passes gameplay, touch, offline and desktop checks.

## Runtime map

- `index.html` loads seven classic deferred scripts in order, sharing top-level
  bindings. `style.css` handles responsive menus, HUD, dialogs and reduced motion.
  Scene and effects use separate canvases; radar and city map have their own canvases.
- `render.js` supplies vector math, transforms, primitive builders, material IDs,
  projection and WebGL2. `software.js` clips and rasterizes the same 3D triangles
  with a CPU depth buffer and Canvas 2D presentation. Its static shadow map covers
  the plaza. `game.js:init` selects software on missing WebGL2, detected SwiftShader,
  initialization failure or context loss.
- `island.js` builds streets, landmarks, foliage, registers buildings and collision,
  and generates mesh signage. `models.js` constructs weapons, characters, pets,
  vehicles and items procedurally. No imported mesh or skeletal animation pipeline.
- `mission.js` owns simulation and navigation. `layout.js` edits and saves controls.
  `game.js` ties browser input, Web Audio, scene transitions, rendering and HUD to
  the simulation. Rendering reads mission state directly. Separate data and
  simulation from visual mesh generation before changing engines or streaming.
- Static root with `.nojekyll`, relative assets and no tracked npm build or Actions
  workflow. `README.md`, `package.py`, `mission-check.cjs` and `check.cjs` exist
  locally but are absent from `git ls-files` at this revision. A fresh clone lacks
  the local test and packaging tools. `package.py` inlines CSS, fonts, font licenses, sky, scripts and four
  gunshots into `Protect-Wella.html`. It matches literal tags and asset paths;
  changes to script loading must also update packaging and the Node test harness.

## Graphics and world

The camera uses a 3D basis, perspective projection and depth testing. First-person
view includes stance, lean, recoil and ADS; driving uses a collision-checked chase
camera. WebGL reserves a near depth range for hands. Each non-indexed vertex has
seven floats: position, RGB and a packed material/lighting value.

`landscape(); mesh()` before browser-rendered signage produces **786,813 vertices,
262,271 triangles, 22,030,764 bytes (21.01 MiB)**. This is one CPU array, not total
memory or visible triangles per frame. Its 237 structure and 176 ground buckets
are potential batches, not measured draw calls. The renderer culls 48 m structure
and 112 m ground groups by bounds; day/night distance limits are 225/125 m plus
radius. It uploads the complete static city and retains CPU geometry for fallback.
Dynamic objects have visibility and detail cutoffs. There is no streamed district
unloading, instanced city geometry or general building LOD pipeline.

Twelve material IDs, world-projected 256² procedural detail, derivative face
normals, directional sunlight, cool ambient fill, haze, approximate reflections,
contact ellipses and a custom highlight curve. The 1024² daylight shadow map spans
about 125 m across light space, with near filtering at highest quality. Night uses
a flashlight and up to four nearby lamps. No standard PBR texture sets, verified
linear color workflow, ACES transform or WebGL context antialiasing.

The authored city bounds span 1,450 × 1,080 game units. `island.js` describes the
plaza as local east/south metres around 10.6693668, 122.9464208 rotated −22.5° and
outer hubs as compressed 1:3. These are **project conventions**, not independently
verified survey data. Twelve district markers include the plaza, cathedral, markets,
Capitol, waterfront and government center. The plaza includes paths, bandstand,
four fountains, lamps, benches, palms, jeepneys and three gameplay towers.

There are 76 registered buildings with doors, 160 doors, nine buildings with upper
slabs, 2,120 static collision blocks and 34 lamps. Door registration does not prove
every room is reachable. Some upper storeys are solid shells. The cathedral,
commercial, house and sari-sari builders coexist with repeated shops and blocks.
Treat interiors and unverified dimensions as fictionalized. Existing local review
extracts are untracked; no reproducible geographic import or comprehensive override
table ships with the game. Preserve OSM attribution in Help; retain source IDs,
dates, coordinate transforms, estimates, overrides and applicable ODbL obligations
when preparing future data. No live map requests are required.

## Gameplay baseline

| Area | Behavior to preserve |
| --- | --- |
| Campaign | Wella starts in Gonzaga Arcade at 100 HP with pistol 12/48 and 10 s grace. Ten plaza and ten downtown opponents: 16 scouts, four elites, one elite assigned to a tower. Normal, Hard and Veteran. Clear all 20 to win; zero HP loses. Wella is the player, not a separate escort. |
| Ron | Joins after nonlethal damage or at 18 s if absent, also handled at campaign clearance. One aid sequence restores Wella to 100 HP and raises reserves to at least three magazines per gun. Follows, engages and draws fire. Terrier, cat and roaming Aspins are noncombatants. |
| Zombies | Night waves increase by four requested spawns per wave from eight, without a configured final wave. Rescue/supply objectives, barricades, melee, armor and best wave per difficulty. Tests through wave 12 do not imply a cap. |
| Movement | WASD, arrows, mouse drag, multitouch stick and drag, sprint, crouch, crawl, lean, vault, jump, tower ladders, stairs, driving, doors and map pins. No pointer lock. Pause, blur and visibility handling clear inputs; deploy/retry request fullscreen where supported. |
| Combat | Hitscan against cover and actor hit regions, headshots, spread, ADS, recoil, tracers, shotgun pairs, sniper scope, M4, pistol, per-gun cooldowns, reload and reserves. Gold cases equip guns or add ammo. Primary cycling and sidearm slot. Grenade preview, timed fuse and blast. Airdrop grants temporary Gatling and protection except falls. |
| Health and reset | Medkit at 1–40 HP, three seconds, +50 HP. Armor absorbs non-fall damage. Retry and replay call `begin()` for fresh actors, supplies, doors and mission state. |
| AI and collision | 32 m spatial hash, ray/slab intersection, oriented solids and floor checks. Four-neighbor BFS on a 725 × 540 two-metre grid plus ramp handling. Timed/proximity wake, investigation, visibility, suppression, flanking and cover. Also traffic and 24 civilians with panic and shelter behavior. |
| Audio and saves | Web Audio decodes four local shots on demand, with synthesized cues and distance attenuation. Silent English radio text; no spatial panning. `protect-wella.hud.v1` saves per-orientation layout, scale, opacity, aim mode and sensitivities. `wella.wave.<difficulty>` saves best wave. Sound, mode and difficulty are session choices. |

## Performance findings

1. Startup waits for sky decoding and two fonts, then generates the world, signs,
   navigation and render buffers on the main thread. Two yields split the work.
   Measure these stages separately before expanding map density.
2. `mission.js:setDoor` rebuilds the grid and invalidates plans on every successful
   change. Twelve alternating open/close operations at the arcade north entry took
   **9–26 ms** each in a Node/Termux simulation probe after initialization. This
   can consume a 60 Hz frame budget. Confirm in a browser trace before optimizing.
3. Daylight rerenders the shadow pass. Visible actors and weapons are rebuilt and
   uploaded per frame. Vector arrays, mesh slices, shot/fragment filtering and
   night light sorting create short-lived allocations. Measure GC and CPU/GPU
   times separately; these are candidates, not confirmed dominant costs.
4. Simulation uses elapsed time capped at 160 ms and substeps no larger than
   1/45 s. Long stalls discard time. Living bots, civilians, pets and traffic
   update each substep. Profile later zombie waves before increasing actor count.
5. HUD/radar repaint and DOM state updates occur during play; some text writes
   are guarded. Event handlers are generally registered at startup, not on each
   retry. No obvious accumulating retry listener identified. Long-session heap
   growth and resource disposal still require profiling.
6. `sky.webp` is 204,866 bytes; the four shot files total about 225 KB. The
   offline copy duplicates embedded assets on disk, not as normal page requests.
   `fonts/` includes OFL notices. Sky provenance is described by `sky.webp.json`;
   the gunshot files have no accompanying source/license manifest. Verify their
   provenance before treating them as cleared for reuse.

## Verification record

- `node mission-check.cjs`: 15 groups passed on the baseline, including 30 idle
  defeats, 30 active wins, both modes, collision/visibility, interiors, traversal,
  weapon and rescue behavior. This is simulation coverage without audio or graphics.
- `python -B package.py` in an isolated source copy produced the same 995,186 bytes
  as the checked-in standalone file, byte for byte.
- Browser method: isolated native Termux Chromium with Playwright. The copied
  `check.cjs` targeted a loopback `/ProjectGame/` URL and wrote to a temporary
  review directory to protect existing screenshots. Assertions were unchanged.
  Some scenarios set up state directly; they are not full unassisted playthroughs.
- **66 layout checks and 19 axe audits passed**, with no reported console, page
  or request errors. Pickup, defeat, victory and replay passed at 844 × 390 and
  1280 × 720 over HTTP and 360 × 800 offline. Reviewed menu, play, pause, defeat
  and victory screenshots. Touch controls occupy substantial desktop view space.
- Separate real-input sample: three fresh contexts, Chromium 157.0.8103.78 on
  Android/Termux, 1280 × 720 viewport. Click Deploy, hold W from the starting
  pistol until M4 pickup, release, sample 90 animation-frame intervals, pause
  and resume. All three completed with no logged errors.

| Run | Local navigation to Deploy enabled | Median frame interval | p95 | Max |
| --- | ---: | ---: | ---: | ---: |
| 1 | 1.26 s | 33.3 ms | 50.0 ms | 66.6 ms |
| 2 | 1.30 s | 16.8 ms | 50.0 ms | 66.7 ms |
| 3 | 1.30 s | 33.3 ms | 50.1 ms | 66.7 ms |

**Scope:** Chromium reported SwiftShader, so all browser runs selected the game's
software renderer (573 × 323 scene buffer for the timing sample). These intervals
describe frame pacing inside the arcade, not GPU cost, sustained combat, production
loading or desktop performance. A hardware WebGL2 baseline remains outstanding:
confirm `software === false`, record GPU and actual buffer resolution, then repeat
the route and sample plaza combat, driving and night waves on a desktop. Check
heap growth across retries. No fresh Lighthouse run or live deployment test.

## Approved sequence (updated for mobile priority)

0. Audit and record the baseline.
1. Mobile performance and frame pacing. Reference device: Redmi 15 5G, Android 16, 8 GB RAM.
2. Separate rendering and world data incrementally.
3. Materials, lighting and shadows.
   - **3.5 — Model and geometry modernization.** Start reducing boxy silhouettes
     with rounded edges, smoother shading and better proportions. Evaluate
     GLB support and engine choice against the mobile budget before scaling up.
4. Validated offline geographic import and building overrides.
5. Reconstruct the plaza district first, including Gonzaga Arcade and cathedral approaches.
6. Geometry optimization, LOD and streaming with continuous collision and AI state.
7. Philippine architecture, vegetation, vehicles and street details.
8. Deterministic multi-floor interiors.
9. Weapon handling, animation and combat.
10. Enemy and ally behavior.
11. Spatial audio and urban ambience.
12. Downtown, then greater Bacolod.
13. Desktop controls and responsiveness (deferred).

At each milestone compare the same routes, keep both modes playable, run simulation
and browser checks, exercise touch/fullscreen, verify `/ProjectGame/` and rebuild
the standalone copy if runtime inputs change. Targets, not results: 60 FPS
desktop (16.67 ms), 30 FPS lower-end where possible, under five seconds to play
on a defined reference connection, and stable memory across repeated matches.
