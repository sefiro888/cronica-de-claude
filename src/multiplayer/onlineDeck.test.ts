import { expect, it } from 'vitest'
import { STARTER_DECKS } from '../game'
import { onlineDeck } from './onlineDeck'

it('en red se juega con una baraja del juego aunque haya elegido un mazo propio', () => {
  expect(onlineDeck(STARTER_DECKS[3]!.id)).toBe(STARTER_DECKS[3])
  expect(onlineDeck('mazo-propio-123')).toBe(STARTER_DECKS[0])
})
