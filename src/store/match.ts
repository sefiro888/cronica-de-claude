import { explainAiAction, rivalTell } from '../game/aiExplain'
import { commentaryFor } from '../game/commentary'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { unchangedStorage } from './unchangedStorage'
import {
  applyAction,
  CARD_BY_ID,
  clearAnimationQueue,
  COMMANDER_BY_ID,
  createMatch,
  nextRandom,
  STARTER_DECKS,
  type AnimationEvent,
  type GameAction,
  type MatchSetup,
  type MatchState,
  type PlayerId,
  type Position,
  type SpellTarget,
} from '../game'
import { castImpact, type CastImpact } from '../battle/castImpact'
import { resolvedEffectsFor, type ResolvedEffect } from '../battle/resolvedEffects'
import { MIRROR_RIVAL, usePreferences } from './preferences'
import { resolvePlayerDeck } from './decks'
import { boardLayoutForScenario, resolveScenario } from '../battle/scenarioForFaction'
import { generateTerrain } from '../game/terrain'
import { recordTurnBoard, type TurnBoard } from '../battle/ui/turnBoards'
import { actionSpot, tallyTurnDamage, type TurnDamage } from './turnTally'
import { rivalryOpening } from '../game/rivalries'

/**
 * Entrada compacta del registro de partida (para el botón "Descargar
 * registro" de la pantalla de resultado, ver MatchExport en BattlePage.tsx).
 * Deliberadamente reducida a IDs y campos cortos, no texto libre repetido
 * como en `history`: el objetivo es que el archivo exportado sea barato de
 * pegar en un chat sin perder ninguna información reconstruible.
 */
export interface MatchLogEntry {
  readonly turn: number
  readonly by?: 'player' | 'ai'
  readonly type: GameAction['type'] | 'info' | 'js-error'
  readonly card?: string
  readonly from?: string
  readonly to?: string
  readonly target?: string
  readonly ok: boolean
  readonly note?: string
}

/**
 * Línea de la crónica navegable. `history` guarda solo las diez últimas frases
 * sueltas; la crónica conserva más jugadas con su turno y su bando para poder
 * agruparlas y filtrarlas sin reconstruir nada a partir del texto.
 */
export interface ChronicleEntry {
  readonly turn: number
  readonly by?: 'player' | 'ai'
  readonly text: string
  /** Carta protagonista, para el retrato pequeño de la crónica (V84). */
  readonly cardId?: string
}

/** Jugadas que conserva la crónica: suficientes para repasar varios turnos sin hinchar el guardado. */
export const CHRONICLE_LIMIT = 60

/**
 * Mejora 52: la crónica abre con la escaramuza y, si los comandantes son de
 * facciones rivales, con el nombre de la rivalidad y una frase de cada uno.
 */
const openingChronicle = (match: MatchState): readonly ChronicleEntry[] => {
  const start: ChronicleEntry = { turn: match.turn, text: 'La escaramuza comienza. Robas diez cartas.' }
  const player = COMMANDER_BY_ID[match.players.player.commanderId]
  const ai = COMMANDER_BY_ID[match.players.ai.commanderId]
  if (!player || !ai) return [start]
  return [start, ...rivalryOpening(player, ai).map((line) => ({ ...line, turn: match.turn }))]
}

const chronicled = (current: readonly ChronicleEntry[], entry: ChronicleEntry): readonly ChronicleEntry[] =>
  [...current.slice(-(CHRONICLE_LIMIT - 1)), entry]

/** Una lectura de la Vida de los dos Nexos en un momento dado, para la gráfica del resumen final. */
export interface HealthSnapshot {
  readonly turn: number
  readonly player: number
  readonly ai: number
}

/** La jugada de un solo golpe más dañina de toda la partida, para el resumen final. */
export interface BestPlay {
  readonly turn: number
  readonly amount: number
  readonly cardId?: string
  readonly by: 'player' | 'ai'
}

const posKey = (position: Position): string => `${position.x},${position.y}`

/** cardId de una pieza en el tablero (no el nombre legible: más compacto y sin ambigüedad de idioma). */
const pieceCardId = (state: MatchState, pieceId: string): string | undefined =>
  state.board.find((candidate) => candidate.instanceId === pieceId)?.cardId

const spellTargetKey = (state: MatchState, target: SpellTarget | undefined): string | undefined => {
  if (!target) return undefined
  if (target.kind === 'piece') return pieceCardId(state, target.pieceId) ?? target.pieceId
  if (target.kind === 'nexus') return `nexus:${target.playerId}`
  return undefined
}

/** Igual que actionDescription pero en campos compactos, para el registro exportable. */
const compactAction = (state: MatchState, action: GameAction): Pick<MatchLogEntry, 'card' | 'from' | 'to' | 'target'> => {
  if (action.type === 'play-resource' || action.type === 'play-card') {
    const player = state.players[action.playerId]
    const instance = player.hand.find((card) => card.instanceId === action.cardInstanceId)
    return {
      card: instance?.cardId,
      to: action.type === 'play-card' ? (action.position ? posKey(action.position) : undefined) : undefined,
      target: action.type === 'play-card' ? spellTargetKey(state, action.target) : undefined,
    }
  }
  if (action.type === 'move') return { card: pieceCardId(state, action.pieceId), to: posKey(action.to) }
  if (action.type === 'devour-ally') return { card: pieceCardId(state, action.attackerId), target: pieceCardId(state, action.targetId) ?? action.targetId }
  if (action.type === 'attack-piece') {
    return { card: pieceCardId(state, action.attackerId), target: pieceCardId(state, action.defenderId) ?? action.defenderId }
  }
  if (action.type === 'attack-nexus') return { card: pieceCardId(state, action.attackerId) }
  return {}
}

interface MatchStore {
  mode: 'skirmish' | 'adventure'
  resolvedEffects: readonly ResolvedEffect[]
  match?: MatchState
  selectedHandId?: string
  selectedPieceId?: string
  /**
   * Ficha del tablero que se está "consultando" con un clic normal — propia
   * o rival, sin desencadenar ninguna acción. Deliberadamente independiente
   * de `selectedPieceId` (esa sí implica "mi ficha, quiero moverla o
   * atacar con ella"): así se puede consultar una ficha rival sin perder de
   * vista la propia que ya tenías seleccionada para actuar.
   */
  viewedPieceId?: string
  inspectedCardId?: string
  inspectedPieceId?: string
  message?: string
  history: readonly string[]
  chronicle: readonly ChronicleEntry[]
  /** Mejora 78: tablero al final de cada turno (los últimos 40), para repasarlo desde la crónica. */
  turnBoards: Readonly<Record<number, TurnBoard>>
  /** Registro compacto de toda la partida, para exportar (ver MatchLogEntry). Nunca se recorta. */
  matchLog: readonly MatchLogEntry[]
  /** Vida de los dos Nexos tras cada acción, para la gráfica del resumen final. */
  healthHistory: readonly HealthSnapshot[]
  /** El golpe más dañino de la partida hasta ahora, para el resumen final. */
  bestPlay?: BestPlay
  /** Daño hecho por quien tiene el turno (F22). */
  turnDamage?: TurnDamage
  /** Última casilla en la que actuó cada bando, para llevar allí la cámara (F19). */
  lastSpots: Readonly<Partial<Record<PlayerId, Position>>>
  aiThinking: boolean
  startedAtMs: number
  elapsedSeconds: number
  /** Cola de presentación: eventos ya resueltos por el motor pendientes de reproducirse. */
  pendingAnimations: readonly AnimationEvent[]
  /** Evento visual en reproducción en este instante. */
  currentEvent?: AnimationEvent
  /**
   * A quién afectó cada carta o poder lanzado, por id de su evento. Se calcula
   * al despachar, que es el único momento en que existen el tablero de antes
   * y el de después; la presentación lo lee al enseñar la carta.
   */
  castImpacts: Readonly<Record<string, CastImpact>>
  /**
   * Eventos de la última jugada que mereció la pena ver (un ataque, una carta
   * o un poder), para el botón «Repetir jugada». No se guarda en disco.
   */
  lastPlay?: readonly AnimationEvent[]
  /** Vuelve a reproducir la última jugada. Solo presentación: el estado no cambia. */
  replayLastPlay: () => void
  /**
   * Mejora 235: eventos de la jugada de `bestPlay`, para repetirla sola al
   * terminar la partida. No se guarda en disco.
   */
  bestPlayEvents?: readonly AnimationEvent[]
  /** Repite la mejor jugada a cámara lenta. Solo presentación. */
  replayBestPlay: () => void
  /** Pone en cola una copia a cámara lenta de esos eventos, si no hay nada reproduciéndose. */
  replayEvents: (play: readonly AnimationEvent[] | undefined) => void
  /**
   * Arranca una escaramuza contra la IA. `opponentDeckId` fija el rival; sin
   * él lo elige la semilla, como siempre. `setup` permite entrar con la Vida
   * ya mermada, que es como encadena combates la Torre del Nexo.
   */
  startMatch: (playerDeckId: string, seed?: number, opponentDeckId?: string, setup?: MatchSetup) => void
  /** Arranca la partida a partir de un MatchState ya construido (multijugador: lo crea el anfitrión y lo recibe el invitado). */
  startFromMatch: (match: MatchState, mode?: 'skirmish' | 'adventure') => void
  dispatch: (action: GameAction) => boolean
  replaceMatch: (match: MatchState, message?: string) => void
  advanceEvent: () => void
  finishEvent: () => void
  skipAnimations: () => void
  selectHand: (instanceId?: string) => void
  selectPiece: (instanceId?: string) => void
  /** Consulta (o deja de consultar) una ficha del tablero, propia o rival. */
  viewPiece: (instanceId?: string) => void
  inspect: (cardId?: string, pieceId?: string) => void
  setMessage: (message?: string) => void
  setAiThinking: (thinking: boolean) => void
  /** Registra un error de JS atrapado durante la partida en el registro exportable. */
  logError: (message: string) => void
  reset: () => void
}

/** Nombre de la carta en una casilla, tal como estaba justo antes de aplicar la acción. */
const pieceName = (state: MatchState, pieceId: string): string => {
  const piece = state.board.find((candidate) => candidate.instanceId === pieceId)
  return (piece && CARD_BY_ID[piece.cardId]?.name) ?? 'Una unidad'
}

const spellTargetName = (state: MatchState, target: SpellTarget | undefined): string | undefined => {
  if (!target) return undefined
  if (target.kind === 'piece') return pieceName(state, target.pieceId)
  if (target.kind === 'nexus') return 'el Nexo'
  return undefined
}

/** Suma el daño de los eventos de animación que produjo la acción, filtrando por objetivo si se da. */
const damageDealt = (events: readonly AnimationEvent[], targetId?: string): number =>
  events
    .filter((event) => (event.type === 'damage' || event.type === 'nexus-damage') && (!targetId || event.targetId === targetId))
    .reduce((sum, event) => sum + (event.amount ?? 0), 0)

/**
 * Descripción legible de la acción, para el registro «Crónica de batalla» y
 * el aviso central de eventos. Los nombres se leen del estado ANTERIOR a
 * aplicar la acción (así las piezas que el efecto destruye o mueve aún están
 * donde el jugador las vio), pero las cifras de daño vienen de los eventos
 * de animación YA resueltos — antes de esto no había forma de saber cuánto
 * había dolido un golpe sin abrir la Crónica y aun así no se veía la cifra.
 */
const actionDescription = (state: MatchState, action: GameAction, events: readonly AnimationEvent[] = []): string => {
  const player = state.players[action.playerId ?? state.activePlayer]
  if (action.type === 'play-resource') {
    const instance = player.hand.find((card) => card.instanceId === action.cardInstanceId)
    const name = instance ? CARD_BY_ID[instance.cardId]?.name : undefined
    return `${name ?? 'Una fuente'} entra en la reserva.`
  }
  if (action.type === 'play-card') {
    const instance = player.hand.find((card) => card.instanceId === action.cardInstanceId)
    const card = instance ? CARD_BY_ID[instance.cardId] : undefined
    const name = card?.name ?? 'Una carta'
    if (card?.effects.some((effect) => effect.kind === 'spark')) return `${name}: se lanza la Chispa.`
    if (card && (card.type === 'unit' || card.type === 'structure')) return `${name} entra en juego.`
    // Hechizo inmediato: se anuncia como tal (el usuario pedía que quedara
    // claro que ES un hechizo, no solo "se resuelve") y con la cifra real de
    // daño si la tuvo, sumando TODOS los objetivos (cubre efectos de área).
    const prefix = card?.type === 'instant' ? '¡Hechizo! ' : ''
    const target = spellTargetName(state, action.target)
    const dealt = damageDealt(events)
    if (dealt > 0) return `${prefix}${name} inflige ${dealt} de daño${target ? ` a ${target}` : ''}.`
    return target ? `${prefix}${name} alcanza a ${target}.` : `${prefix}${name} se resuelve.`
  }
  if (action.type === 'resolve-choice') {
    const decision = state.pendingDecisions?.[0]
    const name = decision ? CARD_BY_ID[decision.sourceCardId]?.name ?? COMMANDER_BY_ID[decision.sourceCardId]?.name : undefined
    return action.skip ? `${name ?? 'Elección'}: se continúa sin otra selección.` : `${name ?? 'Elección'}: se confirma la selección.`
  }
  if (action.type === 'choose-spark') {
    const pending = state.pendingSpark
    const instance = player.hand.find((card) => card.instanceId === pending?.cardInstanceId)
    const name = instance ? CARD_BY_ID[instance.cardId]?.name : 'Chispa'
    const dealt = damageDealt(events)
    return `${name}: ${action.face}${dealt > 0 ? `, ${dealt} de daño` : ''}.`
  }
  if (action.type === 'move') return `${pieceName(state, action.pieceId)} se reposiciona.`
  if (action.type === 'break-obstacle') return `${pieceName(state, action.attackerId)} derriba el obstáculo. Paso libre.`
  if (action.type === 'toggle-gate') return 'Se cambia el estado de una puerta.'
  if (action.type === 'devour-ally') return `${pieceName(state, action.attackerId)} se alimenta de ${pieceName(state, action.targetId)}.`
  if (action.type === 'attack-piece') {
    const dealt = damageDealt(events, action.defenderId)
    const base = `${pieceName(state, action.attackerId)} ataca a ${pieceName(state, action.defenderId)}`
    return dealt > 0 ? `${base} (−${dealt}).` : `${base}.`
  }
  if (action.type === 'attack-nexus') {
    const dealt = damageDealt(events)
    const base = `${pieceName(state, action.attackerId)} golpea el Nexo enemigo`
    return dealt > 0 ? `${base} (−${dealt}).` : `${base}.`
  }
  if (action.type === 'commander-power') {
    // Antes caía al «default» de más abajo y anunciaba "Has cedido el
    // turno." — un poder de comandante quedaba indistinguible de pasar el
    // turno, tanto en la Crónica como en el aviso central.
    const power = COMMANDER_BY_ID[player.commanderId]?.power
    const name = power?.name ?? 'Poder de mando'
    const target = spellTargetName(state, action.target)
    const dealt = damageDealt(events)
    if (dealt > 0) return `¡${name}! Inflige ${dealt} de daño${target ? ` a ${target}` : ''}.`
    return target ? `¡${name}! Alcanza a ${target}.` : `¡${name}!`
  }
  if (action.type === 'draw') return 'Se roba una carta.'
  // Fraseo neutro para el bando no-'player': en solitario es la IA, pero en
  // multijugador es un rival humano de verdad, así que no se le llama «IA».
  return action.playerId === 'player' ? 'Has cedido el turno.' : 'Se cede el turno.'
}

const initialState = {
  mode: 'skirmish' as 'skirmish' | 'adventure',
  resolvedEffects: [] as readonly ResolvedEffect[],
  history: [] as readonly string[],
  chronicle: [] as readonly ChronicleEntry[],
  turnBoards: {} as Readonly<Record<number, TurnBoard>>,
  matchLog: [] as readonly MatchLogEntry[],
  healthHistory: [] as readonly HealthSnapshot[],
  bestPlay: undefined as BestPlay | undefined,
  turnDamage: undefined as TurnDamage | undefined,
  lastSpots: {} as Readonly<Partial<Record<PlayerId, Position>>>,
  aiThinking: false,
  startedAtMs: 0,
  elapsedSeconds: 0,
  pendingAnimations: [] as readonly AnimationEvent[],
  currentEvent: undefined as AnimationEvent | undefined,
  castImpacts: {} as Readonly<Record<string, CastImpact>>,
  lastPlay: undefined as readonly AnimationEvent[] | undefined,
  bestPlayEvents: undefined as readonly AnimationEvent[] | undefined,
}

/** Sufijo de los eventos repetidos: la presentación los reconoce por él. */
export const REPLAY_MARK = '-repetida-'

/**
 * Lo que se repite de una acción: desde el primer ataque o carta lanzada,
 * sin el cambio de turno, los robos ni la victoria (repetir la victoria
 * volvería a derrumbar el Nexo y a abrir la pantalla final).
 */
const replayable = (events: readonly AnimationEvent[]): readonly AnimationEvent[] | undefined => {
  const start = events.findIndex((event) => event.type === 'attack' || event.cast)
  if (start < 0) return undefined
  const kept = events.slice(start).filter((event) => event.type !== 'turn' && event.type !== 'draw' && event.type !== 'victory' && event.type !== 'resource' && event.type !== 'mana-flow')
  return kept.length > 0 ? kept : undefined
}

let replayCount = 0

/** Cuántos resultados de cartas se guardan: solo hacen falta los que aún esperan en la cola. */
const CAST_IMPACT_LIMIT = 12

const withCastImpact = (
  current: Readonly<Record<string, CastImpact>>,
  before: MatchState,
  after: MatchState,
  events: readonly AnimationEvent[],
): Readonly<Record<string, CastImpact>> => {
  const cast = events.find((event) => event.cast)
  if (!cast) return current
  const entries = [...Object.entries(current), [cast.id, castImpact(before, after)] as const]
  return Object.fromEntries(entries.slice(-CAST_IMPACT_LIMIT))
}

/** Snapshot de Vida de ambos Nexos justo después de resolver una acción. */
const healthSnapshot = (state: MatchState): HealthSnapshot => ({
  turn: state.turn,
  player: state.players.player.nexusHealth,
  ai: state.players.ai.nexusHealth,
})

/**
 * Si alguno de los eventos recién generados supera al mejor golpe registrado
 * hasta ahora, lo sustituye. Solo cuentan `damage`/`nexus-damage`: son los
 * únicos tipos de evento que representan daño de verdad repartido de un
 * golpe (un escudo absorbe, no hace daño).
 */
const updateBestPlay = (
  current: BestPlay | undefined,
  before: MatchState,
  after: MatchState,
  action: GameAction,
  events: readonly AnimationEvent[],
): BestPlay | undefined => {
  let best = current
  for (const event of events) {
    if ((event.type !== 'damage' && event.type !== 'nexus-damage') || !event.amount) continue
    const sourceId = action.type === 'attack-piece'
      ? event.retaliation ? action.defenderId : action.attackerId
      : action.type === 'attack-nexus' ? action.attackerId : undefined
    const source = sourceId ? before.board.find((piece) => piece.instanceId === sourceId) : undefined
    const played = action.type === 'play-card'
      ? before.players[action.playerId].hand.find((card) => card.instanceId === action.cardInstanceId) : undefined
    const by = source?.owner ?? (played ? action.playerId : undefined)
    const cardId = source?.cardId ?? played?.cardId ?? event.cardId
    if (!by || !cardId) continue
    const targetOwner = event.type === 'damage'
      ? (before.board.find((piece) => piece.instanceId === event.targetId)
        ?? after.board.find((piece) => piece.instanceId === event.targetId))?.owner
      : event.targetId === 'player-nexus' ? 'player' : event.targetId === 'ai-nexus' ? 'ai' : undefined
    if (targetOwner === by) continue
    const actualAmount = event.type === 'damage' && event.pieceHealth
      ? Math.min(event.amount, event.pieceHealth.before) : event.amount
    if (!best || actualAmount > best.amount) best = { turn: before.turn, amount: actualAmount, cardId, by }
  }
  return best
}

const turnFacts = (current: Pick<MatchStore, 'turnDamage' | 'lastSpots'>, before: MatchState, after: MatchState, events: readonly AnimationEvent[]) => {
  const spot = actionSpot(events)
  return {
    turnDamage: tallyTurnDamage(current.turnDamage, before, after, events),
    lastSpots: spot ? { ...current.lastSpots, [before.activePlayer]: spot } : current.lastSpots,
  }
}

/** Extrae la cola de eventos del estado del motor y la deja limpia para el siguiente paso. */
const drainAnimations = (state: MatchState): { match: MatchState; events: readonly AnimationEvent[] } => ({
  match: clearAnimationQueue(state),
  events: state.animations,
})

/**
 * Sube esta versión siempre que cambie la forma de MatchState/PlayerState.
 * Sin `migrate`, zustand descarta silenciosamente cualquier partida
 * guardada con una versión distinta en vez de arriesgarse a hidratar un
 * estado incompleto.
 */
const MATCH_PERSIST_VERSION = 2

/** La prueba ilustrada queda archivada; las partidas guardadas vuelven a la mesa 3D. */
/**
 * Mejora 138 · recuperación de guardados. Un guardado con JSON válido pero
 * forma rota (truncado, de una versión muy antigua o editado a mano) dejaba
 * Inicio en blanco: `resumableMatch` leía la Vida de un Nexo inexistente. Si
 * la partida no tiene la forma mínima se descarta con todo su registro, y
 * las listas que no sean listas vuelven a su valor inicial.
 */
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null
const isRestorableSeat = (value: unknown): boolean =>
  isRecord(value) && typeof value.nexusHealth === 'number' && Array.isArray(value.hand) && Array.isArray(value.deck)
export const isRestorableMatch = (value: unknown): value is MatchState =>
  isRecord(value) && typeof value.turn === 'number' && typeof value.seed === 'number' && typeof value.phase === 'string'
  && (value.activePlayer === 'player' || value.activePlayer === 'ai') && Array.isArray(value.board)
  && isRecord(value.players) && isRestorableSeat(value.players.player) && isRestorableSeat(value.players.ai)

/** Un turno normal deja menos de treinta; el tope evita guardar una cola desbocada. */
const RESUME_LIMIT = 60
const LIST_KEYS = ['history', 'chronicle', 'matchLog', 'healthHistory', 'resolvedEffects', 'pendingAnimations'] as const

/** Lo que falta por ver, empezando por lo que se estaba viendo. */
const resumableEvents = (state: Pick<MatchStore, 'currentEvent' | 'pendingAnimations' | 'castImpacts'>): Pick<MatchStore, 'pendingAnimations' | 'castImpacts'> => {
  const pendingAnimations = [...(state.currentEvent ? [state.currentEvent] : []), ...state.pendingAnimations].slice(-RESUME_LIMIT)
  return {
    pendingAnimations,
    castImpacts: Object.fromEntries(pendingAnimations.flatMap(({ id }) => state.castImpacts[id] ? [[id, state.castImpacts[id]]] : [])),
  }
}

export const restorePersistedMatch = <T extends Pick<MatchStore, 'match' | typeof LIST_KEYS[number] | 'turnBoards'>>(persisted: unknown, current: T): T => {
  if (!isRecord(persisted)) return current
  if (persisted.match !== undefined && !isRestorableMatch(persisted.match)) return current
  const saved: Record<string, unknown> = { ...persisted }
  for (const key of LIST_KEYS) if (!Array.isArray(saved[key])) delete saved[key]
  if (!isRecord(saved.turnBoards)) delete saved.turnBoards
  if (!isRecord(saved.castImpacts)) delete saved.castImpacts
  // Una animación guardada a la que le falte algo se descarta entera: quedarse
  // sin ver un golpe es mejor que dejar la mesa esperando un evento roto.
  if (Array.isArray(saved.pendingAnimations) && !saved.pendingAnimations.every((event) =>
    isRecord(event) && typeof event.id === 'string' && typeof event.type === 'string' && Number.isFinite(event.durationMs))) delete saved.pendingAnimations
  const match = persisted.match as MatchState | undefined
  return { ...current, ...saved, match: match ? restoreThreeDimensionalBoard(match) : current.match }
}

const restoreThreeDimensionalBoard = (match: MatchState): MatchState => {
  if (match.boardLayout !== 'goblin-illustrated') return match
  const occupied = new Set(match.board.map(({ position }) => `${position.x},${position.y}`))
  return {
    ...match,
    boardLayout: 'standard',
    terrain: generateTerrain(match.seed).filter(({ position }) => !occupied.has(`${position.x},${position.y}`)),
  }
}

export const useMatchStore = create<MatchStore>()(
  persist(
    (set, get) => ({
  ...initialState,
  startMatch: (playerDeckId, seed, opponentDeckId, setup) => {
    const playerIndex = Math.max(0, STARTER_DECKS.findIndex((deck) => deck.id === playerDeckId))
    const playerDeck = STARTER_DECKS[playerIndex]
    const matchSeed = seed ?? (Date.now() >>> 0)
    // El rival se elige a partir de la semilla entre las demás facciones: varía en
    // cada escaramuza, pero una revancha con la misma semilla repite el emparejamiento.
    // `matchSeed` suele ser Date.now(): dos partidas separadas por un intervalo
    // parecido (p. ej. el tiempo que tarda alguien en volver a jugar) generan
    // deltas de reloj parecidos, y `matchSeed % N` sobre esos deltas produce
    // rachas del mismo rival mucho más largas de lo que parece aleatorio. Se
    // pasa por nextRandom() (el mismo mezclador que ya usa el motor para barajar
    // el mazo) para romper esa correlación antes de elegir el índice.
    const opponents = STARTER_DECKS.filter((_, index) => index !== playerIndex)
    const opponentIndex = Math.floor(nextRandom(matchSeed).value * opponents.length)
    // Rival elegido a mano: manda sobre el sorteo. Si coincide con el mazo del
    // jugador (o no existe) se ignora y se vuelve al sorteo de siempre: contra
    // el propio mazo solo se juega pidiéndolo, con el rival espejo.
    const mirror = opponentDeckId === MIRROR_RIVAL
    const chosen = mirror ? playerDeck && resolvePlayerDeck(playerDeck) : opponentDeckId
      ? opponents.find((deck) => deck.id === opponentDeckId)
      : undefined
    const aiDeck = chosen ?? opponents[opponentIndex] ?? opponents[0]
    if (!playerDeck || !aiDeck) throw new Error('Faltan mazos iniciales para crear la partida.')
    const chosenScenario = resolveScenario(usePreferences.getState().scenario, playerDeck.faction)
    const match = createMatch(resolvePlayerDeck(playerDeck), aiDeck, matchSeed, {
      ...setup,
      ...(mirror && setup?.playerCommanderId ? { aiCommanderId: setup.playerCommanderId } : {}),
      boardLayout: setup?.boardLayout ?? boardLayoutForScenario(chosenScenario),
    })
    const cleaned = clearAnimationQueue(restoreThreeDimensionalBoard(match))
    set({
      ...initialState,
      match: cleaned,
      history: ['La escaramuza comienza. Robas diez cartas.'],
      chronicle: openingChronicle(cleaned),
      healthHistory: [healthSnapshot(cleaned)],
      selectedHandId: undefined,
      selectedPieceId: undefined,
      viewedPieceId: undefined,
      inspectedCardId: undefined,
      inspectedPieceId: undefined,
      message: undefined,
      startedAtMs: Date.now(),
    })
  },
  startFromMatch: (match, mode = 'skirmish') => {
    const cleaned = clearAnimationQueue(restoreThreeDimensionalBoard(match))
    set({
      ...initialState,
      match: cleaned,
      mode,
      history: ['La escaramuza comienza. Robas diez cartas.'],
      chronicle: openingChronicle(cleaned),
      healthHistory: [healthSnapshot(cleaned)],
      selectedHandId: undefined,
      selectedPieceId: undefined,
      viewedPieceId: undefined,
      inspectedCardId: undefined,
      inspectedPieceId: undefined,
      message: undefined,
      startedAtMs: Date.now(),
    })
  },
  dispatch: (action) => {
    const match = get().match
    if (!match) return false
    const result = applyAction(match, action)
    if (!result.ok) {
      const errorEntry: MatchLogEntry = {
        turn: match.turn,
        by: action.playerId,
        type: action.type,
        ...compactAction(match, action),
        ok: false,
        note: result.error?.message,
      }
      set((current) => ({ message: result.error?.message ?? 'La acción no es válida.', matchLog: [...current.matchLog, errorEntry] }))
      return false
    }
    const logEntry: MatchLogEntry = { turn: match.turn, by: action.playerId, type: action.type, ...compactAction(match, action), ok: true }
    const { match: cleaned, events } = drainAnimations(result.state)
    const description = actionDescription(match, action, events)
    const aiReason = explainAiAction(match, action, cleaned)
    // En multijugador el otro bando es una persona: no se le atribuyen gestos.
    const tell = get().mode === 'skirmish' && get().aiThinking ? rivalTell(match, action) : undefined
    // Mejora 71: el comentarista solo habla en los momentos clave.
    const comment = commentaryFor(match, cleaned)
    set((current) => ({
      match: cleaned,
      message: undefined,
      history: [...current.history.slice(-9), description],
      chronicle: ((entries) => comment ? chronicled(entries, { turn: match.turn, text: `🎙 ${comment}` }) : tell ? chronicled(entries, { turn: match.turn, by: 'ai', text: tell }) : entries)(
        chronicled(current.chronicle, { turn: match.turn, by: action.playerId, text: aiReason ? `${description} — por qué: ${aiReason}` : description, cardId: logEntry.card })),
      matchLog: [...current.matchLog, logEntry],
      turnBoards: recordTurnBoard(current.turnBoards, cleaned, match.turn),
      resolvedEffects: [...current.resolvedEffects, ...resolvedEffectsFor(match, cleaned, events)].slice(-96),
      healthHistory: [...current.healthHistory, healthSnapshot(cleaned)],
      ...((best) => ({
        bestPlay: best,
        // Si esta jugada pasa a ser la mejor, se guardan sus eventos.
        bestPlayEvents: best !== current.bestPlay ? replayable(events) ?? current.bestPlayEvents : current.bestPlayEvents,
      }))(updateBestPlay(current.bestPlay, match, cleaned, action, events)),
      pendingAnimations: [...current.pendingAnimations, ...events],
      ...turnFacts(current, match, cleaned, events),
      castImpacts: withCastImpact(current.castImpacts, match, cleaned, events),
      lastPlay: replayable(events) ?? current.lastPlay,
      elapsedSeconds: cleaned.winner ? Math.max(1, Math.round((Date.now() - current.startedAtMs) / 1000)) : current.elapsedSeconds,
    }))
    return true
  },
  replaceMatch: (match, message) => {
    const { match: cleaned, events } = drainAnimations(match)
    set((current) => ({
      match: cleaned,
      castImpacts: current.match ? withCastImpact(current.castImpacts, current.match, cleaned, events) : current.castImpacts,
      resolvedEffects: current.match ? [...current.resolvedEffects, ...resolvedEffectsFor(current.match, cleaned, events)].slice(-96) : current.resolvedEffects,
      message,
      history: message ? [...current.history.slice(-9), message] : current.history,
      chronicle: message ? chronicled(current.chronicle, { turn: cleaned.turn, text: message }) : current.chronicle,
      healthHistory: [...current.healthHistory, healthSnapshot(cleaned)],
      // `replaceMatch` la usa el sincronizador multijugador: aquí llegan eventos de
      // red (jugada rechazada por el anfitrión, aviso de desconexión...) que no
      // pasan por `dispatch`, así que se registran aparte como entradas 'info'.
      matchLog: message ? [...current.matchLog, { turn: cleaned.turn, type: 'info' as const, ok: true, note: message }] : current.matchLog,
      pendingAnimations: [...current.pendingAnimations, ...events],
      ...(current.match ? turnFacts(current, current.match, cleaned, events) : {}),
      lastPlay: replayable(events) ?? current.lastPlay,
      elapsedSeconds: cleaned.winner ? Math.max(1, Math.round((Date.now() - current.startedAtMs) / 1000)) : current.elapsedSeconds,
    }))
  },
  replayLastPlay: () => get().replayEvents(get().lastPlay),
  replayBestPlay: () => get().replayEvents(get().bestPlayEvents),
  replayEvents: (play) => {
    if (!play || get().pendingAnimations.length > 0 || get().currentEvent) return
    replayCount += 1
    const suffix = `${REPLAY_MARK}${replayCount}`
    // A cámara lenta: cada evento dura un 60 % más que la primera vez.
    const copies = play.map((event) => ({ ...event, id: `${event.id}${suffix}`, durationMs: Math.round(event.durationMs * 1.6) }))
    set((current) => ({
      pendingAnimations: copies,
      // El resultado de la carta se copia con el id nuevo para que el panel
      // «Qué hace» y las marcas del tablero también se repitan.
      castImpacts: Object.fromEntries([
        ...Object.entries(current.castImpacts),
        ...play.filter((event) => current.castImpacts[event.id]).map((event) => [`${event.id}${suffix}`, current.castImpacts[event.id]!] as const),
      ].slice(-CAST_IMPACT_LIMIT)),
    }))
  },
  advanceEvent: () =>
    set((current) => ({
      currentEvent: current.pendingAnimations[0],
      pendingAnimations: current.pendingAnimations.slice(1),
    })),
  finishEvent: () => set({ currentEvent: undefined }),
  skipAnimations: () => set({ pendingAnimations: [], currentEvent: undefined }),
  selectHand: (selectedHandId) => set({ selectedHandId, selectedPieceId: undefined, viewedPieceId: undefined, message: undefined }),
  selectPiece: (selectedPieceId) => set({ selectedPieceId, selectedHandId: undefined, viewedPieceId: undefined, message: undefined }),
  viewPiece: (viewedPieceId) => set({ viewedPieceId }),
  inspect: (inspectedCardId, inspectedPieceId) => set({ inspectedCardId, inspectedPieceId }),
  setMessage: (message) => set({ message }),
  setAiThinking: (aiThinking) => set({ aiThinking }),
  logError: (message) =>
    set((current) => ({
      matchLog: [...current.matchLog, { turn: current.match?.turn ?? 0, type: 'js-error' as const, ok: false, note: message }],
    })),
  reset: () => set({ match: undefined, selectedHandId: undefined, selectedPieceId: undefined, viewedPieceId: undefined, inspectedCardId: undefined, inspectedPieceId: undefined, message: undefined, ...initialState }),
    }),
    {
      name: 'cronicas-nexo-match',
      storage: unchangedStorage(),
      version: MATCH_PERSIST_VERSION,
      merge: (persisted, current) => restorePersistedMatch(persisted, current),
      // Solo el estado necesario para retomar la partida, nunca la selección en
      // curso. La cola de animaciones sí se guarda (F13): el estado va por
      // delante de lo que se ve, y sin ella quien cerraba la ventana a mitad de
      // un ataque se encontraba el resultado sin saber qué había pasado.
      partialize: (state) => ({
        mode: state.mode,
        resolvedEffects: state.resolvedEffects,
        match: state.match,
        ...resumableEvents(state),
        history: state.history,
        chronicle: state.chronicle,
        turnBoards: state.turnBoards,
        matchLog: state.matchLog,
        healthHistory: state.healthHistory,
        bestPlay: state.bestPlay,
        startedAtMs: state.startedAtMs,
        elapsedSeconds: state.elapsedSeconds,
      }),
    },
  ),
)
