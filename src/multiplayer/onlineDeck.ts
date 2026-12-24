import { STARTER_DECKS, type DeckDefinition } from '../game'

/**
 * Pueblo con el que se juega en red. Si ese pueblo tiene una lista propia
 * activa, la añade `ownPeerDeck`, que la manda entera: al otro lado no la conocen.
 */
export const onlineDeck = (selectedDeckId: string): DeckDefinition =>
  STARTER_DECKS.find((deck) => deck.id === selectedDeckId) ?? STARTER_DECKS[0]!
