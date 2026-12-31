import { describe, expect, it } from 'vitest'
import { chooseNextAiAction } from './ai'
import { STARTER_DECKS } from './decks'
import { field, unit } from './cardTestKit'
import { REFILL_EFFECT, MAX_HAND_REFILLS, REFILL_HAND_SIZE, imagineAction, applyAction, createMatch } from './engine'
import { expertAdvice } from './expertAdvice'
import { withUnseenRefill } from './unseenDraws'
import type { CardInstance, MatchState, PlayerId, PlayerState } from './types'

const cards = (prefix: string, amount: number, cardId = 'sabueso-brasa'): CardInstance[] =>
  Array.from({ length: amount }, (_, index) => ({ instanceId: `${prefix}-${index}`, cardId }))

const table = (own: Partial<PlayerState>, foe: Partial<PlayerState> = {}, extra: Partial<MatchState> = {}): MatchState => {
  const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 77)
  return {
    ...base, turn: 5, activePlayer: 'player', phase: 'main', board: [], terrain: [], animations: [], ...extra,
    players: {
      player: { ...base.players.player, mulliganTaken: true, commanderPowerUsed: true, ...own },
      ai: { ...base.players.ai, mulliganTaken: true, commanderPowerUsed: true, ...foe },
    },
  }
}
const playSource = (state: MatchState, playerId: PlayerId = 'player') => {
  const result = applyAction(state, { type: 'play-resource', playerId, cardInstanceId: 'fuente-0' })
  expect(result.ok).toBe(true)
  return result.state
}
const refills = (state: MatchState) => state.animations.filter((event) => event.effectId === REFILL_EFFECT)

describe('robo clásico sin reposición de manos', () => {
  it('jugar la última fuente deja la mano vacía para ambos bandos', () => {
    for (const owner of ['player', 'ai'] as const) {
      const own = { hand: cards('fuente', 1, 'fuente-furia'), deck: cards('mazo', 20) }
      const state = owner === 'player' ? table(own) : table({}, own, { activePlayer: owner })
      const after = playSource(state, owner)
      expect(after.players[owner].hand).toEqual([])
      expect(after.players[owner].deck).toEqual(state.players[owner].deck)
      expect(refills(after)).toEqual([])
    }
  })

  it('el descarte enemigo no entrega una mano nueva', () => {
    const state = table({ hand: [{ instanceId: 'pesadilla', cardId: 'pesadilla-mortal' }],
      resources: Array.from({ length: 6 }, (_, index) => ({ instanceId: `f-${index}`, cardId: 'fuente-sombra', faction: 'shadow' as const, exhausted: false })),
    }, { hand: cards('suya', 2), deck: cards('mazo', 12) })
    const result = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'pesadilla', position: { x: 2, y: 7 } })
    expect(result.ok).toBe(true)
    expect(result.state.players.player.hand).toEqual([])
    expect(result.state.players.ai.hand).toEqual([])
    expect(result.state.players.ai.deck).toEqual(state.players.ai.deck)
  })

  it('cada turno roba exactamente la primera carta, incluso con mano vacía o solo fuentes', () => {
    for (const owner of ['player', 'ai'] as const) for (const kept of [0, 1, 5]) {
      const next = owner === 'player' ? 'ai' : 'player'
      const own = { hand: cards('fuente', kept, 'fuente-furia'), deck: [...cards('esencia', 2, 'fuente-furia'), ...cards('accion', 3)] }
      const state = owner === 'player' ? table({}, own) : table(own, {}, { activePlayer: owner })
      const result = applyAction(state, { type: 'end-turn', playerId: owner })
      expect(result.ok).toBe(true)
      expect(result.state.players[next].hand.map(c => c.instanceId)).toEqual([...own.hand.map(c => c.instanceId), 'esencia-0'])
      expect(refills(result.state)).toEqual([])
    }
  })

  it('la simulación de la IA y la acción real coinciden al gastar la última carta', () => {
    const state = table({ hand: cards('fuente', 1, 'fuente-furia'), deck: cards('mazo', 20) })
    const action = { type: 'play-resource' as const, playerId: 'player' as const, cardInstanceId: 'fuente-0' }
    const real = applyAction(state, action)
    const simulated = imagineAction(state, action)
    expect(real.ok && simulated.ok).toBe(true)
    expect(simulated.state.players.player.hand).toEqual(real.state.players.player.hand)
    expect(withUnseenRefill(state, simulated.state, 'player')).toBe(simulated.state)
    expect(expertAdvice(state, action, 'player', () => 'c1').reason).not.toContain('nuevas')
  })

  for (const level of ['normal', 'hard', 'master'] as const) {
    it(`en ${level} puede jugar su última criatura`, () => {
      const state = table({ hand: [{ instanceId: 'ultima', cardId: 'sabueso-brasa' }], resourcePlayedThisTurn: true,
        resources: [{ instanceId: 'f', cardId: 'fuente-furia', faction: 'fury', exhausted: false }] })
      expect(chooseNextAiAction(state, new Set(), level, 'player')).toMatchObject({ type: 'play-card', cardInstanceId: 'ultima' })
    })
  }
})


describe('dos reposiciones de cinco al finalizar el turno', () => {
  const close = (own: Partial<PlayerState>, owner: PlayerId = 'player', extra: Partial<MatchState> = {}) => {
    const state = owner === 'player' ? table(own, {}, extra) : table({}, own, { ...extra, activePlayer: owner })
    const result = applyAction(state, { type: 'end-turn', playerId: owner })
    expect(result.ok).toBe(true)
    return { before: state, after: result.state }
  }

  it('solo repone al terminar el turno propio, y respeta el orden del mazo', () => {
    for (const owner of ['player', 'ai'] as const) {
      const { before, after } = close({ hand: [], deck: cards('mazo', 12) }, owner)
      expect(after.players[owner].hand).toEqual(before.players[owner].deck.slice(0, REFILL_HAND_SIZE))
      expect(after.players[owner].handRefillsUsed).toBe(1)
      expect(refills(after)).toHaveLength(5)
      expect(after.activePlayer).not.toBe(owner)
    }
  })

  it('con una fuente restante no entrega cartas ni consume una reposición', () => {
    const { after } = close({ hand: cards('fuente', 1, 'fuente-furia'), handRefillsUsed: 0 })
    expect(after.players.player.hand).toHaveLength(1)
    expect(after.players.player.handRefillsUsed).toBe(0)
    expect(refills(after)).toHaveLength(0)
  })

  it('admite la segunda y rechaza la tercera para cada bando', () => {
    for (const owner of ['player', 'ai'] as const) {
      const second = close({ hand: [], deck: cards('mazo', 12), handRefillsUsed: 1 }, owner).after
      expect(second.players[owner].hand).toHaveLength(5)
      expect(second.players[owner].handRefillsUsed).toBe(MAX_HAND_REFILLS)
      const third = close({ hand: [], deck: cards('mazo', 12), handRefillsUsed: MAX_HAND_REFILLS }, owner).after
      expect(third.players[owner].hand).toEqual([])
      expect(third.players[owner].deck).toHaveLength(12)
      expect(refills(third)).toHaveLength(0)
    }
  })

  it('se conserva el contador al guardar y repetir la misma acción en multijugador', () => {
    const state = table({ hand: [], deck: cards('mazo', 12), handRefillsUsed: 1 })
    const restored: MatchState = JSON.parse(JSON.stringify(state))
    const action = { type: 'end-turn' as const, playerId: 'player' as const }
    expect(applyAction(restored, action)).toEqual(applyAction(state, action))
  })

  it('espera a resolver las elecciones del final de turno antes de reponer', () => {
    const state = field({ faction: 'marea', hand: [], board: [unit('pozo', 'pozo-de-sal', 'player', 3, 7)] })
    const closing = applyAction(state, { type: 'end-turn', playerId: 'player' })
    expect(closing.ok).toBe(true)
    expect(closing.state.activePlayer).toBe('player')
    expect(closing.state.players.player.hand).toHaveLength(0)
    expect(closing.state.pendingDecisions?.[0]?.kind).toBe('scry')
    const result = applyAction(closing.state, { type: 'resolve-choice', playerId: 'player', decisionId: closing.state.pendingDecisions![0]!.id, skip: true })
    expect(result.ok).toBe(true)
    expect(result.state.activePlayer).toBe('ai')
    expect(result.state.players.player.hand).toHaveLength(5)
    expect(result.state.players.player.handRefillsUsed).toBe(1)
  })

  it('sin cartas recuperables no gasta la ocasión; con pocas reparte las que hay', () => {
    expect(close({ hand: [], deck: [], discard: [] }).after.players.player.handRefillsUsed).toBeUndefined()
    const { after } = close({ hand: [], deck: cards('mazo', 2), discard: [] })
    expect(after.players.player.hand).toHaveLength(2)
    expect(after.players.player.handRefillsUsed).toBe(1)
  })

  it('con Fatiga no cobra daño por las cartas que falten en la reposición', () => {
    const { before, after } = close({ hand: [], deck: cards('mazo', 2), discard: cards('cementerio', 3) }, 'player', { rules: ['fatigue'] })
    expect(after.players.player.hand).toHaveLength(2)
    expect(after.players.player.nexusHealth).toBe(before.players.player.nexusHealth)
  })
})
