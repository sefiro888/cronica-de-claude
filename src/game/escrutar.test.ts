import { describe, expect, it } from 'vitest'
import { chooseNextAiAction } from './ai'
import { act, cast, deploy, field, options, pending, refusal, unit } from './cardTestKit'
import type { FieldOptions } from './cardTestKit'
import type { MatchState } from './types'

/** Escrutar y descartar son elecciones: nada cae solo ni se roba antes de tiempo. */
const DECK = ['oso-forestal', 'el-gran-petardo', 'fuente-goblin', 'pinche-de-polvora', 'coheteador']
const table = (extra: Partial<FieldOptions> = {}) => field({ faction: 'goblins', deck: DECK, hand: [], ...extra })
const deckOf = (state: MatchState) => state.players.player.deck.map(({ cardId }) => cardId)
const handOf = (state: MatchState) => state.players.player.hand.map(({ cardId }) => cardId)
const answer = (state: MatchState, order: readonly string[], bottom: readonly string[] = []) =>
  act(state, { type: 'resolve-choice', playerId: 'player', decisionId: pending(state)!.id, order, bottom })

describe('Escrutar', () => {
  it('«Escruta 2 y roba 1»: primero decides y después robas', () => {
    const casted = cast(table({ hand: ['rebusca-en-la-chatarra', 'maquina-andante'] }), 'rebusca-en-la-chatarra')
    expect(pending(casted)).toMatchObject({ kind: 'scry', amount: 2, thenDraw: 1 })
    expect(handOf(casted)).toEqual(['maquina-andante'])
    const [first, second] = options(casted)
    const after = answer(casted, [second!], [first!])
    expect(handOf(after)).toEqual(['maquina-andante', 'el-gran-petardo'])
    expect(deckOf(after)).toEqual(['fuente-goblin', 'pinche-de-polvora', 'coheteador', 'oso-forestal'])
  })

  it('«Roba 2 y escruta 1» lo hace al revés, y dejarlo como está también vale', () => {
    const casted = cast(field({ faction: 'samsara', deck: DECK, hand: ['bendicion-de-los-mil-ojos', 'maquina-andante'] }), 'bendicion-de-los-mil-ojos')
    expect(handOf(casted)).toHaveLength(3)
    expect(options(casted)).toEqual([casted.players.player.deck[0]!.instanceId])
    const kept = act(casted, { type: 'resolve-choice', playerId: 'player', decisionId: pending(casted)!.id, skip: true })
    expect(deckOf(kept)).toEqual(['fuente-goblin', 'pinche-de-polvora', 'coheteador'])
  })

  it('no admite cartas inventadas, repetidas ni olvidadas', () => {
    const casted = cast(table({ hand: ['rebusca-en-la-chatarra', 'maquina-andante'] }), 'rebusca-en-la-chatarra')
    const [first, second] = options(casted)
    const say = (order: string[], bottom: string[] = []) => refusal(casted, { type: 'resolve-choice', playerId: 'player', decisionId: pending(casted)!.id, order, bottom })
    expect(say([first!])).toBeDefined()
    expect(say([first!, first!])).toBeDefined()
    expect(say([first!, 'inventada'])).toBeDefined()
    expect(say([first!, casted.players.player.deck[3]!.instanceId])).toBeDefined()
    expect(say([second!, first!])).toBeUndefined()
  })

  it('con la última carta de la mano no llega la mano nueva hasta haber robado lo que tocaba', () => {
    const casted = cast(table({ hand: ['rebusca-en-la-chatarra', 'fuente-goblin'] }), 'rebusca-en-la-chatarra')
    expect(handOf(casted)).toEqual(['fuente-goblin'])
    const [first, second] = options(casted)
    expect(handOf(answer(casted, [first!, second!]))).toEqual(['fuente-goblin', 'oso-forestal'])
    // Si lo robado es otra fuente, sigue sin haber nada que usar: ahora sí, mano nueva.
    const sources = cast(table({ hand: ['rebusca-en-la-chatarra', 'fuente-goblin'], deck: ['fuente-goblin', ...DECK] }), 'rebusca-en-la-chatarra')
    expect(handOf(answer(sources, options(sources))).length).toBeGreaterThan(2)
  })

  it('«al final de tu turno, escruta 1» se contesta en tu turno, y al contestar pasa solo', () => {
    const board = field({ faction: 'marea', deck: DECK, hand: ['maquina-andante'], board: [unit('p', 'pozo-de-sal', 'player', 3, 7)] })
    const closing = act(board, { type: 'end-turn', playerId: 'player' })
    expect([closing.activePlayer, closing.turn, pending(closing)?.kind]).toEqual(['player', board.turn, 'scry'])
    expect(refusal(closing, { type: 'end-turn', playerId: 'player' })).toBeDefined()
    const passed = answer(closing, [], options(closing))
    expect([passed.activePlayer, passed.turn, passed.endingTurn]).toEqual(['ai', board.turn + 1, undefined])
    expect(deckOf(passed).at(-1)).toBe('oso-forestal')
  })
})

describe('Descartar', () => {
  it('eliges cuál, y con una sola carta no hay nada que preguntar', () => {
    const several = deploy(field({ faction: 'arcane', deck: DECK, hand: ['duelista-prisma', 'maquina-andante', 'tejedora-de-patrones'] }), 'duelista-prisma', 3)
    expect(pending(several)).toMatchObject({ kind: 'discard', optional: false })
    expect(options(several)).toEqual(several.players.player.hand.map(({ instanceId }) => instanceId))
    expect(refusal(several, { type: 'resolve-choice', playerId: 'player', decisionId: pending(several)!.id, skip: true })).toBeDefined()
    const chosen = act(several, { type: 'resolve-choice', playerId: 'player', decisionId: pending(several)!.id, pieceId: options(several)[1] })
    expect(handOf(chosen)).toEqual(['maquina-andante', 'oso-forestal'])
    expect(chosen.players.player.discard.map(({ cardId }) => cardId)).toEqual(['tejedora-de-patrones'])
    const alone = cast(field({ faction: 'shadow', hand: ['ritual-sanguino', 'maquina-andante'], deck: DECK }), 'ritual-sanguino')
    expect(pending(alone)).toBeUndefined()
  })

  it('robar y descartar al final del turno deja elegir antes de que pase', () => {
    const board = table({ hand: ['maquina-andante', 'coheteador'], board: [unit('m', 'mercado-de-chatarra-voladora', 'player', 3, 7)] })
    const closing = act(board, { type: 'end-turn', playerId: 'player' })
    expect(options(closing)).toHaveLength(3)
    const passed = act(closing, { type: 'resolve-choice', playerId: 'player', decisionId: pending(closing)!.id, pieceId: options(closing)[2] })
    expect(handOf(passed)).toEqual(['maquina-andante', 'coheteador'])
    expect(passed.activePlayer).toBe('ai')
  })

  it('si te quedas sin nada que usar, la mano nueva no se toca', () => {
    const casted = cast(field({ faction: 'arcane', deck: ['fuente-goblin', 'fuente-goblin', ...DECK, ...DECK], hand: ['eco-cronomante', 'fuente-goblin'] }), 'eco-cronomante')
    expect(pending(casted)).toBeUndefined()
    expect(handOf(casted)).toHaveLength(10)
  })
})

describe('La IA usa lo que ve', () => {
  const think = (state: MatchState) => chooseNextAiAction(state, new Set(), 'normal', 'player')
  it('manda al fondo la fuente que ya no necesita y deja arriba la que le falta', () => {
    const rich = cast(table({ hand: ['rebusca-en-la-chatarra', 'maquina-andante'], deck: ['fuente-goblin', 'coheteador', ...DECK] }), 'rebusca-en-la-chatarra')
    const poor: MatchState = { ...rich, players: { ...rich.players, player: { ...rich.players.player, resources: rich.players.player.resources.slice(0, 2) } } }
    const [source, unitCard] = options(rich)
    expect(think(rich)).toMatchObject({ type: 'resolve-choice', order: [unitCard], bottom: [source] })
    expect(think(poor)).toMatchObject({ order: [source, unitCard], bottom: [] })
  })

  it('descarta la fuente que le sobra, no su carta', () => {
    const closing = act(table({ hand: ['maquina-andante', 'fuente-goblin'], board: [unit('m', 'mercado-de-chatarra-voladora', 'player', 3, 7)] }), { type: 'end-turn', playerId: 'player' })
    expect(think(closing)).toMatchObject({ pieceId: closing.players.player.hand.find(({ cardId }) => cardId === 'fuente-goblin')!.instanceId })
  })
})
