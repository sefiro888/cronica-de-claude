import importlib.util
import unittest
from pathlib import Path

SPEC = importlib.util.spec_from_file_location("mazos_borrador", Path(__file__).with_name("preparar-mazos-borrador.py"))
assert SPEC and SPEC.loader
module = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(module)


class PrepararMazosTest(unittest.TestCase):
    def test_cada_mazo_tiene_20_fuentes_y_30_cartas_sin_duplicados(self):
        all_cards = [card for faction, (symbol, source) in module.exporter.FACTIONS.items()
                     for card in module.exporter.export_faction(faction, symbol, source)]
        all_cards += [card for faction in ("orcos", "colosos") for card in module.dosiers.convert(faction)]
        for faction in module.COMMANDERS:
            deck = module.build_deck(faction, all_cards)
            self.assertEqual(sum(entry["count"] for entry in deck["cards"]), 50)
            self.assertEqual(deck["cards"][0]["count"], 20)
            self.assertEqual(len(deck["cards"]), 31)
            self.assertTrue(all(entry["count"] == 1 for entry in deck["cards"][1:]))
            self.assertFalse(any("cria-de-" in entry["cardId"] for entry in deck["cards"]))

    def test_rechaza_catalogo_incompleto_o_repetido(self):
        cards = module.exporter.export_faction("hongos", *module.exporter.FACTIONS["hongos"])
        with self.assertRaises(ValueError):
            module.build_deck("hongos", cards[:-1])
        with self.assertRaises(ValueError):
            module.build_deck("hongos", cards[:-1] + [cards[-2]])


if __name__ == "__main__":
    unittest.main()
