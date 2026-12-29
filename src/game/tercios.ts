import { carriesOath } from './albaGrillete';
import { BATTLE_CARD_BY_ID as CARD_BY_ID } from './battleCards';
import { speaksAs, textActive } from './pieceText';
import { isBlocked } from './terrain';
import type { BoardPiece, MatchState, Position } from './types';

const apart = (a: Position, b: Position): number => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

/** El puente de Inés: una aliada en diagonal también sostiene el cuadro. */
const bridged = (a: Position, b: Position): boolean => apart(a, b) === 2 && a.x !== b.x && a.y !== b.y;

/** La Formación se deriva del tablero: guardar el bono en la pieza lo dejaría
 * activo después de que un compañero se moviese o fuese destruido. */
export const formationActive = (state: MatchState, piece: BoardPiece, threshold = 2): boolean => {
  if (CARD_BY_ID[piece.cardId]?.type !== 'unit') return false;
  const { commanderId } = state.players[piece.owner];
  const allies = state.board.filter((other) => other.instanceId !== piece.instanceId
    && other.owner === piece.owner
    && CARD_BY_ID[other.cardId]?.type === 'unit'
    && (apart(other.position, piece.position) === 1
      || commanderId === 'ines-de-lujan-maestra-de-puentes' && bridged(other.position, piece.position)));
  const trenches = state.board.filter((other) => other.owner === piece.owner
    && speaksAs(other, 'trinchera')
    && Math.abs(other.position.x - piece.position.x) + Math.abs(other.position.y - piece.position.y) === 1).length;
  const required = commanderId === 'farnesio-duque-de-parma' ? 1 : threshold;
  return allies.length + trenches >= required;
};

export const hasFormation = (piece: BoardPiece): boolean => textActive(piece) && Boolean(piece.grantedFormation ||
  CARD_BY_ID[piece.cardId]?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'formation'));

/** Los bonos de ataque se calculan con las posiciones actuales: al moverse o
 * morir una aliada no debe permanecer un modificador guardado en la ficha. */
export const formationAttackBonus = (state: MatchState, piece: BoardPiece): number => {
  if (CARD_BY_ID[piece.cardId]?.type !== 'unit') return 0;
  const active = hasFormation(piece) && formationActive(state, piece);
  const captains = active ? state.board.filter((ally) => ally.owner === piece.owner && speaksAs(ally, 'capitan-de-infanteria')).length : 0;
  const corporals = state.board.filter((ally) => ally.owner === piece.owner && speaksAs(ally, 'cabo-de-escuadra')
    && Math.abs(ally.position.x - piece.position.x) + Math.abs(ally.position.y - piece.position.y) === 1).length;
  const flying = textActive(piece) && (CARD_BY_ID[piece.cardId]?.keywords.includes('flying') || piece.grantedKeywords?.includes('flying'));
  const pines = flying ? state.board.filter((ally) => ally.owner === piece.owner && speaksAs(ally, 'el-pino-que-llega-al-cielo')).length : 0;
  return (active ? 1 : 0) + captains + corporals + pines;
};

/** Las únicas cartas que dan Vida a otras mientras están en mesa. Sin ninguna, no hay nada que sumar. */
export const HEALTH_AURAS: ReadonlySet<string> = new Set(['fragua-de-ilmarinen', 'el-pino-que-llega-al-cielo', 'fuerte-de-estrella', 'faro-del-juramento']);

export const continuousHealthBonus = (state: MatchState, piece: BoardPiece): number => {
  const card = CARD_BY_ID[piece.cardId];
  if (card?.type !== 'unit') return 0;
  if (!state.board.some((ally) => HEALTH_AURAS.has(ally.cardId))) return formationHealthBonus(state, piece);
  const flying = textActive(piece) && (card.keywords.includes('flying') || piece.grantedKeywords?.includes('flying'));
  const oath = piece.desertedFrom === undefined && carriesOath(piece, card);
  return formationHealthBonus(state, piece) + state.board.filter((ally) => ally.owner === piece.owner && textActive(ally) &&
    (ally.cardId === 'fragua-de-ilmarinen' ||
      (ally.cardId === 'el-pino-que-llega-al-cielo' && flying) ||
      ((ally.cardId === 'fuerte-de-estrella' || (ally.cardId === 'faro-del-juramento' && oath))
        && Math.abs(ally.position.x - piece.position.x) + Math.abs(ally.position.y - piece.position.y) === 1))).length;
};

/** Solo las unidades en Formación reciben el +2 y las auras de Vida; el
 * máximo se recalcula al cambiar el tablero, no al entrar la carta. */
export const formationHealthBonus = (state: MatchState, piece: BoardPiece): number => {
  if (!hasFormation(piece) || !formationActive(state, piece)) return 0;
  return 2 + state.board.filter((ally) => ally.owner === piece.owner && textActive(ally)
    && (ally.cardId === 'alferez-de-la-cruz' || ally.cardId === 'capitan-de-infanteria')).length;
};

export const hasDischarge = (state: MatchState, piece: BoardPiece): boolean => textActive(piece) && Boolean(piece.grantedDischarge ||
  CARD_BY_ID[piece.cardId]?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'discharge') ||
  (hasFormation(piece) && formationActive(state, piece) && state.board.some((ally) => ally.owner === piece.owner && speaksAs(ally, 'el-gran-capitan'))));

/** Descarga solo atraviesa unidades amigas, nunca estructuras, enemigos ni
 * ruinas. El resultado es derivado y no altera la línea de movimiento normal. */
export const dischargeLine = (state: MatchState, attacker: BoardPiece, to: Position): { clear: boolean; throughAlly: boolean } => {
  const from = attacker.position;
  if ((from.x !== to.x && from.y !== to.y) || (from.x === to.x && from.y === to.y)) {
    return { clear: false, throughAlly: false };
  }
  const dx = Math.sign(to.x - from.x);
  const dy = Math.sign(to.y - from.y);
  let throughAlly = false;
  for (let x = from.x + dx, y = from.y + dy; x !== to.x || y !== to.y; x += dx, y += dy) {
    if (isBlocked(state, { x, y })) return { clear: false, throughAlly: false };
    const occupant = state.board.find((piece) => piece.position.x === x && piece.position.y === y);
    if (!occupant) continue;
    if (occupant.owner !== attacker.owner || CARD_BY_ID[occupant.cardId]?.type !== 'unit') {
      return { clear: false, throughAlly: false };
    }
    throughAlly = true;
  }
  return { clear: true, throughAlly };
};
