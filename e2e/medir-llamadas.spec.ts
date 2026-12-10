import { test } from '@playwright/test'
// Medición de llamadas de dibujo y triángulos por escenario (mejoras 86 y 88).
// También sombras (89) y memoria de texturas por imagen única (87 y 92).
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
    const casters: Record<string, [number, number]> = {}
    scene.traverse((o) => {
      const m = o as unknown as { isMesh?: boolean; castShadow?: boolean; visible: boolean; geometry?: { index?: { count: number }; attributes: { position: { count: number } } } }
      if (!m.isMesh || !m.castShadow || !m.geometry) return
      let visible = true; let q: typeof o | null = o; while (q) { if (!q.visible) { visible = false; break } q = q.parent }
      if (!visible) return
      const chain: string[] = []; let p = o.parent
      while (p) { if (p.name) chain.push(p.name); p = p.parent }
      const key = chain.includes('scenario-stage') ? 'decorado' : chain.includes('board-cells') ? (chain.some((n) => n.startsWith('obstaculo') || n.includes('scan')) ? 'obstaculos' : 'casillas') : 'resto'
      const tris = (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3
      const cur = casters[key] ?? [0, 0]; casters[key] = [cur[0] + 1, cur[1] + Math.round(tris)]
    })
    const top = Object.entries(groups).sort((a, b) => b[1] - a[1]).slice(0, 14)
    const texs = new Map<string, { w: number; h: number; card: boolean }>()
    scene.traverse((o) => {
      const m = o as unknown as { material?: unknown }
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []
      for (const mat of mats as Record<string, unknown>[]) for (const v of Object.values(mat)) {
        const t = v as { isTexture?: boolean; uuid: string; image?: { width?: number; height?: number; src?: string } }
        if (t && typeof t === 'object' && t.isTexture && t.image) texs.set(t.uuid, { w: t.image.width ?? 0, h: t.image.height ?? 0, card: false, src: (t.image.src ?? (t.image as { constructor: { name: string } }).constructor.name).slice(-50), up: (gl.properties.get(t) as { __webglTexture?: unknown }).__webglTexture !== undefined } as never)
      }
    })
    let mb = 0; let cardMb = 0; let cards = 0
    for (const t of texs.values()) { const b = t.w * t.h * 4 * 1.33 / 1048576; mb += b; if (t.card) { cardMb += b; cards += 1 } }
    const uniq = new Map<string, { w: number; h: number; src: string }>()
    scene.traverse((o) => {
      const m = o as unknown as { material?: unknown }
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []
      for (const mat of mats as Record<string, unknown>[]) for (const v of Object.values(mat)) {
        const t = v as { isTexture?: boolean; source?: { uuid: string }; image?: { width?: number; height?: number; src?: string } }
        if (t && typeof t === 'object' && t.isTexture && t.image && t.source) uniq.set(t.source.uuid, { w: t.image.width ?? 0, h: t.image.height ?? 0, src: (t.image.src ?? (t.image as { constructor: { name: string } }).constructor.name).replace(/^.*\/assets\//, '') })
      }
    })
    const uniqMb = [...uniq.values()].reduce((sum, t) => sum + t.w * t.h * 4 * 1.33 / 1048576, 0)
    const kinds: Record<string, number> = {}
    for (const t of uniq.values()) { const k = t.src.split('/')[0]!; kinds[k] = Math.round((kinds[k] ?? 0) + t.w * t.h * 4 * 1.33 / 1048576) }
    const big = [...texs.values()].sort((a, b) => b.w * b.h - a.w * a.h).slice(0, 14).map((t) => `${t.w}x${t.h} ${(t as never as { up: boolean }).up ? 'GPU' : '-'} ${(t as never as { src: string }).src}`)
    return { uniq: { sources: uniq.size, mb: Math.round(uniqMb), kinds }, big, tex: { count: texs.size, glTextures: gl.info.memory.textures, mb: Math.round(mb), cards, cardMb: Math.round(cardMb) }, casters, calls: gl.info.render.calls, triangles: gl.info.render.triangles, scanMeshes: scans, scanTris, top }
  }, url)
  console.log('LLAMADAS', scenario, JSON.stringify(info))
})
