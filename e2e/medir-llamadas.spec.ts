import { test } from '@playwright/test'
// Medición de llamadas de dibujo y triángulos por escenario (mejoras 86 y 88).
// Solo con RUN_DRAWCALLS=1: es un informe, no una prueba que falle.
import type { RootState } from '@react-three/fiber'
import { STARTER_DECKS, createMatch, type MatchState } from '../src/game'
import { boardLayoutForScenario } from '../src/battle/scenarioForFaction'
import { fiberModuleUrl } from './helpers/cameraSnapshot'
import { TERRAIN_STYLE } from '../src/battle/terrain/obstacleScans'
for (const scenario of Object.keys(TERRAIN_STYLE)) test(`llamadas de dibujo en ${scenario}`, async ({ page }) => {
  test.skip(!process.env.RUN_DRAWCALLS, 'Medición dirigida')
  test.setTimeout(90_000)
  await page.setViewportSize({ width: 1366, height: 768 })
  const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 42, { boardLayout: boardLayoutForScenario(scenario as never) })
  const match: MatchState = { ...base, phase: 'main', turn: 4, activePlayer: 'player', animations: [], players: { player: { ...base.players.player, mulliganTaken: true }, ai: { ...base.players.ai, mulliganTaken: true } } }
  await page.addInitScript(({ m, s }) => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { scenario: s, muted: true, graphicsQuality: 'medium' }, version: 7 }))
    localStorage.setItem('cronicas-nexo-match', JSON.stringify({ state: { match: m, history: [], matchLog: [], healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0 }, version: 2 }))
  }, { m: match, s: scenario })
  const fiber = fiberModuleUrl(page)
  await page.goto('/battle')
  await page.getByTestId('battle-board').waitFor()
  const url = await fiber
  await page.waitForTimeout(13000)
  const info = await page.evaluate(async (url) => {
    const { _roots } = await import(/* @vite-ignore */ url) as { _roots: ReadonlyMap<HTMLCanvasElement, { store: { getState: () => RootState } }> }
    const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="battle-board"] canvas')!
    const { gl, scene } = _roots.get(canvas)!.store.getState()
    let scanTris = 0; let scans = 0
    scene.traverse((o) => {
      const mesh = o as unknown as { isMesh?: boolean; geometry?: { index?: { count: number }; attributes: { position: { count: number } } } }
      if (!mesh.isMesh || !mesh.geometry) return
      let p = o.parent; let inScan = false
      while (p) { if (p.name.startsWith('obstaculo') || p.name.includes('scan')) { inScan = true; break } p = p.parent }
      if (inScan) { scans += 1; scanTris += (mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count) / 3 }
    })
    const groups: Record<string, number> = {}
    scene.traverse((o) => {
      const r = o as unknown as { isMesh?: boolean; isPoints?: boolean; isSprite?: boolean; isInstancedMesh?: boolean; visible: boolean }
      if (!(r.isMesh || r.isPoints || r.isSprite)) return
      let visible = true; let q: typeof o | null = o; while (q) { if (!q.visible) { visible = false; break } q = q.parent }
      if (!visible) return
      const chain: string[] = []; let p = o.parent
      while (p && chain.length < 6) { if (p.name) chain.push(p.name); p = p.parent }
      const key = chain.includes('scenario-stage') ? 'decorado' : chain.includes('board-cells') ? 'casillas' : 'resto'
      groups[key] = (groups[key] ?? 0) + 1
    })
    const top = Object.entries(groups).sort((a, b) => b[1] - a[1]).slice(0, 14)
    return { calls: gl.info.render.calls, triangles: gl.info.render.triangles, scanMeshes: scans, scanTris, top }
  }, url)
  console.log('LLAMADAS', scenario, JSON.stringify(info))
})
