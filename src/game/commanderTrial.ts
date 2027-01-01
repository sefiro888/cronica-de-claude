import { BATTLE_CARD_BY_ID } from './battleCards';
import type { BoardPiece, MatchState, PlayerId } from './types';

export const CREATURE_LIMIT = 6;
export const isCommander = (piece: BoardPiece): boolean => piece.commander === true;
export const fieldCommander = (state: MatchState, owner: PlayerId): BoardPiece | undefined =>
  state.board.find(piece => piece.owner === owner && isCommander(piece));
export const creatureCount = (state: MatchState, owner: PlayerId): number => state.board.filter(piece =>
  piece.owner === owner && !isCommander(piece) && BATTLE_CARD_BY_ID[piece.cardId]?.type === 'unit').length;
export const hasCreatureSpace = (state: MatchState, owner: PlayerId): boolean => !state.commanderTrial || creatureCount(state, owner) < CREATURE_LIMIT;
export const emptyNexus = (state: MatchState, owner: PlayerId): boolean => Boolean(state.commanderTrial && fieldCommander(state, owner));

/** El estandarte presta fuerza al ataque declarado; nunca al contragolpe. */
export const bannerAttackBonus = (state: MatchState, attacker: BoardPiece): number => {
  if (!state.commanderTrial || isCommander(attacker) || state.activePlayer !== attacker.owner
    || state.players[attacker.owner].bannerUsedOnTurn === state.turn
    || BATTLE_CARD_BY_ID[attacker.cardId]?.type !== 'unit') return 0;
  const leader = fieldCommander(state, attacker.owner);
  return leader && Math.abs(leader.position.x - attacker.position.x) + Math.abs(leader.position.y - attacker.position.y) === 1 ? 1 : 0;
};

/** Una sola reserva de Vida: también las curas y los costes de facción actualizan la figura. */
export const syncCommanderHealth = (state: MatchState): MatchState => !state.commanderTrial ? state : {
  ...state,
  board: state.board.map(piece => isCommander(piece) && piece.currentHealth !== state.players[piece.owner].nexusHealth
    ? { ...piece, currentHealth: state.players[piece.owner].nexusHealth } : piece),
};

/** I3 · Lo que suma cada comandante a su golpe cuando se bate con el otro. */
export const LEADER_DUEL_BONUS = 2;

/**
 * Duelo de comandantes: vale igual para el golpe y para la respuesta, así que
 * buscarlo es un riesgo y no una ventaja de quien ataca primero. Con +1 el
 * choque pasaba desapercibido entre 35 de Vida; con +2 son cuatro puntos.
 */
export const leaderDuelBonus = (attacker: BoardPiece, defender?: BoardPiece): number =>
  defender && isCommander(attacker) && isCommander(defender) ? LEADER_DUEL_BONUS : 0;
