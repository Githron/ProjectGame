"""Run from the repository root: python -B -m unittest map.test_import_plaza"""
import json
import unittest

from .import_plaza import HERE, bake, check_ring, project


class PlazaImport(unittest.TestCase):
    def setUp(self):
        self.source = json.loads((HERE / "plaza.osm.json").read_text())
        self.sites = json.loads((HERE / "overrides.json").read_text())
        self.ways = {e["id"]: e for e in self.source["elements"] if e["type"] == "way"}

    def test_reference_and_order(self):
        self.assertEqual(project(10.6693668, 122.9464208), [0, 0])
        data, review = bake(self.source, self.sites)
        self.assertEqual(data["park"][0], [-91.4, 58.2])
        self.assertEqual(data["fountains"][0], [-22.9, 31.8])
        self.assertEqual(review["junctions"][655158841], ["araneta", "gonzaga"])
        self.assertEqual(len(review["footprints"]), 54)
        self.source["elements"].reverse()
        self.assertEqual(bake(self.source, self.sites)[0], data)

    def test_conflicting_junction(self):
        self.ways[53442119]["geometry"][0]["lat"] += .0001
        with self.assertRaisesRegex(ValueError, "conflicting OSM node"):
            bake(self.source, self.sites)

    def test_broken_footprint(self):
        for field in ("nodes", "geometry"):
            self.ways[53385500][field].pop()
        with self.assertRaisesRegex(ValueError, "open polygon"):
            bake(self.source, self.sites)

    def test_self_crossing_footprint_with_nonzero_area(self):
        with self.assertRaisesRegex(ValueError, "crossing edges"):
            check_ring([(0,0), (4,3), (4,0), (0,2)], 1)

    def test_overlapping_shop_override(self):
        self.sites["buildings"]["gonzaga-cafe"]["rect"][0] = 20
        with self.assertRaisesRegex(ValueError, "overlapping shells"):
            bake(self.source, self.sites)

    def test_reversed_frontage(self):
        self.sites["frontages"][2]["nodes"].reverse()
        with self.assertRaisesRegex(ValueError, "reversed frontage"):
            bake(self.source, self.sites)

    def test_shop_on_wrong_side_of_road(self):
        self.sites["buildings"]["gonzaga-arcade"]["rect"][1] = 60
        with self.assertRaisesRegex(ValueError, "outside source footprint"):
            bake(self.source, self.sites)

    def test_rotated_stage_order(self):
        for field in ("nodes", "geometry"):
            ring = self.ways[507868033][field]
            ring[:] = ring[1:] + ring[1:2]
        with self.assertRaisesRegex(ValueError, "stair and pillar"):
            bake(self.source, self.sites)

    def test_updated_levels_and_manual_override(self):
        self.ways[159447329]["tags"]["building:levels"] = "2"
        self.ways[53417513]["tags"]["building:levels"] = "3"
        data, _ = bake(self.source, self.sites)
        self.assertEqual(data["plazaBuildings"]["bdo-gonzaga"]["floors"], 2)
        self.assertEqual(data["plazaBuildings"]["central-market"]["floors"], 1)
