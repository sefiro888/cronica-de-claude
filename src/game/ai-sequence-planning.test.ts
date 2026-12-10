import { describe, expect, it } from 'vitest'
import { chooseNextAiAction } from './ai'
import { STARTER_DECKS } from './decks'
import { applyAction, createMatch } from './engine'
import type { FactionId, MatchState } from './types'

const deck = (faction: FactionId) => STARTER_DECKS.find((entry) => entry.faction === faction)!

/**
 * Mejora 27: en difícil todas las facciones planifican secuencias de hasta
 * tres acciones. Medido con la comparación emparejada (`ai-tactical-ab`,
 * 270 partidas): de 86 a 104 victorias, sin empeorar ninguna facción. Aquí
 * solo se fija lo esencial: partidas completas que acaban y sin jugadas
 * ilegales.
 */
describe('IA difícil que planifica secuencias (mejora 27)', () => {
  for (const [own, rival] of [['centauros', 'fury'], ['corsarios', 'order'], ['arcane', 'orcos']] as const) {
    it(`${own} contra ${rival} termina sin jugadas ilegales`, () => {
      let state: MatchState = createMatch(deck(own), deck(rival), 20261210)
      let skipped = new Set<string>()
      let rejected = 0
      for (let step = 0; step < 2400 && !state.winner && state.turn <= 120; step += 1) {
        const active = state.activePlayer
        const action = chooseNextAiAction(state, skipped, 'hard', active, { maxSimulations: 54 })
        const result = applyAction(state, action)
        if (!result.ok) {
          rejected += 1
          if (action.type === 'play-card' || action.type === 'play-resource') { skipped.add(action.cardInstanceId); continue }
          state = { ...applyAction(state, { type: 'end-turn', playerId: active }).state, animations: [] }
          continue
        }
        if (result.state.activePlayer !== active) skipped = new Set()
        state = { ...result.state, animations: [] }
      }
      expect(state.winner).toBeDefined()
      expect(rejected).toBe(0)
    }, 60_000)
  }
})
