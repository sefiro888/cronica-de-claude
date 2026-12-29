import { commanderCardId } from './battleCards'
import { CARD_BY_ID } from './cards'
import { COMMANDER_BY_ID, STARTER_DECKS } from './decks'
import { createMatch, getValidAttacks } from './engine'
import { FACTION_BY_ID } from './factions'
import { FACTION_IDS, type BoardPiece, type CardDefinition, type CardInstance, type FactionId, type MatchState, type PlayerId, type PlayerState, type ResourceState } from './types'

/**
 * Tutorial jugable en cuatro lecciones cortas.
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

export type LessonId = 'primeros-pasos' | 'el-choque' | 'magia-y-mando' | 'comandante-y-estandarte' | `faccion-${FactionId}`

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
  /** Mejora 76: las guías de facción van aparte de las cuatro lecciones básicas. */
  readonly faction?: FactionId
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
  const base = createMatch(FURY, RIVAL, 2026, { noHeadStart: true })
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
  .some((unit) => unit.owner === 'player' && !unit.commander && !start.board.some((other) => other.instanceId === unit.instanceId))

const won = (_start: MatchState, now: MatchState) => now.winner === 'player'

/** La escolta y el rival están cerca: se practica el Estandarte sin cruzar ocho filas. */
const commanderLessonMatch = (): MatchState => {
  const base = lessonMatch({ hand: ['fuente-furia', 'sabueso-brasa'], playerSources: 1,
    board: [piece('leccion-escolta', 'lancera-magma', 'player', 2, 6, { currentHealth: 6, permanentHealthBonus: 4 })], rivalNexus: 3 })
  const commander: BoardPiece = { instanceId: 'commander-ai', cardId: commanderCardId(base.players.ai.commanderId),
    owner: 'ai', commander: true, position: { x: 2, y: 5 }, currentHealth: 3, attackModifier: 0,
    enteredOnTurn: 0, movedThisTurn: false, attackedThisTurn: false, statuses: [] }
  return { ...base, commanderTrial: true, board: [...base.board, commander] }
}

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
  {
    id: 'comandante-y-estandarte', number: 4, title: 'Comandante y Estandarte',
    summary: 'Seis criaturas más comandante, movimiento 1, Vida compartida y Nexo vacío inmune.',
    goals: [
      { id: 'salir', label: 'Saca al comandante en D8: salir gasta su movimiento y el Nexo queda inmune',
        done: (_start, now) => now.board.some(unit => unit.owner === 'player' && unit.commander) },
      { id: 'mover', label: 'En tu siguiente turno muévelo una casilla, a D7, junto a la Lancera',
        done: (_start, now) => now.board.some(unit => unit.owner === 'player' && unit.commander && unit.position.y < 7) },
      { id: 'estandarte', label: 'Ataca con una criatura pegada al comandante: el primer ataque propio gana +1',
        done: (_start, now) => now.players.player.bannerUsedOnTurn !== undefined },
      { id: 'vida', label: 'Hiere al comandante rival: su figura y su Nexo comparten la misma Vida',
        done: (start, now) => now.players.ai.nexusHealth < start.players.ai.nexusHealth },
      { id: 'gana', label: 'Deja su Vida compartida a cero para ganar', done: won },
    ],
    build: commanderLessonMatch,
  },
]

// ── Mejora 76 · partida guiada por facción ──────────────────────────────

const totalCost = (card: CardDefinition) => card.cost.generic + Object.values(card.cost.colored).reduce((sum, value) => sum + (value ?? 0), 0)

/**
 * Con qué empieza la guía de un pueblo para que el poder de su líder sirva de
 * algo: una de las metas es usarlo y el juego no deja gastarlo en vano.
 */
const lessonOpening = (faction: FactionId, cardsOf: readonly CardDefinition[]): {
  readonly player?: Partial<PlayerState>
  /** Vida que le falta ya a tu Nexo. */
  readonly wound?: number
  /** Cartas en la mano del rival. */
  readonly rivalHand?: number
  /** Unidad que acompaña a la adelantada. */
  readonly companion?: string
} => {
  const having = (passive: string) => cardsOf
    .filter((card) => card.effects.some((effect) => effect.kind === 'passive' && effect.id === passive)).map((card) => card.id)
  switch (faction) {
    case 'orcos': return { player: { trophies: 5 } }
    case 'olimpo': return { player: { hybris: 4 }, wound: 6 }
    case 'sol': return { player: { sunCount: 3 } }
    case 'samsara': return { player: { discard: cards('leccion-caida', having('revive-on-death').slice(0, 2)) } }
    case 'tercios': return { companion: having('formation')[0] }
    // Curar un Nexo entero o descartar de una mano vacía no enseña nada.
    case 'shadow': case 'duna': return { wound: 6, rivalHand: 1 }
    default: return {}
  }
}

/**
 * Guía de una facción: una partida corta con su propio mazo inicial, su
 * comandante y su poder listo, que recorre lo que la hace distinta. Se
 * construye a partir de los datos (mazo, comandante y descripción), así que
 * existe para las 26 sin escribir 26 partidas a mano, y la prueba
 * `tutorialLessons.test.ts` comprueba con el motor que todas se pueden
 * completar.
 */
export const factionLessonMatch = (faction: FactionId): MatchState => {
  const deck = STARTER_DECKS.find((entry) => entry.faction === faction)!
  const rivalDeck = STARTER_DECKS.find((entry) => entry.faction === (faction === 'order' ? 'fury' : 'order'))!
  const rivalFaction = rivalDeck.faction
  const cardsOf = deck.cards.map(({ cardId }) => CARD_BY_ID[cardId]).filter((card): card is CardDefinition => Boolean(card))
  const mana = cardsOf.find((card) => card.type === 'mana')!
  const rivalMana = rivalDeck.cards.map(({ cardId }) => CARD_BY_ID[cardId]).find((card) => card?.type === 'mana')!
  const units = [...new Map(cardsOf.filter((card) => card.type === 'unit').map((card) => [card.id, card])).values()]
    .sort((a, b) => totalCost(a) - totalCost(b) || a.id.localeCompare(b.id))
  const spell = cardsOf.filter((card) => card.type === 'instant').sort((a, b) => totalCost(a) - totalCost(b) || a.id.localeCompare(b.id))[0]
  const base = createMatch(deck, rivalDeck, 2026, { noHeadStart: true })
  const opening = lessonOpening(faction, cardsOf)
  const fuentes = (prefix: string, count: number, cardId: string, owner: FactionId): ResourceState[] =>
    Array.from({ length: count }, (_, index) => ({ instanceId: `${prefix}-${index}`, cardId, faction: owner, exhausted: false }))
  const build = (striker: CardDefinition): MatchState => ({
    ...base,
    phase: 'main',
    activePlayer: 'player',
    turn: 3,
    terrain: [],
    gates: [],
    animations: [],
    board: [
      // Una unidad propia ya pegada al Nexo rival y un defensor débil, para
      // que el poder y los hechizos tengan a quién apuntar.
      piece('leccion-avanzada', striker.id, 'player', 3, 0),
      ...(opening.companion ? [piece('leccion-companera', opening.companion, 'player', 2, 0)] : []),
      piece('leccion-rival-1', rivalDeck.cards.map(({ cardId }) => CARD_BY_ID[cardId]).find((card) => card?.type === 'unit')!.id, 'ai', 5, 1, { currentHealth: 1 }),
    ],
    players: {
      player: {
        ...base.players.player,
        mulliganTaken: true,
        hand: cards('leccion-mano', [mana.id, ...units.slice(0, 2).map((card) => card.id), ...(spell ? [spell.id] : [])]),
        // Mitad fuentes y mitad cartas de la facción: con solo fuentes, robar no
        // enseñaba nada y poderes como el de Ysolde no tenían a quién llamar.
        deck: cards('leccion-mazo', cardsOf.filter((card) => card.type !== 'mana').slice(0, 6).flatMap((card) => [mana.id, card.id])),
        resources: fuentes('leccion-fuente', 5, mana.id, faction),
        resourcePlayedThisTurn: false,
        commanderPowerUsed: false,
        nexusHealth: base.players.player.nexusHealth - (opening.wound ?? 0),
        ...opening.player,
      },
      ai: {
        ...base.players.ai,
        mulliganTaken: true,
        nexusHealth: 8,
        hand: cards('leccion-rival-mano', Array.from({ length: opening.rivalHand ?? 0 }, () => rivalMana.id)),
        deck: cards('leccion-rival', Array.from({ length: 12 }, () => rivalMana.id)),
        resources: fuentes('leccion-rival-fuente', 2, rivalMana.id, rivalFaction),
        commanderPowerUsed: true,
      },
    },
  })
  // La primera unidad barata que el motor deja golpear el Nexo desde ahí.
  for (const candidate of units) {
    const state = build(candidate)
    if (getValidAttacks(state, 'leccion-avanzada').canAttackNexus) return state
  }
  return build(units[0]!)
}

export const FACTION_LESSONS: readonly Lesson[] = FACTION_IDS.map((faction) => {
  const deck = STARTER_DECKS.find((entry) => entry.faction === faction)!
  const commander = COMMANDER_BY_ID[deck.commanderId]!
  const info = FACTION_BY_ID[faction]
  return {
    id: `faccion-${faction}` as const,
    number: 0,
    faction,
    title: `Guía de ${info.name}`,
    summary: `${info.description} ${commander.name}: ${commander.rules}`,
    goals: [
      { id: 'fuente', label: 'Juega una fuente de tu facción', done: (start, now) => now.players.player.resources.length > start.players.player.resources.length },
      { id: 'despliega', label: 'Despliega una unidad de tu mazo', done: deployed },
      { id: 'poder', label: `Usa el poder de ${commander.name}: ${commander.power.name} (${commander.power.description})`, done: (start, now) => now.players.player.commanderPowerUsed && !start.players.player.commanderPowerUsed },
      { id: 'nexo', label: 'Golpea el Nexo rival con tu unidad adelantada', done: (start, now) => now.players.ai.nexusHealth < start.players.ai.nexusHealth },
      { id: 'gana', label: 'Derriba el Nexo rival', done: won },
    ],
    build: () => factionLessonMatch(faction),
  }
})

export const LESSON_BY_ID: Readonly<Record<LessonId, Lesson>> = Object.fromEntries([...LESSONS, ...FACTION_LESSONS].map((lesson) => [lesson.id, lesson])) as Record<LessonId, Lesson>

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
