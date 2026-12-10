import { appendFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { chooseNextAiAction } from './ai'
import { STARTER_DECKS } from './decks'
import { applyAction, createMatch } from './engine'
import type { MatchState } from './types'

/**
 * Mejora 93 · perfilado automático. Solo corre con PERF_PROFILE=1 (lo hace
 * CI tras compilar). Mide las decisiones de la IA en las 26 facciones, el
 * ritmo del motor y el tamaño de lo compilado, y lo deja en el resumen de
 * la ejecución de GitHub. No falla por ruido: solo ante algo desmesurado.
 */
const enabled = process.env.PERF_PROFILE === '1'
const STEPS = 200
const WORST_DECISION_LIMIT_MS = 1500

const percentile = (values: readonly number[], p: number) => {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] ?? 0
}
const ms = (value: number) => `${value.toFixed(1)} ms`
const kb = (bytes: number) => `${(bytes / 1024).toFixed(0)} KB`

const report = (lines: readonly string[]) => {
  const text = lines.join('\n') + '\n'
  console.log(text)
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, text)
}

describe.skipIf(!enabled)('perfilado automático (mejora 93)', () => {
  it('decisiones de la IA y ritmo del motor en las 26 facciones', () => {
    const rows: string[] = []
    const all: number[] = []
    let actions = 0
    let engineMs = 0
    for (const [index, deck] of STARTER_DECKS.entries()) {
      const rival = STARTER_DECKS[(index + 7) % STARTER_DECKS.length]!
      let state: MatchState = createMatch(deck, rival, 9300 + index)
      state = { ...state, players: { player: { ...state.players.player, mulliganTaken: true }, ai: { ...state.players.ai, mulliganTaken: true } } }
      const times: number[] = []
      for (let step = 0; step < STEPS && !state.winner; step++) {
        const me = state.activePlayer
        const started = performance.now()
        const action = chooseNextAiAction(state, new Set(), 'normal', me)
        times.push(performance.now() - started)
        const engineStart = performance.now()
        const result = applyAction(state, action)
        engineMs += performance.now() - engineStart
        actions += 1
        if (!result.ok) {
          const ended = applyAction(state, { type: 'end-turn', playerId: me })
          if (!ended.ok) break
          state = { ...ended.state, animations: [] }
          continue
        }
        state = { ...result.state, animations: [] }
      }
      all.push(...times)
      rows.push(`| ${deck.faction} | ${times.length} | ${ms(percentile(times, 0.5))} | ${ms(percentile(times, 0.95))} | ${ms(Math.max(...times))} |`)
    }
    report([
      '## Perfilado automático (mejora 93)',
      '',
      `Decisiones de la IA: ${all.length} · mediana ${ms(percentile(all, 0.5))} · p95 ${ms(percentile(all, 0.95))} · peor ${ms(Math.max(...all))}`,
      `Motor: ${actions} acciones en ${ms(engineMs)} (${Math.round(actions / (engineMs / 1000))} por segundo)`,
      '',
      '<details><summary>Por facción</summary>',
      '',
      '| Facción | Decisiones | Mediana | p95 | Peor |',
      '|---|---|---|---|---|',
      ...rows,
      '',
      '</details>',
      '',
    ])
    expect(Math.max(...all)).toBeLessThan(WORST_DECISION_LIMIT_MS)
  }, 300_000)

  it('tamaño de lo compilado', () => {
    if (!existsSync('dist/assets')) {
      report(['Tamaño de lo compilado: sin `dist/` (compila antes con `npm run build`).', ''])
      return
    }
    const files = readdirSync('dist/assets').map((name) => ({ name, size: statSync(`dist/assets/${name}`).size }))
    const js = files.filter((file) => file.name.endsWith('.js'))
    const css = files.filter((file) => file.name.endsWith('.css'))
    const biggest = [...js].sort((a, b) => b.size - a.size).slice(0, 5)
    report([
      `Compilado: JS ${kb(js.reduce((sum, file) => sum + file.size, 0))} en ${js.length} archivos · CSS ${kb(css.reduce((sum, file) => sum + file.size, 0))}`,
      '',
      ...biggest.map((file) => `- ${file.name}: ${kb(file.size)}`),
      '',
    ])
    expect(js.length).toBeGreaterThan(0)
  })
})
