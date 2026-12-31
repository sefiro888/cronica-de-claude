import type { MatchState, PlayerId } from '../game'
import type { ImpactChange } from '../battle/castImpact'

export interface MiniPiece {
  readonly id: string
  readonly cardId: string
  readonly owner: PlayerId
  readonly x: number
  readonly y: number
  readonly health: number
  readonly lycanBeast?: boolean
  /** Lo que le acaba de pasar, para pintarlo encima. */
  readonly changes?: readonly ImpactChange[]
}

/** Una viñeta del minitablero: la mesa y lo que ha cambiado respecto a la anterior. */
export interface MiniFrame {
  readonly title: string
  readonly caption: string
  readonly pieces: readonly MiniPiece[]
  readonly nexus: Readonly<Record<PlayerId, number>>
  /** Casilla o ficha que protagoniza la jugada. */
  readonly focus?: string
}

export const miniPieces = (state: MatchState): readonly MiniPiece[] => state.board.map((piece) => ({
  id: piece.instanceId, cardId: piece.cardId, owner: piece.owner,
  x: piece.position.x, y: piece.position.y, health: piece.currentHealth,
  ...(piece.lycanBeast ? { lycanBeast: true } : {}),
}))

export const miniNexus = (state: MatchState): Readonly<Record<PlayerId, number>> => ({
  player: state.players.player.nexusHealth, ai: state.players.ai.nexusHealth,
})
