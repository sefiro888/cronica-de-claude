import { describe, expect, it } from 'vitest'
import { STARTER_DECKS } from '../game/decks'
import { createMatch } from '../game/engine'
import { deriveSeed } from '../game/random'
import { GUEST_SEED_SALT, guestMatchView } from './useNetworkSync'

describe('privacidad del invitado (mejora 136)', () => {
  const match = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 4242)
  const drawn = match.players.player.hand[0]!

  it('no envía la semilla real ni los estados del azar, pero sí una semilla estable', () => {
    const view = guestMatchView({ ...match, combatRandomState: 99, sparkRandomState: 7 })
    expect(view.seed).not.toBe(4242)
    expect(view.seed).toBe(deriveSeed(4242, GUEST_SEED_SALT))
    expect(guestMatchView(match).seed).toBe(view.seed)
    expect(view.combatRandomState).toBeUndefined()
    expect(view.sparkRandomState).toBeUndefined()
  })

  it('la reacción preparada se ve sobre la mesa, pero no qué carta es', () => {
    const state = { ...match, players: { ...match.players, player: { ...match.players.player, preparedReaction: drawn } } }
    const view = guestMatchView(state)
    expect(view.players.player.preparedReaction).toEqual({ instanceId: 'hidden-host-reaction-0', cardId: 'hidden-card' })
    const guest = { ...match, players: { ...match.players, ai: { ...match.players.ai, preparedReaction: match.players.ai.hand[0]! } } }
    expect(guestMatchView(guest).players.ai.preparedReaction).toEqual(match.players.ai.hand[0])
  })

  it('los robos del anfitrión llegan sin carta ni identificador; los del invitado, intactos', () => {
    const own = match.players.ai.hand[0]!
    const view = guestMatchView({ ...match, animations: [
      { id: 'e1', type: 'draw', actorId: 'player', targetId: drawn.instanceId, cardId: drawn.cardId, durationMs: 240 },
      { id: 'e2', type: 'draw', actorId: 'ai', targetId: own.instanceId, durationMs: 240 },
    ] } as never)
    expect(view.animations?.[0]).toMatchObject({ type: 'draw', targetId: undefined, cardId: undefined })
    expect(view.animations?.[1]).toMatchObject({ targetId: own.instanceId })
    expect(JSON.stringify(view.players.player)).not.toContain(drawn.instanceId)
  })
})
