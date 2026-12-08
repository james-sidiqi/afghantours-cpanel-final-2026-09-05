"""Check generated public tour pages after running npm run build."""
import csv
import json
from pathlib import Path
import re
import unittest

ROOT = Path(__file__).resolve().parents[2]
DIST = ROOT / "dist"
HREF = "/cultural-experiences/custom-afghan-clothing/"
LABEL = "Afghan tailoring: choose fabric and get measured"


class ArrivalTailoringTests(unittest.TestCase):
    def test_first_activity_every_published_tour(self):
        with (ROOT / "data/tours.csv").open(encoding="utf-8", newline="") as f:
            tours = [row["slug"] for row in csv.DictReader(f) if row["is_active"] == "1"]
        self.assertTrue(tours)
        for slug in tours:
            with self.subTest(tour=slug):
                html = (DIST / "tours" / slug / "index.html").read_text(encoding="utf-8")
                section = re.search(r'<section id="itinerary".*?</section>\s*<section', html, re.S)
                self.assertIsNotNone(section)
                itinerary = section[0]
                self.assertEqual(itinerary.count("data-arrival-tailoring"), 1)
                map_payload = re.search(
                    r'<script[^>]*data-itinerary-map-data[^>]*>(.*?)</script>', itinerary, re.S
                )
                marker = re.search(
                    r'<(?P<tag>li|article)[^>]*data-arrival-tailoring[^>]*>(.*?)</(?P=tag)>',
                    itinerary, re.S
                )
                self.assertIsNotNone(marker)
                self.assertIn(f'href="{HREF}"', marker[0])
                self.assertIn(LABEL, marker[0])
                self.assertIn("after arrival in Kabul", marker[0])
                if marker["tag"] == "article":
                    self.assertIn("Day 1: Arrival in Kabul", marker[0])
                else:
                    day_one = itinerary.rfind("Day 1:", 0, marker.start())
                    self.assertNotEqual(day_one, -1)
                    preceding = itinerary[day_one:marker.start()]
                    self.assertRegex(preceding, r"(?i)arriv")
                    self.assertRegex(preceding, r"<ul[^>]*>\s*$")
                if map_payload:
                    map_days = json.loads(map_payload[1])["days"]
                    for day in map_days:
                        if day["day"] == 1:
                            self.assertTrue(day["summary"].startswith(LABEL))
                        else:
                            self.assertNotIn(LABEL, day["summary"])

    def test_experience_and_sarasiab_are_discoverable(self):
        page = DIST / HREF.strip("/") / "index.html"
        self.assertIn("Custom Afghan Clothing in Kabul", page.read_text(encoding="utf-8"))
        for url in ["cultural-experiences", "experiences", "hubs/kabul-city"]:
            listing = (DIST / url / "index.html").read_text(encoding="utf-8")
            self.assertIn(f'href="{HREF}"', listing)
        cultural_index = (DIST / "cultural-experiences/index.html").read_text(encoding="utf-8")
        self.assertIn('href="/cultural-experiences/sarasiab-village/"', cultural_index)
        self.assertTrue((DIST / "cultural-experiences/sarasiab-village/index.html").exists())


if __name__ == "__main__":
    unittest.main()
