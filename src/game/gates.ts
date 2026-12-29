import { BOARD_SIZE, isInsideBoard } from './board';
import { isBlocked } from './terrain';
import { BATTLE_CARD_BY_ID as CARD_BY_ID } from './battleCards';
import { textActive } from './pieceText';
import type { MatchState, PlayerId, Position } from './types';

/** Solo los efectos autorizados llaman a esta operación; no es una acción gratuita del jugador. */
export const createGate = (state: MatchState, owner: PlayerId, position: Position): MatchState | undefined => {
  const gates = state.gates ?? [];
  if (!isInsideBoard(position) || isBlocked(state, position) || state.terrain.some((tile) => tile.position.x === position.x && tile.position.y === position.y)
    || gates.some((gate) => gate.position.x === position.x && gate.position.y === position.y)
    || state.board.some((piece) => piece.position.x === position.x && piece.position.y === position.y)
    || gates.filter((gate) => gate.owner === owner).length >= 3) return undefined;
  return { ...state, nextId: state.nextId + 1,
    gates: [...gates, { id: `gate-${state.nextId}`, owner, position, open: false }] };
};

/** Cada Maestro disponible permite un cambio adicional durante su turno. */
export const extraGateSource = (state: MatchState, owner: PlayerId): string | undefined =>
  state.board.find((piece) => piece.owner === owner && piece.dwarfExtraGateUsedTurn !== state.turn
    && textActive(piece)
    && CARD_BY_ID[piece.cardId]?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'dwarf-extra-gate-toggle'))?.instanceId;

export const hasGateSpace = (state: MatchState, owner: PlayerId): boolean => {
  for (let y = 0; y < BOARD_SIZE; y += 1) for (let x = 0; x < BOARD_SIZE; x += 1) {
    if (createGate(state, owner, { x, y })) return true;
  }
  return false;
};
