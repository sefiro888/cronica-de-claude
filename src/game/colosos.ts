import type { BoardPiece, Position } from './types';

const adjacent = (a: Position, b: Position): boolean =>
  Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;

/** El límite de Depredar es independiente de otras mejoras permanentes. */
export const grantPredation = (piece: BoardPiece): BoardPiece => {
  const already = piece.predationGrowth ?? 0;
  if (already >= 3) return piece;
  return { ...piece, predationGrowth: already + 1, currentHealth: piece.currentHealth + 1,
    attackModifier: piece.attackModifier + 1, permanentAttackBonus: (piece.permanentAttackBonus ?? 0) + 1,
    permanentHealthBonus: (piece.permanentHealthBonus ?? 0) + 1 };
};

/** Los identificadores los aporta el catálogo: el subtipo visible puede incluir
 * más de una clasificación y no debe analizarse con coincidencias de texto. */
export const herdHealthBonus = (
  piece: BoardPiece, board: readonly BoardPiece[], herbivores: ReadonlySet<string>,
): number => {
  if (!herbivores.has(piece.cardId)) return 0;
  return Math.min(2, board.filter((other) =>
    other.instanceId !== piece.instanceId && other.owner === piece.owner
      && herbivores.has(other.cardId) && adjacent(piece.position, other.position),
  ).length);
};

/** Manada concede una sola bonificación aunque rodeen al objetivo varios aliados. */
export const packAttackBonus = (
  attacker: BoardPiece, target: BoardPiece, board: readonly BoardPiece[], hunters: ReadonlySet<string>,
): number => {
  if (!hunters.has(attacker.cardId) || attacker.owner === target.owner) return 0;
  return board.some((other) => other.instanceId !== attacker.instanceId
    && other.owner === attacker.owner && hunters.has(other.cardId)
    && adjacent(other.position, target.position)) ? 1 : 0;
};

/** La Extinción examina Vida actual, no Vida impresa ni Resistencia. */
export const extinctionVictimIds = (
  board: readonly BoardPiece[], unitCardIds: ReadonlySet<string>,
): readonly string[] => board
  .filter((piece) => unitCardIds.has(piece.cardId) && piece.currentHealth >= 5)
  .map((piece) => piece.instanceId);
