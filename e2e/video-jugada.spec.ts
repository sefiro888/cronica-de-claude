import { expect, test } from '@playwright/test'
import { STARTER_DECKS, createMatch, type MatchState } from '../src/game'

// G39: la jugada se vuelve a rodar en el campo de verdad y sale un vídeo que se puede guardar.
test('de una partida guardada sale el vídeo de su mejor jugada', async ({ page }) => {
  test.setTimeout(120_000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 42)
  const opening: MatchState = {
    ...base, turn: 7, phase: 'main', activePlayer: 'player', terrain: [], animations: [],
    board: [{ instanceId: 'verdugo', cardId: 'dragon-caldera', owner: 'player', position: { x: 3, y: 0 }, currentHealth: 6, attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [] }],
    players: { player: { ...base.players.player, mulliganTaken: true }, ai: { ...base.players.ai, mulliganTaken: true, nexusHealth: 3 } },
  }
  await page.setViewportSize({ width: 975, height: 810 })
  await page.addInitScript((tape) => {
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { muted: true, graphicsQuality: 'low', scenario: 'caldera' }, version: 7 }))
    localStorage.setItem('cronicas-nexo-cinta', JSON.stringify({ state: tape, version: 3 }))
  }, { opening, moves: [{ type: 'attack-nexus', playerId: 'player', attackerId: 'verdugo' }] })
  await page.goto('/aprender?partida=ultima')
  await page.getByRole('button', { name: 'Vídeo de la mejor jugada' }).click()
  const studio = page.getByTestId('estudio')
  await expect(studio.getByText('Grabando', { exact: true })).toBeVisible({ timeout: 40_000 })
  const video = studio.getByTestId('video-jugada')
  await expect(video).toBeVisible({ timeout: 45_000 })
  await expect(studio.getByRole('link', { name: 'Guardar vídeo' })).toHaveAttribute('download', /^cronicas-nexo-dragon-de-la-caldera-turno-7\.(mp4|webm)$/)
  await expect.poll(() => video.evaluate((node: HTMLVideoElement) => node.videoWidth)).toBe(1280)
  await page.keyboard.press('Escape')
  await expect(studio).toHaveCount(0)
  expect(errors).toEqual([])
})
