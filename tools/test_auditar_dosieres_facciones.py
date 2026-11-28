import importlib.util
import unittest
from pathlib import Path

SCRIPT = Path(__file__).with_name("auditar-dosieres-facciones.py")
SPEC = importlib.util.spec_from_file_location("auditar_dosieres", SCRIPT)
assert SPEC and SPEC.loader
module = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(module)


class AuditDossiersTest(unittest.TestCase):
    def test_orcos_tiene_31_cartas_con_datos(self):
        result = module.audit("orcos")
        self.assertEqual(result["cards_and_tokens"], 31)
        self.assertEqual(result["errors"], [])
        self.assertEqual(result["pending_decisions"], [])

    def test_colosos_separa_las_dos_fichas_y_no_inventa_su_alcance(self):
        result = module.audit("colosos")
        self.assertEqual(result["cards_and_tokens"], 33)
        self.assertEqual(result["errors"], [])
        self.assertEqual(len(result["pending_decisions"]), 2)
        self.assertTrue(all("Alcance" in item for item in result["pending_decisions"]))
        tokens = [entry for entry in result["entries"] if entry["fields"]["Tipo"].startswith("Ficha")]
        self.assertEqual({entry["id"] for entry in tokens}, {"cria-de-cazador", "cria-de-herbivoro"})


if __name__ == "__main__":
    unittest.main()
