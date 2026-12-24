import { expect, test } from '@playwright/test'
import { STARTER_DECKS, createMatch } from '../src/game'

const opening = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[3]!, 903)
const other = opening.activePlayer === 'player' ? 'ai' : 'player'
const moves = [{ type: 'end-turn', playerId: opening.activePlayer }, { type: 'end-turn', playerId: other }]

test('Aprender repite la última partida y abre un registro guardado', async ({ page }) => {
  await page.addInitScript((tape) => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-cinta', JSON.stringify({ state: tape, version: 3 }))
  }, { opening, moves })
  await page.goto('/aprender?partida=ultima')
  const panel = page.getByTestId('repeticion')
  await expect(panel.getByRole('region', { name: 'Repetición de la partida' })).toBeVisible({ timeout: 25000 })

  await panel.locator('input[type=file]').setInputFiles({ name: 'nada.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
  await expect(panel.getByRole('alert')).toContainText('no lleva ninguna partida grabada')
  await panel.locator('input[type=file]').setInputFiles({ name: 'registro.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ setup: {}, tape: { opening, moves } })) })
  await expect(panel.getByRole('alert')).toHaveCount(0)
})
