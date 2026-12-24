import { describe, expect, it } from 'vitest'
import { chooseNextAiAction } from './ai'
import { CARD_BY_ID } from './cards'
import { STARTER_DECKS } from './decks'
import { REFILL_EFFECT, REFILL_HAND_SIZE, applyAction, createMatch } from './engine'
import { expertAdvice } from './expertAdvice'
import { LESSON_BY_ID } from './tutorialLessons'
import { UNSEEN_CARD, withUnseenRefill } from './unseenDraws'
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

describe('sin cartas en la mano se roban diez', () => {
  it('al jugar la última carta entran diez del mazo, en su orden y en el acto', () => {
    const state = table({ hand: cards('fuente', 1, 'fuente-furia'), deck: cards('mazo', 20) })
    const after = playSource(state)
    expect(after.players.player.hand).toEqual(state.players.player.deck.slice(0, REFILL_HAND_SIZE))
    expect(after.players.player.deck).toHaveLength(10)
    expect(refills(after).map((event) => event.targetId)).toEqual(after.players.player.hand.map((card) => card.instanceId))
    expect(after.activePlayer).toBe('player')
  })

  it('con otra carta en la mano no se roba nada', () => {
    const after = playSource(table({ hand: [...cards('fuente', 1, 'fuente-furia'), ...cards('otra', 1)], deck: cards('mazo', 20) }))
    expect(after.players.player.hand).toHaveLength(1)
    expect(refills(after)).toHaveLength(0)
  })

  it('una mano solo de fuentes cuenta como vacía: las que sobran van al cementerio y entran diez', () => {
    const state = table({
      hand: [{ instanceId: 'ultima', cardId: 'sabueso-brasa' }, ...cards('fuente', 3, 'fuente-furia')], deck: cards('mazo', 20),
      resources: [{ instanceId: 'f', cardId: 'fuente-furia', faction: 'fury', exhausted: false }],
    })
    // Jugar una fuente con otra carta aún en la mano no cambia nada.
    expect(refills(playSource(state))).toHaveLength(0)
    const after = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'ultima', position: { x: 2, y: 7 } }).state
    expect(after.players.player.hand).toEqual(state.players.player.deck.slice(0, REFILL_HAND_SIZE))
    expect(after.players.player.discard.map((card) => card.instanceId)).toEqual(['fuente-0', 'fuente-1', 'fuente-2'])
  })

  describe('al empezar el turno con una o dos cartas que usar', () => {
    const start = (hand: CardInstance[], deck = cards('mazo', 20)) =>
      applyAction(table({}, { hand, deck, discard: [] }), { type: 'end-turn', playerId: 'player' }).state

    it('se conservan y se roba hasta diez; las fuentes sueltas van al cementerio', () => {
      const after = start([...cards('suelta', 2), ...cards('fuente', 3, 'fuente-furia')])
      const { hand, discard } = after.players.ai
      expect(hand).toHaveLength(REFILL_HAND_SIZE)
      expect(hand.slice(0, 2).map((card) => card.instanceId)).toEqual(['suelta-0', 'suelta-1'])
      expect(discard.map((card) => card.instanceId)).toEqual(['fuente-0', 'fuente-1', 'fuente-2'])
      expect(refills(after)).toHaveLength(8)
    })

    it('con tres ya no: se roba una, como siempre', () => {
      const after = start([...cards('suelta', 3), ...cards('fuente', 1, 'fuente-furia')])
      expect(after.players.ai.hand).toHaveLength(5)
      expect(refills(after)).toHaveLength(0)
    })

    it('se roba lo que haya, sin inventar cartas', () => {
      expect(start(cards('suelta', 1), cards('mazo', 3)).players.ai.hand).toHaveLength(4)
    })
  })

  it('sin nada que robar, las fuentes se quedan en la mano', () => {
    const hand = [{ instanceId: 'ultima', cardId: 'sabueso-brasa' }, ...cards('fuente', 2, 'fuente-furia')]
    const resources = [{ instanceId: 'f', cardId: 'fuente-furia', faction: 'fury' as const, exhausted: false }]
    const after = applyAction(table({ hand, deck: [], discard: [], resources }), { type: 'play-card', playerId: 'player', cardInstanceId: 'ultima', position: { x: 2, y: 7 } }).state
    expect(after.players.player.hand).toHaveLength(2)
  })

  it('vale igual para el rival, también si se queda sin mano en tu turno', () => {
    const own = playSource(table({}, { hand: cards('fuente', 1, 'fuente-furia'), deck: cards('mazo', 12) }, { activePlayer: 'ai' }), 'ai')
    expect(own.players.ai.hand).toHaveLength(10)
    const state = table({
      hand: [{ instanceId: 'pesadilla', cardId: 'pesadilla-mortal' }, ...cards('otra', 1)],
      resources: Array.from({ length: 6 }, (_, index) => ({ instanceId: `f-${index}`, cardId: 'fuente-sombra', faction: 'shadow' as const, exhausted: false })),
    }, { hand: cards('suya', 2), deck: cards('mazo', 12) })
    const stripped = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'pesadilla', position: { x: 2, y: 7 } })
    expect(stripped.ok).toBe(true)
    expect(stripped.state.players.ai.hand.map((card) => card.instanceId)).toEqual(cards('mazo', 10).map((card) => card.instanceId))
  })

  it('si el mazo se acaba a medias baraja el cementerio, y con pocas cartas roba las que haya', () => {
    const recycled = playSource(table({ hand: cards('fuente', 1, 'fuente-furia'), deck: cards('mazo', 3), discard: cards('cementerio', 9) }))
    expect(recycled.players.player.hand).toHaveLength(10)
    expect([recycled.players.player.deck.length, recycled.players.player.discard.length]).toEqual([2, 0])
    const last = playSource(table({ hand: cards('fuente', 1, 'fuente-furia'), deck: cards('mazo', 2), discard: [] }))
    expect(last.players.player.hand).toHaveLength(2)
    const none = playSource(table({ hand: cards('fuente', 1, 'fuente-furia'), deck: [], discard: [] }))
    expect(none.players.player.hand).toHaveLength(0)
  })

  it('con la regla de fatiga la mano nueva se detiene al acabarse el mazo y no hiere', () => {
    const state = table({ hand: cards('fuente', 1, 'fuente-furia'), deck: cards('mazo', 4), discard: cards('cementerio', 5) }, {}, { rules: ['fatigue'] })
    const after = playSource(state)
    expect(after.players.player.hand).toHaveLength(4)
    expect(after.players.player.nexusHealth).toBe(state.players.player.nexusHealth)
  })

  it('las lecciones, que empiezan con la mano rival vacía, no le reparten nada', () => {
    const lesson = LESSON_BY_ID['primeros-pasos'].build()
    const source = lesson.players.player.hand.find((card) => CARD_BY_ID[card.cardId]?.type === 'mana')
    const after = applyAction(lesson, source ? { type: 'play-resource', playerId: 'player', cardInstanceId: source.instanceId } : { type: 'end-turn', playerId: 'player' })
    expect(after.ok).toBe(true)
    expect(refills(after.state).filter((event) => event.actorId === 'ai')).toHaveLength(0)
  })
})

describe('la IA y la mano nueva', () => {
  const lastCard = () => table({
    hand: [{ instanceId: 'ultima', cardId: 'sabueso-brasa' }], deck: cards('mazo', 20, 'gigante-magma'), resourcePlayedThisTurn: true,
    resources: [{ instanceId: 'f', cardId: 'fuente-furia', faction: 'fury', exhausted: false }],
  })

  it('también si a la última carta la acompañan fuentes', () => {
    const state = lastCard()
    const flooded = { ...state, players: { ...state.players, player: { ...state.players.player, hand: [...state.players.player.hand, ...cards('fuente', 2, 'fuente-furia')] } } }
    expect(chooseNextAiAction(flooded, new Set(), 'normal', 'player')).toMatchObject({ type: 'play-card', cardInstanceId: 'ultima' })
  })

  it('planea con diez cartas boca abajo, sin saber cuáles son', () => {
    const state = lastCard()
    const after = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'ultima', position: { x: 2, y: 7 } })
    const seen = withUnseenRefill(state, after.state, 'player')
    expect(seen.players.player.hand).toHaveLength(10)
    expect(seen.players.player.hand.every((card) => card.cardId === UNSEEN_CARD)).toBe(true)
    expect(seen.players.player.deck).toBe(state.players.player.deck)
  })

  for (const level of ['normal', 'hard', 'master'] as const) {
    it(`en ${level} gasta su última carta en vez de guardarla`, () => {
      expect(chooseNextAiAction(lastCard(), new Set(), level, 'player')).toMatchObject({ type: 'play-card', cardInstanceId: 'ultima' })
    })
  }

  it('el consejo lo cuenta con sus palabras', () => {
    const advice = expertAdvice(lastCard(), { type: 'play-card', playerId: 'player', cardInstanceId: 'ultima', position: { x: 2, y: 7 } }, 'player', () => 'c1')
    expect(advice.reason).toContain('te deja sin cartas que usar y robas 10 cartas nuevas')
  })
})
