import pathlib
import re
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]


class ModelAccessPageTest(unittest.TestCase):
    """Criteria for PR 66 (Friday deliverables become the brownfield asks).

    AC-W1D5-1: Week 1 Day 5 deliverable names JVM-101, a real Claude Haiku 5.5
               call through the FDE program gateway, and links the Model access page.
    AC-W1D5-2: Week 1 Day 5 keeps the rewritten lesson's names.
    AC-W3W6-1: Weeks 3-6 Day 5 no longer ask for inert agents or provider-free demos.
    AC-MA-1:   the Model access page uses the key routes and shows a key once, never stored.
    AC-MA-2:   the Model access page names claude-haiku-5-5, not Haiku 4.5.
    """

    def setUp(self) -> None:
        self.page = (ROOT / "model-access.html").read_text()

    def test_page_uses_the_gateway_key_routes_with_the_session_bearer(self) -> None:
        # AC-MA-1
        for route in ('"/gateway/key"', '"/gateway/key/revoke"'):
            self.assertIn(route, self.page)
        self.assertRegex(self.page, r'Authorization:\s*"Bearer "\s*\+\s*\w+')

    def test_key_is_shown_once_and_never_stored_in_the_browser(self) -> None:
        # AC-MA-1
        self.assertNotIn("localStorage.setItem", self.page)
        self.assertNotIn("innerHTML", self.page)
        self.assertIn("won't be shown again", self.page)

    def test_week_one_friday_deliverable_links_the_page(self) -> None:
        # AC-W1D5-1
        week1 = (ROOT / "weeks" / "w01" / "d5.html").read_text()
        self.assertIn('href="../../model-access.html"', week1)
        self.assertIn("Project milestone: LLM API Client (JVM-101).", week1)
        self.assertIn("real call to Claude Haiku 5.5 through the FDE program gateway", week1)

    def test_week_one_friday_keeps_the_rewritten_lesson_names(self) -> None:
        # AC-W1D5-2
        week1 = (ROOT / "weeks" / "w01" / "d5.html").read_text()
        for name in ("Code review, done.", "Friday reference checklist", "Prompt library, submitted."):
            self.assertIn(name, week1)

    def test_page_names_haiku_five_five(self) -> None:
        # AC-MA-2
        self.assertIn('model="claude-haiku-5-5"', self.page)
        self.assertNotIn("claude-haiku-4-5", self.page)

    def test_weeks_three_to_six_no_longer_ask_for_inert_agents(self) -> None:
        # AC-W3W6-1
        for page in ("w03/w03d5.html", "w04/w04d5.html", "w05/w05d5.html", "w06/w06d5.html"):
            text = (ROOT / "weeks" / page).read_text()
            for phrase in ("inert agent", "inert enterprise-tool integration", "no provider call"):
                self.assertFalse(phrase in text, f"{page} still says {phrase!r}")


if __name__ == "__main__":
    unittest.main()
