import { beforeEach, describe, expect, it } from 'vitest'
import { CARD_BY_ID, STARTER_DECKS, type DeckEntry } from '../game'
import { COLLECTIBLE_CARDS, STARTER_KNOWN_IDS, useCollection } from './collection'
import { copyLimit, describeDeckChange, randomDeck, resolvePlayerDeck, useDecks, validatePlayerDeck } from './decks'

const starter = STARTER_DECKS[0]!
const locked = COLLECTIBLE_CARDS.find((card) => card.faction === starter.faction && !STARTER_KNOWN_IDS.has(card.id))!
const action = starter.cards.find((entry) => CARD_BY_ID[entry.cardId]!.type !== 'mana' && entry.count >= 2)!
/** El mazo inicial con una copia cambiada por otra carta. */
const swapped = (cardId: string): DeckEntry[] => [
  ...starter.cards.map((entry) => (entry.cardId === action.cardId ? { ...entry, count: entry.count - 1 } : { ...entry })),
  { cardId, count: 1 },
]

describe('listas de mazos', () => {
  beforeEach(() => {
    useDecks.setState({ lists: [], active: {} })
    useCollection.setState({ owned: {} })
  })

  it('sin listas propias se juega con el mazo inicial', () => {
    expect(resolvePlayerDeck(starter)).toBe(starter)
  })

  it('una lista activa se lleva a la batalla solo si todas sus cartas están descubiertas', () => {
    useDecks.getState().createList(starter.id, 'Prueba', swapped(locked.id))
    expect(validatePlayerDeck({ ...starter, cards: swapped(locked.id) }, {}).issues.map((issue) => issue.message)).toEqual([`Aún no has descubierto ${locked.name}.`])
    expect(resolvePlayerDeck(starter)).toBe(starter)
    useCollection.setState({ owned: { [locked.id]: { count: 1, foils: 0 } } })
    expect(resolvePlayerDeck(starter).cards).toContainEqual({ cardId: locked.id, count: 1 })
    useDecks.getState().setActive(starter.id, undefined)
    expect(resolvePlayerDeck(starter)).toBe(starter)
  })

  it('guardar abre una versión con lo que cambió y cada versión cuenta sus partidas', () => {
    const id = useDecks.getState().createList(starter.id, 'Prueba', starter.cards)
    useDecks.getState().recordResult(starter.id, true)
    useDecks.getState().saveList(id, starter.cards)
    expect(useDecks.getState().lists[0]!.versions).toHaveLength(1)
    useDecks.getState().saveList(id, swapped(locked.id))
    useDecks.getState().recordResult(starter.id, false)
    const [now, before] = useDecks.getState().lists[0]!.versions
    expect(now).toMatchObject({ summary: `+1 ${locked.name} · −1 ${CARD_BY_ID[action.cardId]!.name}`, played: 1, won: 0 })
    expect(before).toMatchObject({ played: 1, won: 1 })
  })

  it('duplicar crea otra lista y borrar la activa vuelve al inicial', () => {
    const first = useDecks.getState().createList(starter.id, 'Una', starter.cards)
    const second = useDecks.getState().createList(starter.id, 'Copia de Una', starter.cards)
    expect(first).not.toBe(second)
    useDecks.getState().deleteList(second)
    expect(useDecks.getState().active[starter.id]).toBeUndefined()
    expect(useDecks.getState().lists.map((list) => list.id)).toEqual([first])
  })

  it('el mazo aleatorio de cualquier facción es válido solo con las cartas del principio', () => {
    for (const deck of STARTER_DECKS) {
      for (let seed = 1; seed <= 4; seed += 1) {
        const cards = randomDeck(deck, {}, seed)
        expect(validatePlayerDeck({ ...deck, cards }, {}).issues, deck.id).toEqual([])
      }
    }
  })

  it('describe la diferencia entre dos listas y respeta el tope de copias', () => {
    expect(describeDeckChange(starter.cards, starter.cards)).toBe('')
    expect(copyLimit(CARD_BY_ID[action.cardId]!)).toBe(4)
    expect(copyLimit(COLLECTIBLE_CARDS.find((card) => card.unique)!)).toBe(1)
  })
})
