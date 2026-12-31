import { BATTLE_CARD_BY_ID as CARD_BY_ID } from './battleCards';
import type { BoardPiece, MatchState } from './types';

/** El favor se concede al entrar; crear Niebla bajo una unidad inmóvil no es entrar. */
export const applyMarekMistArrival = (state: MatchState, pieceId: string): MatchState => {
  const piece = state.board.find((entry) => entry.instanceId === pieceId);
  if (!piece || CARD_BY_ID[piece.cardId]?.type !== 'unit'
    || !state.mist?.some((marker) => marker.position.x === piece.position.x && marker.position.y === piece.position.y)) return state;
  const player = state.players[piece.owner];
  if (player.commanderId !== 'marek-el-sin-puerto' || player.marekMistEntryTurn === state.turn) return state;
  return { ...state,
    players: { ...state.players, [piece.owner]: { ...player, marekMistEntryTurn: state.turn } },
    board: state.board.map((entry) => entry.instanceId === pieceId ? { ...entry, marekAttackTurn: state.turn } : entry),
  };
};

export const corsairContinuousAttackBonus = (state: MatchState, piece: BoardPiece): number =>
  piece.marekAttackTurn === state.turn ? 1 : 0;
