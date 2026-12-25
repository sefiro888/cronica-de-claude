import { describe, expect, it } from 'vitest'
import { COMMANDERS, STARTER_DECKS, createMatch, type MatchState } from '../game'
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
})
