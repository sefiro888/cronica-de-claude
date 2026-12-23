import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { CARD_BY_ID, STARTER_DECKS, nextRandom, validateDeck, type CardDefinition, type DeckDefinition, type DeckEntry, type FactionId, type Rarity } from '../game'

/**
 * Colección de cartas, sobres de facción y Esquirlas de Nexo (punto 265).
 *
 * - Las cartas de los mazos iniciales (`STARTER_KNOWN_IDS`) son conocidas
 *   desde el principio.
 * - El resto (incluidas las 524 cartas nuevas) se descubren en sobres de
 *   facción o forjándolas con Esquirlas obtenidas de repetidas.
 * - Los mazos editados por el jugador se guardan en localStorage y se usan
 *   en batalla mediante `resolvePlayerDeck`, sin alterar los mazos de la IA.
 */
export interface OwnedCard {
  readonly count: number
  readonly foils: number
}

export interface PackCard {
  readonly cardId: string
  readonly foil: boolean
  /** Primera copia de esa carta en el álbum. */
  readonly isNew: boolean
}

export const DUPLICATE_SHARDS: Readonly<Record<Rarity, number>> = {
  common: 5,
  uncommon: 10,
  rare: 25,
  mythic: 60,
}

export const CRAFT_COST: Readonly<Record<Rarity, number>> = {
  common: 20,
  uncommon: 40,
  rare: 100,
  mythic: 200,
}

export const STARTER_KNOWN_IDS: ReadonlySet<string> = new Set(
  STARTER_DECKS.flatMap((deck) => deck.cards.map((entry) => entry.cardId)),
)

export const isCardDiscovered = (cardId: string, owned: Readonly<Record<string, OwnedCard>>): boolean =>
  STARTER_KNOWN_IDS.has(cardId) || Boolean(owned[cardId])

interface CollectionState {
  /** Sobres generales ganados y aún sin abrir. */
  packs: number
  /** Sobres de facción pendientes por abrir. */
  factionPacks: Readonly<Partial<Record<FactionId, number>>>
  /** Esquirlas de Nexo acumuladas por cartas repetidas. */
  shards: number
  /** Sobres abiertos en total (para el álbum y futuras recompensas). */
  opened: number
  owned: Readonly<Record<string, OwnedCard>>
  titleId?: string
  frameId?: string
  grantPack: (amount?: number) => void
  grantFactionPack: (faction: FactionId, amount?: number) => void
  /** Abre un sobre general: lo descuenta, añade las cartas al álbum y las devuelve en orden de revelado. */
  openPack: (seed: number) => readonly PackCard[] | undefined
  /** Abre un sobre de facción garantizando al menos 1 carta no descubierta si queda alguna. */
  openFactionPack: (faction: FactionId, seed: number) => readonly PackCard[] | undefined
  /** Descubre una carta que falta gastando Esquirlas de Nexo. */
  craftCard: (cardId: string) => boolean
  setTitle: (titleId?: string) => void
  setFrame: (frameId?: string) => void
}

/** Cartas que pueden salir: las que se pueden coleccionar (no fuentes de Esencia). */
const POOL = (): readonly CardDefinition[] => Object.values(CARD_BY_ID).filter((card) => card.type !== 'mana' && card.unlocked !== false)

const byRarity = (rarity: Rarity, pool: readonly CardDefinition[] = POOL()) => pool.filter((card) => card.rarity === rarity)

/** Probabilidad de que una carta salga dorada. */
export const FOIL_CHANCE = 0.08
/** Probabilidad de que la última carta, la rara, sea mítica. */
export const MYTHIC_CHANCE = 0.22
export const PACK_SIZE = 5

/**
 * Las cinco cartas de un sobre, de menos a más rara para que el revelado
 * vaya a más: tres comunes o poco comunes, una poco común o rara y una rara
 * que puede ser mítica. Determinista con la semilla, para poder probarlo.
 */
export const rollPack = (seed: number, poolOverride?: readonly CardDefinition[]): readonly { readonly cardId: string; readonly foil: boolean }[] => {
  const pool = poolOverride && poolOverride.length > 0 ? poolOverride : POOL()
  let state = seed >>> 0 || 1
  const roll = () => {
    const next = nextRandom(state)
    state = next.state
    return next.value
  }
  const pick = (list: readonly CardDefinition[]) => list[Math.floor(roll() * list.length)] ?? pool[0]!
  const slots: Rarity[] = [
    roll() < 0.75 ? 'common' : 'uncommon',
    roll() < 0.7 ? 'common' : 'uncommon',
    roll() < 0.6 ? 'common' : 'uncommon',
    roll() < 0.65 ? 'uncommon' : 'rare',
    roll() < MYTHIC_CHANCE ? 'mythic' : 'rare',
  ]
  return slots.map((rarity) => {
    const options = byRarity(rarity, pool)
    const card = pick(options.length > 0 ? options : pool)
    return { cardId: card.id, foil: roll() < FOIL_CHANCE }
  })
}

/** Sobre de facción: 5 cartas de esa facción con al menos 1 no descubierta si quedan. */
export const rollFactionPack = (
  faction: FactionId,
  seed: number,
  owned: Readonly<Record<string, OwnedCard>>,
): readonly { readonly cardId: string; readonly foil: boolean }[] => {
  const factionPool = POOL().filter((card) => card.faction === faction)
  const rolled = [...rollPack(seed, factionPool)]
  const undiscovered = factionPool.filter((card) => !isCardDiscovered(card.id, owned))
  if (undiscovered.length > 0 && !rolled.some((entry) => !isCardDiscovered(entry.cardId, owned))) {
    const idx = (seed >>> 0) % undiscovered.length
    const guaranteed = undiscovered[idx]!
    // Reemplaza la carta de rareza más cercana o la última para conservar el orden de menos a más rara.
    const slotIndex = guaranteed.rarity === 'mythic' || guaranteed.rarity === 'rare' ? PACK_SIZE - 1 : 0
    rolled[slotIndex] = { cardId: guaranteed.id, foil: rolled[slotIndex]!.foil }
  }
  return rolled
}

export const useCollection = create<CollectionState>()(
  persist(
    (set, get) => ({
      packs: 0,
      factionPacks: {},
      shards: 0,
      opened: 0,
      owned: {},
      titleId: undefined,
      frameId: undefined,
      grantPack: (amount = 1) => set((current) => ({ packs: current.packs + amount })),
      grantFactionPack: (faction, amount = 1) => set((current) => ({
        factionPacks: { ...current.factionPacks, [faction]: (current.factionPacks[faction] ?? 0) + amount },
      })),
      openPack: (seed) => {
        if (get().packs <= 0) return undefined
        const rolled = rollPack(seed)
        const owned: Record<string, OwnedCard> = { ...get().owned }
        let earnedShards = 0
        const result = rolled.map((entry) => {
          const before = owned[entry.cardId]
          if (before) {
            const rarity = CARD_BY_ID[entry.cardId]?.rarity ?? 'common'
            earnedShards += DUPLICATE_SHARDS[rarity]
          }
          owned[entry.cardId] = { count: (before?.count ?? 0) + 1, foils: (before?.foils ?? 0) + (entry.foil ? 1 : 0) }
          return { ...entry, isNew: !before }
        })
        set((current) => ({ packs: current.packs - 1, opened: current.opened + 1, shards: current.shards + earnedShards, owned }))
        return result
      },
      openFactionPack: (faction, seed) => {
        const count = get().factionPacks[faction] ?? 0
        if (count <= 0) return undefined
        const rolled = rollFactionPack(faction, seed, get().owned)
        const owned: Record<string, OwnedCard> = { ...get().owned }
        let earnedShards = 0
        const result = rolled.map((entry) => {
          const before = owned[entry.cardId]
          if (before) {
            const rarity = CARD_BY_ID[entry.cardId]?.rarity ?? 'common'
            earnedShards += DUPLICATE_SHARDS[rarity]
          }
          owned[entry.cardId] = { count: (before?.count ?? 0) + 1, foils: (before?.foils ?? 0) + (entry.foil ? 1 : 0) }
          return { ...entry, isNew: !before }
        })
        set((current) => ({
          factionPacks: { ...current.factionPacks, [faction]: Math.max(0, (current.factionPacks[faction] ?? 0) - 1) },
          opened: current.opened + 1,
          shards: current.shards + earnedShards,
          owned,
        }))
        return result
      },
      craftCard: (cardId) => {
        const card = CARD_BY_ID[cardId]
        if (!card || card.type === 'mana') return false
        const cost = CRAFT_COST[card.rarity]
        const state = get()
        if (state.shards < cost) return false
        const before = state.owned[cardId]
        set({
          shards: state.shards - cost,
          owned: {
            ...state.owned,
            [cardId]: { count: (before?.count ?? 0) + 1, foils: before?.foils ?? 0 },
          },
        })
        return true
      },
      setTitle: (titleId) => set({ titleId }),
      setFrame: (frameId) => set({ frameId }),
    }),
    { name: 'cronicas-nexo-coleccion', version: 2 },
  ),
)

/** Cuántas cartas distintas hay en el álbum frente a las que se pueden coleccionar. */
export const collectionProgress = (owned: Readonly<Record<string, OwnedCard>>) => {
  const pool = POOL()
  const have = pool.filter((card) => owned[card.id]).length
  return { have, total: pool.length }
}

/** Progreso de descubrimiento de una facción concreta (incluye cartas iniciales + descubiertas). */
export const factionDiscoveryProgress = (faction: FactionId, owned: Readonly<Record<string, OwnedCard>>) => {
  const pool = POOL().filter((card) => card.faction === faction)
  const have = pool.filter((card) => isCardDiscovered(card.id, owned)).length
  return { have, total: pool.length }
}

/** Devuelve el mazo guardado en localStorage por el editor si es válido; si no, el inicial. */
export const resolvePlayerDeck = (deck: DeckDefinition): DeckDefinition => {
  if (typeof window === 'undefined') return deck
  try {
    const raw = window.localStorage.getItem(`cronicas-nexo-deck-${deck.id}`)
    if (!raw) return deck
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return deck
    const entries = parsed.filter((entry): entry is DeckEntry =>
      typeof entry === 'object' && entry !== null && 'cardId' in entry && 'count' in entry,
    )
    const candidate: DeckDefinition = { ...deck, cards: entries }
    return validateDeck(candidate).valid ? candidate : deck
  } catch {
    return deck
  }
}

// Atajo solo en desarrollo local (`?sobres=10`) para probar la apertura de sobres sin jugar 5 partidas.
if (import.meta.env.DEV && typeof window !== 'undefined' && typeof window.location?.search === 'string') {
  const params = new URLSearchParams(window.location.search)
  const raw = Number(params.get('sobres'))
  if (Number.isInteger(raw) && raw > 0) {
    const amount = Math.min(20, raw)
    const halfGeneral = Math.ceil(amount / 2)
    const halfFaction = amount - halfGeneral
    const store = useCollection.getState()
    for (let i = 0; i < halfGeneral; i += 1) store.grantPack()
    if (halfFaction > 0) {
      let faction: FactionId = 'fury'
      try {
        const prefRaw = window.localStorage.getItem('cronicas-nexo-preferences')
        const deckId = prefRaw ? (JSON.parse(prefRaw) as { state?: { selectedDeckId?: string } })?.state?.selectedDeckId : undefined
        const matched = STARTER_DECKS.find((deck) => deck.id === deckId)
        if (matched) faction = matched.faction
      } catch {
        /* Usa 'fury' si no hay preferencias guardadas todavía. */
      }
      for (let i = 0; i < halfFaction; i += 1) store.grantFactionPack(faction)
    }
    params.delete('sobres')
    const rest = params.toString()
    window.history.replaceState(null, '', `${window.location.pathname}${rest ? `?${rest}` : ''}${window.location.hash}`)
  }
}
