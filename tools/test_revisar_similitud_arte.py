import importlib.util
import tempfile
import unittest
from pathlib import Path

from PIL import Image

spec = importlib.util.spec_from_file_location("similitud_arte", Path(__file__).with_name("revisar-similitud-arte.py"))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class SimilarityTest(unittest.TestCase):
    def test_reports_identical_images_and_missing_without_cross_faction_pairs(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for name in ("a.png", "b.png", "c.png"):
                Image.new("RGB", (16, 16), "purple").save(root / name)
            entries = [{"id": name, "faction": faction, "candidate": name + ".png"}
                       for name, faction in (("a", "hongos"), ("b", "hongos"), ("c", "orcos"), ("d", "hongos"))]
            report = module.find_candidates(entries, root)
            self.assertEqual(report["examined"], 3)
            self.assertEqual(report["missing"], ["d"])
            self.assertEqual([pair["cards"] for pair in report["pairs"]], [["a", "b"]])
            self.assertEqual(report["pairs"][0]["distance"], 0)
            self.assertTrue((root / "a.png").is_file())


if __name__ == "__main__":
    unittest.main()
