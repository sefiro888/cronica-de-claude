import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { CARD_BY_ID, STARTER_DECKS, cardsForFaction, nextRandom, validateDeck, type CardDefinition, type DeckDefinition, type DeckEntry, type DeckValidationResult } from '../game'
import { isCardDiscovered, useCollection, type OwnedCard } from './collection'

/**
 * Listas de cartas del jugador. Cada facción tiene su mazo inicial, que no se
 * toca nunca, y todas las listas propias que se quieran. La lista activa es la
 * que se lleva a la batalla; si deja de ser válida se juega con el inicial.
 *
 * Cada vez que se guarda con cambios se abre una versión nueva, que cuenta sus
 * propias partidas: así se ve si un cambio mejoró el mazo.
 */
export interface DeckVersion {
  readonly savedAt: number
  /** Qué cambió respecto a la versión anterior, ya escrito para leerlo. */
  readonly summary: string
  readonly played: number
  readonly won: number
}

export interface DeckList {
  readonly id: string
  readonly name: string
  /** Mazo inicial del que parte: decide facción y comandante. */
  readonly deckId: string
  readonly cards: readonly DeckEntry[]
  /** De la más reciente a la más antigua. */
  readonly versions: readonly DeckVersion[]
}

interface DecksState {
  readonly lists: readonly DeckList[]
  /** Lista activa de cada mazo inicial; sin entrada, se juega con el inicial. */
  readonly active: Readonly<Record<string, string>>
  /** Ya se trajeron los mazos guardados con el formato de antes. */
  readonly legacyImported: boolean
  createList: (deckId: string, name: string, cards: readonly DeckEntry[]) => string
  saveList: (listId: string, cards: readonly DeckEntry[]) => void
  renameList: (listId: string, name: string) => void
  deleteList: (listId: string) => void
  setActive: (deckId: string, listId: string | undefined) => void
  /** Suma la partida a la versión actual de la lista con la que se jugó. */
  recordResult: (deckId: string, won: boolean) => void
}

export const MAX_COPIES = 4
export const ACTION_CARDS = 30
export const MANA_CARDS = 20
const MAX_VERSIONS = 12
const MAX_NAME = 32

/** Copias que admite un mazo de esta carta. Las fuentes no tienen tope propio. */
export const copyLimit = (card: CardDefinition): number => (card.type === 'mana' ? 50 : card.unique ? 1 : MAX_COPIES)

const cleanEntries = (value: unknown): DeckEntry[] => Array.isArray(value)
  ? (value as readonly unknown[]).flatMap((entry): DeckEntry[] => {
    if (typeof entry !== 'object' || entry === null || !('cardId' in entry) || !('count' in entry)) return []
    const { cardId, count } = entry
    return typeof cardId === 'string' && CARD_BY_ID[cardId] && typeof count === 'number' && Number.isInteger(count) && count > 0 ? [{ cardId, count }] : []
  })
  : []

/** Diferencia entre dos listas, en una frase: «+2 Ascua · −1 Muralla». */
export const describeDeckChange = (before: readonly DeckEntry[], after: readonly DeckEntry[]): string => {
  const previous = new Map(before.map((entry) => [entry.cardId, entry.count]))
  const next = new Map(after.map((entry) => [entry.cardId, entry.count]))
  const parts: string[] = []
  for (const cardId of new Set([...next.keys(), ...previous.keys()])) {
    const delta = (next.get(cardId) ?? 0) - (previous.get(cardId) ?? 0)
    if (delta !== 0) parts.push(`${delta > 0 ? '+' : '−'}${Math.abs(delta)} ${CARD_BY_ID[cardId]?.name ?? cardId}`)
  }
  return parts.sort((a, b) => (a[0] === b[0] ? a.localeCompare(b, 'es') : a[0] === '+' ? -1 : 1)).join(' · ')
}

const importLegacyDecks = (): Pick<DecksState, 'lists' | 'active'> => {
  const lists: DeckList[] = []
  const active: Record<string, string> = {}
  for (const deck of STARTER_DECKS) {
    try {
      const cards = cleanEntries(JSON.parse(window.localStorage.getItem(`cronicas-nexo-deck-${deck.id}`) ?? 'null'))
      if (cards.length === 0 || describeDeckChange(deck.cards, cards) === '') continue
      const list: DeckList = { id: `${deck.id}-1`, name: 'Mi lista', deckId: deck.id, cards, versions: [{ savedAt: Date.now(), summary: 'Lista guardada', played: 0, won: 0 }] }
      lists.push(list)
      active[deck.id] = list.id
    } catch {
      /* Un guardado ilegible se ignora: el mazo inicial sigue ahí. */
    }
  }
  return { lists, active }
}

export const useDecks = create<DecksState>()(
  persist(
    (set, get) => ({
      lists: [],
      active: {},
      legacyImported: false,
      createList: (deckId, name, cards) => {
        const used = new Set(get().lists.map((list) => list.id))
        let index = 1
        while (used.has(`${deckId}-${index}`)) index += 1
        const id = `${deckId}-${index}`
        const list: DeckList = {
          id, deckId, name: name.trim().slice(0, MAX_NAME) || 'Lista nueva', cards: cards.map((entry) => ({ ...entry })),
          versions: [{ savedAt: Date.now(), summary: 'Lista creada', played: 0, won: 0 }],
        }
        set((state) => ({ lists: [...state.lists, list], active: { ...state.active, [deckId]: id } }))
        return id
      },
      saveList: (listId, cards) => set((state) => ({
        lists: state.lists.map((list) => {
          if (list.id !== listId) return list
          const summary = describeDeckChange(list.cards, cards)
          if (!summary) return list
          const version: DeckVersion = { savedAt: Date.now(), summary, played: 0, won: 0 }
          return { ...list, cards: cards.map((entry) => ({ ...entry })), versions: [version, ...list.versions].slice(0, MAX_VERSIONS) }
        }),
      })),
      renameList: (listId, name) => set((state) => ({
        lists: state.lists.map((list) => (list.id === listId ? { ...list, name: name.slice(0, MAX_NAME) } : list)),
      })),
      deleteList: (listId) => set((state) => ({
        lists: state.lists.filter((list) => list.id !== listId),
        active: Object.fromEntries(Object.entries(state.active).filter(([, id]) => id !== listId)),
      })),
      setActive: (deckId, listId) => set((state) => {
        const active = { ...state.active }
        if (listId) active[deckId] = listId
        else delete active[deckId]
        return { active }
      }),
      recordResult: (deckId, won) => set((state) => ({
        lists: state.lists.map((list) => {
          const [current, ...older] = list.versions
          if (list.id !== state.active[deckId] || !current) return list
          return { ...list, versions: [{ ...current, played: current.played + 1, won: current.won + (won ? 1 : 0) }, ...older] }
        }),
      })),
    }),
    {
      name: 'cronicas-nexo-mazos',
      version: 1,
      partialize: ({ lists, active, legacyImported }) => ({ lists, active, legacyImported }) as DecksState,
    },
  ),
)

if (typeof window !== 'undefined' && !useDecks.getState().legacyImported) {
  useDecks.setState((state) => {
    const legacy = importLegacyDecks()
    return { lists: [...state.lists, ...legacy.lists], active: { ...legacy.active, ...state.active }, legacyImported: true }
  })
}

/** Las reglas de siempre más una: solo se juega con lo que ya has descubierto. */
export const validatePlayerDeck = (deck: DeckDefinition, owned: Readonly<Record<string, OwnedCard>>): DeckValidationResult => {
  const result = validateDeck(deck)
  const locked = deck.cards.filter((entry) => CARD_BY_ID[entry.cardId] && !isCardDiscovered(entry.cardId, owned))
  if (locked.length === 0) return result
  return {
    ...result,
    valid: false,
    issues: [...result.issues, ...locked.map((entry) => ({
      code: 'unknown-card' as const, cardId: entry.cardId,
      message: `Aún no has descubierto ${CARD_BY_ID[entry.cardId]!.name}.`,
    }))],
  }
}

/** Mazo con el que juega el jugador: su lista activa si es válida; si no, el inicial. */
export const resolvePlayerDeck = (deck: DeckDefinition): DeckDefinition => {
  const { lists, active } = useDecks.getState()
  const list = lists.find((candidate) => candidate.id === active[deck.id])
  if (!list) return deck
  const candidate: DeckDefinition = { ...deck, cards: cleanEntries(list.cards) }
  return validatePlayerDeck(candidate, useCollection.getState().owned).valid ? candidate : deck
}

const totalCostOf = (card: CardDefinition): number =>
  card.cost.generic + Object.values(card.cost.colored).reduce((sum, amount) => sum + (amount ?? 0), 0)

/**
 * Mazo al azar que se puede jugar de verdad: la curva manda. Sin un tope por
 * tramo de coste, el azar daba manos llenas de cartas de seis de Esencia.
 */
export const randomDeck = (deck: DeckDefinition, owned: Readonly<Record<string, OwnedCard>>, seed: number): readonly DeckEntry[] => {
  let state = seed >>> 0 || 1
  const roll = () => {
    const next = nextRandom(state)
    state = next.state
    return next.value
  }
  const pool = cardsForFaction(deck.faction)
  const mana = deck.cards.filter((entry) => CARD_BY_ID[entry.cardId]?.type === 'mana')
  const available = pool.filter((card) => card.type !== 'mana' && isCardDiscovered(card.id, owned))
  const capacity = available.reduce((sum, card) => sum + copyLimit(card), 0)
  if (mana.length === 0 || capacity < ACTION_CARDS) return deck.cards
  const quota = { low: 14, mid: 11, high: 5 }
  const band = (card: CardDefinition): keyof typeof quota => (totalCostOf(card) <= 2 ? 'low' : totalCostOf(card) <= 4 ? 'mid' : 'high')
  const counts = new Map<string, number>()
  let remaining = ACTION_CARDS
  while (remaining > 0) {
    const free = available.filter((card) => (counts.get(card.id) ?? 0) < copyLimit(card))
    const inQuota = free.filter((card) => quota[band(card)] > 0)
    const options = inQuota.length > 0 ? inQuota : free
    const card = options[Math.floor(roll() * options.length)]!
    // De dos en dos cuando cabe: un mazo de treinta cartas sueltas no tiene plan.
    const copies = Math.min(remaining, copyLimit(card) - (counts.get(card.id) ?? 0), roll() < 0.6 ? 2 : 1)
    counts.set(card.id, (counts.get(card.id) ?? 0) + copies)
    quota[band(card)] -= copies
    remaining -= copies
  }
  return [...mana.map((entry) => ({ ...entry })), ...[...counts].map(([cardId, count]) => ({ cardId, count }))]
}
