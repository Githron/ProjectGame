# Phase 3.1 — Surface materials

Comparison baseline: the completed [Phase 2](PHASE-2.md) working build.

## What to look for

- Walk out of Gonzaga Arcade toward the plaza. The indoor floor has square
  tile joints. The plaza path has staggered pavers with a terracotta border.
- At the gate, the column bases now sit just outside the columns. The old
  overlapping faces produced flickering diagonal bands. The bases, garden
  walls and cathedral use courses of cut stone.
- Check the grain of the arcade ceiling, the worn zebra crossing, the
  plaster near ground level and the grass beside the walkway. At night, road
  highlights vary with the aggregate and the paint wears through to asphalt.

## Rendering cost

`materials.js` generates eight original detail patterns with a private seed.
Two 256 × 256 RGBA8 layers pack four patterns each. `render.js` selects a
layer in the same filtered texture lookup as before. World coordinates and
projection stay high precision; material colors use medium precision.
The added layer costs 256 KiB before mipmaps, about 341 KiB including mipmaps.
`software.js` averages 2 × 2 texels during setup and keeps two 128 × 128
layers (128 KiB total). It uses simpler projection and shading, with detail
fading at distance. The standalone build is 1,009,683 bytes (+2,822).

## Checks against Phase 2

- `node mission-check.cjs`: 15 simulation groups, plus texture size,
  determinism, random-sequence isolation and paving alignment checks.
  A separate comparison matched the navigation grid, 2,120 collision blocks,
  buildings, doors, windows, floors, towers, streets, districts and map seed.
- Captured 14 views in each renderer, including three nearby camera angles
  on the path. In 13 matched poses, frame commands and dynamic buffers were
  byte-identical, including 28 driving draws and 26 combat draws. The lawn
  camera moved out of a tree and was excluded from this comparison.
- Native Adreno 619 replay at 1350 × 618 alternated builds for 50 measured
  pairs per scene after five warm-up pairs. Driving median was 9.42 ms in
  Phase 2 and 9.00 ms here. Median differences across the six scenes ranged
  from −0.43 to +0.11 ms. This measures replay including GPU synchronization,
  not browser FPS, game simulation or sustained thermal behavior.
- Playwright passed 66 layout checks and 19 axe audits with no reported
  browser or network errors. Touch controls, HUD editing, defeat, victory,
  replay and offline play passed. Missing WebGL, shader failure and context
  loss each reached playable software mode.
- Local Lighthouse performance: 70 mobile / 89 desktop (Phase 2: 70 / 91).
  Both profiles scored 100 for accessibility and best practices. Simulated
  mobile LCP was 1.1 s, CLS 0.034 and total blocking time 2.99 s. Startup
  remains costly in the software browser.

## Redmi 15 5G — Android Chrome 153

WebGL 2 via ANGLE on Adreno 619, Balanced/60. The same-session order was
Phase 2, Phase 3.1, Phase 3.1, Phase 2. Each load ran driving, arcade, gate,
driving and night for nine seconds each, excluding the first two seconds
of each window. Driving therefore has double weight in the combined FPS.

| Scene | Phase 2 FPS | Phase 3.1 FPS |
| --- | ---: | ---: |
| Driving | 59.89 | 59.74 |
| Arcade | 59.91 | 59.96 |
| Plaza gate | 58.58 | 58.90 |
| Night | 59.61 | 59.94 |
| Combined | 59.58 | 59.66 |

All 20 windows ended at 1612 × 744, full Balanced quality, with a 28 ms
p95 frame interval. One Phase 3.1 driving interval exceeded 50 ms versus
none in Phase 2. The small differences near the cap indicate comparable
playability on this route, not a demonstrated speedup. Across both builds
the skin sensor peaked at 46.4 °C and the battery at 39.4 °C. This three-minute
comparison cannot establish long-session thermal behavior or battery life.

# Phase 3.2 — Lighting and shadows

Baseline: Phase 3.1. Compare the arcade doorway, plaza gate, bandstand,
Gonzaga street and Zombies mode from the same camera positions.

- Lower, warmer sunlight follows the panorama's sun direction more closely.
  The plaza has longer shadows, cool sky fill and warmer distance haze.
  WebGL snaps the daylight shadow map to whole texels in light space. Software
  uses a slope-dependent depth margin to keep flat paving from shadowing itself.
- Nine interiors use their existing paired ceiling fixtures. Light falls off
  across the room, stops at the upper slab and fades as the camera moves
  outside. Only the nearest active room is shaded. WebGL also shades corners
  and varies the flashlight and lamp response with surface orientation.
- Contact shadows have a wider core under actors, cases and vehicles. Gate
  columns, garden walls and shop shelving now use the same batch. Headlights
  retain their elliptical falloff. These are approximations, not ray tracing.
- The software path uses a simpler lighting model and static sun shadows.
  The WebGL path keeps the existing shadow resolutions and render passes.
  The lower sun changes which chunks cast shadows. Driving used 29 draws
  versus 28 before, combat 26 and night 15 in both builds.

## Validation

The standalone game is 1,012,846 bytes (+3,163). Playwright captured 16 poses
per renderer, including three path angles, indoor day/night, firing and driving.
The WebGL images came from native Adreno 619 replay at 1350 × 618; the software
captures include the touch HUD. Paired replay driving medians were 15.03 ms
before and 14.32 ms after. The gate's p95 rose from 21.57 to 25.88 ms. Costs
varied considerably between runs; these numbers are not browser gameplay FPS.

All 15 simulation groups passed, including new room selection and fade checks.
The static mesh positions, colors and material IDs matched Phase 3.1, as did
the navigation grid, collision blocks, seed, doors, windows, and floor records
after excluding the new ceiling height metadata. All 66 layout checks, 19 axe
audits and three WebGL fallback scenarios passed. Touch input, HUD editing,
defeat, victory, replay and offline play passed without reported browser or
network errors.

Initial local Lighthouse performance: 65 mobile / 65 desktop. Accessibility
and best practices were 100 on both. Mobile LCP 1.1 s, CLS 0, blocking time
7.14 s. Lighthouse flagged slower CPU performance (benchmark index 910 versus
1,232 in the earlier Phase 3.1 test). After the browser suite, the skin sensor
read 50.5 °C and the battery 42.6 °C. The matched software startup comparison
is deferred until the phone is cooler; the gameplay test below measures a
different workload.

## Phase 3.2 device acceptance

Redmi 15 5G, Android Chrome 153, WebGL 2 via ANGLE on Adreno 619. The same
Balanced/60 route as above ran in the order 3.1 → 3.2 → 3.2 → 3.1. All 20
windows completed in 182.7 seconds including warm-up and page transitions.

| Scene | Phase 3.1 FPS | Phase 3.2 FPS |
| --- | ---: | ---: |
| Driving | 59.74 | 59.64 |
| Arcade | 60.01 | 59.93 |
| Plaza gate | 58.87 | 59.61 |
| Night | 59.94 | 59.98 |
| Combined | 59.66 | 59.76 |

All windows ended at 1612 × 744 with a 28 ms p95 frame interval and no
measured intervals over 50 ms. Phase 3.2 ended every window at full Balanced
quality. Phase 3.1 ended the first driving window with reduced filtering.
The slower gate p95 in native replay did not recur on this browser route.
The 0.10 FPS overall difference is too small to claim a speedup.

Across both builds, the skin sensor rose from 44.2 to a peak of 48.6 °C and
the battery from 40.9 to 42.4 °C. The short run met the gameplay target;
it cannot establish sustained frame rate, heat or battery life.
