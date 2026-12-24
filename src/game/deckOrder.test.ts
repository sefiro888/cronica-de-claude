import { describe, expect, it } from 'vitest'
import { CARD_BY_ID } from './cards'
import { STARTER_DECKS, expandDeck } from './decks'
import { balancedShuffle } from './deckOrder'
import { createMatch } from './engine'
import type { CardInstance } from './types'

const instances = (deck: (typeof STARTER_DECKS)[number]): CardInstance[] =>
  expandDeck(deck).map((cardId, index) => ({ cardId, instanceId: `c-${index}` }))
const isSource = (card: CardInstance) => CARD_BY_ID[card.cardId]?.type === 'mana'
const SEEDS = Array.from({ length: 40 }, (_, index) => index * 7919 + 3)

describe('reparto sin rachas', () => {
  it.each(STARTER_DECKS.map((deck) => [deck.name, deck] as const))('%s: ni falta ni sobra Esencia en ningún tramo', (_, deck) => {
    const cards = instances(deck)
    for (const seed of SEEDS) {
      const order = balancedShuffle(cards, seed)
      // Ni se pierde ni se inventa ninguna carta.
      expect(order.map((card) => card.instanceId).sort()).toEqual(cards.map((card) => card.instanceId).sort())
      // 20 fuentes en 50 cartas son cuatro de cada diez: se admite una arriba o abajo.
      for (let from = 0; from + 10 <= order.length; from += 10) {
        const sources = order.slice(from, from + 10).filter(isSource).length
        expect(sources).toBeGreaterThanOrEqual(2)
        expect(sources).toBeLessThanOrEqual(6)
      }
      let dry = 0
      for (const card of order) {
        dry = isSource(card) ? 0 : dry + 1
        expect(dry).toBeLessThanOrEqual(6)
      }
    }
  })

  it('las dos manos iniciales traen fuentes para empezar y cartas para usar', () => {
    for (const [index, deck] of STARTER_DECKS.entries()) {
      const { players } = createMatch(deck, STARTER_DECKS[(index + 9) % STARTER_DECKS.length]!, index * 131 + 7)
      for (const { hand } of Object.values(players)) {
        const sources = hand.filter(isSource).length
        expect(sources).toBeGreaterThanOrEqual(3)
        expect(sources).toBeLessThanOrEqual(5)
      }
    }
  })

  it('con la misma semilla sale siempre igual y con otra cambia', () => {
    const cards = instances(STARTER_DECKS[0]!)
    expect(balancedShuffle(cards, 5)).toEqual(balancedShuffle(cards, 5))
    expect(balancedShuffle(cards, 5)).not.toEqual(balancedShuffle(cards, 6))
  })

  it.each(STARTER_DECKS.map((deck) => [deck.name, deck] as const))('%s: cualquier carta puede salir pronto o tarde', (_, deck) => {
    // Hubo un fallo así: el orden dentro de cada tramo de coste no miraba la semilla
    // y ciento cinco cartas de una copia salían siempre, o nunca, en la misma parte de la partida.
    const cards = instances(deck)
    const early = new Map<string, number>()
    for (const seed of Array.from({ length: 300 }, (_, index) => index * 7919 + 3)) {
      for (const { cardId } of balancedShuffle(cards, seed).slice(0, 14)) early.set(cardId, (early.get(cardId) ?? 0) + 1)
    }
    for (const { cardId, count } of deck.cards) {
      const perCopy = (early.get(cardId) ?? 0) / 300 / count
      expect(perCopy, cardId).toBeGreaterThan(0.15)
      expect(perCopy, cardId).toBeLessThan(0.42)
    }
  })

  it('sirve para un cementerio cualquiera: sin fuentes, con una sola carta o vacío', () => {
    const actions = instances(STARTER_DECKS[0]!).filter((card) => !isSource(card)).slice(0, 7)
    expect(balancedShuffle(actions, 9)).toHaveLength(7)
    expect(balancedShuffle(actions.slice(0, 1), 9)).toHaveLength(1)
    expect(balancedShuffle([], 9)).toEqual([])
  })
})
