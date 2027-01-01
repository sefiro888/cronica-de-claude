import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { artVariantPath, artVariantTitle } from '../presentation/artVariants'
import { setAssetSwaps } from '../utils/assets'
import { CARD_BY_ID, FACTION_IDS, RARITIES, STARTER_DECKS, nextRandom, type CardDefinition, type FactionId, type Rarity } from '../game'

/**
 * Colección de cartas, sobres de facción y Esquirlas de Nexo.
 *
 * - Las cartas de los mazos iniciales (`STARTER_KNOWN_IDS`) se conocen desde
 *   el principio, y también todo lo que ya hubiera en el álbum.
 * - El resto se descubre en sobres de facción o forjándolo con Esquirlas,
 *   que se ganan con las cartas repetidas.
 * - Nada de esto toca los mazos de la IA: el rival juega siempre con los suyos.
 */
export interface OwnedCard {
  readonly count: number
  readonly foils: number
}

export interface PackCard {
  readonly cardId: string
  readonly foil: boolean
  /** Primera vez que esta carta entra en tu colección. */
  readonly isNew: boolean
}

/** Sobres recién ganados y por qué, para contarlo en la pantalla final. */
export interface PackReward {
  readonly faction: FactionId
  readonly amount: number
  readonly reason: string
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

/** Decisión del propietario (23 dic.): ganar da dos sobres y perder, uno. */
export const PACKS_PER_WIN = 2
export const PACKS_PER_LOSS = 1
/** I12 · rendirse con honor paga esto en vez del sobre: menos que acabar la partida, para que pelear siga valiendo más. */
export const HONOR_SHARDS = 15

/**
 * Cartas que estaban en algún mazo inicial y salieron al equilibrarlos (24 dic.
 * 2026). Se siguen conociendo desde el principio: nadie pierde una carta que ya
 * podía usar, ni se le estropea un mazo que la lleve.
 */
const FORMER_STARTER_IDS: readonly string[] = [
  'niebla-espejada', 'eco-cronomante', 'convergencia-astral', 'ritual-sanguino', 'corsarios-rumbo-desconocido', 'corsarios-escape-entre-arrecifes',
  'corsarios-muelle-de-las-cadenas', 'corsarios-taberna-del-sin-puerto', 'corsarios-astillero-de-niebla', 'corsarios-manto-de-niebla',
  'corsarios-tesoro-del-naufragio', 'hongos-mensajero-de-la-red', 'hongos-canto-de-los-filamentos', 'hongos-resplandor-subterraneo',
  'hongos-floracion-del-valle', 'hongos-torre-de-las-raices', 'hongos-puente-de-filamentos', 'hongos-nido-de-luz', 'hongos-sanador-de-la-comunidad',
  'enanos-tallador-de-runas-de-piedra', 'enanos-abrir-las-puertas', 'enanos-cerco-de-escudos', 'enanos-camino-seguro', 'enanos-sala-de-las-llaves',
  'enanos-muralla-del-salon', 'enanos-sellar-el-umbral', 'enanos-pasadizo-de-los-clanes', 'centauros-rumbo-al-horizonte',
  'centauros-vuelta-entre-hierbas', 'centauros-retirada-fingida', 'centauros-tienda-del-sanador', 'centauros-mirador-de-la-llanura',
  'centauros-refugio-del-horizonte', 'centauros-alarma-de-la-caravana', 'minotauros-carga-del-rey', 'minotauros-grito-de-la-arena',
  'minotauros-cerrar-el-pasaje', 'minotauros-la-gran-embestida', 'minotauros-salon-de-los-escudos', 'minotauros-gradas-de-los-clanes',
  'minotauros-tumba-de-los-campeones', 'la-estrella-que-cae', 'puesta-de-primavera', 'nidal-de-coll-de-nargo', 'relevo-de-la-guardia',
  'rescate-a-tiempo', 'marcha-del-alba', 'torre-del-alba', 'faro-del-juramento', 'emboscada', 'sin-honor', 'fuga-de-la-prision', 'guarida-de-ladrones',
  'enanos-veterano-de-las-profundidades', 'enanos-portador-del-gran-escudo', 'enanos-escudero-de-la-puerta', 'enanos-guardian-del-umbral',
  'enanos-la-puerta-resiste', 'enanos-puerta-de-los-ancestros', 'enanos-bastion-del-umbral', 'hongos-constructor-del-micelio',
  'hongos-jardinero-de-esporas', 'hongos-maestro-cultivador', 'hongos-espora-protectora', 'hongos-enlace-vivo', 'hongos-la-gran-conexion',
  'hongos-huerto-de-la-caverna', 'mecanico-de-urgencia', 'rebusca-en-la-chatarra', 'remiendo-rapido', 'minotauros-arquitecto-del-laberinto',
  'minotauros-guardia-del-pasaje', 'minotauros-el-ultimo-desafio', 'minotauros-arena-de-los-reyes', 'minotauros-puerta-del-laberinto',
  'aragosaurio-joven', 'mamut-el-viejo-colmillo',
  'corsarios-cocinero-de-a-bordo', 'corsarios-senal-de-la-campana', 'corsarios-navio-de-la-quilla-negra',
]

export const STARTER_KNOWN_IDS: ReadonlySet<string> = new Set([
  ...STARTER_DECKS.flatMap((deck) => deck.cards.map((entry) => entry.cardId)), ...FORMER_STARTER_IDS,
])

/** Se puede usar en un mazo. Las fuentes de Esencia nunca se bloquean: sin ellas no hay mazo. */
export const isCardDiscovered = (cardId: string, owned: Readonly<Record<string, OwnedCard>>): boolean =>
  STARTER_KNOWN_IDS.has(cardId) || Boolean(owned[cardId]) || CARD_BY_ID[cardId]?.type === 'mana'

interface CollectionState {
  /** Sobres del Nexo de antes de los sobres de facción: se conservan y se pueden abrir. */
  packs: number
  /** Sobres de cada facción por abrir. */
  factionPacks: Readonly<Partial<Record<FactionId, number>>>
  shards: number
  /** Sobres abiertos en total. */
  opened: number
  owned: Readonly<Record<string, OwnedCard>>
  /** Premios de una sola vez ya cobrados (reto de un día, logro, jornada de Liga…). */
  claimed: readonly string[]
  /** Premios de la última partida. No se guarda: solo alimenta la pantalla final. */
  recentRewards: readonly PackReward[]
  /** Sobre a elegir que aguarda: tres cartas de las que quedarse con una. */
  pick?: readonly string[]
  titleId?: string
  frameId?: string
  /** Láminas alternativas conseguidas: `true` si la carta la está luciendo. */
  artVariants: Readonly<Record<string, boolean>>
  grantPack: (amount?: number) => void
  grantFactionPack: (faction: FactionId, amount?: number, reason?: string) => void
  /** Da el premio solo la primera vez que se cobra `key`. Devuelve si lo dio. */
  claimFactionPack: (key: string, faction: FactionId, amount: number, reason: string) => boolean
  /** Apunta algo conseguido una sola vez, sin sobre de por medio. Devuelve si era nuevo. */
  claimMark: (key: string) => boolean
  clearRecentRewards: () => void
  /** Abre un sobre del Nexo (cartas de cualquier facción). */
  openPack: (seed: number) => readonly PackCard[] | undefined
  /** Abre un sobre de facción, con al menos una carta por descubrir mientras quede alguna. */
  openFactionPack: (faction: FactionId, seed: number) => readonly PackCard[] | undefined
  /** Se queda con una de las tres del sobre a elegir. */
  takePick: (cardId: string) => boolean
  /** Descubre una carta que falta gastando Esquirlas de Nexo. */
  craftCard: (cardId: string) => boolean
  /** Consigue la lámina alternativa de una carta descubierta gastando Esquirlas, y la estrena. */
  craftArtVariant: (cardId: string) => boolean
  /** Alterna entre la lámina original y la alternativa ya conseguida. */
  showArtVariant: (cardId: string, shown: boolean) => void
  grantShards: (amount: number) => void
  setTitle: (titleId?: string) => void
  setFrame: (frameId?: string) => void
}

/** Cartas coleccionables: todas menos las fuentes de Esencia. */
export const COLLECTIBLE_CARDS: readonly CardDefinition[] = Object.values(CARD_BY_ID)
  .filter((card) => card.type !== 'mana' && card.unlocked !== false)

/** Probabilidad de que una carta salga dorada. */
export const FOIL_CHANCE = 0.08
/** Probabilidad de que la última carta, la rara, sea mítica. */
export const MYTHIC_CHANCE = 0.22
export const PACK_SIZE = 5
/** Cada diez sobres, uno en el que se elige (idea G15). */
export const PICK_EVERY = 10
const PICK_OPTIONS = 3

interface RolledCard { readonly cardId: string; readonly foil: boolean }

const rarityRank = (cardId: string): number => RARITIES.indexOf(CARD_BY_ID[cardId]?.rarity ?? 'common')

/** De menos a más rara, para que el revelado vaya a más. */
const sortByRarity = (cards: readonly RolledCard[]): readonly RolledCard[] =>
  [...cards].sort((a, b) => rarityRank(a.cardId) - rarityRank(b.cardId))

/**
 * Las cinco cartas de un sobre: tres comunes o poco comunes, una poco común o
 * rara y una rara que puede ser mítica. Sin repetir carta dentro del mismo
 * sobre mientras el catálogo dé para ello. Determinista con la semilla, para
 * poder probarlo.
 */
export const rollPack = (seed: number, pool: readonly CardDefinition[] = COLLECTIBLE_CARDS): readonly RolledCard[] => {
  let state = seed >>> 0 || 1
  const roll = () => {
    const next = nextRandom(state)
    state = next.state
    return next.value
  }
  const slots: Rarity[] = [
    roll() < 0.75 ? 'common' : 'uncommon',
    roll() < 0.7 ? 'common' : 'uncommon',
    roll() < 0.6 ? 'common' : 'uncommon',
    roll() < 0.65 ? 'uncommon' : 'rare',
    roll() < MYTHIC_CHANCE ? 'mythic' : 'rare',
  ]
  const taken = new Set<string>()
  return sortByRarity(slots.map((rarity) => {
    const fresh = pool.filter((card) => !taken.has(card.id))
    const sameRarity = fresh.filter((card) => card.rarity === rarity)
    const options = sameRarity.length > 0 ? sameRarity : fresh.length > 0 ? fresh : pool
    const card = options[Math.floor(roll() * options.length)] ?? pool[0]!
    taken.add(card.id)
    return { cardId: card.id, foil: roll() < FOIL_CHANCE }
  }))
}

/**
 * Sobre de facción. Si las cinco cartas ya se conocían, se cambia una por otra
 * sin descubrir: preferiblemente de la misma rareza que alguna de las que han
 * salido, para que la garantía no regale míticas ni descoloque el sobre.
 */
export const rollFactionPack = (
  faction: FactionId,
  seed: number,
  owned: Readonly<Record<string, OwnedCard>>,
): readonly RolledCard[] => {
  const pool = COLLECTIBLE_CARDS.filter((card) => card.faction === faction)
  const rolled = [...rollPack(seed, pool)]
  const undiscovered = pool.filter((card) => !isCardDiscovered(card.id, owned))
  if (undiscovered.length === 0 || rolled.some((entry) => !isCardDiscovered(entry.cardId, owned))) return rolled
  const candidates = undiscovered.filter((card) => rolled.some((entry) => CARD_BY_ID[entry.cardId]?.rarity === card.rarity))
  const options = candidates.length > 0 ? candidates : undiscovered
  const chosen = options[(seed >>> 0) % options.length]!
  const matching = rolled.findIndex((entry) => CARD_BY_ID[entry.cardId]?.rarity === chosen.rarity)
  const slot = matching >= 0 ? matching : 0
  rolled[slot] = { cardId: chosen.id, foil: rolled[slot]!.foil }
  return sortByRarity(rolled)
}

/** Mete las cartas en la colección; lo que ya se conocía (también del mazo inicial) da Esquirlas. */
const collect = (rolled: readonly RolledCard[], current: Readonly<Record<string, OwnedCard>>) => {
  const owned: Record<string, OwnedCard> = { ...current }
  let shards = 0
  const cards = rolled.map((entry): PackCard => {
    const known = isCardDiscovered(entry.cardId, owned)
    if (known) shards += DUPLICATE_SHARDS[CARD_BY_ID[entry.cardId]?.rarity ?? 'common']
    const before = owned[entry.cardId]
    owned[entry.cardId] = { count: (before?.count ?? 0) + 1, foils: (before?.foils ?? 0) + (entry.foil ? 1 : 0) }
    return { ...entry, isNew: !known }
  })
  return { cards, owned, shards }
}

/**
 * Las tres del sobre a elegir: raras o míticas del pueblo del sobre que lo ha
 * traído, y primero las que faltan. Si ya se tienen todas, sirven para juntar
 * Esquirlas, pero se ofrecen igual: el premio nunca desaparece.
 */
export const rollPick = (seed: number, faction: FactionId | undefined, owned: Readonly<Record<string, OwnedCard>>): readonly string[] => {
  const prized = COLLECTIBLE_CARDS.filter((card) => rarityRank(card.id) >= RARITIES.indexOf('rare') && (!faction || card.faction === faction))
  const missing = prized.filter((card) => !isCardDiscovered(card.id, owned))
  let state = seed >>> 0 || 1
  const draw = (pool: readonly CardDefinition[], amount: number): readonly string[] => {
    const left = [...pool]
    const out: string[] = []
    while (left.length && out.length < amount) {
      const next = nextRandom(state)
      state = next.state
      out.push(left.splice(Math.floor(next.value * left.length), 1)[0]!.id)
    }
    return out
  }
  const first = draw(missing, PICK_OPTIONS)
  return [...first, ...draw(prized.filter((card) => !first.includes(card.id)), PICK_OPTIONS - first.length)]
}

/** Al abrir el décimo sobre aparece el de elegir; si aún espera el anterior, no se pisa. */
const nextPick = (current: Pick<CollectionState, 'pick' | 'opened'>, seed: number, faction: FactionId | undefined, owned: Readonly<Record<string, OwnedCard>>) =>
  current.pick || (current.opened + 1) % PICK_EVERY !== 0 ? {} : { pick: rollPick(seed ^ 0x5bd1e995, faction, owned) }

type SavedCollection = Partial<Pick<CollectionState, 'packs' | 'factionPacks' | 'shards' | 'opened' | 'owned' | 'claimed' | 'titleId' | 'frameId' | 'artVariants' | 'pick'>>

/**
 * Las versiones 1 y 2 no bloqueaban cartas: quien se montó un mazo con cartas
 * que ahora habría que descubrir las conserva como descubiertas. «Nadie pierde
 * nada» (decisión del propietario).
 */
const cardsInSavedDecks = (): readonly string[] => {
  if (typeof window === 'undefined') return []
  const ids: string[] = []
  for (const deck of STARTER_DECKS) {
    try {
      const value: unknown = JSON.parse(window.localStorage.getItem(`cronicas-nexo-deck-${deck.id}`) ?? '[]')
      if (!Array.isArray(value)) continue
      for (const entry of value as readonly unknown[]) {
        const cardId = typeof entry === 'object' && entry !== null && 'cardId' in entry ? entry.cardId : undefined
        if (typeof cardId === 'string' && CARD_BY_ID[cardId]) ids.push(cardId)
      }
    } catch {
      /* Un mazo guardado ilegible no debe impedir que se cargue la colección. */
    }
  }
  return ids
}

export const migrateCollection = (persisted: unknown): SavedCollection => {
  const saved = (persisted && typeof persisted === 'object' ? persisted : {}) as SavedCollection
  const owned: Record<string, OwnedCard> = { ...saved.owned }
  for (const cardId of cardsInSavedDecks()) {
    if (!isCardDiscovered(cardId, owned)) owned[cardId] = { count: 1, foils: 0 }
  }
  return { ...saved, owned, artVariants: saved.artVariants ?? {}, factionPacks: saved.factionPacks ?? {}, shards: saved.shards ?? 0, claimed: saved.claimed ?? [] }
}

export const useCollection = create<CollectionState>()(
  persist(
    (set, get) => ({
      packs: 0,
      factionPacks: {},
      shards: 0,
      opened: 0,
      owned: {},
      claimed: [],
      recentRewards: [],
      titleId: undefined,
      artVariants: {},
      frameId: undefined,
      grantPack: (amount = 1) => set((current) => ({ packs: current.packs + amount })),
      grantFactionPack: (faction, amount = 1, reason) => set((current) => ({
        factionPacks: { ...current.factionPacks, [faction]: (current.factionPacks[faction] ?? 0) + amount },
        recentRewards: reason ? [...current.recentRewards, { faction, amount, reason }] : current.recentRewards,
      })),
      claimFactionPack: (key, faction, amount, reason) => {
        if (get().claimed.includes(key)) return false
        set((current) => ({ claimed: [...current.claimed, key] }))
        get().grantFactionPack(faction, amount, reason)
        return true
      },
      claimMark: (key) => {
        if (get().claimed.includes(key)) return false
        set((current) => ({ claimed: [...current.claimed, key] }))
        return true
      },
      clearRecentRewards: () => set((current) => (current.recentRewards.length > 0 ? { recentRewards: [] } : current)),
      openPack: (seed) => {
        if (get().packs <= 0) return undefined
        const { cards, owned, shards } = collect(rollPack(seed), get().owned)
        set((current) => ({ packs: current.packs - 1, opened: current.opened + 1, shards: current.shards + shards, owned, ...nextPick(current, seed, undefined, owned) }))
        return cards
      },
      openFactionPack: (faction, seed) => {
        const available = get().factionPacks[faction] ?? 0
        if (available <= 0) return undefined
        const { cards, owned, shards } = collect(rollFactionPack(faction, seed, get().owned), get().owned)
        set((current) => ({
          factionPacks: { ...current.factionPacks, [faction]: available - 1 },
          opened: current.opened + 1,
          shards: current.shards + shards,
          owned,
          ...nextPick(current, seed, faction, owned),
        }))
        return cards
      },
      takePick: (cardId) => {
        const { pick, owned: before } = get()
        if (!pick?.includes(cardId)) return false
        const { owned, shards } = collect([{ cardId, foil: false }], before)
        set((current) => ({ pick: undefined, owned, shards: current.shards + shards }))
        return true
      },
      craftCard: (cardId) => {
        const card = CARD_BY_ID[cardId]
        const state = get()
        if (!card || card.type === 'mana' || isCardDiscovered(cardId, state.owned)) return false
        const cost = CRAFT_COST[card.rarity]
        if (state.shards < cost) return false
        set({ shards: state.shards - cost, owned: { ...state.owned, [cardId]: { count: 1, foils: 0 } } })
        return true
      },
      craftArtVariant: (cardId) => {
        const card = CARD_BY_ID[cardId]
        const state = get()
        if (!card || !artVariantTitle(cardId) || cardId in state.artVariants || !isCardDiscovered(cardId, state.owned)) return false
        const cost = CRAFT_COST[card.rarity]
        if (state.shards < cost) return false
        set({ shards: state.shards - cost, artVariants: { ...state.artVariants, [cardId]: true } })
        return true
      },
      showArtVariant: (cardId, shown) => set((current) => (cardId in current.artVariants
        ? { artVariants: { ...current.artVariants, [cardId]: shown } } : current)),
      grantShards: (amount) => set((current) => ({ shards: current.shards + amount })),
      setTitle: (titleId) => set({ titleId }),
      setFrame: (frameId) => set({ frameId }),
    }),
    {
      name: 'cronicas-nexo-coleccion',
      version: 3,
      // Sin `migrate`, zustand descarta lo guardado con otra versión: se perdería el álbum entero.
      migrate: (persisted) => migrateCollection(persisted) as CollectionState,
      partialize: ({ packs, factionPacks, shards, opened, owned, claimed, titleId, frameId, artVariants, pick }) =>
        ({ packs, factionPacks, shards, opened, owned, claimed, titleId, frameId, artVariants, pick }) as CollectionState,
    },
  ),
)

// Fuera de React: la lámina elegida tiene que valer también en el tablero 3D y en las imágenes exportadas.
const applyArtVariants = ({ artVariants }: Pick<CollectionState, 'artVariants'>): void => setAssetSwaps(new Map(
  Object.entries(artVariants).filter(([cardId, shown]) => shown && artVariantTitle(cardId)).flatMap(([cardId]) => [
    [`/assets/cards/art/${cardId}.webp`, artVariantPath(cardId)] as const,
    [`/assets/cards/art-full/${cardId}.webp`, artVariantPath(cardId)] as const,
  ]),
))
applyArtVariants(useCollection.getState())
useCollection.subscribe((state, previous) => { if (state.artVariants !== previous.artVariants) applyArtVariants(state) })

/** Sobres por abrir en total, sean del Nexo o de facción. */
export const totalPacks = (state: Pick<CollectionState, 'packs' | 'factionPacks'>): number =>
  state.packs + Object.values(state.factionPacks).reduce((sum, amount) => sum + (amount ?? 0), 0)

/** Cuántas cartas distintas se han descubierto frente a las que se pueden coleccionar. */
export const collectionProgress = (owned: Readonly<Record<string, OwnedCard>>) => ({
  have: COLLECTIBLE_CARDS.filter((card) => isCardDiscovered(card.id, owned)).length,
  total: COLLECTIBLE_CARDS.length,
})

export const factionDiscoveryProgress = (faction: FactionId, owned: Readonly<Record<string, OwnedCard>>) => {
  const pool = COLLECTIBLE_CARDS.filter((card) => card.faction === faction)
  return { have: pool.filter((card) => isCardDiscovered(card.id, owned)).length, total: pool.length }
}

/** Facciones con todas sus cartas descubiertas: dan un título y un marco de coleccionista. */
export const completedFactions = (owned: Readonly<Record<string, OwnedCard>>): ReadonlySet<FactionId> => new Set(
  FACTION_IDS.filter((faction) => {
    const { have, total } = factionDiscoveryProgress(faction, owned)
    return total > 0 && have === total
  }),
)

// Atajo solo en desarrollo local (`?sobres=10`): sobres de la facción elegida
// para probar la apertura sin tener que jugar partidas.
if (import.meta.env.DEV && typeof window !== 'undefined' && typeof window.location?.search === 'string') {
  const params = new URLSearchParams(window.location.search)
  const amount = Math.min(20, Number(params.get('sobres')))
  if (Number.isInteger(amount) && amount > 0) {
    let faction: FactionId = 'fury'
    try {
      const saved = JSON.parse(window.localStorage.getItem('cronicas-nexo-preferences') ?? '{}') as { state?: { selectedDeckId?: string } }
      faction = STARTER_DECKS.find((deck) => deck.id === saved.state?.selectedDeckId)?.faction ?? faction
    } catch {
      /* Sin preferencias guardadas, los sobres son de Furia. */
    }
    useCollection.getState().grantFactionPack(faction, amount)
    params.delete('sobres')
    const rest = params.toString()
    window.history.replaceState(null, '', `${window.location.pathname}${rest ? `?${rest}` : ''}${window.location.hash}`)
  }
}
