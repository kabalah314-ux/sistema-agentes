import datetime as dt
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO / "tools"))
import notebook as nb  # noqa: E402


class NotebookTest(unittest.TestCase):
    def setUp(self):
        self.root = Path(tempfile.mkdtemp())
        shutil.copytree(REPO / "example", self.root, dirs_exist_ok=True)

    def test_example_passes_check(self):
        problems, notes = nb.cmd_check(self.root, dt.date(2026, 3, 20))
        self.assertEqual(problems, 0, notes)
        self.assertIn("corner-cafe: phase Build · active (last activity 2026-03-12)", notes[0])

    def test_inactive_after_three_weeks(self):
        _, notes = nb.cmd_check(self.root, dt.date(2026, 5, 1))
        self.assertIn("inactive", notes[0])

    def test_new_project(self):
        msg = nb.cmd_new(self.root, "garden-shop", "Garden Shop", "2026-04-01")
        self.assertIn("projects/garden-shop", msg)
        folder = self.root / "projects" / "garden-shop"
        for f in nb.NOTEBOOK + ["HARNESS.md"]:
            self.assertTrue((folder / f).exists(), f)
        self.assertIn("# Garden Shop: start here", (folder / "CLAUDE.md").read_text(encoding="utf-8"))
        index = (self.root / "brain" / "INDEX.md").read_text(encoding="utf-8")
        self.assertIn("- [garden-shop](cards/garden-shop.md): Garden Shop · Idea", index)
        self.assertIn("corner-cafe", index, "existing lines are kept")
        log = (self.root / "brain" / "log.md").read_text(encoding="utf-8")
        self.assertTrue(log.index("garden-shop") < log.index("brain created"), "newest on top")
        problems, _ = nb.cmd_check(self.root, dt.date(2026, 4, 2))
        self.assertEqual(problems, 0)

    def test_new_never_overwrites(self):
        with self.assertRaises(SystemExit):
            nb.cmd_new(self.root, "corner-cafe", "Again", "2026-04-01")
        with self.assertRaises(SystemExit):
            nb.cmd_new(self.root, "../escape", "Bad", "2026-04-01")

    def test_check_reports_missing_files(self):
        (self.root / "projects" / "corner-cafe" / "STATUS.md").unlink()
        problems, notes = nb.cmd_check(self.root, dt.date(2026, 3, 20))
        self.assertEqual(problems, 1)
        self.assertIn("MISSING: STATUS.md", notes[0])

    def test_activity(self):
        nb.cmd_activity(self.root, "corner-cafe", "2026-04-09")
        card = (self.root / "brain" / "cards" / "corner-cafe.md").read_text(encoding="utf-8")
        self.assertIn("updated: 2026-04-09", card)


if __name__ == "__main__":
    unittest.main()
