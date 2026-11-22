import { expect, test } from '@playwright/test'
import { CARD_BY_ID, STARTER_DECKS, createMatch, type BoardPiece, type FactionId } from '../src/game'

test('mide decisiones de IA en varias facciones con tablero cargado', async ({ page }) => {
  test.skip(!process.env.RUN_FLUIDITY, 'Medición dirigida de rendimiento')
  await page.goto('/')
  const board: BoardPiece[] = Array.from({ length: 32 }, (_, index) => ({
    instanceId: `ia-${index}`, cardId: 'sabueso-brasa', owner: index < 16 ? 'player' : 'ai',
    position: { x: index % 8, y: Math.floor(index / 8) + 2 },
    currentHealth: CARD_BY_ID['sabueso-brasa']!.health!, attackModifier: 0,
    movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [],
  }))
  for (const faction of ['tercios', 'marea', 'duna', 'goblins', 'fury'] as FactionId[]) {
    const deck = STARTER_DECKS.find(item => item.faction === faction)!
    const base = createMatch(STARTER_DECKS.find(item => item.faction === 'fury')!, deck, 64)
    const match = { ...base, activePlayer: 'ai' as const, turn: 5, phase: 'main' as const, board, terrain: [], animations: [],
      players: { ...base.players, ai: { ...base.players.ai, mulliganTaken: true, commanderPowerUsed: true, resourcePlayedThisTurn: true,
        resources: Array.from({ length: 5 }, (_, index) => ({ instanceId: `resource-${index}`, cardId: deck.cards.find(entry => CARD_BY_ID[entry.cardId]?.type === 'mana')?.cardId ?? 'fuente-furia', faction, exhausted: false })) } } }
    const result = await page.evaluate(async ({ match }) => {
      const path = '/src/game/ai.ts'
      const { chooseNextAiAction } = await import(/* @vite-ignore */ path)
      const samples: number[] = []
      let action = ''
      for (let i = 0; i < 12; i++) {
        const start = performance.now()
        action = chooseNextAiAction(match, new Set(), 'hard', 'ai').type
        samples.push(performance.now() - start)
      }
      samples.sort((a, b) => a - b)
      return { action, median: samples[6], max: samples.at(-1) }
    }, { match })
    console.log('IA_FACCION', JSON.stringify({ faction, ...result }))
    expect(result.action).toBeTruthy()
  }
})
