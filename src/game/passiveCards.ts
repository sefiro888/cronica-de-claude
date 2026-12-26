import { CARD_BY_ID } from './cards';

/**
 * Cartas que llevan impresa alguna de estas pasivas. La IA pregunta por ellas
 * miles de veces por turno: mejor una lista hecha que recorrer los efectos de
 * cada ficha de la mesa para acabar viendo que nadie la tiene.
 *
 * Que una carta esté en la lista no dice que la pasiva valga ahora mismo: el
 * Silencio la apaga. Sirve para descartar deprisa, no para dar por hecho.
 */
export const cardsWithPassive = (...ids: readonly string[]): ReadonlySet<string> => new Set(Object.values(CARD_BY_ID)
  .filter((card) => card.effects.some((effect) => effect.kind === 'passive' && ids.includes(effect.id)))
  .map((card) => card.id));
