import { expect, it } from 'vitest'
import { chooseNextAiAction } from './ai'
import { STARTER_DECKS } from './decks'
import { applyAction, createMatch } from './engine'
import type { MatchState } from './types'

/**
 * Barrido de jugadas rechazadas: las 26 facciones contra dos rivales, en
 * normal y difícil, con dos semillas. Toda acción que la IA propone debería
 * ser legal; si el motor la rechaza, el jugador ve el error en pantalla.
 * Encontró el Sacrificio del Quinto Sol sin unidad que ofrecer.
 *
 *   RUN_AI_REJECTIONS=1 npx vitest run src/game/ai-rejections-sweep.test.ts
 */
it.skipIf(process.env.RUN_AI_REJECTIONS !== '1')('la IA no propone jugadas que el motor rechace', () => {
  const out: Record<string, Record<string, number>> = {}
  const limits: string[] = []
  const decks = STARTER_DECKS
  for (const difficulty of ['normal', 'hard'] as const) for (let a = 0; a < decks.length; a++) for (const offset of [1, 7]) {
    const b = (a + offset) % decks.length
    for (const seed of [11, 4242]) {
      let state: MatchState = createMatch(decks[a]!, decks[b]!, seed)
      let skipped = new Set<string>()
      for (let step = 0; step < 3000 && state.turn <= 120 && !state.winner; step++) {
        const active = state.activePlayer
        const action = chooseNextAiAction(state, skipped, difficulty, active)
        let result = applyAction(state, action)
        if (!result.ok) {
          const faction = (active === 'player' ? decks[a]! : decks[b]!).faction
          const key = `${difficulty}:${faction}`
          out[key] ??= {}
          const code = `${action.type}/${result.error?.code ?? '?'}${'cardInstanceId' in action ? ':' + state.players[active].hand.find((c) => c.instanceId === (action as { cardInstanceId: string }).cardInstanceId)?.cardId : ''}`
          out[key]![code] = (out[key]![code] ?? 0) + 1
          if (action.type === 'play-card' || action.type === 'play-resource') { skipped.add(action.cardInstanceId); continue }
          result = applyAction(state, { type: 'end-turn', playerId: active })
          if (!result.ok) break
        }
        if (result.state.activePlayer !== active) skipped = new Set()
        state = { ...result.state, animations: [] }
      }
      if (!state.winner) limits.push(`${difficulty} ${decks[a]!.faction} vs ${decks[b]!.faction} s${seed} t${state.turn}`)
    }
  }
  expect(out).toEqual({})
  expect(limits).toEqual([])
}, 1_800_000)
