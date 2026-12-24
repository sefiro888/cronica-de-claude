import { describe, expect, it } from 'vitest'
import { CARD_BY_ID, STARTER_DECKS, cardsForFaction, validateDeck } from '../../game'
import { deckAdvice, deckOdds, finishDeck } from './deckMath'

const tercios = STARTER_DECKS.find((deck) => deck.faction === 'tercios')!

describe('las cuentas del mazo', () => {
  it('cuadran con un mazo de 20 fuentes repartidas sin rachas', () => {
    const odds = deckOdds(tercios.cards)!
    expect(odds.sources).toBeGreaterThan(3.5)
    expect(odds.sources).toBeLessThan(4.5)
    expect(odds.steady).toBeGreaterThan(95)
    const [common, single] = [4, 1].map((copies) => tercios.cards.find(({ cardId, count }) => count === copies && CARD_BY_ID[cardId]!.type !== 'mana'))
    expect(odds.both).toBeUndefined()
    if (common && single) expect(odds.seen.get(common.cardId)!).toBeGreaterThan(odds.seen.get(single.cardId)!)
  })

  it('en un mazo de dos pueblos dicen si llegan las fuentes de los dos', () => {
    const [own, other] = (['tercios', 'orcos'] as const).map((faction) => cardsForFaction(faction).find((card) => card.type === 'mana')!.id)
    const actions = tercios.cards.filter(({ cardId }) => CARD_BY_ID[cardId]!.type !== 'mana')
    const both = (few: number) => deckOdds([...actions, { cardId: own!, count: 20 - few }, { cardId: other!, count: few }])!.both!
    expect(both(8)).toBeGreaterThan(both(2))
  })

  it('no opinan de un mazo casi vacío', () => {
    expect(deckOdds([{ cardId: tercios.cards[0]!.cardId, count: 3 }])).toBeUndefined()
    expect(deckAdvice([], cardsForFaction('tercios'))).toEqual([])
  })
})

describe('puntos flacos', () => {
  it('los mazos de serie no se llevan una regañina', () => {
    for (const deck of STARTER_DECKS) expect(deckAdvice(deck.cards, cardsForFaction(deck.faction)).length, deck.name).toBeLessThanOrEqual(2)
  })

  it('un mazo sin nada barato recibe el consejo y cartas para arreglarlo', () => {
    const pool = cardsForFaction('tercios')
    const pricey = pool.filter((card) => card.type !== 'mana' && card.cost.generic + Object.values(card.cost.colored).reduce((a, b) => a + (b ?? 0), 0) >= 3)
    const advice = deckAdvice(pricey.slice(0, 10).map((card) => ({ cardId: card.id, count: 3 })), pool)
    const early = advice.find(({ id }) => id === 'principio')
    expect(early?.fixes.length).toBeGreaterThan(0)
  })
})

describe('termínamelo', () => {
  it('respeta lo elegido y deja un mazo válido con cualquier pueblo', () => {
    for (const deck of STARTER_DECKS) {
      const liked = deck.cards.filter(({ cardId }) => CARD_BY_ID[cardId]!.type !== 'mana').slice(0, 5).map((entry) => ({ ...entry }))
      const done = finishDeck(deck.faction, liked, cardsForFaction(deck.faction))
      expect(validateDeck({ ...deck, cards: done }).issues, deck.name).toEqual([])
      for (const { cardId, count } of liked) expect(done.find((entry) => entry.cardId === cardId)!.count).toBeGreaterThanOrEqual(count)
    }
  })

  it('tira de las cartas que van con las elegidas', () => {
    const pool = cardsForFaction('tercios')
    const formation = pool.filter((card) => /Formación/.test(card.rules)).slice(0, 3)
    const done = finishDeck('tercios', formation.map((card) => ({ cardId: card.id, count: 2 })), pool)
    const share = (cards: readonly { cardId: string; count: number }[]) => cards.reduce((sum, { cardId, count }) => /Formación/.test(CARD_BY_ID[cardId]!.rules) ? sum + count : sum, 0)
    expect(share(done)).toBeGreaterThan(12)
  })
})
