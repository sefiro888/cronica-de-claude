import importlib.util
import unittest
from pathlib import Path

SPEC = importlib.util.spec_from_file_location("art_manifest", Path(__file__).with_name("preparar-manifiesto-arte.py"))
assert SPEC and SPEC.loader
module = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(module)


class PrepararManifiestoArteTest(unittest.TestCase):
    def test_relaciona_los_borradores_sin_aprobar_ninguno(self):
        manifest = module.build_manifest()
        entries = manifest["entries"]
        self.assertEqual(len(entries), 219)
        self.assertEqual(len({entry["id"] for entry in entries}), 219)
        self.assertTrue(all(entry["approved"] is False for entry in entries))
        self.assertTrue(all(entry["faction"] == "colosos" for entry in entries if not entry["exists"]))
        self.assertEqual(manifest["identical_files"], [])

    def test_no_pierde_el_original_de_una_ilustracion_corregida(self):
        entries = module.build_manifest()["entries"]
        card = next(entry for entry in entries if entry["id"] == "orcos-rufian-de-primera-linea")
        self.assertTrue(card["exists"])
        self.assertTrue(card["candidate"].endswith("-corregida.webp"))
        self.assertTrue(any(path.endswith("/rufian-de-primera-linea.webp") for path in card["alternatives"]))


if __name__ == "__main__":
    unittest.main()
