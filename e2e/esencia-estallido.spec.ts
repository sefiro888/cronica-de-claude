import { expect, test } from '@playwright/test'
import type { useMatchStore as MatchStoreHook } from '../src/store/match'
import type { RootState } from '@react-three/fiber'
import type { InstancedMesh } from 'three'
import { fiberModuleUrl } from './helpers/cameraSnapshot'
import { matchStoreUrl } from './helpers/matchStoreUrl'

/**
 * Al gastar Esencia, cada cristal estalla en esquirlas con el estilo de su
 * facción y deja una onda en el suelo (petición del propietario, 11 dic.).
 * Lección «El choque»: se juega una unidad de 3 y estallan tres cristales.
 */
test('los cristales de Esencia estallan al gastarse', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 })
  await page.addInitScript(() => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { muted: true, graphicsQuality: 'medium' }, version: 7 }))
  })
  const module = matchStoreUrl(page)
  const fiber = fiberModuleUrl(page)
  await page.goto('/battle?leccion=el-choque')
  await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25000 })
  const url = await module
  const fiberUrl = await fiber

  const burst = () => page.evaluate(async (fiberUrl) => {
    const w = window as unknown as { __e2eRoots?: ReadonlyMap<HTMLCanvasElement, { store: { getState: () => RootState } }> }
    if (!w.__e2eRoots) {
      const { _roots } = await import(/* @vite-ignore */ fiberUrl) as { _roots: ReadonlyMap<HTMLCanvasElement, { store: { getState: () => RootState } }> }
      w.__e2eRoots = _roots
    }
    const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="battle-board"] canvas')!
    const scene = w.__e2eRoots.get(canvas)?.store.getState().scene
    const shards = scene?.getObjectByName('esquirlas-esencia-player') as InstancedMesh | undefined
    const rings = scene?.getObjectByName('ondas-esencia-player') as InstancedMesh | undefined
    return { shards: shards?.count ?? -1, rings: rings?.count ?? -1 }
  }, fiberUrl)

  await expect.poll(burst, { timeout: 25000 }).toEqual({ shards: 0, rings: 0 })
  await page.waitForTimeout(1500)
  const played = await page.evaluate(async (module) => {
    const { useMatchStore } = await import(/* @vite-ignore */ module) as { useMatchStore: typeof MatchStoreHook }
    const state = useMatchStore.getState()
    const card = state.match!.players.player.hand.find((entry) => entry.cardId === 'berserker-ignivoro')!
    for (let x = 0; x < 8; x += 1) {
      if (state.dispatch({ type: 'play-card', playerId: 'player', cardInstanceId: card.instanceId, position: { x, y: 7 } })) return true
    }
    return false
  }, url)
  expect(played).toBe(true)
  let boxes: number[] = []
  await Promise.all([
    expect.poll(async () => (await burst()).shards, { timeout: 3000, intervals: [30] }).toBeGreaterThan(0),
    expect.poll(async () => {
      const list = await page.getByTestId('estallido-esencia').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().width)))
      if (list.length === 3) boxes = list
      return list.length
    }, { timeout: 3000, intervals: [30] }).toBe(3),
  ])
  // Cada estallido ocupa solo la casilla de su gema.
  expect(new Set(boxes).size).toBe(1)
  await page.waitForTimeout(150)
  if (process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/esencia-estallido.png` })
  await expect.poll(burst, { timeout: 5000 }).toEqual({ shards: 0, rings: 0 })
  await expect(page.getByTestId('estallido-esencia')).toHaveCount(0, { timeout: 3000 })
})
