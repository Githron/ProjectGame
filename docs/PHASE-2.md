# Phase 2 — Rendering and world architecture

Baseline: the working Phase 1.6 game, including its frame limiter and graphics
presets. The map still uses the existing local coordinates and stylized outer
districts. No new survey, assets or dependencies were introduced.

## Where to make changes

- `world-data.js` holds the map bounds, districts, roads, plaza outlines,
  frontages, shop definitions and placement tables. It uses the palette from
  `materials.js`. Custom landmark construction and local dimensions remain
  in `island.js`. Keep the OpenStreetMap credit with the geographic data.
- `materials.js` defines the 12 finish IDs, shared colors, color packing and
  procedural detail texture. Both renderers read the same material IDs.
- `geometry.js` owns transforms, primitive emission, mesh storage and bounds.
  `mesh.snapshot()` copies static data. `mesh.view()` borrows a frame range;
  consume it before `mesh.reset()`. Actor and weapon ranges share storage.
  Ground marks use separate scratch space.
- `island.js` exposes an ordered list of generation passes, plus the builders
  and floor/grass queries used at runtime. Order matters for seeded decoration,
  collision registration and subsequent simulation. `game.js` yields between
  passes after 12 ms of work, then between navigation, renderer setup and the
  first frame. A single pass can still exceed 12 ms.
- `game.js:drawView` supplies both renderers with the same camera, projection,
  actors, weapon, lights, ground marks and graphics settings. The HUD projects
  onto that same view. Renderer code no longer reads the player or mission.
- `render.js` uploads one packed static buffer. Chunks have a grid key, floor
  flag, vertex range and bounding sphere. Buildings use 48-unit cells and
  ground uses 112-unit cells. The floor flag distinguishes the two key spaces.
  These ranges are the starting point for future LOD and streaming; the whole
  map is still resident. `software.js` keeps the original order in 64-triangle
  groups to preserve depth and culling behavior.
- The CPU mesh stays available after GPU upload for context loss. The larger
  construction buffer is released after setup. A failed WebGL initialization
  relinquishes the context when supported and switches to a new 2D canvas.
- `index.html` defines script order for both `/ProjectGame/` and the standalone
  build. The local `python -B package.py` inlines those scripts and assets.

## Regression evidence

Compared with Phase 1.6:

- The full 391,500-cell grid, 2,120 collision blocks, 76 buildings, 160 doors,
  114 windows, lights, towers, upper floors, streets, districts, detail texture,
  terrain and lookout mesh matched. `node mission-check.cjs` passed 15 groups
  without loading a renderer or mocking a DOM. It also checks chunk coverage,
  ordering and bounds.
- Seven 900 × 412 software views matched pixel for pixel, including both
  canvas layers and screenshots after transitions settled: menu, spawn,
  cathedral, driving, combat, cyborg suit and night.
- The 23,117,052-byte static vertex upload matched. Native Adreno 619 GLES
  replay at 1350 × 618 matched all four RGB images, frame commands and buffers.
  Combat, driving, suit and night retained 26, 28, 24 and 15 draws respectively.
  Replay timing varies and excludes browser and simulation costs.
- Playwright passed 66 layout checks, 19 suite axe audits and three settings
  audits. Coverage included touch, HUD editing, fullscreen, pause, map,
  defeat, victory, retry and offline persistence. No reported browser or
  network errors. All 16 synthetic frame-limit/refresh combinations passed.
  Forced WebGL absence, shader failure and context loss during pause each
  reached playable software mode. Those fault tests suppressed SwiftShader
  drawing; the native replay above checked the GPU images separately.
- After moving the WebGL probe ahead of the asset wait, rechecked startup,
  fallback, all 11 reference views, standalone packaging and the scripted
  browser comparison harness.

## Startup measurements

Three alternating pairs of local Termux Chromium software loads at 844 × 390:
median time to enable Deploy **1,152 → 1,186 ms**; median longest observed task
**332 → 308 ms**. The median sum of time beyond 50 ms per observed long task
fell from **572 to 419 ms**. This small sample suggests more opportunities to
handle input during loading, not a faster time to play.

Local Lighthouse performance was **70 mobile / 91 desktop** versus **71 / 80**
in the earlier Phase 1.6 run. Accessibility and best practices scored 100 in
both profiles. Mobile LCP was 1.2 s and CLS 0. Simulated mobile blocking time
rose from 2.41 to 2.95 s. Software renderer setup and first paint remain costly.
Lighthouse throttling differs from the direct Chromium timings above.

## Redmi 15 5G comparison

Android Chrome 153, WebGL 2 via ANGLE on Adreno 619, Balanced at 60 FPS.
The local runner loaded Phase 1.6, Phase 2, Phase 2, then Phase 1.6. All 16
scripted windows completed. Each lasted nine seconds, excluding the first two
from the measurements. The comparison below uses the same-session baseline;
the earlier 59.62 FPS result used a different test duration and sequence.

| Scene | Phase 1.6 FPS | Phase 2 FPS |
| --- | ---: | ---: |
| Arcade | 59.05 | 58.79 |
| Plaza gate | 55.01 | 55.31 |
| Driving | 58.64 | 56.18 |
| Night | 59.01 | 58.40 |
| Combined | 57.93 | 57.17 |

Phase 2 averaged 1.3% lower overall. Each build recorded three intervals over
50 ms, at the gate in Phase 1.6 and while driving in Phase 2. Every window
had a 28 ms p95 interval and ended at 1612 × 744 in a 1040 × 480 viewport.
Phase 2 ended all windows at full quality. Phase 1.6 reduced shadow filtering
in its first arcade and gate windows. Driving ended at full quality in all
four runs, with comparable vehicle positions. Both Phase 2 driving samples
were slower. Recheck driving before increasing graphics budgets; two short
samples per build cannot establish a sustained regression or its cause.

Deploy was ready at 2,059 and 1,115 ms in Phase 1.6 versus 1,019 and 999 ms
in Phase 2. Phase 1.6 ran first, so cache and warm-up effects limit the
comparison. The test runner is separate from the game. Live GitHub Pages
has not been tested.
