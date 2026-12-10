import { expect, test } from '@playwright/test'
import { STARTER_DECKS, createMatch, CARD_BY_ID, type BoardPiece } from '../src/game'
import { cameraSnapshot, fiberModuleUrl } from './helpers/cameraSnapshot'
import type { RootState } from '@react-three/fiber'
import type { Mesh, MeshStandardMaterial } from 'three'

test('mide selección y presentación sin reescribir la partida', async ({ page }) => {
  test.skip(!process.env.RUN_FLUIDITY, 'Medición dirigida de rendimiento')
  const match = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 42)
  await page.addInitScript((match) => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-match', JSON.stringify({ state: { match, history: [], matchLog: [], healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0 }, version: 2 }))
  }, match)
  await page.goto('/battle')
  await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 30000 })
  const result = await page.evaluate(async () => {
    // La importación usa el mismo módulo que la aplicación servida por Vite.
    const modulePath = '/src/store/match.ts'
    const { useMatchStore } = await import(/* @vite-ignore */ modulePath)
    const original = Storage.prototype.setItem
    let writes = 0
    Storage.prototype.setItem = function (key, value) {
      if (key === 'cronicas-nexo-match') writes++
      return original.call(this, key, value)
    }
    const start = performance.now()
    try {
      for (let index = 0; index < 200; index++) {
        useMatchStore.getState().selectPiece(index % 2 ? undefined : 'sonda')
        useMatchStore.getState().setAiThinking(index % 2 === 0)
        useMatchStore.getState().finishEvent()
      }
      return { writes, milliseconds: performance.now() - start }
    } finally { Storage.prototype.setItem = original }
  })
  console.log('FLUIDEZ', JSON.stringify(result))
  if (process.env.VERIFY_FLUIDITY) expect(result.writes).toBeLessThanOrEqual(1)
})

for (const [width, height] of [[1920, 1080], [1366, 768]] as const) {
  test(`mesa llena y combate a ${width}`, async ({ page }, testInfo) => {
    test.skip(!process.env.RUN_FLUIDITY, 'Medición dirigida de rendimiento')
    test.setTimeout(120000)
    await page.setViewportSize({ width, height })
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 42)
    const cardId = 'sabueso-brasa'
    const board: BoardPiece[] = Array.from({ length: 32 }, (_, index) => ({
      instanceId: `perf-${index}`, cardId, owner: index < 16 ? 'player' : 'ai',
      position: { x: index % 8, y: Math.floor(index / 8) + 2 },
      currentHealth: CARD_BY_ID[cardId]!.health!, attackModifier: 0,
      movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [],
    }))
    await page.addInitScript(({ match, scenario }) => {
      localStorage.setItem('cronicas-nexo-howto-visto', '1')
      localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { muted: true, graphicsQuality: 'medium', reducedMotion: false, scenario }, version: 7 }))
      localStorage.setItem('cronicas-nexo-match', JSON.stringify({ state: { match, history: [], matchLog: [], healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0 }, version: 2 }))
    }, { scenario: process.env.PERF_SCENARIO ?? 'sanctuary', match: { ...base, board, terrain: [], turn: 5, players: { ...base.players, player: { ...base.players.player, mulliganTaken: true, hand: [{ instanceId: 'perf-spell', cardId: 'lluvia-ceniza' }], resources: Array.from({ length: 10 }, (_, i) => ({ instanceId: `perf-mana-${i}`, cardId: 'fuente-furia', faction: 'fury' as const, exhausted: false })) } } } })
    const fiber = fiberModuleUrl(page)
    await page.goto('/battle')
    const url = await fiber
    await page.getByRole('button', { name: /Saltar guía/i }).click({ timeout: 2000 }).catch(() => {})
    const textures = () => page.evaluate(async (url) => {
      const { _roots } = await import(url) as { _roots: Map<HTMLCanvasElement, { store: { getState: () => RootState } }> }
      const canvas = document.querySelector<HTMLCanvasElement>('canvas')
      const entry = canvas ? _roots.get(canvas) : undefined
      if (!entry) return { maps: 0, faces: 0 }
      const root = entry.store.getState()
      const maps = new Map<string, number>()
      let faces = 0
      root.scene.traverse(object => {
        const map = (object as Mesh<Mesh['geometry'], MeshStandardMaterial>).material?.map
        if (map?.image instanceof HTMLCanvasElement && map.image.width === 512 && map.image.height === 768) { maps.set(map.uuid, map.version); faces++ }
      })
      return { maps: maps.size, faces }
    }, url)
    await expect.poll(textures, { timeout: 45000 }).toEqual({ maps: 1, faces: 32 })
    const setHealth = async (health: number) => page.evaluate(async (health) => {
      const path = '/src/store/match.ts'
      const { useMatchStore } = await import(/* @vite-ignore */ path)
      const match = useMatchStore.getState().match
      useMatchStore.setState({ match: { ...match, board: match.board.map((piece: BoardPiece) => piece.instanceId === 'perf-1' ? { ...piece, currentHealth: health } : piece) } })
    }, health)
    await setHealth(CARD_BY_ID[cardId]!.health! + 1)
    // La Vida actual vive en el marcador de tablero; un golpe no sube otra
    // textura de carta a WebGL ni separa las copias del mismo diseño.
    await expect.poll(textures, { timeout: 15000 }).toEqual({ maps: 1, faces: 32 })
    await setHealth(CARD_BY_ID[cardId]!.health!)
    await expect.poll(textures, { timeout: 15000 }).toEqual({ maps: 1, faces: 32 })
    await page.waitForTimeout(15000)
    const profiler = await page.context().newCDPSession(page)
    await profiler.send('Profiler.enable')
    await profiler.send('Profiler.start')
    const frames = await page.evaluate(() => new Promise<{ p95: number; max: number; over50ms: number; count: number }>(resolve => {
      const samples: number[] = []
      const start = performance.now()
      let previous = start
      const sample = (now: number) => {
        samples.push(now - previous)
        previous = now
        if (now - start < 5000) { requestAnimationFrame(sample); return }
        samples.sort((a, b) => a - b)
        resolve({ p95: samples[Math.floor(samples.length * .95)]!, max: samples.at(-1)!, over50ms: samples.filter(ms => ms > 50).length, count: samples.length })
      }
      requestAnimationFrame(sample)
    }))
    const { profile } = await profiler.send('Profiler.stop')
    const samples = new Map<number, number>()
    for (const id of profile.samples ?? []) samples.set(id, (samples.get(id) ?? 0) + 1)
    console.log('CPU', JSON.stringify(profile.nodes.map(node => ({ name: node.callFrame.functionName, url: node.callFrame.url.split('?')[0], samples: samples.get(node.id) ?? 0 })).sort((a, b) => b.samples - a.samples).slice(0, 12)))
    const snapshot = await cameraSnapshot(page, url)
    console.log('LIENZO', await page.locator('canvas').first().evaluate(element => {
      const canvas = element as HTMLCanvasElement
      return { width: canvas.width, height: canvas.height, css: canvas.getBoundingClientRect().width, dpr: window.devicePixelRatio }
    }))
    await testInfo.attach('rendimiento', { body: JSON.stringify({ width, frames, rendering: snapshot.rendering }, null, 2), contentType: 'application/json' })
    console.log('MESA_LLENA', JSON.stringify({ width, frames, rendering: snapshot.rendering }))
    if (process.env.DIAG_OBJETOS) {
      const counts = await page.evaluate(async (url) => {
        const { _roots } = await import(url) as { _roots: Map<HTMLCanvasElement, { store: { getState: () => RootState } }> }
        const scene = _roots.get(document.querySelector<HTMLCanvasElement>('canvas')!)!.store.getState().scene
        const groups: Record<string, number> = {}
        scene.traverseVisible(object => {
          const mesh = object as Mesh
          if (!mesh.isMesh) return
          const geometry = mesh.geometry?.type ?? 'sin geometría'
          const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
          const type = materials.map(material => material?.type ?? 'sin material').join(',')
          const key = `${geometry} / ${type}`
          groups[key] = (groups[key] ?? 0) + 1
        })
        return Object.entries(groups).sort((a, b) => b[1] - a[1]).slice(0, 12)
      }, url)
      console.log('OBJETOS_ESCENA', JSON.stringify({ width, counts }))
    }
    await page.screenshot({ path: `tools/captures/fluidez/mesa-${width}.png` })
    if (process.env.DIAG_SOMBRAS_ESPACIADAS) {
      const comparison = await page.evaluate(async (url) => {
        const { _roots } = await import(url) as { _roots: Map<HTMLCanvasElement, { store: { getState: () => RootState } }> }
        const gl = _roots.get(document.querySelector<HTMLCanvasElement>('canvas')!)!.store.getState().gl
        const previousSetting = gl.shadowMap.autoUpdate
        gl.shadowMap.autoUpdate = false
        let frames = 0
        const samples: number[] = []
        const start = performance.now()
        let previous = start
        await new Promise<void>(resolve => {
          const tick = (now: number) => {
            if (++frames % 3 === 0) gl.shadowMap.needsUpdate = true
            samples.push(now - previous)
            previous = now
            if (now - start < 5000) requestAnimationFrame(tick); else resolve()
          }
          requestAnimationFrame(tick)
        })
        gl.shadowMap.autoUpdate = previousSetting
        samples.sort((a, b) => a - b)
        return { count: samples.length, p95: samples[Math.floor(samples.length * .95)], max: samples.at(-1) }
      }, url)
      console.log('SOMBRAS_ESPACIADAS', JSON.stringify({ width, ...comparison }))
    }
    if (process.env.DIAG_SOMBRAS) {
      const comparison = await page.evaluate(async (url) => {
        const { _roots } = await import(url) as { _roots: Map<HTMLCanvasElement, { store: { getState: () => RootState } }> }
        const gl = _roots.get(document.querySelector<HTMLCanvasElement>('canvas')!)!.store.getState().gl
        const previousSetting = gl.shadowMap.enabled
        gl.shadowMap.enabled = false
        // Cambiar sombras crea variantes de materiales: medir después de
        // esa preparación para distinguir el coste sostenido del parón inicial.
        await new Promise(resolve => setTimeout(resolve, 15000))
        const samples: number[] = []
        const start = performance.now()
        let previous = start
        await new Promise<void>(resolve => {
          const tick = (now: number) => {
            samples.push(now - previous)
            previous = now
            if (now - start < 5000) requestAnimationFrame(tick); else resolve()
          }
          requestAnimationFrame(tick)
        })
        gl.shadowMap.enabled = previousSetting
        samples.sort((a, b) => a - b)
        return { count: samples.length, p95: samples[Math.floor(samples.length * .95)], max: samples.at(-1) }
      }, url)
      console.log('SIN_SOMBRAS', JSON.stringify({ width, ...comparison }))
    }
    if (process.env.DIAG_NO_EVENT_LIGHTS) await page.evaluate(async (url) => {
      const { _roots } = await import(url) as { _roots: Map<HTMLCanvasElement, { store: { getState: () => RootState } }> }
      const scene = _roots.get(document.querySelector<HTMLCanvasElement>('canvas')!)!.store.getState().scene
      let proto = Object.getPrototypeOf(scene)
      while (proto && !Object.prototype.hasOwnProperty.call(proto, 'add')) proto = Object.getPrototypeOf(proto)
      const add = proto.add as (...objects: Array<{ isPointLight?: boolean; visible: boolean }>) => unknown
      proto.add = function (...objects: Array<{ isPointLight?: boolean; visible: boolean }>) {
        for (const object of objects) if (object.isPointLight) object.visible = false
        return add.apply(this, objects)
      }
    }, url)
    const programsBefore = await page.evaluate(async (url) => {
      const { _roots } = await import(url) as { _roots: Map<HTMLCanvasElement, { store: { getState: () => RootState } }> }
      return _roots.get(document.querySelector<HTMLCanvasElement>('canvas')!)!.store.getState().gl.info.programs?.length ?? 0
    }, url)
    const programKeysBefore = process.env.DIAG_PROGRAMS ? await page.evaluate(async (url) => {
      const { _roots } = await import(url) as { _roots: Map<HTMLCanvasElement, { store: { getState: () => RootState } }> }
      return (_roots.get(document.querySelector<HTMLCanvasElement>('canvas')!)!.store.getState().gl.info.programs ?? [])
        .map(program => program.id)
    }, url) : []
    if (process.env.DIAG_PROGRAMS) page.on('console', message => {
      if (message.text().startsWith('ORIGEN_PROGRAMA_GRAFICO')) console.log(message.text())
    })
    if (process.env.DIAG_PROGRAMS) await page.evaluate(async (url) => {
      const { _roots } = await import(url) as { _roots: Map<HTMLCanvasElement, { store: { getState: () => RootState } }> }
      const gl = _roots.get(document.querySelector<HTMLCanvasElement>('canvas')!)!.store.getState().gl
      const render = gl.render
      const known = new Set((gl.info.programs ?? []).map(program => program.id))
      const reported = new Set<number>()
      // Relaciona el programa nuevo con el material que lo conserva: contar
      // programas alrededor de un dibujo puede confundir compilaciones anidadas.
      gl.render = function (scene, camera) {
        render.call(this, scene, camera)
        scene.traverse(object => {
          const material = (object as Mesh).material
          for (const entry of Array.isArray(material) ? material : material ? [material] : []) {
            const properties = gl.properties.get(entry) as { programs?: Map<string, { id: number }> }
            for (const [key, program] of properties.programs ?? []) {
              if (known.has(program.id) || reported.has(program.id)) continue
              reported.add(program.id)
              console.log('ORIGEN_PROGRAMA_GRAFICO', JSON.stringify({
                id: program.id, key, material: entry.type, side: entry.side,
                transparent: entry.transparent, blending: entry.blending,
                geometry: (object as Mesh).geometry?.type,
                position: object.position.toArray(), parent: object.parent?.name,
                map: (entry as MeshStandardMaterial).map?.uuid,
              }))
            }
          }
        })
      }
    }, url)
    if (process.env.DIAG_COMBAT_CPU) await profiler.send('Profiler.start')
    const combat = await page.evaluate(async () => {
      const path = '/src/store/match.ts'
      const { useMatchStore } = await import(/* @vite-ignore */ path)
      const ok = useMatchStore.getState().dispatch({ type: 'attack-piece', playerId: 'player', attackerId: 'perf-8', defenderId: 'perf-16' })
      const samples: number[] = []
      const start = performance.now()
      let previous = start
      await new Promise<void>(resolve => {
        const tick = (now: number) => {
          samples.push(now - previous)
          previous = now
          if (now - start < 8000) requestAnimationFrame(tick); else resolve()
        }
        requestAnimationFrame(tick)
      })
      samples.sort((a, b) => a - b)
      return { ok, p95: samples[Math.floor(samples.length * .95)], max: samples.at(-1), over50ms: samples.filter(value => value > 50).length, count: samples.length }
    })
    if (process.env.DIAG_COMBAT_CPU) {
      const { profile: combatProfile } = await profiler.send('Profiler.stop')
      const combatSamples = new Map<number, number>()
      for (const id of combatProfile.samples ?? []) combatSamples.set(id, (combatSamples.get(id) ?? 0) + 1)
      console.log('CPU_COMBATE', JSON.stringify(combatProfile.nodes.map(node => ({
        name: node.callFrame.functionName, url: node.callFrame.url.split('?')[0],
        samples: combatSamples.get(node.id) ?? 0,
      })).sort((a, b) => b.samples - a.samples).slice(0, 20)))
    }
    expect(combat.ok).toBe(true)
    console.log('COMBATE', JSON.stringify({ width, ...combat }))
    const programsAfter = await page.evaluate(async (url) => {
      const { _roots } = await import(url) as { _roots: Map<HTMLCanvasElement, { store: { getState: () => RootState } }> }
      return _roots.get(document.querySelector<HTMLCanvasElement>('canvas')!)!.store.getState().gl.info.programs?.length ?? 0
    }, url)
    console.log('PROGRAMAS_GRAFICOS', JSON.stringify({ width, antes: programsBefore, despues: programsAfter }))
    if (process.env.DIAG_PROGRAMS) console.log('PROGRAMAS_NUEVOS', JSON.stringify(await page.evaluate(async ({ url, before }) => {
      const { _roots } = await import(url) as { _roots: Map<HTMLCanvasElement, { store: { getState: () => RootState } }> }
      return (_roots.get(document.querySelector<HTMLCanvasElement>('canvas')!)!.store.getState().gl.info.programs ?? [])
        .filter(program => !before.includes(program.id))
        .map(program => ({ id: program.id, name: program.name, key: program.cacheKey }))
    }, { url, before: programKeysBefore })))
    const aiTiming = await page.evaluate(async () => {
      const gamePath = '/src/game/index.ts'
      const storePath = '/src/store/match.ts'
      const { chooseNextAiAction } = await import(/* @vite-ignore */ gamePath)
      const { useMatchStore } = await import(/* @vite-ignore */ storePath)
      const match = useMatchStore.getState().match
      const samples: number[] = []
      for (let i = 0; i < 10; i++) {
        const start = performance.now()
        chooseNextAiAction({ ...match, activePlayer: 'ai' }, new Set(), 'normal')
        samples.push(performance.now() - start)
      }
      samples.sort((a, b) => a - b)
      const hard: number[] = []
      for (let i = 0; i < 5; i++) {
        const start = performance.now()
        chooseNextAiAction({ ...match, activePlayer: 'ai' }, new Set(), 'hard')
        hard.push(performance.now() - start)
      }
      hard.sort((a, b) => a - b)
      return { median: samples[5], max: samples.at(-1), samples, hardMedian: hard[2], hardMax: hard.at(-1) }
    })
    console.log('IA_MESA_LLENA', JSON.stringify({ width, ...aiTiming }))
    const programIds = () => page.evaluate(async (url) => {
      const { _roots } = await import(url) as { _roots: Map<HTMLCanvasElement, { store: { getState: () => RootState } }> }
      return (_roots.get(document.querySelector<HTMLCanvasElement>('canvas')!)!.store.getState().gl.info.programs ?? []).map(program => program.id)
    }, url)
    const programsBeforeSpell = await programIds()
    if (process.env.DIAG_SPELL_CPU) await profiler.send('Profiler.start')
    const spell = await page.evaluate(async () => {
      const path = '/src/store/match.ts'
      const { useMatchStore } = await import(/* @vite-ignore */ path)
      const ok = useMatchStore.getState().dispatch({ type: 'play-card', playerId: 'player', cardInstanceId: 'perf-spell', target: { kind: 'piece', pieceId: 'perf-17' } })
      const samples: number[] = []
      const start = performance.now()
      let previous = start
      await new Promise<void>(resolve => {
        const tick = (now: number) => {
          samples.push(now - previous)
          previous = now
          if (now - start < 8000) requestAnimationFrame(tick); else resolve()
        }
        requestAnimationFrame(tick)
      })
      samples.sort((a, b) => a - b)
      return { ok, p95: samples[Math.floor(samples.length * .95)], max: samples.at(-1), count: samples.length }
    })
    expect(spell.ok).toBe(true)
    console.log('HECHIZO', JSON.stringify({ width, ...spell }))
    if (process.env.DIAG_SPELL_CPU) {
      // Mayor tramo seguido sin volver al bucle: muestra qué funciones llenan
      // el fotograma más largo del hechizo, no solo el total.
      const { profile: spellProfile } = await profiler.send('Profiler.stop')
      const nodes = new Map(spellProfile.nodes.map(node => [node.id, node]))
      const parents = new Map<number, number>()
      for (const node of spellProfile.nodes) for (const child of node.children ?? []) parents.set(child, node.id)
      const deltas = spellProfile.timeDeltas ?? []
      let worst = { start: 0, end: 0, ms: 0 }
      let run = { start: 0, ms: 0 }
      ;(spellProfile.samples ?? []).forEach((id, index) => {
        const idle = nodes.get(id)?.callFrame.functionName === '(idle)'
        if (idle) { run = { start: index + 1, ms: 0 }; return }
        run.ms += (deltas[index] ?? 0) / 1000
        if (run.ms > worst.ms) worst = { start: run.start, end: index, ms: run.ms }
      })
      const inclusive = new Map<string, number>()
      for (let index = worst.start; index <= worst.end; index++) {
        const seen = new Set<string>()
        let id: number | undefined = spellProfile.samples![index]
        while (id !== undefined) {
          const frame = nodes.get(id)!.callFrame
          const key = `${frame.functionName || '(anon)'} ${frame.url.split('/').slice(-1)[0]?.split('?')[0]}:${frame.lineNumber}`
          if (!seen.has(key)) { seen.add(key); inclusive.set(key, (inclusive.get(key) ?? 0) + 1) }
          id = parents.get(id)
        }
      }
      console.log('CPU_HECHIZO_PEOR', JSON.stringify({ ms: Math.round(worst.ms), top: [...inclusive].sort((a, b) => b[1] - a[1]).slice(0, 40) }))
    }
    if (process.env.DIAG_PROGRAMS) console.log('PROGRAMAS_HECHIZO', JSON.stringify(await page.evaluate(async ({ url, before }) => {
      const { _roots } = await import(url) as { _roots: Map<HTMLCanvasElement, { store: { getState: () => RootState } }> }
      return (_roots.get(document.querySelector<HTMLCanvasElement>('canvas')!)!.store.getState().gl.info.programs ?? [])
        .filter(program => !before.includes(program.id))
        .map(program => ({ id: program.id, name: program.name, key: program.cacheKey.slice(0, 160) }))
    }, { url, before: programsBeforeSpell })))
    const lifecycle = await page.evaluate(async (url) => {
      const { _roots } = await import(url) as { _roots: Map<HTMLCanvasElement, { store: { getState: () => RootState } }> }
      const scene = _roots.get(document.querySelector<HTMLCanvasElement>('canvas')!)!.store.getState().scene
      const bodies = () => {
        const found: Mesh[] = []
        scene.traverse(object => {
          // La cara impresa es lo que comparte geometría desde que la ficha no lleva marco 3D.
          const mesh = object as Mesh
          if (mesh.isMesh && mesh.userData.cardFace) found.push(mesh)
        })
        return found
      }
      const before = bodies()
      const geometry = before[0]!.geometry
      let disposed = false
      const onDispose = () => { disposed = true }
      geometry.addEventListener('dispose', onDispose)
      const path = '/src/store/match.ts'
      const { useMatchStore } = await import(/* @vite-ignore */ path)
      const match = useMatchStore.getState().match
      useMatchStore.setState({ match: { ...match, board: match.board.filter((piece: BoardPiece) => piece.instanceId !== 'perf-0') } })
      await new Promise(resolve => setTimeout(resolve, 800))
      const after = bodies()
      geometry.removeEventListener('dispose', onDispose)
      return { countBefore: before.length, countAfter: after.length, shared: after.every(mesh => mesh.geometry === geometry), disposed }
    }, url)
    expect(lifecycle.countAfter).toBeLessThan(lifecycle.countBefore)
    expect(lifecycle.countAfter).toBeGreaterThan(0)
    expect(lifecycle.shared).toBe(true)
    expect(lifecycle.disposed).toBe(false)
    console.log('GEOMETRIA_COMPARTIDA', JSON.stringify({ width, ...lifecycle }))
  })
}


