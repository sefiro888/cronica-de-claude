import { describe, expect, it } from 'vitest'
import {
  AMBIENTS, CARD_BY_ID, CENTER_GOAL, OPTIONAL_RULE_IDS, STARTER_DECKS, ambientFor, applyAction, chooseNextAiAction, createMatch, getValidMoves,
  getWorksPositions, hidePreparedReaction, isReactionCard, previewAttackPiece,
  type AmbientId, type BoardPiece, type CardDefinition, type GameAction, type MatchState, type OptionalRuleId, type PlayerId,
} from '.'

const cards = Object.values(CARD_BY_ID)
const plain = (test: (card: CardDefinition) => boolean): CardDefinition => {
  const card = cards.find((entry) => entry.type === 'unit' && !entry.effects.length && (entry.range ?? 1) === 1 && test(entry))
  if (!card) throw new Error('No hay carta para este caso')
  return card
}
const bare = (card: CardDefinition) => !card.keywords.length
const slow = plain((card) => bare(card) && card.movement === 1 && (card.attack ?? 0) >= 2)
const fast = plain((card) => bare(card) && (card.movement ?? 0) >= 2 && (card.attack ?? 0) >= 2)
const guard = plain((card) => card.keywords.length === 1 && card.keywords[0] === 'guard')
const wall = cards.find((card) => card.type === 'structure' && !card.effects.length) ?? cards.find((card) => card.type === 'structure')!

const piece = (instanceId: string, card: CardDefinition, owner: PlayerId, x: number, y: number, extra: Partial<BoardPiece> = {}): BoardPiece => ({
  instanceId, cardId: card.id, owner, position: { x, y }, currentHealth: card.health ?? card.resistance ?? 1, attackModifier: 0,
  movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [], ...extra,
})
const table = (rules: readonly OptionalRuleId[], board: readonly BoardPiece[], extra: Partial<MatchState> = {}): MatchState => ({
  ...createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7, { rules }), turn: 5, phase: 'main', activePlayer: 'player', terrain: [], ambient: undefined, highGround: undefined, board, ...extra,
})
const act = (state: MatchState, action: GameAction): MatchState => {
  const result = applyAction(state, action)
  expect(result.error?.message).toBeUndefined()
  return result.state
}
const strike = (state: MatchState) => act(state, { type: 'attack-piece', playerId: 'player', attackerId: 'mia', defenderId: 'suya' })
const health = (state: MatchState, id: string) => state.board.find(({ instanceId }) => instanceId === id)?.currentHealth
const sources = (count: number): MatchState['players']['player']['resources'] => {
  const source = cards.find((card) => card.type === 'mana' && card.faction === STARTER_DECKS[0]!.faction)!
  return Array.from({ length: count }, (_, index) => ({ instanceId: `f${index}`, cardId: source.id, faction: source.faction, exhausted: false }))
}
const seat = (state: MatchState, id: PlayerId, extra: Partial<MatchState['players']['player']>): MatchState => ({ ...state, players: { ...state.players, [id]: { ...state.players[id], ...extra } } })
const passTurns = (state: MatchState, count: number): MatchState => {
  let next = state
  for (let index = 0; index < count && !next.winner; index += 1) next = act(next, { type: 'end-turn', playerId: next.activePlayer })
  return next
}

describe('reglas opcionales · con todas apagadas', () => {
  it('la partida no lleva ni rastro de ellas', () => {
    const state = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7, { homeFaction: STARTER_DECKS[0]!.faction })
    expect(state).toEqual(createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7))
    for (const key of ['rules', 'ambient', 'highGround', 'centerPoints']) expect(state).not.toHaveProperty(key)
    const later = passTurns(state, 6)
    for (const key of ['fatigue', 'savedEssence', 'preparedReaction', 'ascension']) expect(later.players.player).not.toHaveProperty(key)
  })

  it('el motor rechaza las acciones que solo existen con su regla', () => {
    const state = seat(table([], [piece('mia', slow, 'player', 3, 5)]), 'player', { resources: sources(8) })
    expect(applyAction(state, { type: 'ascend', playerId: 'player', ascension: 'bulwark' }).ok).toBe(false)
    expect(applyAction(state, { type: 'build-terrain', playerId: 'player', kind: 'cover', position: { x: 3, y: 4 } }).ok).toBe(false)
    expect(applyAction(state, { type: 'prepare-reaction', playerId: 'player', cardInstanceId: state.players.player.hand[0]!.instanceId }).ok).toBe(false)
  })
})

describe('5.1 · iniciativa por velocidad', () => {
  const duel = (rules: readonly OptionalRuleId[], mine: CardDefinition, his: CardDefinition, hp: { mia?: number; suya?: number }) =>
    table(rules, [piece('mia', mine, 'player', 3, 4, { currentHealth: hp.mia ?? 9 }), piece('suya', his, 'ai', 3, 3, { currentHealth: hp.suya ?? 9 })])

  it('la rápida que derriba no recibe respuesta', () => {
    const state = duel(['initiative'], fast, slow, { suya: 1 })
    expect(health(strike(state), 'mia')).toBe(9)
    expect(health(strike(duel([], fast, slow, { suya: 1 })), 'mia')).toBeLessThan(9)
  })
  it('la lenta que ataca puede caer antes de golpear', () => {
    const state = duel(['initiative'], slow, fast, { mia: 1, suya: 1 })
    const after = strike(state)
    expect(health(after, 'mia')).toBeUndefined()
    expect(health(after, 'suya')).toBe(1)
  })
  it.each([[fast, slow, 1, 9], [slow, fast, 1, 1], [slow, fast, 9, 9], [slow, slow, 9, 1]] as const)('la previsión coincide con el combate', (mine, his, mia, suya) => {
    const state = duel(['initiative'], mine, his, { mia, suya })
    const seen = previewAttackPiece(state, 'mia', 'suya')!
    const after = strike(state)
    expect(health(after, 'mia') ?? 0).toBe(seen.attackerHealthAfter)
    expect(health(after, 'suya') ?? 0).toBe(seen.defenderHealthAfter)
  })
})

describe('5.2 y 5.3 · zonas de control y flanqueo', () => {
  it('junto a una Guardia solo se da un paso', () => {
    const board = [piece('mia', fast, 'player', 3, 4), piece('suya', guard, 'ai', 3, 3)]
    const far = (state: MatchState) => getValidMoves(state, 'mia').some(({ x, y }) => Math.abs(x - 3) + Math.abs(y - 4) > 1)
    expect(far(table([], board))).toBe(true)
    expect(far(table(['guard-zones'], board))).toBe(false)
    expect(getValidMoves(table(['guard-zones'], board), 'mia').length).toBeGreaterThan(0)
  })
  it('el aliado tiene que estar justo al otro lado', () => {
    const blow = (rules: readonly OptionalRuleId[], x: number, y: number) =>
      9 - (health(strike(table(rules, [piece('mia', slow, 'player', 3, 4), piece('amiga', slow, 'player', x, y), piece('suya', slow, 'ai', 3, 3, { currentHealth: 9 })])), 'suya') ?? 0)
    expect(blow(['flanking'], 3, 2)).toBe(blow([], 3, 2) + 1)
    expect(blow(['flanking'], 2, 3)).toBe(blow([], 2, 3))
  })
})

describe('5.4, 5.5 y 5.9 · campo', () => {
  it('las alturas salen por parejas opuestas, siempre igual y sin pisar el terreno', () => {
    for (let seed = 1; seed < 40; seed += 1) {
      const { highGround = [], terrain } = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, seed, { rules: ['high-ground'] })
      expect(highGround).toHaveLength(4)
      for (const { x, y } of highGround) {
        expect(highGround).toContainEqual({ x: 7 - x, y: 7 - y })
        expect(terrain.some(({ position }) => position.x === x && position.y === y)).toBe(false)
      }
    }
  })
  it('desde arriba se pega más, salvo a quien también está arriba', () => {
    const blow = (highGround: MatchState['highGround']) =>
      9 - (health(strike(table(['high-ground'], [piece('mia', slow, 'player', 3, 4), piece('suya', slow, 'ai', 3, 3, { currentHealth: 9 })], { highGround })), 'suya') ?? 0)
    expect(blow([{ x: 3, y: 4 }])).toBe(blow([]) + 1)
    expect(blow([{ x: 3, y: 4 }, { x: 3, y: 3 }])).toBe(blow([]))
  })
  it('las obras cuestan Esencia, una por turno y tres por partida', () => {
    let state = seat(table(['terrain-works'], [piece('mia', slow, 'player', 3, 5)]), 'player', { resources: sources(8) })
    const spot = getWorksPositions(state, 'player')[0]!
    state = act(state, { type: 'build-terrain', playerId: 'player', kind: 'cover', position: spot })
    expect(state.terrain).toContainEqual({ kind: 'cover', position: spot })
    expect(state.players.player.resources.filter(({ exhausted }) => exhausted)).toHaveLength(2)
    expect(getWorksPositions(state, 'player')).toEqual([])
    expect(getWorksPositions(seat(state, 'player', { worksTurn: 1, worksBuilt: 3 }), 'player')).toEqual([])
  })
  it('el clima depende de la semilla y salen todos', () => {
    const seen = new Set<AmbientId>()
    for (let seed = 1; seed < 80; seed += 1) seen.add(ambientFor(seed))
    expect(seen.size).toBe(AMBIENTS.length)
  })
  it('cada clima hace lo que dice', () => {
    const board = [piece('mia', slow, 'player', 3, 4, { currentHealth: 1 }), piece('suya', wall, 'ai', 3, 3, { currentHealth: 20 })]
    const blow = (ambient?: AmbientId) => previewAttackPiece(table(['ambient'], board, { ambient }), 'mia', 'suya')!.damageToDefender
    expect(blow('hot-blood')).toBe(blow() + 1)
    expect(blow('old-stone')).toBe(Math.max(1, blow() - 1))
    const steps = (ambient?: AmbientId) => getValidMoves(table(['ambient'], [piece('mia', slow, 'player', 3, 4)], { ambient }), 'mia').length
    expect(steps('gale')).toBeGreaterThan(steps())
    const spring = passTurns(seat(table(['ambient'], [], { ambient: 'spring' }), 'ai', { nexusHealth: 5 }), 1)
    expect(spring.players.ai.nexusHealth).toBe(6)
  })
})

describe('5.6, 5.7 y 5.10 · recursos y victoria', () => {
  it('la Esencia guardada llega al turno siguiente, dura ese turno y no se acumula', () => {
    let state = seat(table(['saved-essence'], []), 'player', { resources: sources(3) })
    state = passTurns(state, 2)
    expect(state.players.player.resources).toHaveLength(4)
    expect(state.players.player.resources.filter(({ temporary }) => temporary)).toHaveLength(1)
    state = passTurns(state, 2)
    expect(state.players.player.resources).toHaveLength(4)
    const spent = seat(table(['saved-essence'], []), 'player', { resources: sources(3).map((source) => ({ ...source, exhausted: true })) })
    expect(passTurns(spent, 2).players.player.resources).toHaveLength(3)
  })
  it('la fatiga crece robo a robo y puede acabar la partida', () => {
    let state = seat(seat(table(['fatigue'], []), 'ai', { deck: [], nexusHealth: 6 }), 'player', { deck: Array.from({ length: 20 }, (_, index) => ({ instanceId: `d${index}`, cardId: slow.id })) })
    const seen: number[] = []
    for (let round = 0; round < 6 && !state.winner; round += 1) { state = passTurns(state, 2); seen.push(state.players.ai.nexusHealth) }
    expect(seen).toEqual([5, 3, 0])
    expect(state.winner).toBe('player')
  })
  it('dominar el centro suma al empezar el turno y con cinco se gana', () => {
    let state = table(['center'], [piece('mia', slow, 'player', 3, 4)])
    for (const id of ['player', 'ai'] as const) state = seat(state, id, { deck: Array.from({ length: 30 }, (_, index) => ({ instanceId: `${id}${index}`, cardId: slow.id })) })
    state = passTurns(state, 2)
    expect(state.centerPoints).toEqual({ player: 1, ai: 0 })
    state = passTurns(state, 20)
    expect(state.centerPoints!.player).toBe(CENTER_GOAL)
    expect(state.winner).toBe('player')
  })
})

describe('5.8 · cartas de reacción', () => {
  const bolt = cards.find((card) => isReactionCard(card) && card.effects.length === 1 && card.effects[0]!.kind === 'damage')!
  const armed = (hp: number) => seat(table(['reaction'], [piece('mia', slow, 'player', 3, 4, { currentHealth: hp }), piece('suya', slow, 'ai', 3, 3, { currentHealth: 9 })]), 'ai', { preparedReaction: { instanceId: 'r', cardId: bolt.id } })

  it('se paga al prepararla, sale de la mano y solo cabe una', () => {
    const faction = bolt.faction
    const source = cards.find((card) => card.type === 'mana' && card.faction === faction)!
    let state = seat(table(['reaction'], []), 'player', {
      hand: [{ instanceId: 'a', cardId: bolt.id }, { instanceId: 'b', cardId: bolt.id }],
      resources: Array.from({ length: 12 }, (_, index) => ({ instanceId: `f${index}`, cardId: source.id, faction, exhausted: false })),
    })
    state = act(state, { type: 'prepare-reaction', playerId: 'player', cardInstanceId: 'a' })
    expect(state.players.player.preparedReaction?.instanceId).toBe('a')
    expect(state.players.player.hand).toHaveLength(1)
    expect(state.players.player.resources.some(({ exhausted }) => exhausted)).toBe(true)
    expect(applyAction(state, { type: 'prepare-reaction', playerId: 'player', cardInstanceId: 'b' }).ok).toBe(false)
  })
  it('salta contra quien ataca: si cae, su golpe no llega', () => {
    const after = strike(armed(1))
    expect(health(after, 'mia')).toBeUndefined()
    expect(health(after, 'suya')).toBe(9)
    expect(after.players.ai.preparedReaction).toBeUndefined()
    expect(after.players.ai.discard.some(({ instanceId }) => instanceId === 'r')).toBe(true)
  })
  it('si aguanta, el ataque sigue adelante', () => expect(health(strike(armed(20)), 'suya')).toBeLessThan(9))
  it('un ataque imposible no la gasta', () => {
    const state = armed(9)
    const far = { ...state, board: state.board.map((entry) => entry.instanceId === 'mia' ? { ...entry, position: { x: 0, y: 7 } } : entry) }
    expect(applyAction(far, { type: 'attack-piece', playerId: 'player', attackerId: 'mia', defenderId: 'suya' }).ok).toBe(false)
  })
  it('la del rival se ve que existe, pero no se puede planear con ella', () => {
    expect(hidePreparedReaction(armed(9), 'player').players.ai.preparedReaction).toBeUndefined()
    expect(hidePreparedReaction(armed(9), 'ai').players.ai.preparedReaction).toBeDefined()
  })
})

describe('6.2, 6.4 y 6.6 · comandante y fuentes', () => {
  it('el campo propio da 3 de Vida solo a quien juega en casa', () => {
    const home = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7, { rules: ['home-ground'], homeFaction: STARTER_DECKS[1]!.faction })
    const usual = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7)
    expect(home.players.ai.nexusHealth).toBe(usual.players.ai.nexusHealth + 3)
    expect(home.players.player.nexusHealth).toBe(usual.players.player.nexusHealth)
  })
  it('se asciende una sola vez, desde el cuarto turno propio', () => {
    const early = table(['ascension'], [])
    expect(applyAction(early, { type: 'ascend', playerId: 'player', ascension: 'command' }).ok).toBe(false)
    const ready = seat({ ...early, turn: 7 }, 'player', { commanderPowerUsed: true, nexusHealth: 10 })
    expect(act(ready, { type: 'ascend', playerId: 'player', ascension: 'command' }).players.player.commanderPowerUsed).toBe(false)
    const healed = act(ready, { type: 'ascend', playerId: 'player', ascension: 'bulwark' })
    expect(healed.players.player.nexusHealth).toBe(16)
    expect(applyAction(healed, { type: 'ascend', playerId: 'player', ascension: 'banner' }).ok).toBe(false)
  })
  it('el don llega con la quinta fuente', () => {
    const source = sources(1)[0]!.cardId
    const playWith = (count: number) => {
      const state = seat(table(['source-gifts'], [piece('mia', slow, 'player', 3, 4)]), 'player', { resources: sources(count), hand: [{ instanceId: 's', cardId: source }] })
      return act(state, { type: 'play-resource', playerId: 'player', cardInstanceId: 's' })
    }
    // Furia da filo a la unidad más adelantada.
    expect(playWith(3).board[0]!.attackModifier).toBe(0)
    expect(playWith(4).board[0]!.attackModifier).toBe(1)
  })
})

describe('la IA juega con todas las reglas a la vez', () => {
  it.each([[0, 1, 'normal'], [8, 16, 'hard'], [12, 26, 'normal'], [20, 5, 'master']] as const)('mazos %i y %i en %s', (mine, his, level) => {
    let state = createMatch(STARTER_DECKS[mine]!, STARTER_DECKS[his]!, 4242 + mine, { rules: OPTIONAL_RULE_IDS, homeFaction: STARTER_DECKS[mine]!.faction })
    const used = new Set<string>()
    let skipped = new Set<string>()
    for (let step = 0; step < 1500 && !state.winner; step += 1) {
      const me = state.activePlayer
      const action = chooseNextAiAction(state, skipped, level, me, { maxSimulations: 24 })
      let result = applyAction(state, action)
      if (!result.ok) {
        if ('cardInstanceId' in action) { skipped.add(action.cardInstanceId); continue }
        result = applyAction(state, { type: 'end-turn', playerId: me })
        expect(result.ok).toBe(true)
      } else used.add(action.type)
      if (result.state.activePlayer !== me) skipped = new Set()
      state = { ...result.state, animations: [] }
    }
    expect(state.winner).toBeDefined()
    expect([...used]).toContain('ascend')
  }, 60_000)
})
