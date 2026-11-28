import importlib.util
import unittest
from pathlib import Path

SCRIPT = Path(__file__).with_name("exportar-borradores-facciones.py")
SPEC = importlib.util.spec_from_file_location("exportar_borradores", SCRIPT)
assert SPEC and SPEC.loader
module = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(module)


class ExportacionBorradoresTest(unittest.TestCase):
    def test_cinco_catalogos_y_colision_de_nombres(self):
        cards = [card for faction, (symbol, source) in module.FACTIONS.items()
                 for card in module.export_faction(faction, symbol, source)]
        self.assertEqual(len(cards), 155)
        self.assertEqual(len({card["id"] for card in cards}), 155)
        shields = [card for card in cards if card["name"] == "Portador del Gran Escudo"]
        self.assertEqual({card["id"] for card in shields},
                         {"enanos-portador-del-gran-escudo", "minotauros-portador-del-gran-escudo"})
        self.assertTrue(all(card["rules"] and card["flavor"] for card in cards))

    def test_costes_no_se_interpretan_con_la_esencia_equivocada(self):
        self.assertEqual(module.parse_cost("2G+1B", "B"), {"generic": 2, "colored": 1})
        self.assertEqual(module.parse_cost("1M", "M"), {"generic": 0, "colored": 1})
        for invalid in ("-1B", "1M", "1G+1B extra"):
            with self.assertRaises(ValueError):
                module.parse_cost(invalid, "B")


if __name__ == "__main__":
    unittest.main()
