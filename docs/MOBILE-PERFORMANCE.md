# Phase 1 — Mobile performance

Reference: Redmi 15 5G (spring), Android 16, 8 GB RAM. Baseline: `3a17285`.
Desktop controls are deferred. No new runtime libraries.

## Check performance on the phone

1. In Android Chrome, open the updated local build in landscape. Use **?** or
   **Pause** to select **Balanced** and enable **Show FPS**. Preferences are
   stored locally under `plaza.graphics.v1` when storage is available.
2. Leave **FPS limit** at 60 for a baseline. Pause shows the active backend, GPU string if exposed
   by WebGL, current scene buffer dimensions, and the latest FPS and p95 frame
   interval. A WebGL 2 label alone does not establish GPU acceleration. If it says
   **Software renderer**, the game is drawing triangles on the CPU.
3. Compare the same route across presets: collect the three guns, walk out of
   the arcade, operate a door, fight near the gate, drive and try a night wave.
   Compare the first minute to minute 10 at the same brightness, power mode and
   charging state. Record a pause screenshot at each problem spot. Try Low if
   frame times rise; try High only with headroom.

FPS uses intervals between game frames during play, updated roughly once per
second. p95 is the interval at or below which 95% of those samples fell. Lower is
better; a steady 60 Hz display gives about 16.7 ms, 30 Hz about 33.3 ms. The
counter measures browser frame pacing, not isolated GPU work or input latency.

## Presets and adaptive behavior

| Preset | WebGL pixels / DPR ceiling | Day shadow map | Near filtering | Software play pixels |
| --- | --- | --- | --- | --- |
| Low | 900,000 / 1.25 | 512² | Off | 135,000 |
| Balanced | 1,380,000 / 1.55 | 1024² | 26 m | 185,000 |
| High | 2,050,000 / 2 | 2048² | 35 m | 245,000 |

These are ceilings, not fixed resolutions. A smaller viewport can
use fewer pixels. Software shadows remain static. The game keeps combat ranges
and occluding geometry intact; distant soldier detail varies outside ADS.
When several frames miss budget and the window average exceeds the larger of
112% of the target interval or 24 ms (36 ms software), the game first drops
near shadow filtering where available, then scales
scene dimensions to 85% and 72%. Seven fast windows restore one step. HUD and
touch coordinates stay independent. The night path has no daylight shadow pass.

## Measurements

- **Doors:** precompute which navigation links each panel cuts. Copy the open
  grid and mask all closed panels on change instead of rerasterizing the city.
  The cached grid costs 391,500 bytes. Compared against the old algorithm after
  each of 160 consecutive closures followed by 160 reopenings: identical grids
  at all 320 steps. This comparison exercised graph updates independently of
  occupancy checks; the simulation suite covers actual interactions.
  Three Node runs per version, each with six warmups and 36 measured toggles
  at the arcade north door: median of run medians **6.413 → 0.059 ms**.
- **Mesh memory:** compute face lighting with scalar math and consume actor and
  weapon views from shared scratch storage synchronously. This avoids copying
  746,928 bytes in the sampled combat frame. GPU uploads still occur. The menu
  now assembles its combined mesh in the reusable buffer as well.
- **Submission:** combine contiguous visible ranges of the static city within
  each pass. Captured Balanced WebGL commands were replayed offscreen on native
  Adreno 619 GLES 3.2 at 1350 × 618. All four RGB readbacks matched the baseline
  pixel for pixel. Submitted triangle counts include multiple passes.

| View | Draw calls before → after | Triangles unchanged |
| --- | ---: | ---: |
| Combat | 73 → 26 | 223,914 |
| Driving | 65 → 28 | 186,321 |
| Night | 30 → 15 | 107,649 |
| Cyborg suit | 70 → 24 | 192,832 |

Separate whole-build replay timings varied between runs. To isolate submission
cost, a second test alternated original versus merged draw ranges using the same
shader, buffers and context. After five warmups, 100 replays per variant per view,
including `glFinish`, gave these median times (ms): combat 19.39 → 18.22,
driving 18.16 → 17.30, night 15.64 → 15.37, suit 18.49 → 17.47.

A two-minute native replay rotated the four scenes with a 60 Hz pacing ceiling.
First vs last ten seconds: median command time 16.87 → 15.59 ms, p95 18.73 →
17.89 ms. The `gpuss-0` sensor read 36.8 → 37.6 °C at those window ends.
This short run cannot establish sustained thermal or battery behavior in Chrome.

## Regression checks

- 15 simulation groups, 66 layout checks and 19 axe audits passed. The existing
  Playwright suite ran on `/ProjectGame/` and offline, including repeated fullscreen
  toggles while paused, both orientations, defeat, victory and replay. No reported
  page, console or network errors. Three extra pause-panel axe checks were clean.
- Checked preset persistence, pause time, FPS visibility, resolution reduction and
  recovery. WebGL state tests suppressed draw calls under SwiftShader; native
  readbacks above cover Balanced. Software screenshots cover menus and gameplay.
- Local Lighthouse mobile/desktop: performance **57/77**, accessibility **100/100**,
  best practices **100/100**. Mobile LCP 3.9 s, total blocking time 3.17 s, CLS 0.
  Main-thread startup remains expensive, especially script execution. Profile
  world generation, software initialization and first render separately before
  expanding the city. Lighthouse is a load diagnostic, not an in-game benchmark.

Termux Chromium selects the software renderer because it exposes SwiftShader.
The native replay validates the captured graphics workload, **not** the full
Android Chrome game loop. It excludes browser composition, simulation, HUD and
touch processing. No desktop or live GitHub Pages gameplay measurements.

## Phase 1.5 — Android Chrome field test

Chrome 153 on the Redmi 15 5G reported WebGL 2 via ANGLE, Qualcomm Adreno 619,
OpenGL ES 3.2. All landscape snapshots used Balanced at 1612 × 744 scene pixels
in a 1040 × 480 CSS viewport. This test used a temporary loopback build with a
timing observer. It recorded browser animation-frame intervals during play,
excluding pauses and background time. These are not GPU-only or display timings.

| Recorded activity | Active time | Mean FPS | Median interval | p95 interval | Intervals >50 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Campaign, indoors | 215.91 s | 64.1 | 14 ms | 27.9 ms | 17 |
| Zombies, all locations | 363.46 s | 73.8 | 14 ms | 21.0 ms | 8 |

The last saved sample was paused at 579.38 active seconds: **40,648 intervals,
70.2 FPS overall**. Nine full minutes were recorded, not ten. The first eight
minutes averaged 65.9 FPS; minute nine averaged 92.0. Workloads varied, so the
overall average is not a sustained frame-rate guarantee. No separate outdoor
Campaign or driving sample was recorded. Zombies took precedence over location
and driving in the activity labels.

| Android thermal sensor | At menu | Highest sample | Last pause |
| --- | ---: | ---: | ---: |
| `gpuss-0` | 47.3 °C | 69.4 °C | 63.6 °C |
| `sdm-skin-therm` | 34.3 °C | 46.4 °C | 46.3 °C |
| `battery` | 29.2 °C | 37.9 °C | 37.9 °C |

The skin sensor is a device reading, not an independent surface measurement.
There was no consistent minute-by-minute FPS decline, but the run cannot rule
out throttling. Before raising visual budgets, compare a 60 FPS ceiling against
uncapped Balanced on the same outdoor and driving route from similar starting
temperatures. Check frame pacing and heat together.

## Phase 1.6 — Frame pacing

The **FPS limit** in Help and Pause applies independently of the graphics preset.
60 is the default, including for older saved preferences. Options are 30, 45, 60
and Unlimited. Unlimited removes the game cap; the browser and device still set
the upper bound. The saved `limit` field uses `0` for Unlimited.

`game.js:tick` carries the next frame deadline across display refreshes. A skipped
callback does no simulation, mesh construction, GPU submission or HUD drawing.
On the next game frame, simulation uses the actual elapsed time with the existing
160 ms safety ceiling and substeps. Pauses, the map and hidden tabs cancel pending
frames. The animated WebGL menu runs at 15 FPS for ten seconds, then rests.
Reduced-motion and software menus retain their still presentation.

With synthetic 60, 90, 120 and 144 Hz timestamps, all 16 limit/refresh combinations
produced the expected ten-second frame counts, with no unintended resolution drops.
For example, the 144 Hz case produced 300, 450, 600 and 1,440 frames respectively.
The limiter targets an average rate: individual intervals can vary when the display
refresh rate isn't an integer multiple of the limit.

### Redmi comparison

Android Chrome 153, Adreno 619 WebGL 2, Balanced. A temporary same-device
test runner presented the game in a 1040 × 480 viewport and ran the real game
loop with scripted inputs and audio disabled. All 16 windows ended at 1612 × 744
and quality step 0. Each scene ran in the order 60, Unlimited, Unlimited, 60
for 12 seconds each, excluding the first two seconds per window. The runner
counted rendered game frames, not every browser callback. These were similar
workloads, not identical replays: pickups and actor movement can differ.

| Scene | 60 limit, FPS | Unlimited, FPS | Median discharge current, 60 / Unlimited |
| --- | ---: | ---: | ---: |
| Arcade | 59.91 | 70.55 | 690 / 772 mA |
| Plaza gate | 58.96 | 62.60 | 879 / 940 mA |
| Driving | 59.68 | 66.80 | 915 / 990 mA |
| Night | 59.95 | 69.15 | 728 / 814 mA |
| Combined | 59.62 | 67.27 | 822 / 920 mA |

The cap reduced median **whole-phone** discharge current by about 11% in this
short comparison (24 samples per setting). This does not establish a battery
life gain. Per-window p95 frame intervals were **28 ms capped** versus
**14.1–21.1 ms unlimited**. Intervals over 50 ms: zero capped, two unlimited.
The 60 default favors power over peak smoothness. The skin sensor went from
40.5 to 43.3 °C, peaking at 44.0 °C; battery temperature went from 36.2 to
36.9 °C. Both settings ran in the same three-minute session, so this does not
isolate temperature differences between caps.

Browser regression: 66 layout checks, 19 suite axe audits and three additional
settings audits passed, including offline persistence, pause/resume, fullscreen
and replay checks. Local Lighthouse performance was 71 mobile and 80 desktop;
both scored 100 accessibility and best practices. Mobile startup still recorded
2.41 s total blocking time. The temporary runner and sensor collection are not
part of the shipped game.
