import { describe, expect, it } from 'vitest'
import { CARD_BY_ID, STARTER_DECKS, validateDeck } from '../game'
import { STARTER_KNOWN_IDS, useCollection } from '../store/collection'
import { resolvePlayerDeck, useDecks } from '../store/decks'
import { THEME_DECKS, buildThemeDeck, claimThemeDeck, fitsTheme } from './themeDecks'

describe('mazos temáticos (mejora 119)', () => {
  it.each(STARTER_DECKS.map((deck) => [deck.faction, deck] as const))('%s: es legal, distinto del inicial y fiel a su tema', (_faction, deck) => {
    const theme = THEME_DECKS[deck.faction]!
    const cards = buildThemeDeck(deck.id)
    expect(validateDeck({ ...deck, cards }).issues).toEqual([])
    expect(buildThemeDeck(deck.id)).toEqual(cards)
    const action = cards.filter((entry) => CARD_BY_ID[entry.cardId]!.type !== 'mana')
    const count = (test: (id: string) => boolean) => action.reduce((sum, entry) => sum + (test(entry.cardId) ? entry.count : 0), 0)
    expect(count(() => true)).toBe(30)
    expect(count((id) => fitsTheme(CARD_BY_ID[id]!, theme)), 'cartas del tema').toBeGreaterThanOrEqual(15)
    expect(count((id) => CARD_BY_ID[id]!.type === 'unit'), 'unidades').toBeGreaterThanOrEqual(13)
    expect(theme.name.length).toBeLessThanOrEqual(32)
  })

  it('al recogerlo descubre sus cartas y queda listo para jugar', () => {
    useCollection.setState({ owned: {} })
    useDecks.setState({ lists: [], active: {} })
    const deck = STARTER_DECKS[0]!
    const id = claimThemeDeck(deck.id)
    expect(useDecks.getState().active[deck.id]).toBe(id)
    expect(resolvePlayerDeck(deck).cards).toEqual(buildThemeDeck(deck.id))
    const owned = useCollection.getState().owned
    expect(Object.keys(owned).every((cardId) => !STARTER_KNOWN_IDS.has(cardId))).toBe(true)
  })
})
