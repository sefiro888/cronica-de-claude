import { describe, expect, it } from 'vitest'
import { COMMANDERS, STARTER_DECKS, applyAction, createMatch, getValidDeploymentPositions, type MatchState } from '../game'
import { actionDescription } from './actionDescription'

describe('lo que se anuncia de cada jugada', () => {
  it('el nombre del poder se exclama una sola vez', () => {
    const match = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7)
    for (const commander of COMMANDERS) {
      const state: MatchState = { ...match, players: { ...match.players, player: { ...match.players.player, commanderId: commander.id } } }
      const text = actionDescription(state, { type: 'commander-power', playerId: 'player' })
      expect(text, commander.name).toContain(commander.power.name)
      expect([text.match(/¡/g)?.length, text.match(/!/g)?.length], text).toEqual([1, 1])
    }
  })

  it('al entrar una figura se dice la Esencia que ha costado', () => {
    const match = createMatch(STARTER_DECKS.find(({ faction }) => faction === 'nature')!, STARTER_DECKS[1]!, 7)
    const resources = [1, 2, 3].map((index) => ({ instanceId: `f-${index}`, cardId: 'fuente-naturaleza', faction: 'nature' as const, exhausted: false }))
    const state: MatchState = { ...match, phase: 'main', players: { ...match.players, player: { ...match.players.player, mulliganTaken: true, resources, hand: [{ instanceId: 'g', cardId: 'guardabosques-tenaz' }] } } }
    const action = { type: 'play-card' as const, playerId: 'player' as const, cardInstanceId: 'g', position: getValidDeploymentPositions(state, 'player')[0]! }
    const played = applyAction(state, action)
    expect(played.ok).toBe(true)
    expect(actionDescription(state, action, played.state.animations)).toBe('Guardabosques Tenaz entra en juego por 2 de Esencia.')
  })
})
