"""Offline regression tests for the entry format and builder."""
import copy
import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from build import ROOT, build, validate_entries


class BuildTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        shutil.copy(ROOT / "schema.json", self.root)
        shutil.copytree(ROOT / "data", self.root / "data")
        shutil.copytree(ROOT / "site", self.root / "site")
        self.path = self.root / "data/christianity/bible/numbers/numbers-21-2-3.json"
        self.entry = json.loads(self.path.read_text(encoding="utf8"))

    def write(self, entry):
        self.path.write_text(json.dumps(entry), encoding="utf8")

    def test_build(self):
        entries = build(self.root)
        output = self.root / "dist/generated/entries.json"
        self.assertEqual(json.loads(output.read_text(encoding="utf8")), entries)
        first = output.read_bytes()
        build(self.root)
        self.assertEqual(output.read_bytes(), first)
        self.assertTrue((self.root / "dist/index.html").exists())

    def test_duplicate_id(self):
        shutil.copy(self.path, self.path.with_name("other.json"))
        with self.assertRaisesRegex(ValueError, "duplicate ID"):
            validate_entries(self.root)

    def test_bad_translation_reference(self):
        self.entry["translations"]["fr"]["passages"][0]["originalReference"] = "wrong"
        self.write(self.entry)
        with self.assertRaisesRegex(ValueError, "unknown originalReference"):
            validate_entries(self.root)

    def test_missing_text(self):
        self.entry["passages"][0]["text"] = None
        self.entry["passages"][0].pop("version")
        self.entry.pop("translations")
        self.write(self.entry)
        validate_entries(self.root)

    def test_duplicate_categories(self):
        self.entry["categories"] *= 2
        self.write(self.entry)
        with self.assertRaisesRegex(ValueError, "non-unique"):
            validate_entries(self.root)

    def test_invalid_source(self):
        self.entry["passages"][0]["sources"][0]["url"] = "javascript:alert(1)"
        self.write(self.entry)
        with self.assertRaisesRegex(ValueError, "Validation failed"):
            validate_entries(self.root)

    def test_contradiction_needs_two_passages(self):
        self.entry["type"] = "contradiction"
        self.write(self.entry)
        with self.assertRaisesRegex(ValueError, "Validation failed"):
            validate_entries(self.root)

    def test_rule_categories(self):
        self.entry["type"] = "rule"
        for category in ("prohibition", "not-recommended", "obligation", "permission"):
            with self.subTest(category=category):
                self.entry["categories"] = [category]
                self.write(self.entry)
                validate_entries(self.root)
        self.entry["categories"] = ["obligation", "prohibition"]
        self.write(self.entry)
        validate_entries(self.root)

    def test_invalid_rule_categories(self):
        self.entry["type"] = "rule"
        for categories in ([], ["warfare"], ["permission", "permission"]):
            with self.subTest(categories=categories):
                self.entry["categories"] = categories
                self.write(self.entry)
                with self.assertRaisesRegex(ValueError, "Validation failed"):
                    validate_entries(self.root)

    def test_useless_rules_crown(self):
        self.entry["type"] = "rule"
        self.entry["categories"] = ["prohibition"]
        self.entry["crowns"] = ["useless-rules"]
        self.write(self.entry)
        validate_entries(self.root)
        self.entry["crowns"] = ["invalid-crown"]
        self.write(self.entry)
        with self.assertRaisesRegex(ValueError, "Validation failed"):
            validate_entries(self.root)

    def test_context_and_multiple_categories(self):
        self.entry["categories"].append("warfare")
        self.entry["passages"][0]["context"] = {"before": "Example context for testing."}
        self.write(self.entry)
        validate_entries(self.root)

    def test_failed_build_preserves_output(self):
        build(self.root)
        output = self.root / "dist/generated/entries.json"
        first = output.read_bytes()
        self.path.write_text("invalid json", encoding="utf8")
        with self.assertRaises(ValueError):
            build(self.root)
        self.assertEqual(output.read_bytes(), first)

    def test_duplicate_property(self):
        self.path.write_text('{"id":"a","id":"b"}', encoding="utf8")
        with self.assertRaisesRegex(ValueError, "duplicate JSON property"):
            validate_entries(self.root)


if __name__ == "__main__":
    unittest.main()
