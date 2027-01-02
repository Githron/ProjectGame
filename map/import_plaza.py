"""Bake the pinned Overpass out-geom extract into the classic world script."""
import argparse
import json
import math
from pathlib import Path

HERE = Path(__file__).resolve().parent
WORLD = HERE.parent / "world-data.js"
START = "// BEGIN generated plaza"
END = "// END generated plaza"
LAT, LON = 10.6693668, 122.9464208
C, S = math.cos(math.pi / 8), math.sin(math.pi / 8)


def require(condition, message):
    if not condition:
        raise ValueError(message)


def project(lat, lon):
    # Match the game's local east/south convention, not the compressed outer hubs.
    require(abs(lat - LAT) < .005 and abs(lon - LON) < .005, "outside plaza extract")
    east = (lon - LON) * 111320 * math.cos(math.radians(LAT))
    south = (LAT - lat) * 111320
    return [round(east * C + south * S, 1), round(south * C - east * S, 1)]


def check_ring(points, way):
    require(len(points) >= 3 and len(set(map(tuple, points))) == len(points),
            f"way {way}: repeated or missing vertices at 0.1 m precision")
    # Integer decimetres keep collinear edge tests exact.
    p = [(round(x * 10), round(z * 10)) for x, z in points]
    edges = list(zip(p, p[1:] + p[:1]))
    require(sum(x*v - z*u for (x, z), (u, v) in edges) != 0, f"way {way}: zero area")

    def side(a, b, c):
        return (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0])

    for i, (a, b) in enumerate(edges):
        for c, d in edges[i+2:]:
            if a == d:
                continue
            if any(max(a[k], b[k]) < min(c[k], d[k]) or max(c[k], d[k]) < min(a[k], b[k])
                   for k in (0, 1)):
                continue
            require(side(a,b,c)*side(a,b,d) > 0 or side(c,d,a)*side(c,d,b) > 0,
                    f"way {way}: crossing edges")


def bake(source, overrides):
    meta = source["osm3s"]
    require("ODbL" in meta["copyright"] and meta["timestamp_osm_base"], "missing OSM provenance")
    ways, nodes, coords = {}, {}, {}

    def register(key, point):
        require(type(key) is int and key > 0, "invalid node reference")
        pair = point["lat"], point["lon"]
        require(coords.setdefault(key, pair) == pair, f"conflicting OSM node {key}")
        return project(*pair)

    for e in source["elements"]:
        key = e["id"]
        require(type(key) is int and key > 0, "invalid OSM ID")
        if e["type"] == "node":
            require(key not in nodes, f"duplicate node {key}")
            nodes[key] = register(key, e)
        else:
            require(e["type"] == "way" and key not in ways, f"unexpected or duplicate way {key}")
            ids = e["nodes"]
            require(len(ids) == len(e["geometry"]) >= 2, f"way {key}: incomplete geometry")
            points = [register(n, point) for n, point in zip(ids, e["geometry"])]
            ways[key] = (ids, points, e["tags"])

    def ring(key):
        ids, points, _ = ways[key]
        require(ids[0] == ids[-1], f"way {key}: open polygon")
        check_ring(points[:-1], key)
        return points[:-1]

    footprints = {key: ring(key) for key, (_, _, tags) in ways.items() if "building" in tags}
    require(ways[53385483][2].get("leisure") == "park" and
            ways[507868033][2].get("leisure") == "bandstand", "missing plaza anchors")
    # island.js flanks the east stairs at corner 6, using these exact neighbours.
    stage = footprints[507868033]
    require(len(stage) == 10 and stage[5:8] == [[11.7,-.8], [13.1,2.6], [12.2,5.6]],
            "bandstand changed: review stair and pillar alignment")
    data = dict(park=ring(53385483), stage=stage, tiles=ring(507868035),
                fountains=[nodes[k] for k in (6515690075, 6515690078, 6515690079, 6515690080)],
                plazaStatues=[nodes[6515690081], nodes[6515705685]])

    # Order only controls mesh traversal, never infer legal traffic directions from it.
    roads, memberships = {}, {}

    def road(name, *parts):
        route = []
        for key, first, last in parts:
            ids, _, tags = ways[key]
            require(tags.get("highway"), f"way {key}: expected a road")
            a, b = ids.index(first), ids.index(last)
            segment = ids[min(a,b):max(a,b)+1]
            if a > b:
                segment.reverse()
            require(not route or route[-1] == first, f"{name}: disconnected ways")
            route.extend(segment[1:] if route else segment)
        points = [project(*coords[n]) for n in route]
        require(len(points) >= 2 and all(math.dist(a,b) > .4 for a,b in zip(points, points[1:])),
                f"{name}: collapsed road segment")
        roads[name] = points
        for n in route:
            memberships.setdefault(n, set()).add(name)

    nw, ne, se, sw = 675511160, 674412457, 655158700, 677784339
    road("rizal", (53442119, nw, ne))
    road("gatuslao", (1121149438, ne, 6515662675), (51339460, 6515662675, se))
    road("gonzaga", (51339489, sw, 655158841), (332496061, 655158841, se))
    road("sanJuan", (53442124, 7379651326, sw), (53748446, sw, nw), (53748437, nw, 6829881051))
    road("araneta", (51339508, 655158841, 7614360520))
    road("cuadra", (159447255, 675917761, 1715675636))
    junctions = {n: sorted(names) for n, names in memberships.items() if len(names) > 1}
    require(set(junctions) == {nw, ne, se, sw, 655158841, 675917761}, "plaza junctions changed")
    data["plazaRoads"] = roads

    def levels_for(site):
        key = site["way"]
        floors = site["floors"] if "floors" in site else int(ways[key][2].get("building:levels", 0))
        require(type(floors) is int and 1 <= floors <= 5, f"way {key}: invalid floor count")
        return floors

    buildings = {}
    required = {"cathedral", "gonzaga-arcade", "gonzaga-cafe", "gonzaga-hardware",
                "bdo-gonzaga", "gonzaga-ancestral", "bays-center", "central-market", "lopues-araneta"}
    require(overrides["buildings"].keys() == required, "missing or unknown playable building")
    for name, site in overrides["buildings"].items():
        x, z, w, length = site["rect"]
        require(site["reason"].strip() and 5 <= w <= 60 and 5 <= length <= 80,
                f"{name}: invalid shell")
        polygon = footprints[site["way"]]
        crossings = sum((v > z) != (wz > z) and x < a + (z-v)*(b-a)/(wz-v)
                        for (a,v), (b,wz) in zip(polygon, polygon[1:] + polygon[:1]))
        require(crossings % 2, f"{name}: shell centre outside source footprint")
        levels = levels_for(site)
        for other, rect in buildings.items():
            require(abs(x-rect["x"])*2 >= w+rect["w"] or abs(z-rect["z"])*2 >= length+rect["l"],
                    f"overlapping shells: {name} and {other}")
        if name == "cathedral":
            require(levels == 1 and w >= 22 and length >= 70, "nave cannot fit fixed furnishings")
        buildings[name] = dict(x=x, z=z, w=w, l=length, floors=levels)
    data["plazaBuildings"] = buildings
    fronts = []
    for site in overrides["frontages"]:
        ids, points, _ = ways[site["way"]]
        require(("nodes" in site) != ("edge" in site), "choose a node pair or an adjusted edge")
        if "nodes" in site:
            a, b = (points[ids.index(n)] for n in site["nodes"])
        else:
            x, z, u, v = site["edge"]
            a, b = [x,z], [u,v]
        polygon = footprints[site["way"]]
        xs, zs = zip(*polygon)
        require(all(min(xs)-3 <= x <= max(xs)+3 and min(zs)-3 <= z <= max(zs)+3
                    for x,z in (a,b)), f"way {site['way']}: misplaced frontage")
        # frontage() extrudes along (dz, -dx). Reversing the edge builds into the road.
        dx, dz = b[0]-a[0], b[1]-a[1]
        require(sum((x-a[0])*dz - (z-a[1])*dx for x,z in polygon) > 0,
                f"way {site['way']}: reversed frontage")
        levels = levels_for(site)
        require(math.dist(a,b) > 3 and 3 <= site["depth"] <= 80, "invalid frontage")
        color = int(site["color"], 16)
        require(0 <= color <= 0xffffff, "invalid frontage color")
        fronts.append([*a, *b, site["depth"], levels, color])
    require(len(fronts) == len({s["way"] for s in overrides["frontages"]}) == 16,
            "expected 16 distinct street frontages")
    data["plazaFrontages"] = fronts
    review = dict(source=meta, originLatLon=[LAT, LON], rotationDegrees=-22.5,
                  units="local metres (x,z)", footprints=footprints, junctions=junctions,
                  **data)
    return data, review


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="fail on stale generated data, without updating it")
    parser.add_argument("--review", type=Path, help="write projected reference geometry as local JSON")
    args = parser.parse_args()
    data, review = bake(json.loads((HERE/"plaza.osm.json").read_text()),
                        json.loads((HERE/"overrides.json").read_text()))
    text = WORLD.read_text()
    require(text.count(START) == text.count(END) == 1 and text.index(START) < text.index(END),
            "invalid generated section markers")
    lines = [START, "// © OpenStreetMap contributors, ODbL. Rebuild with python -B map/import_plaza.py"]
    for key, value in data.items():
        lines.append(f"const {key}={json.dumps(value, separators=(',', ':'), allow_nan=False)};")
    generated = text.split(START)[0] + "\n".join(lines) + "\n" + END + text.split(END)[1]
    if args.check:
        require(generated == text, "stale world-data.js: run python -B map/import_plaza.py")
    elif generated != text:
        WORLD.write_text(generated)
    if args.review:
        with args.review.open("x") as output:
            json.dump(review, output, indent=2)
            output.write("\n")
    print(f"{len(review['footprints'])} footprints, {len(review['junctions'])} junctions, "
          f"{len(data['plazaBuildings'])} building shells, {len(data['plazaFrontages'])} frontages")


if __name__ == "__main__":
    main()
