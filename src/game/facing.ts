import type { BoardPiece, Facing, PlayerId, Position } from './types'

export const FACING_LABELS: Readonly<Record<Facing, string>> = { north: 'Norte', east: 'Este', south: 'Sur', west: 'Oeste' }
export const FACING_VECTORS: Readonly<Record<Facing, Position>> = {
  north: { x: 0, y: -1 }, east: { x: 1, y: 0 }, south: { x: 0, y: 1 }, west: { x: -1, y: 0 },
}
export const defaultFacing = (owner: PlayerId): Facing => owner === 'player' ? 'north' : 'south'
// Ignorar los giros guardados de la prueba anterior mantiene el mismo frente para ambos bandos.
export const facingOf = (piece: BoardPiece): Facing => defaultFacing(piece.owner)

/** El frente incluye las diagonales delanteras; un lateral exacto nunca responde. */
export const isInFront = (defender: BoardPiece, from: Position): boolean => {
  const vector = FACING_VECTORS[facingOf(defender)]
  const dx = from.x - defender.position.x, dy = from.y - defender.position.y
  const forward = dx * vector.x + dy * vector.y
  const side = dx * vector.y - dy * vector.x
  return forward > 0 && Math.abs(side) <= forward
}
