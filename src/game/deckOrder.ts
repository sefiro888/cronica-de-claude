import { CARD_BY_ID } from './cards';
import { deriveSeed, nextRandom, shuffleSeeded } from './random';
import type { CardInstance } from './types';

/** Partes en que se dividen las cartas de acción según su coste: baratas, medias y caras. */
const COST_BANDS = 3;

const costOf = (card: CardInstance): number => {
  const definition = CARD_BY_ID[card.cardId];
  if (!definition || definition.type === 'mana') return 0;
  return definition.cost.generic + Object.values(definition.cost.colored).reduce<number>((sum, amount) => sum + (amount ?? 0), 0);
};

/** Fuentes por facción y cartas de acción por tramos de coste. Llegan ya barajadas: a igual coste, manda el azar. */
const groupsOf = (shuffled: readonly CardInstance[], seed: number): readonly (readonly CardInstance[])[] => {
  const sources = new Map<string, CardInstance[]>();
  const actions: CardInstance[] = [];
  for (const card of shuffled) {
    const definition = CARD_BY_ID[card.cardId];
    if (definition?.type !== 'mana') {
      actions.push(card);
      continue;
    }
    const own = sources.get(definition.faction);
    if (own) own.push(card);
    else sources.set(definition.faction, [card]);
  }
  actions.sort((left, right) => costOf(left) - costOf(right));
  const size = Math.ceil(actions.length / COST_BANDS);
  // La semilla de la partida entra también aquí: con una fija, la carta más cara de cada
  // tramo salía siempre en el mismo turno y muchas únicas no se veían nunca al empezar.
  const bands = Array.from({ length: COST_BANDS }, (_, band) => shuffleSeeded(actions.slice(band * size, (band + 1) * size), deriveSeed(seed, 11 + band)));
  return [...sources.values(), ...bands];
};

/**
 * Baraja sin rachas. Al puro azar, uno de cada cuatro turnos se pasaba sin nada
 * que jugar: fuentes amontonadas, o ninguna, o solo cartas caras al empezar.
 *
 * Cada grupo se reparte por todo el mazo a intervalos regulares, y dentro de su
 * intervalo cada carta cae donde quiera el azar. Así el orden sigue siendo
 * imprevisible, pero cualquier tramo se parece al mazo entero: en diez cartas
 * vienen unas cuatro fuentes y de todo un poco. Vale igual para los dos bandos y
 * para la mano inicial, los robos, el cambio de mano y el cementerio rebarajado.
 */
export const balancedShuffle = (cards: readonly CardInstance[], seed: number): readonly CardInstance[] => {
  let state = deriveSeed(seed, 7);
  const placed: { readonly card: CardInstance; readonly at: number }[] = [];
  for (const group of groupsOf(shuffleSeeded(cards, seed), seed)) {
    group.forEach((card, index) => {
      const step = nextRandom(state);
      state = step.state;
      placed.push({ card, at: (index + step.value) / group.length });
    });
  }
  return placed.sort((left, right) => left.at - right.at).map(({ card }) => card);
};
