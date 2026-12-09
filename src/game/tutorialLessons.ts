import { CARD_BY_ID } from './cards'
import { STARTER_DECKS } from './decks'
import { createMatch } from './engine'
import type { BoardPiece, CardInstance, MatchState, PlayerId, ResourceState } from './types'

/**
 * Tutorial jugable en tres lecciones cortas.
 *
 * El coach de la primera partida (`GuidedTutorial`) enseña a mover las manos
 * dentro de una escaramuza normal de 35 de Vida: útil, pero la partida sigue
 * siendo larga y llena de cartas que aún no se entienden. Cada lección es una
 * partida preparada de pocos turnos, con una sola idea nueva, cartas
 * sencillas de Furia y un Nexo rival bajo para que se pueda ganar enseguida.
 *
 * Todo es estado del motor: no hay reglas especiales. Las metas se comprueban
 * comparando el estado de partida al empezar con el actual, así que funcionan
 * igual con clic, arrastre o teclado.
 */

export type LessonId = 'primeros-pasos' | 'el-choque' | 'magia-y-mando'

export interface LessonGoal {
  readonly id: string
  readonly label: string
  readonly done: (start: MatchState, now: MatchState) => boolean
}

export interface Lesson {
  readonly id: LessonId
  readonly number: number
  readonly title: string
  readonly summary: string
  readonly goals: readonly LessonGoal[]
  readonly build: () => MatchState
}

const FURY = STARTER_DECKS.find((deck) => deck.faction === 'fury')!
const RIVAL = STARTER_DECKS.find((deck) => deck.faction === 'order')!

const piece = (instanceId: string, cardId: string, owner: PlayerId, x: number, y: number, extra: Partial<BoardPiece> = {}): BoardPiece => ({
  instanceId, cardId, owner, position: { x, y },
  currentHealth: CARD_BY_ID[cardId]!.health ?? CARD_BY_ID[cardId]!.resistance ?? 1,
  attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [],
  ...extra,
})

const cards = (prefix: string, ids: readonly string[]): CardInstance[] =>
  ids.map((cardId, index) => ({ instanceId: `${prefix}-${index}`, cardId }))

const sources = (prefix: string, count: number, faction: 'fury' | 'order'): ResourceState[] =>
  Array.from({ length: count }, (_, index) => ({
    instanceId: `${prefix}-${index}`, cardId: faction === 'fury' ? 'fuente-furia' : 'fuente-orden', faction, exhausted: false,
  }))

/**
 * Partida base de lección: turno del jugador, sin mulligan pendiente ni
 * terreno, el rival con mano vacía y un mazo corto de fuentes para que no se
 * quede sin robar (la fatiga castigaría al rival por algo que no se enseña).
 */
const lessonMatch = (options: {
  readonly hand: readonly string[]
  readonly playerSources: number
  readonly board: readonly BoardPiece[]
  readonly rivalNexus: number
  readonly powerReady?: boolean
}): MatchState => {
  const base = createMatch(FURY, RIVAL, 2026)
  return {
    ...base,
    phase: 'main',
    activePlayer: 'player',
    turn: 3,
    terrain: [],
    animations: [],
    board: options.board,
    players: {
      player: {
        ...base.players.player,
        mulliganTaken: true,
        hand: cards('leccion-mano', options.hand),
        deck: cards('leccion-mazo', ['fuente-furia', 'sabueso-brasa', 'fuente-furia', 'lancera-magma', 'fuente-furia', 'sabueso-brasa']),
        resources: sources('leccion-fuente', options.playerSources, 'fury'),
        resourcePlayedThisTurn: false,
        commanderPowerUsed: !options.powerReady,
      },
      ai: {
        ...base.players.ai,
        mulliganTaken: true,
        nexusHealth: options.rivalNexus,
        hand: [],
        deck: cards('leccion-rival', Array.from({ length: 12 }, () => 'fuente-orden')),
        resources: sources('leccion-rival-fuente', 2, 'order'),
        commanderPowerUsed: true,
      },
    },
  }
}

const rivalLost = (start: MatchState, now: MatchState) => start.board
  .filter((unit) => unit.owner === 'ai')
  .filter((unit) => !now.board.some((other) => other.instanceId === unit.instanceId)).length

const deployed = (start: MatchState, now: MatchState) => now.board
  .some((unit) => unit.owner === 'player' && !start.board.some((other) => other.instanceId === unit.instanceId))

const won = (_start: MatchState, now: MatchState) => now.winner === 'player'

export const LESSONS: readonly Lesson[] = [
  {
    id: 'primeros-pasos',
    number: 1,
    title: 'Primeros pasos',
    summary: 'Fuentes, despliegue y el primer golpe al Nexo rival.',
    goals: [
      { id: 'fuente', label: 'Juega una fuente de tu mano', done: (start, now) => now.players.player.resources.length > start.players.player.resources.length },
      { id: 'despliega', label: 'Despliega una unidad en tu fila', done: deployed },
      { id: 'nexo', label: 'Golpea el Nexo rival con la Lancera adelantada', done: (start, now) => now.players.ai.nexusHealth < start.players.ai.nexusHealth },
      { id: 'gana', label: 'Derriba el Nexo rival', done: won },
    ],
    build: () => lessonMatch({
      hand: ['fuente-furia', 'sabueso-brasa', 'lancera-magma'],
      playerSources: 1,
      // Una Lancera ya en la fila 0, pegada al Nexo rival (que está justo fuera
      // del tablero), lista para golpearlo desde el primer turno.
      board: [piece('leccion-lancera', 'lancera-magma', 'player', 3, 0)],
      rivalNexus: 6,
    }),
  },
  {
    id: 'el-choque',
    number: 2,
    title: 'El choque',
    summary: 'Pasa el ratón sobre un enemigo para ver el resultado antes de atacar.',
    goals: [
      { id: 'baja', label: 'Derriba una unidad rival', done: (start, now) => rivalLost(start, now) >= 1 },
      { id: 'dos', label: 'Derriba dos unidades rivales', done: (start, now) => rivalLost(start, now) >= 2 },
      { id: 'gana', label: 'Abre paso y derriba el Nexo rival', done: won },
    ],
    build: () => lessonMatch({
      hand: ['fuente-furia', 'berserker-ignivoro'],
      playerSources: 3,
      board: [
        piece('leccion-heraldo', 'heraldo-de-la-ruina', 'player', 2, 3),
        piece('leccion-ariete', 'ariete-volcanico', 'player', 4, 3),
        // Dos defensores frágiles justo delante: se puede leer la previsión y rematarlos.
        piece('leccion-rival-1', 'clerigo-luz', 'ai', 2, 2, { currentHealth: 2 }),
        piece('leccion-rival-2', 'clerigo-luz', 'ai', 4, 2, { currentHealth: 1 }),
      ],
      rivalNexus: 8,
    }),
  },
  {
    id: 'magia-y-mando',
    number: 3,
    title: 'Magia y mando',
    summary: 'Hechizos instantáneos y el poder único de tu comandante.',
    goals: [
      { id: 'hechizo', label: 'Lanza Lluvia de Ceniza sobre un enemigo', done: (start, now) => now.players.player.discard.some((card) => CARD_BY_ID[card.cardId]?.type === 'instant' && !start.players.player.discard.some((other) => other.instanceId === card.instanceId)) },
      { id: 'poder', label: 'Usa el poder de Kaela (botón del comandante)', done: (start, now) => now.players.player.commanderPowerUsed && !start.players.player.commanderPowerUsed },
      { id: 'gana', label: 'Derriba el Nexo rival', done: won },
    ],
    build: () => lessonMatch({
      hand: ['fuente-furia', 'lluvia-ceniza', 'sabueso-brasa'],
      playerSources: 5,
      powerReady: true,
      board: [
        piece('leccion-fenix', 'fenix-pavesa', 'player', 3, 3),
        piece('leccion-rival-1', 'clerigo-luz', 'ai', 2, 1, { currentHealth: 2 }),
        piece('leccion-rival-2', 'clerigo-luz', 'ai', 3, 1, { currentHealth: 2 }),
        piece('leccion-rival-3', 'clerigo-luz', 'ai', 5, 2, { currentHealth: 2 }),
      ],
      rivalNexus: 7,
      // El poder de Kaela (2 de daño a todas las unidades enemigas) barre a los tres defensores.
    }),
  },
]

export const LESSON_BY_ID: Readonly<Record<LessonId, Lesson>> = Object.fromEntries(LESSONS.map((lesson) => [lesson.id, lesson])) as Record<LessonId, Lesson>

/** Metas cumplidas de una lección, en orden. */
export const lessonProgress = (lesson: Lesson, start: MatchState, now: MatchState): readonly boolean[] =>
  lesson.goals.map((goal) => goal.done(start, now))

/** Clave que recuerda qué lección se cargó por última vez en la partida guardada. */
export const LESSON_LOADED_KEY = 'cronicas-nexo-leccion-cargada'

/**
 * ¿Es una partida de lección? Sus fuentes iniciales llevan el prefijo
 * `leccion-` y una fuente jugada después también (sale de la mano de la
 * lección), así que la marca dura toda la partida.
 */
export const isLessonMatch = (match: MatchState): boolean =>
  match.players.player.resources.some((resource) => resource.instanceId.startsWith('leccion-'))
