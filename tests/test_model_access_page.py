import pathlib
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]


class ModelAccessPageTest(unittest.TestCase):
    def setUp(self) -> None:
        self.page = (ROOT / "model-access.html").read_text()

    def test_page_uses_the_gateway_key_routes_with_the_session_bearer(self) -> None:
        for route in ('"/gateway/key"', '"/gateway/key/revoke"'):
            self.assertIn(route, self.page)
        self.assertIn('Authorization: "Bearer " + t', self.page)

    def test_key_is_shown_once_and_never_stored_in_the_browser(self) -> None:
        self.assertNotIn("localStorage.setItem", self.page)
        self.assertNotIn("innerHTML", self.page)
        self.assertIn("won't be shown again", self.page)

    def test_week_one_friday_deliverable_links_the_page(self) -> None:
        week1 = (ROOT / "weeks" / "w01" / "d5.html").read_text()
        self.assertIn('href="../../model-access.html"', week1)
        self.assertIn("JVM-101", week1)

    def test_weeks_three_to_six_no_longer_ask_for_inert_agents(self) -> None:
        for page in ("w03/w03d5.html", "w04/w04d5.html", "w05/w05d5.html", "w06/w06d5.html"):
            text = (ROOT / "weeks" / page).read_text()
            self.assertNotIn("inert agent", text)
            self.assertNotIn("contains no provider call", text)


if __name__ == "__main__":
    unittest.main()
