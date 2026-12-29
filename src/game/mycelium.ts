import { BATTLE_CARD_BY_ID as CARD_BY_ID } from './battleCards';
import { connectedMycelium } from './newFactionMechanics';
import type { BoardPiece, MatchState } from './types';

/** La pertenencia a Hongos es intrínseca a la carta: el silencio no rompe la red. */
export const myceliumNetwork = (state: MatchState, origin: BoardPiece): readonly BoardPiece[] => {
  const nodes = state.board.filter((piece) => piece.owner === origin.owner
    && CARD_BY_ID[piece.cardId]?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'mycelium-node'));
  if (!nodes.some((piece) => piece.instanceId === origin.instanceId)) return [];
  // El Vuelo de las Esporas (Velo): mientras dura, la distancia no separa a los suyos.
  if ((state.players[origin.owner].networkUnitedUntil ?? 0) >= state.turn) return nodes;
  const positions = connectedMycelium(nodes.map((piece) => piece.position), origin.position);
  return nodes.filter((piece) => positions.some((position) => position.x === piece.position.x && position.y === piece.position.y));
};

/** Enlaces visibles únicos entre piezas ortogonalmente vecinas del mismo bando. */
export const myceliumLinks = (board: readonly BoardPiece[]): readonly { readonly from: BoardPiece; readonly to: BoardPiece }[] => {
  const nodes = board.filter((piece) => CARD_BY_ID[piece.cardId]?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'mycelium-node'));
  const links: { from: BoardPiece; to: BoardPiece }[] = [];
  for (let index = 0; index < nodes.length; index += 1) for (let other = index + 1; other < nodes.length; other += 1) {
    const from = nodes[index]!;
    const to = nodes[other]!;
    if (from.owner === to.owner && Math.abs(from.position.x - to.position.x) + Math.abs(from.position.y - to.position.y) === 1) links.push({ from, to });
  }
  return links;
};
