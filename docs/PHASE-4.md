# Phase 4 — Offline Bacolod plaza import

The build now derives the plaza from a pinned OpenStreetMap extract and an
explicit table of playable building overrides. The stabilized Phase 3.5
layout is the reference. Detailed landmark reconstruction belongs to Phase 5.

## Rebuild or inspect

Run from the repository root with Python 3. No network, API key or packages
are needed. The browser reads `world-data.js`, not the source JSON.

```sh
python -B map/import_plaza.py --check
python -B -m unittest map.test_import_plaza
```

To inspect all projected building rings and junctions, run
`python -B map/import_plaza.py --check --review plaza-review.json` with a
new output path. This is local `(x,z)` JSON, **not geographic GeoJSON**.
Footprint keys are OSM way IDs. Junction keys are OSM node IDs; values
list the corresponding entries in `plazaRoads`.

After a reviewed data or override edit:

```sh
python -B map/import_plaza.py
python -B map/import_plaza.py --check
python -B -m unittest map.test_import_plaza
node mission-check.cjs
python -B package.py
```

The last two commands use the local simulation and packaging helpers.
Only the marked block in `world-data.js` is generated. Keep road order
stable: `island.js` uses it to choose road widths and details. Recheck
traffic, door access, loot, collision, navigation, both renderers and the
offline copy before accepting a changed layout.

## Source and coordinate convention

- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
  [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The source
  extract and derived geographic data are available under ODbL. Retain
  the in-game Help credit and make the corresponding source, overrides
  and transformation available with distributions.
- `map/plaza.osm.json` is the project's saved Overpass JSON extract
  (OSM base timestamp `2026-12-30T12:24:17Z`, 88 ways, 6 nodes). The
  original query was not recorded. This is a selected snapshot, not a
  claim of current survey accuracy or comprehensive city coverage.
- `map/import_plaza.py` uses the existing local convention: east and south
  offsets from 10.6693668° N, 122.9464208° E at 111,320 m/degree, with
  longitude scaled by cosine of the origin latitude. Rotate by −22.5°
  in the east/south plane, then round to 0.1 m. This precision reproduces
  the game coordinates; it does not imply 10 cm accuracy on the ground.
- To refresh, supply Overpass ways with ordered node IDs, full `geometry`
  and tags, plus the individual fountain and sculpture nodes. Preserve
  attribution and timestamp. Review ID splits, road endpoints, node
  order and footprint changes against the pinned version. A changed
  reference should fail checks until deliberately reconciled.

## Imported versus authored

| Feature | Source and treatment |
| --- | --- |
| Plaza | Park way `53385483`, bandstand `507868033`, checkered floor `507868035`; four fountain and two sculpture nodes. The bandstand floor and stairs depend on its vertex order. |
| Roads | Six local routes from ten OSM way segments: Rizal, Gatuslao, Gonzaga, San Juan, Araneta and Cuadra. Six junctions by shared node ID: four corners, Araneta/Gonzaga and Cuadra/Gatuslao. Traversal order draws the mesh; it does not encode one-way restrictions. |
| Buildings | All 54 building rings validated and available in the review export. The playable scene uses nine rectangular shells and 16 frontage records linked to 23 distinct ways, plus the bandstand outline. Unselected rings are not additional colliders. |
| Overrides | `map/overrides.json` holds shell `[x,z,width,length]`, reason, source way and optional floor count. Three frontage edges use pairs of source nodes; 13 use adjusted `[x,z,u,v]` edges to retain the street-facing side and fit existing passages. Depth and color are authored. Ten records take floors from `building:levels`; the rest specify estimates or gameplay choices. |
| Outside this import | Outer routes, simplified groves, crossing markings, entrance, vegetation, props and combat cover remain authored. Compressed district coordinates, including Old City Hall, are not 1:1 control points. |

Way `518831356` is one two-storey block, not three surveyed shops. The
arcade, café and hardware store are separate game spaces within it. The
cathedral nave is axis aligned for the four entrances, and the market
represents the central hall. Doors, loot and decorative meshes remain
gameplay content. Moving a shell requires reviewing those details too.

## Validation against stabilized Phase 3.5

- Nine importer tests cover reference coordinates and input order,
  conflicting node positions, open and self-crossing rings, overlapping
  or misplaced shells, reversed frontages, bandstand stair alignment
  and explicit versus source-derived floor counts. Shell centres must
  be inside source rings; the rectangles need not follow every corner.
- `--check` caught a deliberately stale coordinate in an isolated copy.
  Regeneration reproduced both `world-data.js` and the offline HTML byte
  for byte. The HTML is 1,031,855 bytes (+1,004); it includes the credit
  and no runtime map request.
- 17 world fields matched, including all streets, buildings, collision
  blocks, navigation grid, seed, doors, sites and plaza features. The
  terrain before signs (282,429 triangles, 27,113,184 bytes) and lookout
  (2,974 triangles) matched byte for byte. All 15 simulation groups passed.
- All 11 gameplay views matched the reference pixel for pixel in both
  Adreno replay (1350 × 618) and Canvas2D (900 × 412). The software menu
  matched too. The animated Adreno menu differed; side-by-side inspection
  showed the same composition with motion in the helicopter and scarf.
  Draw calls and their arguments matched across all 12 replay views.
- The served copy matched the workspace. All three WebGL fallback cases
  passed (context loss, shader failure, unavailable WebGL). Playwright
  verified defeat, pickup, victory and replay at 844 and 1280 px locally
  and 360 px offline. All 66 layout checks and 19 axe audits passed.
- Post-run skin and battery readings were 50.2 °C and 44.1 °C. The cooled
  Redmi Chrome Balanced/60 comparison remains pending; the screenshot
  and draw-call checks do not measure sustained FPS.
