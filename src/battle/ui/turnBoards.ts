import type { MatchState } from '../../game/types'

/**
 * Mejora 78 · historial navegable: una foto compacta del tablero al final de
 * cada turno, para poder repasarlo desde la crónica. Solo lo imprescindible
 * para dibujarlo (carta, bando, casilla y Vida), y como mucho los últimos
 * turnos, para no hinchar el guardado de la partida.
 */
export interface TurnBoardPiece {
  readonly cardId: string
  readonly owner: 'player' | 'ai'
  readonly x: number
  readonly y: number
  readonly hp: number
}

export interface TurnBoard {
  readonly pieces: readonly TurnBoardPiece[]
  readonly nexus: { readonly player: number; readonly ai: number }
}

export const TURN_BOARD_LIMIT = 40

export const snapshotTurnBoard = (state: MatchState): TurnBoard => ({
  pieces: state.board.map((piece) => ({ cardId: piece.cardId, owner: piece.owner, x: piece.position.x, y: piece.position.y, hp: piece.currentHealth })),
  nexus: { player: state.players.player.nexusHealth, ai: state.players.ai.nexusHealth },
})

/** Guarda (o sustituye) la foto del turno y descarta las más antiguas. */
export const recordTurnBoard = (
  current: Readonly<Record<number, TurnBoard>>,
  state: MatchState,
  turn: number = state.turn,
): Readonly<Record<number, TurnBoard>> => {
  const next: Record<number, TurnBoard> = { ...current, [turn]: snapshotTurnBoard(state) }
  const turns = Object.keys(next).map(Number).sort((a, b) => a - b)
  for (const old of turns.slice(0, Math.max(0, turns.length - TURN_BOARD_LIMIT))) delete next[old]
  return next
}
