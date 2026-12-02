"""Regressions for the Dec 2026 cleanup: hub fragment links resolve, and the
Client Delivery page ships no trainer answer key in its public source."""
from __future__ import annotations

import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class HubFragmentLinks(unittest.TestCase):
    def test_hub_fragment_links_land_on_a_real_hub_anchor(self):
        hub_ids = set(re.findall(r'\bid="([^"]+)"', (ROOT / "index.html").read_text(encoding="utf-8")))
        sources = list(ROOT.glob("*.html")) + list((ROOT / "weeks").rglob("*.html")) + list((ROOT / "assets" / "js").glob("*.js"))
        misses = []
        for path in sources:
            text = path.read_text(encoding="utf-8")
            for frag in re.findall(r'index\.html#([A-Za-z][\w-]*)', text):
                if frag not in hub_ids:
                    misses.append(f"{path.relative_to(ROOT)} -> #{frag}")
        self.assertEqual(misses, [], f"{len(misses)} hub links name an id index.html lacks")


class ClientDeliveryAnswerKey(unittest.TestCase):
    def test_public_page_carries_no_hidden_problems_or_facilitator_notes(self):
        text = (ROOT / "client-delivery.html").read_text(encoding="utf-8")
        self.assertNotRegex(text, r"\bhidden:\s*\[")
        self.assertNotRegex(text, r"\bfacilitator:\s*\"")
        self.assertNotIn("wk.hidden", text)
        self.assertNotIn("wk.facilitator", text)


if __name__ == "__main__":
    unittest.main()
