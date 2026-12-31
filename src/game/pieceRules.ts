import { isLegend } from './albaGrillete';
import { BATTLE_CARD_BY_ID as CARD_BY_ID } from './battleCards';
import { isFurious } from './fimbul';
import { sparkEffects } from './goblins';
import { speaksAs, textActive } from './pieceText';
import { lycanDefinition } from './geniosLicantropos';
import type { BoardPiece, CardDefinition, Keyword, MatchState } from './types';

/** La carta de una ficha tal como vale ahora: sin texto si está en silencio y con la cara de su Chispa si la tiró. */
export const pieceDefinition = (piece: BoardPiece): CardDefinition | undefined => {
  const base = CARD_BY_ID[piece.cardId];
  const card = base && lycanDefinition(piece, base);
  // Desertar es perder lo que daba el antiguo pueblo y pasar a ser Proscrita.
  if (card && piece.desertedFrom !== undefined) return { ...card, faction: 'grillete', effects: [], keywords: [] };
  if (card && !textActive(piece)) return { ...card, effects: [], keywords: [] };
  return card && piece.sparkFace ? { ...card, effects: sparkEffects(card.effects, piece.sparkFace) } : card;
};

/**
 * Palabras clave efectivas de una pieza: las suyas de siempre más las que le
 * haya prestado un hechizo este turno. Todo lo que dependa de una palabra
 * clave en combate debe pasar por aquí, no por `card.keywords`, o los
 * préstamos temporales no se notarían.
 */
export const hasKeyword = (piece: BoardPiece, keyword: Keyword): boolean => {
  if (piece.statuses.some((status) => status.kind === 'silenced')) return false;
  if (piece.grantedKeywords?.includes(keyword)) return true;
  if (keyword === 'guard' && piece.grantedGuard) return true;
  const card = pieceDefinition(piece);
  if (card?.keywords.includes(keyword)) return true;
  if (keyword === 'pierce' && isLegend(piece) && (speaksAs(piece, 'pip-la-que-desactiva') || speaksAs(piece, 'torvi-la-que-abrio-la-montana'))) {
    return true;
  }
  // Furor de Fimbul: el Draugr del Túmulo presta Perforar mientras esté
  // malherido. Es un préstamo condicionado a su propia Vida, no a un turno,
  // así que va aparte de `grantedKeywords` (que caduca con el turno).
  if (
    keyword === 'pierce'
    && card
    && isFurious(piece, card)
    && card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'furor-grant-pierce')
  ) {
    return true;
  }
  return false;
};

/** Leyenda de Campeones que se reparte a las unidades aliadas de al lado. */
export const besideLegend = (state: MatchState, piece: BoardPiece, cardId: string): boolean => pieceDefinition(piece)?.type === 'unit'
  && !piece.statuses.some((status) => status.kind === 'silenced')
  && state.board.some((ally) => ally.owner === piece.owner && speaksAs(ally, cardId) && isLegend(ally)
    && Math.abs(ally.position.x - piece.position.x) + Math.abs(ally.position.y - piece.position.y) === 1);

/** Guardia propia, prestada o contagiada por Don Rodrigo hecho Leyenda. */
export const hasGuard = (state: MatchState, piece: BoardPiece): boolean =>
  hasKeyword(piece, 'guard') || besideLegend(state, piece, 'don-rodrigo-alferez-sin-bandera');
