import { healthOverPrinted, textActive } from './pieceText';
import type { BoardPiece, CardDefinition, PlayerState } from './types';

export const MAX_WISHES = 3;
export const wishesRemaining = (player: PlayerState): number => Math.max(0, MAX_WISHES - Math.max(0, player.wishesUsed ?? 0));
export const spendsWish = (card: CardDefinition): boolean => card.effects.some((effect) => effect.kind === 'spend-wish');

/** La forma cambia el perfil y la ilustración, conservando la identidad de la carta y sus bonos. */
export const lycanDefinition = (piece: Pick<BoardPiece, 'lycanBeast'>, card: CardDefinition): CardDefinition => piece.lycanBeast && card.beastForm
  ? { ...card, attack: card.beastForm.attack, health: card.beastForm.health, range: card.beastForm.range, movement: card.beastForm.movement, art: card.beastForm.art }
  : card;

export const lycanFromRegistry = (entry: Pick<BoardPiece, 'cardId' | 'lycanBeast'>, registry: Readonly<Record<string, CardDefinition>>): CardDefinition | undefined => {
  const card = registry[entry.cardId];
  return card && lycanDefinition(entry, card);
};

/** No usar la Vida impresa sin sus bonos: una herida de 4 sobre 8 también es media Vida. */
export const lycanFormAtStart = (piece: BoardPiece, card: CardDefinition | undefined): boolean | undefined => {
  if (!card?.beastForm || !textActive(piece) || piece.commander) return undefined;
  const maximum = Math.max(1, (card.health ?? 1) + healthOverPrinted(piece));
  return piece.currentHealth * 2 <= maximum;
};
