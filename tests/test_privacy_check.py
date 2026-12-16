# privacy-check: ignore-file (contains fake secrets on purpose)
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
import privacy_check as pc  # noqa: E402


def names(text, rules):
    return {name for _, name, _ in pc.findings_in_text(text, rules)}


class PrivacyCheckTest(unittest.TestCase):
    def setUp(self):
        self.rules = pc.load_rules(Path(tempfile.mkdtemp()))  # no local blocklist

    def test_detects_secrets(self):
        fake = "sk-ant-" + "a1B2c3D4e5F6g7H8i9J0kLmN"
        self.assertIn("Anthropic API key", names(f"key: {fake}", self.rules))
        self.assertIn("GitHub token", names("ghp_" + "A" * 36, self.rules))

    def test_detects_personal_data(self):
        found = names("write to jane.doe@gmail.com or +34 612 345 678, files in C:\\Users\\jane\\Docs", self.rules)
        self.assertIn("email address", found)
        self.assertIn("phone number", found)
        self.assertIn("Windows user path", found)

    def test_allows_placeholders_and_dates(self):
        text = "C:\\Users\\you\\brain · 2026-12-16 · v1.32.2 · contact@example.com · 12345678"
        self.assertEqual(names(text, self.rules), set())

    def test_blocklist(self):
        root = Path(tempfile.mkdtemp())
        (root / "privacy.local.json").write_text('{"blocklist": ["acme-corp"]}', encoding="utf-8")
        rules = pc.load_rules(root)
        self.assertTrue(names("We worked for ACME-CORP last year", rules))
        self.assertFalse(names("acme-corporation is a different word", rules))

    def test_scan_folder(self):
        folder = Path(tempfile.mkdtemp())
        (folder / "note.md").write_text("call me: 612 345 678\n", encoding="utf-8")
        (folder / "node_modules").mkdir()
        (folder / "node_modules" / "x.md").write_text("me@mail.com", encoding="utf-8")
        report = pc.scan_folder(folder, self.rules)
        self.assertEqual(len(report), 1)
        self.assertIn("note.md:1", report[0])


if __name__ == "__main__":
    unittest.main()
