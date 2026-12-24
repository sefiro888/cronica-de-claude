import { describe, expect, it } from 'vitest';
import { CARD_BY_ID } from './cards';
import { STARTER_DECKS } from './decks';
import type { CardDefinition } from './types';

/**
 * La vara: lo que suele traer una unidad por lo que cuesta. Sale de todas las
 * unidades del juego antes de ningún ajuste (Ataque + Vida = 1,23 + 1,71 · coste).
 *
 * Existe por un fallo nuestro: el 24 de diciembre de 2026 se abarató casi todo
 * el mazo de Colosos porque la IA no sabía ganar con él, y en una partida de
 * verdad llenaba la mesa con el triple de criaturas que nadie. Si un pueblo
 * pierde, se arregla su mazo o cómo lo juega la IA; no se regalan criaturas.
 */
const MOST = 1.6;
const LEAST = -1.6;
/** Los Colosos son pocos y enormes, y sus superdepredadores pierden Vida si no cazan. */
const MOST_COLOSSI = 2.5;
const total = (card: CardDefinition): number => card.cost.generic + Object.values(card.cost.colored).reduce((sum, amount) => sum + (amount ?? 0), 0);
const surplus = (card: CardDefinition): number => (card.attack ?? 0) + (card.health ?? 0) - (1.23 + 1.71 * total(card));

describe('ningún pueblo saca criaturas de saldo', () => {
  it.each(STARTER_DECKS.map((deck) => [deck.faction, deck] as const))('el mazo de %s da un cuerpo normal por su Esencia', (faction, deck) => {
    const units = deck.cards.flatMap((entry) => {
      const card = CARD_BY_ID[entry.cardId];
      return card?.type === 'unit' ? Array.from({ length: entry.count }, () => card) : [];
    });
    const average = units.reduce((sum, card) => sum + surplus(card), 0) / units.length;
    expect(average).toBeLessThan(faction === 'colosos' ? MOST_COLOSSI : MOST);
    expect(average).toBeGreaterThan(LEAST);
  });

  it('ninguna unidad suelta se sale más de cinco puntos', () => {
    // Las piezas únicas de seis de coste o más pueden pasarse: solo hay una y tarda en llegar.
    const bargains = Object.values(CARD_BY_ID).filter((card) => card.type === 'unit' && total(card) > 0 && surplus(card) > (card.unique ? 5 : 3.7));
    expect(bargains.map((card) => card.id)).toEqual([]);
  });
});
