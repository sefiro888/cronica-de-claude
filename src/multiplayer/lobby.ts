import { z } from 'zod'
import { readStandard, type Standard } from '../components/standard/standard'
import { SCENARIO_ATLAS } from '../battle/scenarioEnvironments'
import { resolveScenario } from '../battle/scenarioForFaction'
import { CARD_BY_ID, COMMANDER_BY_ID, OPTIONAL_RULE_IDS, STARTER_DECKS, validateDeck, type DeckDefinition, type FactionId, type OptionalRuleId } from '../game'
import { nextRandom } from '../game/random'
import type { ScenarioId } from '../store/preferences'
import { TRIO_SIZE, type TrioDecks } from '../series/trio'

/**
 * Lo que cada jugador pone sobre la mesa antes de empezar. Los dos mandan lo
 * mismo y lo acordado sale de cruzar ambas propuestas: así nadie decide por el
 * otro y no hay un «modo» que negociar.
 */
export type ArenaId = Exclude<ScenarioId, 'auto'>

/** Con qué se presenta cada uno. `id` es un número al azar de este navegador: solo sirve para llevar el marcador. */
export interface DuelistCard {
  readonly id: string
  readonly name: string
  readonly title: string
  readonly rank: string
  readonly back?: string
  /** Su estandarte: el que ondeará en su lado del tablero. */
  readonly standard?: Standard
  readonly deckId: string
  readonly commanderId?: string
  /** Lista propia. Sin ella se juega con la baraja del juego. */
  readonly deckName?: string
  readonly cards?: readonly { readonly cardId: string; readonly count: number }[]
}

/** H12 · lo que pone cada uno para la serie de tres mazos. */
export interface TrioWish {
  readonly decks: readonly string[]
  /** El mazo del otro que prohíbo. Deja de contar si el otro cambia los suyos. */
  readonly ban?: string
}

export interface LobbyWish {
  readonly duelist: DuelistCard
  readonly arenas: readonly ArenaId[]
  readonly veto?: ArenaId
  readonly rules: readonly OptionalRuleId[]
  readonly series: boolean
  /** Presente si quiere la serie de tres mazos, aunque aún no los haya elegido. */
  readonly trio?: TrioWish
}

export interface DuelTerms {
  readonly arenas: readonly ArenaId[]
  readonly rules: readonly OptionalRuleId[]
  readonly series: boolean
}

export const MAX_ARENAS = 2
export const MAX_DUELIST_NAME = 20
/** Partidas que hay que ganar en una serie al mejor de tres. */
export const SERIES_GOAL = 2

const ARENA_IDS = SCENARIO_ATLAS.map((scene) => scene.id) as readonly ArenaId[]
export const isArena = (value: unknown): value is ArenaId => ARENA_IDS.includes(value as ArenaId)
const arena = z.custom<ArenaId>(isArena)

// Llega de la red: nada de esto se da por bueno hasta pasar por aquí.
export const duelistSchema = z.object({
  id: z.string().min(1).max(40),
  name: z.string().max(MAX_DUELIST_NAME),
  title: z.string().max(60),
  rank: z.string().max(40),
  back: z.string().max(40).optional(),
  // Uno que no se entienda (otra versión del juego) no estropea la sala: se iza el de su pueblo.
  standard: z.unknown().transform(readStandard).optional(),
  deckId: z.string().max(60),
  commanderId: z.string().max(80).optional(),
  deckName: z.string().max(40).optional(),
  cards: z.array(z.object({ cardId: z.string().max(80), count: z.number().int().min(1).max(50) })).max(50).optional(),
})
const deckId = z.custom<string>((value) => STARTER_DECKS.some((deck) => deck.id === value))
const trioSchema = z.object({
  decks: z.array(deckId).max(TRIO_SIZE).refine((decks) => new Set(decks).size === decks.length),
  ban: deckId.optional(),
})
const wishSchema = z.object({
  duelist: duelistSchema,
  arenas: z.array(arena).max(MAX_ARENAS),
  veto: arena.optional(),
  rules: z.array(z.custom<OptionalRuleId>((value) => OPTIONAL_RULE_IDS.includes(value as OptionalRuleId))).max(OPTIONAL_RULE_IDS.length),
  series: z.boolean(),
  // Unos mazos que no se entiendan dejan sin serie, no sin sala.
  trio: trioSchema.optional().catch(undefined),
})

export const readDuelist = (payload: unknown): DuelistCard | undefined => duelistSchema.safeParse(payload).data
export const readWish = (payload: unknown): LobbyWish | undefined => wishSchema.safeParse(payload).data

const factionOf = (duelist: DuelistCard): FactionId | undefined =>
  STARTER_DECKS.find((deck) => deck.id === duelist.deckId)?.faction

/** Campos que quedan para el sorteo: lo que propone cada uno menos lo que veta el otro. */
export const arenaPool = (mine: LobbyWish, theirs: LobbyWish): readonly ArenaId[] => {
  const left = [...mine.arenas.filter((id) => id !== theirs.veto), ...theirs.arenas.filter((id) => id !== mine.veto)]
  // Sin propuestas, se juega en casa de uno de los dos.
  const pool = left.length > 0 ? left : [mine, theirs].map(({ duelist }) => resolveScenario('auto', factionOf(duelist)))
  // Ordenado: los dos lados tienen que ver la misma lista, la mire quien la mire.
  return [...new Set(pool)].sort()
}

/** Por dónde va la serie de tres mazos: elegirlos, prohibir uno del otro o ya lista para jugar. */
export type TrioStep = 'decks' | 'ban' | 'ready'

const banStands = (by: TrioWish, of: TrioWish): boolean => by.ban !== undefined && of.decks.includes(by.ban)

/** Sin valor, alguno de los dos no la quiere y se juega como siempre. */
export const trioStep = (mine: LobbyWish, theirs: LobbyWish | undefined): TrioStep | undefined => {
  if (!mine.trio || !theirs?.trio) return undefined
  if ([mine.trio, theirs.trio].some(({ decks }) => decks.length < TRIO_SIZE)) return 'decks'
  return banStands(mine.trio, theirs.trio) && banStands(theirs.trio, mine.trio) ? 'ready' : 'ban'
}

/** La serie ya pactada, vista desde este lado: el mazo que pierde cada uno lo ha elegido el otro. */
export const agreeTrio = (mine: LobbyWish, theirs: LobbyWish | undefined): TrioDecks | undefined =>
  trioStep(mine, theirs) === 'ready'
    ? { mine: mine.trio!.decks, theirs: theirs!.trio!.decks, banned: { mine: theirs!.trio!.ban!, theirs: mine.trio!.ban! }, games: [] }
    : undefined

/** Una regla opcional, o la serie, solo entra si la quieren los dos. */
export const agree = (mine: LobbyWish, theirs: LobbyWish): DuelTerms => ({
  arenas: arenaPool(mine, theirs),
  rules: OPTIONAL_RULE_IDS.filter((id) => mine.rules.includes(id) && theirs.rules.includes(id)),
  // La de tres mazos también se gana con dos victorias: lleva la misma cuenta.
  series: (mine.series && theirs.series) || trioStep(mine, theirs) === 'ready',
})

export const drawArena = (pool: readonly ArenaId[], seed: number): ArenaId | undefined =>
  pool[Math.floor(nextRandom((seed ^ 0x3c6ef372) >>> 0).value * pool.length)]

/** Quién abre: se sortea, para que crear la sala no dé siempre el primer turno. */
export const drawStarter = (seed: number): 'player' | 'ai' => (nextRandom((seed ^ 0x1f83d9ab) >>> 0).value < 0.5 ? 'player' : 'ai')

/**
 * Mazo que trae un jugador. Una lista propia viaja entera y se vuelve a validar
 * aquí con las reglas del juego: si no las cumple se juega con la baraja de su
 * facción, y `replaced` lo dice para poder avisar.
 */
export const deckOfDuelist = ({ deckId, cards, deckName }: Pick<DuelistCard, 'deckId' | 'cards' | 'deckName'>): { readonly deck: DeckDefinition; readonly replaced: boolean } | undefined => {
  const base = STARTER_DECKS.find((deck) => deck.id === deckId)
  if (!base) return undefined
  if (!cards) return { deck: base, replaced: false }
  const own: DeckDefinition = { ...base, name: deckName || base.name, cards: cards.filter((entry) => CARD_BY_ID[entry.cardId]) }
  return validateDeck(own).valid ? { deck: own, replaced: false } : { deck: base, replaced: true }
}

/** Comandante con el que saldrá, si es de la facción del mazo. */
export const commanderOfDuelist = ({ deckId, commanderId }: Pick<DuelistCard, 'deckId' | 'commanderId'>) => {
  const base = STARTER_DECKS.find((deck) => deck.id === deckId)
  const chosen = commanderId ? COMMANDER_BY_ID[commanderId] : undefined
  return base && (chosen?.faction === base.faction ? chosen : COMMANDER_BY_ID[base.commanderId])
}
