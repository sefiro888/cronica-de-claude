import { describe, expect, it } from 'vitest'
import { CARD_BY_ID, STARTER_DECKS, applyAction, createMatch, type BoardPiece, type MatchState, type PlayerId, type Position } from '../game'
import { cardReach, reachVerdicts, turnForesight } from './foresight'
import { nextSureAttack, planOrder, startPlan, sureAttacks, undoOrder, type BattlePlan } from './orders'

const piece = (instanceId: string, cardId: string, owner: PlayerId, position: Position, extra: Partial<BoardPiece> = {}): BoardPiece => ({
  instanceId, cardId, owner, position, currentHealth: CARD_BY_ID[cardId]!.health ?? CARD_BY_ID[cardId]!.resistance ?? 1,
  attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [], ...extra,
})
const table = (board: readonly BoardPiece[]): MatchState => {
  const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 4242)
  return { ...base, phase: 'main', activePlayer: 'player', turn: 5, terrain: [], board }
}
const planned = (plan: BattlePlan | string): BattlePlan => {
  if (typeof plan === 'string') throw new Error(plan)
  return plan
}
// Una rival sin ataque no devuelve el golpe; la que sí lo tiene, sí.
const HOUND = 'sabueso-brasa'
const near = { x: 3, y: 4 }
const front = { x: 3, y: 3 }

describe('F11 · ataques que no tienen duda', () => {
  it('no propone un intercambio en el que la atacante sale herida', () => {
    const state = table([piece('a', HOUND, 'player', near), piece('b', HOUND, 'ai', front, { currentHealth: 1 })])
    expect(nextSureAttack(state, 'player')).toBeUndefined()
  })

  it('propone destruir a quien no puede devolver el golpe', () => {
    const state = table([piece('a', HOUND, 'player', near), piece('b', HOUND, 'ai', front, { currentHealth: 1, attackModifier: -9 })])
    expect(nextSureAttack(state, 'player')).toEqual({ type: 'attack-piece', playerId: 'player', attackerId: 'a', defenderId: 'b' })
  })

  it('va al Nexo solo si esa unidad no tiene otro objetivo, y encadena a las demás', () => {
    const free = table([piece('a', HOUND, 'player', { x: 1, y: 0 }), piece('c', HOUND, 'player', { x: 5, y: 0 })])
    expect(sureAttacks(free, 'player').map(({ type }) => type)).toEqual(['attack-nexus', 'attack-nexus'])
    const contested = table([piece('a', HOUND, 'player', { x: 1, y: 0 }), piece('b', HOUND, 'ai', { x: 1, y: 1 })])
    expect(sureAttacks(contested, 'player')).toEqual([{ type: 'attack-piece', playerId: 'player', attackerId: 'a', defenderId: 'b' }])
  })

  it('no hace nada fuera de tu turno', () => {
    const state = { ...table([piece('a', HOUND, 'player', { x: 1, y: 0 })]), activePlayer: 'ai' as const }
    expect(sureAttacks(state, 'player')).toEqual([])
  })
})

describe('F17 · plan de órdenes', () => {
  const state = table([piece('a', HOUND, 'player', { x: 3, y: 6 }), piece('b', HOUND, 'player', { x: 5, y: 6 })])
  const first = { type: 'move', playerId: 'player', pieceId: 'a', to: { x: 3, y: 5 } } as const
  const second = { type: 'move', playerId: 'player', pieceId: 'b', to: { x: 5, y: 5 } } as const

  it('ensaya las órdenes sin tocar la partida y al ejecutarlas sale lo mismo', () => {
    const plan = planned(planOrder(planned(planOrder(startPlan(state), first)), second))
    expect(state.board[0]!.position).toEqual({ x: 3, y: 6 })
    const real = plan.orders.reduce((next, order) => applyAction(next, order).state, state)
    expect(plan.state.board).toEqual(real.board)
  })

  it('deshace solo la última', () => {
    const plan = undoOrder(planned(planOrder(planned(planOrder(startPlan(state), first)), second)))
    expect(plan.orders).toEqual([first])
    expect(plan.state.board.find(({ instanceId }) => instanceId === 'b')?.position).toEqual({ x: 5, y: 6 })
  })

  it('explica por qué no cabe una carta o una orden imposible', () => {
    expect(planOrder(startPlan(state), { type: 'end-turn', playerId: 'player' })).toMatch(/solo caben/)
    expect(typeof planOrder(startPlan(state), { ...first, to: { x: 0, y: 0 } })).toBe('string')
  })

  it('no deja ver el mazo ni la mano que resultarían', () => {
    const plan = planned(planOrder(startPlan(state), first))
    expect(plan.state.players.player.deck).toBe(state.players.player.deck)
    expect(plan.state.players.ai.hand).toBe(state.players.ai.hand)
  })
})

describe('F16 y F18 · previsión', () => {
  it('señala a las unidades que cambiaría la carta elegida', () => {
    const card = Object.values(CARD_BY_ID).find((entry) => entry.type !== 'unit' && entry.type !== 'structure'
      && entry.effects.length === 1 && entry.effects[0]!.kind === 'damage-all-enemies')!
    const base = table([piece('a', HOUND, 'player', { x: 3, y: 6 }), piece('b', HOUND, 'ai', { x: 3, y: 1 })])
    const source = Object.values(CARD_BY_ID).find((entry) => entry.type === 'mana' && entry.faction === card.faction)!
    const state: MatchState = {
      ...base,
      players: { ...base.players, player: {
        ...base.players.player, hand: [{ instanceId: 'h', cardId: card.id }],
        resources: Array.from({ length: 12 }, (_, index) => ({ cardId: source.id, faction: source.faction, instanceId: `f${index}`, exhausted: false })),
      } },
    }
    const reach = cardReach(state, 'player', card, 'h', {})
    expect(reach?.pieces.map(({ instanceId }) => instanceId)).toContain('b')
    expect(reach?.pieces.map(({ instanceId }) => instanceId)).not.toContain('a')
    expect(reachVerdicts(reach!).get('b')?.[0]?.title).toMatch(/Vida|Destruida/)
  })

  it('en una mesa tranquila no anuncia nada', () => {
    expect(turnForesight(table([piece('a', HOUND, 'player', { x: 3, y: 6 })]), 'player')).toEqual({ closing: [], opening: [] })
  })

  it('anuncia lo que harán las estructuras al cerrar el turno', () => {
    const healer = Object.values(CARD_BY_ID).find((entry) => entry.effects.length === 1 && entry.effects[0]!.kind === 'passive' && entry.effects[0]!.id === 'upkeep-heal-nexus')!
    const base = table([piece('p', healer.id, 'player', { x: 3, y: 7 })])
    const state = { ...base, players: { ...base.players, player: { ...base.players.player, nexusHealth: 10 } } }
    expect(turnForesight(state, 'player').closing[0]).toMatch(/^tu Nexo \+/)
  })
})
