import { writeFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { runAiTurn } from './ai'
import { STARTER_DECKS } from './decks'
import { createMatch } from './engine'

// Se ejecuta bajo demanda para comparar las mismas semillas antes y después.
test.skipIf(!process.env.RUN_RHYTHM)('dos partidas completas para observar el ritmo', () => {
  const cases = [['fury', 'arcane', 128], ['fimbul', 'order', 729]] as const
  const report: object[] = []
  for (const [own, foe, seed] of cases) {
    const deck = STARTER_DECKS.find(d => d.faction === own)!
    const rival = STARTER_DECKS.find(d => d.faction === foe)!
    let state = createMatch(deck, rival, seed)
    let turns = 0
    let maxBoard = 0
    let emptyStarts = 0
    for (; turns < 120 && !state.winner; turns += 1) {
      if (!state.players[state.activePlayer].hand.length) emptyStarts += 1
      state = runAiTurn(state, state.activePlayer)
      maxBoard = Math.max(maxBoard, state.board.length)
    }
    report.push({ matchup: `${own}-${foe}`, seed, turns, winner: state.winner ?? 'sin terminar',
      nexus: [state.players.player.nexusHealth, state.players.ai.nexusHealth], maxBoard, emptyStarts,
      refills: [state.players.player.handRefillsUsed ?? 0, state.players.ai.handRefillsUsed ?? 0] })
    expect(turns).toBeGreaterThan(0)
  }
  writeFileSync(`tools/ritmo-${process.env.RHYTHM_LABEL ?? "despues"}.json`, JSON.stringify(report, null, 2))
}, 120000)
