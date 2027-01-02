# Phase 5 — Bacolod plaza reconstruction

Baseline: the completed [Phase 4](PHASE-4.md) working build. `island.js`
builds the new details once for both renderers. The standalone copy is
`Protect-Wella.html`.

## Walking tour

1. Face the plaza from the Gonzaga crossing. The entrance now has pale
   piers, a gallery rail, mouldings, a sun medallion and the street-side
   inscription **Welcome to the City of Bacolod**. The plaza name faces
   the park. Look back across the street for the arcade's sunburst,
   the café's green shutters and the hardware store's ribbed fascia.
2. Follow the inlaid path between the low flowering borders. The mapped
   bandstand has a metal roof, finials and four named fascia panels:
   Haydn, Wagner, Mozart and Beethoven. Both sets of stairs still lead
   onto the checker court's stage.
3. Circle the fountains to see the radial paving, inset water, flared
   basins, jets and figures. The two memorial sites have cast busts and
   plaques. Park lamps and benches have metal trim.
4. Cross Rizal toward San Sebastian Cathedral. The darker stone front,
   open bell towers, gold domes and central rose window distinguish its
   silhouette from the shops. The central portal opens onto a lit nave;
   the flanking timber panels mark solid walls. There are still four
   playable entrances, including the north and side doors.

## References and interpretation

- [Bacolod Public Plaza](https://en.wikipedia.org/wiki/Bacolod_Public_Plaza)
  for the composer names; [2026 entrance photograph](https://commons.wikimedia.org/wiki/File:Bacolod_City_Public_Plaza_Arch_(2026).jpg)
  for the pale portico, inscription, gallery and pediment.
- [San Sebastian Cathedral](https://en.wikipedia.org/wiki/San_Sebastian_Cathedral_(Bacolod))
  and [September 2026 façade photograph](https://commons.wikimedia.org/wiki/File:Bacolod_Cathedral,_Negros_Occidental,_Sep_2026_(2).jpg)
  for tower proportions, arches, stone contrast and circular glazing.
- Original procedural geometry. No photographs, new runtime downloads or
  external models are bundled. The crest, glazing patterns, busts, planter
  details, interiors and shop designs are artistic interpretations. The
  shared figure mesh also appears at existing sites outside the park.
  See Phase 4 for the OSM source, attribution, projection and authored
  gameplay shells.

## Mobile budget

| Measurement | Phase 4 | Phase 5 |
| --- | ---: | ---: |
| Static triangles before signs | 282,429 | 299,561 |
| Static triangles with browser lettering | 295,361 | 304,959 |
| Static vertex upload, bytes | 28,354,656 | 29,276,064 |
| Draw calls across 20 captured views | 15–29 | 15–29 |
| Standalone HTML, bytes | 1,031,855 | 1,041,487 |

The first pass used 317,961 triangles including signs. Combining identical
letter strokes on consecutive scanlines, simplifying flowers, and using
flat path inlays helped remove 13,002 triangles. Four synthetic lettering
masks checked exact coverage, including split and last-row runs.

Draw counts matched individually in all 20 views. Submitted triangles
across passes rose 5.9–11.2% depending on the view (gate: 282,765 →
307,643; combat: 270,035 → 294,839). These counts include repeated shadow
and scene work. They are not frame times. The build is within the Phase
3.5 geometry, buffer, file and draw budgets.

## Verification

- `python -B map/import_plaza.py --check` and all nine importer tests
  passed. All 15 `node mission-check.cjs` simulation groups passed.
  The 17 checked world fields matched Phase 4, including collision blocks,
  navigation grid, doors, seed, windows, lamps and shade sites. The lookout
  mesh matched byte for byte. Terrain vertices were finite with nonzero
  normals and no zero-area triangles.
- `python -B package.py` reproduced the HTML byte for byte in an isolated
  copy. Asset references are inline; OpenStreetMap credit is retained.
- Captured and visually inspected 20 views per renderer: WebGL commands
  replayed on Adreno at 1350 × 618 and Chromium Canvas2D with HUD at
  900 × 412. The comparison includes the approach, close portal, driving,
  combat, shops, interior, night and menu.
