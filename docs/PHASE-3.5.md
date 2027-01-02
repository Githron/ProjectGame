# Phase 3.5.1 — Rounded edges, curved geometry and smooth shading

Baseline: completed [Phase 3.2](PHASE-3.md) working build.

## Changes

- **32-byte interleaved vertex layout (`geometry.js`)**: kept `vec3 pos` and
  `vec4 color+material` (with face shade preserved for `software.js`) and added
  a packed `snorm8x3` normal plus a zero pad byte at offset 28. Scaling unit
  normals by 126 avoids Int8 wraparound at axis-aligned normals; pad byte 0
  ensures the float32 exponent is at most `0x01` (never NaN/Inf).
- **Per-vertex smooth normals (`render.js`)**: replaced `cross(dFdx(wp), dFdy(wp))`
  in the fragment shader with interpolated `mediump vec3 vnorm`, flipped by
  `gl_FrontFacing` for double-sided faces. `spotMesh` remains 28-byte stride and
  disables vertex attribute 2.
- **Software compatibility (`software.js`)**: updated triangle read stride from
  21 to 24 floats; lighting and shading remain flat per face with no inner-loop
  overhead.
- **Curved and beveled primitives (`geometry.js`)**:
  - `bevelBox()`: 44-triangle chamfered box (6 flat main faces, 12 edge bevel
    strips blending normals between adjacent faces, 8 corner triangles).
  - `dome()`: smooth latitude/longitude hemisphere or full ellipsoid with exact
    analytical outward normals.
  - `tube()` / `barrel()`: smooth radial side normals tilted by taper slope,
    sharp flat cap normals.
  - `stone()`: smooth ellipsoid normals for `n >= 5` with zero added triangles.
- **Hero landmarks (`island.js`)** (colliders, navigation grid, entities and
  map `seed` unchanged):
  - Plaza gate piers, column bases/trims, cornice and lintel trims beveled;
    angular pediment medallions replaced by 16-sided smooth discs.
  - Bandstand column capitals/bases raised to 12 sides to match shafts; cornice
    medallions and roof finial replaced with smooth `dome()`.
  - Monument heads replaced with smooth `dome()`; limbs raised to 10 sides.
  - Cathedral bell tower domes replaced with smooth 16 × 6 curved `dome()`
    geometry, drums raised to 16 sides, and arch mouldings upgraded to 12-segment
    `tube()` rings (capped to prevent wedge gaps at mitered joints).
  - Capitol and NGC columns raised to 12 sides, NGC drum and splash upgraded
    with smooth `dome()`, Old City Hall piers beveled.
  - Garden wall copings and pier caps beveled; park light globes replaced with
    smooth `dome()` ellipsoids, bases/caps raised to 10 sides, benches beveled.

## Static geometry and memory

- Static triangles: 262,271 → 274,917 (+12,646, +4.82%).
  - `plazaCore`: +2,956, `city`: +3,688, `plazaCover`: +5,136,
    `capitolHub`: +352, `oldCityHallHub`: +128, `ngcHub`: +386.
- Static vertex buffer: 21.01 MB → 25.17 MB (+4.16 MB).
- Draw calls per scene (WebGL 2): unchanged (`drive` 29, `gate` 29, `combat` 26,
  `night` 15, `arcade` 25, `path` 25).
- Standalone offline build (`Protect-Wella.html`): 1,012,846 → 1,018,094 bytes
  (+5,248 bytes).

## Verification

- World parity audit matched Phase 3.2 exactly: `grid` (391,500), `seed`
  (`2614171595`), `blocks` (2,120), `buildings` (76), `lamps` (34), `towers` (3),
  `doors` (160), `windows` (114), `upperFloors` (9), `streets` (34),
  `districts` (12).
- `node mission-check.cjs`: passed all 15 simulation groups plus new checks for
  packed 32-byte layout (pad byte 0, unit normals), `bevelBox()` triangle count
  and bounds, `dome()` count, and `tube()` smooth side vs flat cap normals.
  Note: one earlier run hit a transient assertion failure at
  `mission-check.cjs:866` (`player shot clears low wall from eye`); rerun passed
  cleanly and `mission.js`, colliders, grid and seed are unchanged.
- Captured 16 scenes on both native Adreno 619 replay (1350 × 618) and software
  Canvas2D (900 × 412) with zero WebGL, shader, or console errors. Quantitative
  diff checks confirmed zero dark-drop defects across `gate`, `wall`, `plaza`,
  `cathedral`, `night` and `combat`.
  - Largest visual shifts (WebGL 2 `changed>4px`): `gate` 13.6%, `firing` 11.5%,
    `combat` 11.3%, `wall` 10.6%, `night` 10.3%, `plaza` 5.9%, `drive` 4.9%.
  - Paired Adreno 619 native replay (50 alternating pairs after 5 warm-up pairs,
    median / p95 ms, Phase 3.2 → Phase 3.5.1):
    - `drive`: 8.36 / 10.76 → 8.60 / 9.44
    - `gate`: 9.02 / 11.65 → 9.67 / 11.58
    - `combat`: 8.90 / 11.31 → 9.07 / 10.54
    - `night`: 7.35 / 9.06 → 7.71 / 9.91
    - `arcade`: 8.22 / 9.91 → 8.56 / 10.02
    - `path`: 8.34 / 9.84 → 8.62 / 10.19
  - Rejected a `caps=false` arch trim experiment after detecting 58 pixels with
    wedge gaps (>20 RGB delta) in `cathedral.png`.
- Playwright suite: `qa` smoke test (0 errors), WebGL fallback checks (`loss`,
  `shader`, `none` all OK), `check.cjs` passed 66 layout checks and 19 axe
  audits plus 844/1280/360 offline playthroughs with zero browser errors.

## Phase 3.5.1 device acceptance

Redmi 15 5G, Android Chrome 153, WebGL 2 via ANGLE on Adreno 619. The same
Balanced/60 route ran in the order 3.2 → 3.5.1 → 3.5.1 → 3.2. All 20 windows
completed in 182.8 seconds including warm-up and page transitions.

| Scene | Phase 3.2 FPS | Phase 3.5.1 FPS |
| --- | ---: | ---: |
| Driving | 59.90 | 59.96 |
| Arcade | 59.91 | 59.73 |
| Plaza gate | 59.38 | 59.11 |
| Night | 59.90 | 59.74 |
| Combined | 59.80 | 59.70 |

All 20 windows ended at 1612 × 744 with full Balanced quality (`qualityStep: 0`),
a 28 ms p95 frame interval, and zero measured intervals over 50 ms. Warm
startup was 714 ms in Phase 3.2 and 752 ms in Phase 3.5.1 (`renderer` ~250 ms
in both). The 0.10 FPS combined difference sits at the 60 FPS cap, confirming
the bevels, domes and per-vertex smooth normals stay within the mobile budget
on this route.

Across both builds, `sdm-skin-therm` rose from 45.0 to a peak of 48.5 °C and
battery from 41.2 to 41.9 °C. The recorded run is
`$PREFIX/tmp/opencode/plaza351.kGzyCH/phone-cbcd85cb-ef09-4275-8748-53df1f0bce83.json`.

## Limitations and pending checks

- Direct visual pixel inspection of screenshots was unavailable in this session
  because the bridge offloaded image reads; verification used numeric pixel
  diffs and the generated side-by-side board for human review:
  `$PREFIX/tmp/opencode/plaza351.kGzyCH/geometry-comparison.jpg`.
- Lighthouse was skipped to avoid pushing thermals further (skin reached
  47.7 °C, battery 41.1 °C after the Playwright suite).
- Long-session thermal behavior, battery drain, and the transient
  `mission-check.cjs:866` test flake remain unverified/open.

# Phase 3.5.2 — Human proportions and character models

Baseline: completed Phase 3.5.1 working build.

## Changes

- **Smooth elliptical `loft()` primitive (`geometry.js`)**: slices `[y, rx, rz, cz]`
  bottom to top with central-difference height tangents and analytical ellipse
  tangents, producing outward CCW winding, smooth per-vertex normals, optional
  pole closure, and flat end caps when requested.
- **Soldier and distant LOD (`models.js`)**:
  - Replaced boxy torso/head/boot/helmet blocks with a 7-slice elliptical torso
    (pelvis → waist → chest → trapezius), snug beveled plate carrier/backpack,
    anatomical 7-slice head with tapered jaw/chin, lower face mask, curved
    ballistic helmet dome + nape skirt, neck, deltoid shoulders, rounded knee/elbow
    joints, gloves, and beveled boots with rounded toe caps. Removed hidden
    interior tube caps and kept micro-clips/buckles as `box()`.
  - Head spans ~`1.53–1.95 m` with helmet (`~1:6.5` ratio; aligned with
    `mission.js` `headMin=1.52, top=2.00`). Slimmed `Wella` frame (`wScale=0.88`),
    updated flowing scarf/ponytail anchor, and preserved team markings, rifle
    grip anchors, and `team` fist-bump hand positions.
  - Upgraded `distantSoldier()` with uncapped tapered limbs, lofted torso, and
    dome head/helmet matching `soldier()` proportions to reduce LOD popping.
- **Civilians (`models.js`)**: replaced stick limbs and faceted `stone(6)`
  head/hair with 2-segment bent legs/arms, rounded knees/elbows/shoulders/hands,
  lofted torso and head, dome hair cap, nose/ears/eyes, beveled shoes, and
  rounded accessories (`shop` bag, `travel` backpack, `sightsee` cap/camera,
  `vendor` apron).
- **Zombies (`models.js`)**: added distinct variant proportions (`normal`,
  leaner deeper-hunched `runner`, broader muscular `brute`), 2-segment bent
  limbs, lofted gaunt torso and skull, recessed dark brow sockets with glowing
  eyes, and beveled jaw. Head stays within `mission.js` `headMin=1.40, top=1.85`
  (`normal`/`brute` top `1.72 m`, `runner` top `1.67 m`).
- **Pets (`models.js`)**: replaced diamond `stone(8)` bodies/heads with organic
  6-slice lofted torso (rump → tucked waist → deep chest), smooth `dome()`
  heads/spots/paws/eyes/nose, and uncapped leg/tail tubes.

## Character geometry and memory

Static world geometry is unchanged (`274,917` tris, `26,392,032` bytes), and
all `grid`, `seed`, `blocks`, `buildings`, `lamps`, `towers`, `doors`,
`windows`, `upperFloors`, `streets`, and `districts` match Phase 3.5.1 exactly.

| Model | Phase 3.5.1 tris | Phase 3.5.2 tris | Bounds `y` (m) |
| --- | ---: | ---: | --- |
| `soldier(detail=true, fight)` | 2,316 | 2,950 | `0.00..1.95` |
| `soldier(detail=false, fight)` | 1,464 | 2,122 | `0.00..1.95` |
| `soldier(Wella, poster)` | 3,208 | 3,850 | `0.00..1.92` |
| `soldier(Wella, team)` | 1,468 | 1,940 | `0.00..1.88` |
| `soldier(Ron, team)` | 1,256 | 1,712 | `0.00..1.88` |
| `distantSoldier` | 132 | 228 | `0.03..1.89` |
| `civilian` (`shop` / `sightsee`) | 284 / 296 | 714 / 798 | `0.00..1.80` |
| `zombie` (`normal` / `runner` / `brute`) | 276 | 637 | `0.00..1.72` (`1.67` runner) |
| `petModel` (`cat` / `terrier` / `spotted`) | 759 / 899 / 790 | 637 / 726 / 676 | `-0.01..0.68 / 0.69 / 0.98` |

- Standalone offline build (`Protect-Wella.html`): `1,018,094 → 1,025,508` bytes
  (`+7,414` bytes; `models.js +5,603`, `geometry.js +1,811`).
- Draw calls per scene (WebGL 2): unchanged (`drive` 29, `gate` 29, `combat` 26,
  `night` 15, `arcade` 25, `path` 25).

## Verification

- `node mission-check.cjs`: passed all 15 simulation groups plus new `loft()`
  tests (closed-pole count, outward winding matching vertex normals, capped
  flat end normals) and Phase 3.5.1 checks.
- Character vertex audit passed finite positions, `pad === 0`, and unit normals
  across all 14 character variants.
- Captured 14 scenes on both native Adreno 619 replay (`1350 × 618`) and
  software Canvas2D (`900 × 412`), including dedicated close-ups
  (`char_soldier`, `char_civ`, `char_zombie`, `char_pet`) and `menu`, with zero
  WebGL, shader, or console errors.
  - Zero dark-drop pixels across all 14 scenes on both backends; `white=13` in
    `menu.png` are sunlit sky pixels behind the slimmer silhouette (`clock` sway
    also differed slightly between `base` and `first` init times).
  - Paired Adreno 619 native replay (50 alternating pairs after 5 warm-up pairs,
    median / p95 ms, Phase 3.5.1 → Phase 3.5.2):
    - `drive`: `8.30 / 9.95 → 8.49 / 10.18`
    - `gate`: `9.18 / 11.25 → 9.34 / 11.55`
    - `combat`: `8.84 / 11.60 → 9.35 / 12.24`
    - `night`: `7.29 / 10.38 → 7.14 / 10.29`
    - `arcade`: `8.25 / 10.95 → 8.61 / 10.56`
    - `path`: `8.15 / 11.07 → 8.48 / 11.54`
- Playwright suite: `qa` smoke test (0 errors; warm startup `1416 → 1336 ms`),
  WebGL fallback checks (`loss`, `shader`, `none` all OK), `check.cjs` passed
  66 layout checks and 19 axe audits plus `844`/`1280`/`360 offline`
  playthroughs (`errors: []`).

## Phase 3.5.2 device acceptance

Redmi 15 5G, Android Chrome 153, WebGL 2 via ANGLE on Adreno 619. The same
Balanced/60 route ran in the order `3.5.1 → 3.5.2 → 3.5.2 → 3.5.1`. All 20
windows completed in `182.7` seconds including warm-up and page transitions.

| Scene | Phase 3.5.1 FPS | Phase 3.5.2 FPS |
| --- | ---: | ---: |
| Driving | 59.92 | 59.76 |
| Arcade | 59.96 | 59.51 |
| Plaza gate | 58.76 | 58.43 |
| Night | 59.92 | 59.49 |
| Combined | 59.69 | 59.39 |

All 20 windows ended at `1612 × 744` with full Balanced quality
(`qualityStep: 0`), a `28 ms` p95 frame interval, and zero measured intervals
over `50 ms`. Warm startup was `752 ms` in Phase 3.5.1 and `755 ms` in Phase
3.5.2 (`renderer` `246–264 ms` across warm loads). The `0.30 FPS` combined
difference stays well within the mobile 60 FPS budget.

Across both builds, `sdm-skin-therm` rose from `39.7` to a peak of `45.3 °C`
and battery from `36.4` to `38.7 °C`. The recorded run is
`$PREFIX/tmp/opencode/plaza352.V1bEmJ/phone-77679dcb-1f6c-482a-b8ee-5a1d86503fe2.json`.

## Limitations and pending checks

- Direct visual pixel inspection was unavailable in this session (image reads
  were offloaded to files); review the side-by-side board at
  `$PREFIX/tmp/opencode/plaza352.V1bEmJ/characters-comparison.jpg`.
- Lighthouse was skipped to keep thermals controlled (`sdm-skin-therm` reached
  `48.0 °C`, `battery` `42.0 °C` after Playwright).
- Long-session thermal/battery behavior remains unverified.

# Phase 3.5.3 — Detailed vehicles and weapons

Baseline: completed Phase 3.5.2 working build.

## Changes

- **`island.js`** (`+146` bytes): updated static/moving `jeepney()` with beveled
  body, roof, bumpers, and rear step, tubular chrome pillars, dome headlights,
  and 12/10-segment capped wheels/hubs.
- **`models.js`** (`+1,593` bytes): refined `carModel()`, `trafficModel()`
  (`jeep`, `taxi`, `trike`), `chopper()`, `airdrop()`, `weapon()` (`pistol`,
  `shotgun`, `rifle`, `sniper`), `gatling()`, `suitMount()`, and
  `grenadeModel()`. Colliders, world layout, navigation grid, and `seed` are
  unchanged (`Protect-Wella.html` `1,027,247` bytes, `+1,739` over Phase 3.5.2).

## Verification

- Static triangles: `274,917 → 277,029` (`+2,112`, `+0.77%`;
  `26,392,032 → 26,594,784` bytes). All 11 world/grid parity keys matched Phase
  3.5.2. WebGL draw calls unchanged (`drive` 29, `gate` 29, `combat` 26,
  `night` 15, `arcade` 25, `path` 25).
- Dynamic model triangles (`Phase 3.5.2 → Phase 3.5.3`): `carModel`
  `1,396 → 2,020`, `trafficModel(jeep)` / `jeepney` `888 → 1,152`,
  `trafficModel(taxi)` `1,408 → 2,064`, `trafficModel(trike)` `244 → 592`,
  `chopper` `336 → 650`, `airdrop` `632/432 → 972/584` (falling/landed),
  `weapon` `pistol` `124/556 → 260/692`, `shotgun` `528/648 → 768/912`,
  `rifle` `248/1,056 → 520/1,360`, `sniper` `352/964 → 656/1,300`
  (base/detail), `gatling` `1,260 → 1,608`, `suitMount` `412 → 636`,
  `grenadeModel` `120 → 256`.
- Native Adreno 619 replay (`median / p95 ms`, from
  `$PREFIX/tmp/opencode/plaza353.pTpPZx/first-gles/ab.json`):
  - `drive`: `13.14 / 15.95 → 13.23 / 16.48`
  - `gate`: `14.53 / 17.52 → 14.86 / 18.38`
  - `combat`: `13.93 / 17.35 → 13.71 / 16.89`
  - `night`: `11.87 / 13.74 → 11.98 / 15.54`
  - `arcade`: `13.68 / 15.96 → 13.82 / 16.46`
  - `path`: `13.56 / 16.39 → 13.25 / 16.17`
- Captures: 13 scenes × 2 backends (`gles` + `cpu`) showed `0` dark drops and
  `0` white spikes.
- Playwright suite: `qa` smoke (`1,996 → 1,410 ms` software), 3 WebGL fallback
  checks (`loss`, `shader`, `none` OK), `check.cjs` passed 66 layout checks,
  19 axe audits, and `844`/`1280`/`360 offline` playthroughs (`errors: []`).

## Phase 3.5.3 Redmi Chrome run (thermally throttled)

Redmi 15 5G, Android Chrome 153, WebGL 2 via ANGLE on Adreno 619. Order:
`3.5.2 → 3.5.3 → 3.5.3 → 3.5.2`, `183.5 s`. Recorded file:
`$PREFIX/tmp/opencode/plaza353.pTpPZx/phone-f4f442b4-632d-4fac-961d-d8216b0bc887.json`.

The run started already hot (`gpuss-0 65.5 °C`, `sdm-skin-therm 50.9 °C`,
`battery 42.8 °C`) and peaked at `gpuss-0 75.6 °C`, `gpuss-1 73.6 °C`,
`sdm-skin-therm 54.8 °C`, `battery 45.1 °C` (`45.3 °C` immediately after).
Neither build held 60 FPS under this thermal throttling.

| Scene | Phase 3.5.2 FPS (all) | Phase 3.5.3 FPS (all) | 3.5.2 R4 (~54.6 °C) | 3.5.3 R3 (~54.5 °C) |
| --- | ---: | ---: | ---: | ---: |
| Driving | 47.26 | 54.79 | 52.61 / 51.74 | 53.55 / 54.67 |
| Arcade | 48.11 | 54.33 | 51.57 | 53.29 |
| Plaza gate | 44.25 | 47.37 | 46.85 | 46.70 |
| Night | 55.70 | 54.92 | 56.16 | 54.52 |
| Combined | 48.52 | 53.24 | — | — |

- `>50 ms` intervals: `32` (`3.5.2`) vs `13` (`3.5.3`).
- Buffers / quality step: `3.5.2` scaled down across `qualityStep 0–3`
  (`1612×744` → `1161×536`); `3.5.3` stayed at `1612×744` (`qualityStep 0–1`).
- Ready ms: `3.5.2` `[3442, 955]` vs `3.5.3` `[1232, 934]` (warm startup parity:
  `955 → 934 ms`).

## Limitations and pending checks

- **Not a clean 60 FPS acceptance run**: thermal throttling prevented either
  build from reaching 60 FPS. Re-run after cooling (target
  `sdm-skin-therm <= 41 °C`, `battery <= 39 °C`) to confirm full Balanced/60
  acceptance like Phases 3.5.1 and 3.5.2.
- Visually review
  `$PREFIX/tmp/opencode/plaza353.pTpPZx/vehicles-weapons-comparison.jpg`
  (direct image inspection was not performed in this session).
- Lighthouse and long-session thermal/battery checks remain pending.
