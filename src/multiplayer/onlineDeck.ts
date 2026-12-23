import { STARTER_DECKS, type DeckDefinition } from '../game'

/**
 * Baraja con la que se juega en red. Solo valen las del juego: al otro lado
 * viaja nada más que su nombre, y con un mazo propio el anfitrión no sabía
 * montarlo y la partida no llegaba a empezar nunca, sin ningún aviso.
 */
export const onlineDeck = (selectedDeckId: string): DeckDefinition =>
  STARTER_DECKS.find((deck) => deck.id === selectedDeckId) ?? STARTER_DECKS[0]!
