import importlib.util
import unittest
from collections import Counter
from pathlib import Path

SPEC = importlib.util.spec_from_file_location("exportar_dosieres", Path(__file__).with_name("exportar-dosieres-facciones.py"))
assert SPEC and SPEC.loader
module = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(module)


class ExportarDosieresTest(unittest.TestCase):
    def test_cuenta_cartas_y_fichas_y_no_inventa_alcance(self):
        orcs = module.convert("orcos")
        colossi = module.convert("colosos")
        self.assertEqual(len(orcs), 31)
        self.assertEqual(Counter(card["type"] for card in colossi),
                         {"mana": 1, "unit": 15, "instant": 8, "structure": 7, "token": 2})
        self.assertTrue(all(card["range"] is None for card in colossi if card["type"] == "token"))
        self.assertEqual(len({card["id"] for card in orcs + colossi}), 64)

    def test_preserva_los_datos_de_una_carta_y_rechaza_costes_invalidos(self):
        cards = module.convert("orcos")
        card = next(card for card in cards if card["sourceId"] == "cachorro-de-la-horda")
        self.assertEqual((card["attack"], card["health"], card["range"], card["movement"]), (1, 3, 1, 2))
        self.assertEqual(card["cost"], {"generic": 1, "colored": 1})
        self.assertIn("Despojos", card["rules"])
        self.assertIsNone(card["name"])
        with self.assertRaises(ValueError):
            module.parse_cost("1 ámbar", "ceniza")


if __name__ == "__main__":
    unittest.main()
