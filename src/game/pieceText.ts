import type { BoardPiece } from './types';

/**
 * ¿Sigue valiendo el texto de esta ficha? El Silencio lo borra mientras dura y
 * la Deserción para siempre: quien cambia de bando deja atrás todo lo que le
 * daba su antiguo pueblo.
 *
 * Todo lo que se active mirando qué carta es (`cardId`) tiene que pasar por
 * `speaksAs`; compararlo a pelo dejaba con aura a unidades silenciadas o ya
 * desertadas.
 */
export const textActive = (piece: BoardPiece): boolean => piece.desertedFrom === undefined
  && !piece.statuses.some((status) => status.kind === 'silenced');

export const speaksAs = (piece: BoardPiece, cardId: string): boolean => piece.cardId === cardId && textActive(piece);

/** Lo que una ficha lleva de Vida por encima (o por debajo) de la impresa en su carta. */
export const healthOverPrinted = (piece: BoardPiece): number => piece.commander ? 0 : (piece.formationHealthApplied ?? 0) + (piece.herdHealthApplied ?? 0)
  + (piece.myceliumHealthApplied ?? 0) + (piece.hordeHealthApplied ?? 0) + (piece.shelterHealthApplied ?? 0)
  + (piece.permanentHealthBonus ?? 0) - (piece.permanentHealthPenalty ?? 0);

/** +ataque/+vida para siempre: sube también el máximo, para que se pueda curar hasta ahí. */
export const growForever = (piece: BoardPiece, attack: number, health = attack): BoardPiece => ({
  ...piece,
  attackModifier: piece.attackModifier + attack,
  permanentAttackBonus: (piece.permanentAttackBonus ?? 0) + attack,
  currentHealth: piece.currentHealth + health,
  permanentHealthBonus: (piece.permanentHealthBonus ?? 0) + health,
});
