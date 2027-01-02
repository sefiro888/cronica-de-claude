/**
 * Graba partidas de verdad para la presentación, fotograma a fotograma.
 *   node tools/intro/rodaje.mjs <carpeta de cine> [toma…] [--parte i/n] [--lista otra.mjs] [--puerto 4191] [--cada n]
 * Con --cada 6 guarda uno de cada seis fotogramas y a media resolución: un borrador para encuadrar.
 * Con --entera las tomas de tablero empiezan 800 ms antes, sin portal: la cámara cae desde más lejos.
 * Con --portal graba solo el arranque de las tomas que se ven a través de un portal del templo, en vertical y
 * con gran angular: al llegar la cámara al cristal, lo que se ve coincide con el primer fotograma de la toma.
 * Necesita el juego abierto (npx vite --port 4191). Las tomas están en tomas.mjs; cada una deja sus
 * fotogramas en <carpeta>/tomas/j-<toma>, listos para montaje.mjs.
 *
 * La partida corre con el reloj gobernado: cada fotograma avanza lo que toca y espera a estar dibujado.
 * Así salen treinta por segundo exactos aunque el ordenador tarde medio segundo en cada uno, y la
 * cámara lenta es de verdad: se piden más fotogramas del mismo instante, no se repiten.
 */
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import sharp from 'sharp'

const args = process.argv.slice(2), opt = (name, base) => { const i = args.indexOf('--' + name); return i < 0 ? base : args.splice(i, 2)[1] }
const [parte, partes] = opt('parte', '1/1').split('/').map(Number), lista = opt('lista', new URL('./tomas.mjs', import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), puerto = opt('puerto', '4191'), cada = +opt('cada', 1), marca = (name) => args.includes(name) && !!args.splice(args.indexOf(name), 1), portal = marca('--portal'), entera = marca('--entera')
const [cine, ...quiero] = args, { TOMAS } = await import(pathToFileURL(path.resolve(lista)).href)
const todas = Object.entries(TOMAS).filter(([id]) => !quiero.length || quiero.includes(id)).filter(([, toma]) => !portal || toma.portal).filter((_, i) => i % partes === parte - 1)
/** Cuánto más ancho mira la toma del portal: cuando la cámara acaba de caer solo se ve el 29 % de la altura del cristal. */
const ANGULAR = 3.4, PORTAL = { ancho: 664, alto: 1080 }
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu'] })

/** Sin interfaz: solo el lienzo, a pantalla completa. El juego sacude la mesa animando su recuadro, y mientras dura lo «fijo» pasa a medirse desde él: la imagen saltaba a un lado y asomaba un borde negro. */
const LIMPIO = '[data-impact],[data-shake]{animation:none!important} body *{visibility:hidden!important;transform:none!important;filter:none!important} .plano-entero,.plano-entero canvas{visibility:visible!important} .plano-entero{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;z-index:99999!important;transform:none!important;clip-path:none!important;border-radius:0!important} .plano-entero>div,.plano-entero canvas{width:100vw!important;height:100vh!important;max-height:none!important;inset:0!important}'

for (const [id, toma] of todas) {
  const inicio = Date.now(), fallos = [], { ancho = 1920, alto = 1080, dpr = cada > 1 ? 0.5 : 1920 / (toma.ancho ?? 1920) * (toma.camara ? 1.5 : 1) } = portal ? { ...PORTAL, dpr: 2 } : toma
  const context = await browser.newContext({ viewport: { width: ancho, height: alto }, deviceScaleFactor: dpr, serviceWorkers: 'block' }), page = await context.newPage()
  try {
    page.on('pageerror', (error) => fallos.push(error.message.slice(0, 160)))
    await page.addInitScript((toma) => {
      if (localStorage.getItem('listo')) return
      localStorage.setItem('listo', '1'); localStorage.setItem('cronicas-nexo-howto-visto', '1')
      // La mesa coge la luz de la hora del ordenador: rodada de noche, todo salía azul.
      localStorage.setItem('cronicas-nexo-luz-escenario', JSON.stringify({ state: { mood: toma.luz ?? 'native' }, version: 2 }))
      localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { selectedDeckId: toma.mio, opponentDeckId: toma.rival, scenario: toma.escena ?? 'auto', optionalRules: [], muted: true, graphicsQuality: 'high', presentationPace: toma.ritmo ?? 'normal', confirmEndTurn: false }, version: 7 }))
    }, JSON.parse(JSON.stringify(toma)))
    await page.goto(`http://127.0.0.1:${puerto}/glossary`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await page.waitForTimeout(600)
    // La partida la arma el motor de verdad; solo se le cambia qué hay en la mesa y en las manos.
    await page.evaluate(async (toma) => {
      const { useMatchStore } = await import('/src/store/match.ts'), G = await import('/src/game/index.ts')
      const carta = (id) => { const card = G.BATTLE_CARD_BY_ID[id]; if (!card) throw new Error('no existe la carta ' + id); return card }
      useMatchStore.getState().startMatch(toma.mio, toma.semilla ?? 7, toma.rival, { playerCommanderId: toma.comandante, aiCommanderId: toma.comandanteRival })
      const m = useMatchStore.getState().match, who = toma.lado ?? 'player'; let n = 0
      const ficha = (owner) => ([cardId, x, y, extra]) => ({ instanceId: `toma-${owner}-${cardId}-${n++}`, cardId, owner, position: { x, y }, currentHealth: carta(cardId).health ?? carta(cardId).resistance ?? 3, attackModifier: 0, movementModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 1, statuses: [], ...extra })
      const fuentes = (owner) => { const fuente = m.players[owner].hand.concat(m.players[owner].deck).map((q) => carta(q.cardId)).find((card) => card.type === 'mana'); return Array.from({ length: toma.fuentes ?? 10 }, (_, i) => ({ instanceId: `${owner}-fuente-${i}`, cardId: fuente.id, faction: fuente.faction, exhausted: false })) }
      const bando = (owner, mano) => ({ ...m.players[owner], resources: fuentes(owner), mulliganTaken: true, ...(toma.vida?.[owner] ? { nexusHealth: toma.vida[owner] } : {}), ...(mano ? { hand: mano.map((cardId, i) => ({ instanceId: `mano-${owner}-${cardId}-${i}`, cardId })) } : {}) })
      useMatchStore.setState({ match: { ...m, turn: who === 'ai' ? 10 : 9, activePlayer: who, phase: m.phase === 'mulligan' ? 'main' : m.phase, board: [...(toma.mias ?? []).map(ficha('player')), ...(toma.suyas ?? []).map(ficha('ai'))], tileEffects: [], animations: [], pendingDecisions: [], players: { player: bando('player', toma.mano ?? []), ai: bando('ai', toma.manoRival) } }, pendingAnimations: [], currentEvent: undefined })
      await new Promise((resolve) => setTimeout(resolve, 900))
    }, JSON.parse(JSON.stringify(toma)))
    await page.clock.install({ time: new Date('2027-02-10T20:00:00') }) // sin guirnaldas de fin de año
    await page.goto(`http://127.0.0.1:${puerto}/battle`, { timeout: 60000 }); await page.getByTestId('battle-board').waitFor({ timeout: 60000 }); await page.waitForTimeout(toma.carga ?? 9000)
    await page.evaluate(() => {
      // Las animaciones CSS no obedecen al reloj gobernado: se paran y se llevan a mano al instante que toca.
      const vistas = new Map(); let juego = 0
      window.__tic = (ms) => { juego += ms; for (const a of document.getAnimations()) { if (!vistas.has(a)) { vistas.set(a, juego - ms); try { a.pause() } catch { /* ya había acabado */ } }
        const t = juego - vistas.get(a), fin = a.effect?.getComputedTiming().endTime ?? Infinity
        try { if (t >= fin) a.finish(); else a.currentTime = t } catch { /* animación infinita o retirada */ } } }
    })
    // Con el ordenador cargado, entre preguntar la hora y parar el reloj ya ha pasado: se prueba con más margen.
    for (const margen of [1500, 6000, 20000]) { try { await page.clock.pauseAt(await page.evaluate(() => Date.now()) + margen); break } catch (error) { if (margen === 20000) throw error } }
    await page.evaluate(async () => {
      const code = await (await fetch('/src/battle/ArrivalScene.tsx')).text(), fiber = await import(/from "([^"]*@react-three_fiber[^"]*)"/.exec(code)[1])
      // Hay más de un lienzo a pantalla completa: el de la mesa es el que tiene la escena grande.
      const cosas = ([, root]) => { let n = 0; root.store.getState().scene.traverse(() => { n += 1 }); return n }, [canvas, { store }] = [...fiber._roots].sort((a, b) => cosas(b) - cosas(a))[0]
      /** Dónde cae en la pantalla el centro de una casilla, para llevar allí el ratón. */
      window.__mesa = { canvas, store, celda: ([c, f], alto = 0.16) => { const { camera } = store.getState(), r = canvas.getBoundingClientRect(), q = camera.position.clone().set((c - 3.5) * 0.92, alto, (f - 3.5) * 0.92).project(camera); return { x: r.left + (q.x + 1) / 2 * r.width, y: r.top + (1 - q.y) / 2 * r.height } } }
    })
    if (toma.oculta) await page.addStyleTag({ content: `${toma.oculta}{visibility:hidden!important} ${toma.oculta} *{visibility:hidden!important}` })
    if (toma.camara || toma.limpio) {
      await page.addStyleTag({ content: LIMPIO })
      await page.evaluate(async ({ claves, mano, fondo, angular }) => {
        const { canvas, store } = window.__mesa
        for (let node = canvas.parentElement; node && node !== document.body; node = node.parentElement) { node.style.transform = 'none'; node.style.filter = 'none'; node.style.contain = 'none'; node.style.overflow = 'visible' }
        canvas.parentElement.parentElement.classList.add('plano-entero')
        if (!claves) return
        const punto = (k, i, j) => claves[Math.max(0, Math.min(claves.length - 1, k))][i][j]
        // Curva que pasa por todas las claves sin pararse en ninguna: una cámara que frena en cada punto se nota a máquina.
        const entre = (t, i, j) => {
          if (claves.length === 1) return punto(0, i, j)
          let k = 0; while (k < claves.length - 2 && t > claves[k + 1][0]) k += 1
          const a = claves[k][0], b = claves[k + 1][0], x = (t - a) / (b - a), p1 = punto(k, i, j), p2 = punto(k + 1, i, j)
          const m1 = k > 0 ? (p2 - punto(k - 1, i, j)) / (b - claves[k - 1][0]) * (b - a) : p2 - p1, m2 = k < claves.length - 2 ? (punto(k + 2, i, j) - p1) / (claves[k + 2][0] - a) * (b - a) : p2 - p1
          const x2 = x * x, x3 = x2 * x
          return (2 * x3 - 3 * x2 + 1) * p1 + (x3 - 2 * x2 + x) * m1 + (-2 * x3 + 3 * x2) * p2 + (x3 - x2) * m2
        }
        window.__plano = 0
        // Bajo la mesa no hay nada: desde tu asiento no se ve, pero con el gran angular del portal era un vacío azul que llenaba media ventana.
        store.getState().scene.background?.multiplyScalar?.(0.22)
        // La pintura del fondo está puesta para la vista desde tu asiento, mirando hacia abajo: a ras de mesa se quedaba entera bajo el suelo y detrás solo había niebla.
        const vista = store.getState().scene.getObjectByName('scenario-distant-vista')
        // Los bancos de niebla del borde son láminas tumbadas: desde tu asiento son bruma; a ras de mesa, manchas.
        const bruma = store.getState().scene.getObjectByName('niebla-bordes'); if (bruma) bruma.visible = false
        if (vista) vista.geometry = vista.geometry.clone().translate(0, 39 - 50 * Math.tan(fondo * Math.PI / 180), 0)
        let puesta, base
        // Después de los controles del juego (−0,5) y antes que todo lo que mira a la cámara: la suya no llega a verse.
        store.getState().internal.subscribe({ current: ({ camera }) => {
          const t = window.__plano, v = (i) => [0, 1, 2].map((j) => entre(t, i, j))
          // Del juego se queda la sacudida de los golpes; lo demás se pisa.
          const golpe = puesta ? camera.position.clone().sub(base ?? puesta) : undefined
          if (golpe && golpe.length() > 1e-5 && golpe.length() < 0.6) base ??= puesta.clone(); else { base = undefined; golpe?.set(0, 0, 0) }
          const aire = (s) => mano * (Math.sin(t * 0.0011 * s + s * 7) + 0.5 * Math.sin(t * 0.0027 * s + s * 3))
          const [x, y, z] = v(1), [tx, ty, tz] = v(2), [fov, giro] = [entre(t, 3, 0), entre(t, 3, 1)]
          camera.position.set(x + aire(1), y + aire(1.3), z + aire(0.8)); puesta = camera.position.clone(); if (golpe) camera.position.add(golpe)
          camera.up.set(Math.sin(giro), Math.cos(giro), 0); camera.lookAt(tx + aire(0.9), ty + aire(1.1), tz); camera.zoom = 1; camera.fov = angular * fov > 0 ? 2 * Math.atan(angular * Math.tan(fov * Math.PI / 360)) * 180 / Math.PI : fov; camera.aspect = innerWidth / innerHeight; camera.view = null; camera.updateProjectionMatrix(); camera.updateMatrixWorld()
        } }, -0.45, store)
      }, { claves: toma.camara?.map(([t, pos, mira, fov = 40, giro = 0]) => [t, pos, mira, [fov, giro]]), mano: toma.pulso ?? 0.012, fondo: toma.fondo ?? 8, angular: portal ? ANGULAR : 1 })
    }
    if (toma.raton) await page.evaluate(() => {
      // El puntero del sistema no sale en las fotos: se dibuja uno.
      const puntero = document.createElement('div'); puntero.id = 'puntero'; puntero.innerHTML = '<svg width="44" height="52" viewBox="0 0 44 52"><path d="M5 3 L5 40 L14.5 31.5 L21 47 L28 44 L21.5 29 L34 28 Z" fill="#fff6e2" stroke="#1a120a" stroke-width="3" stroke-linejoin="round"/></svg>'
      puntero.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;filter:drop-shadow(0 3px 6px rgba(0,0,0,.7));transform:translate(-300px,0)'; document.body.append(puntero)
      window.addEventListener('pointermove', (event) => { puntero.style.transform = `translate(${event.clientX - 5}px,${event.clientY - 3}px)` }, true)
    })
    const dest = portal ? path.join(cine, 'vivo', toma.portal) : path.join(cine, 'tomas', 'j-' + id + (entera && toma.portal ? '-entera' : '')); fs.rmSync(dest, { recursive: true, force: true }); fs.mkdirSync(dest, { recursive: true })
    const actua = (paso) => page.evaluate(async ({ paso, who }) => {
      const { useMatchStore } = await import('/src/store/match.ts'), G = await import('/src/game/index.ts'), estado = useMatchStore.getState(), m = estado.match
      const busca = (cardId, owner) => m.board.find((piece) => piece.cardId === cardId && (!owner || piece.owner === owner)), otro = who === 'player' ? 'ai' : 'player', xy = (celda) => celda && { x: celda[0], y: celda[1] }
      if (paso.llega) {
        const card = G.BATTLE_CARD_BY_ID[paso.llega], owner = paso.de ?? who, instanceId = `llega-${paso.llega}-${m.board.length}-${paso.t}`, to = xy(paso.en)
        useMatchStore.setState({ match: { ...m, board: [...m.board, { instanceId, cardId: paso.llega, owner, position: to, currentHealth: card.health ?? card.resistance ?? 3, attackModifier: 0, movementModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 1, statuses: [] }] },
          pendingAnimations: [...estado.pendingAnimations, { id: `llegada-${instanceId}`, type: 'summon', actorId: owner, targetId: instanceId, to, cardId: paso.llega, faction: card.faction, durationMs: 440 }] }); return true
      }
      const target = paso.sobre === 'nexo' ? { type: 'nexus', id: `${otro}-nexus` } : paso.sobre ? { type: 'piece', id: busca(paso.sobre)?.instanceId } : undefined
      const accion = paso.juega ? { type: 'play-card', playerId: who, cardInstanceId: m.players[who].hand.find((q) => q.cardId === paso.juega)?.instanceId, position: xy(paso.en), target }
        : paso.mueve ? { type: 'move', playerId: who, pieceId: busca(paso.mueve, who)?.instanceId, to: xy(paso.a) }
        : paso.ataca ? (paso.sobre === 'nexo' ? { type: 'attack-nexus', playerId: who, attackerId: busca(paso.ataca, who)?.instanceId } : { type: 'attack-piece', playerId: who, attackerId: busca(paso.ataca, who)?.instanceId, defenderId: busca(paso.sobre, otro)?.instanceId })
        : paso.accion
      return estado.dispatch(accion) === false ? `no se pudo ${JSON.stringify(paso).slice(0, 120)}: ${useMatchStore.getState().message ?? ''}` : true
    }, { paso, who: paso.por ?? toma.lado ?? 'player' })
    // El ratón va de un sitio a otro como una mano: arranca y frena despacio, y con un poco de curva.
    const donde = async (sitio, altura = 0.3) => typeof sitio === 'string' ? page.locator(sitio).first().boundingBox().then((box) => ({ x: box.x + box.width / 2, y: box.y + box.height * altura })) : sitio.celda ? page.evaluate(([celda, alto]) => window.__mesa.celda(celda, alto), [sitio.celda, sitio.alto]) : sitio
    const ruta = toma.raton ?? []; let tramo = 0, aqui, alli
    const mueve = async (t) => {
      if (!ruta.length) return
      aqui ??= await donde(ruta[0][1], ruta[0][3])
      while (tramo < ruta.length - 1) {
        const [t0] = ruta[tramo], [t1, sitio, gesto, altura] = ruta[tramo + 1]; alli ??= await donde(sitio, altura)
        const x = Math.min(1, Math.max(0, (t - t0) / (t1 - t0))), e = x * x * x * (x * (6 * x - 15) + 10), curva = Math.sin(e * Math.PI) * Math.hypot(alli.x - aqui.x, alli.y - aqui.y) * 0.07
        await page.mouse.move(aqui.x + (alli.x - aqui.x) * e + curva, aqui.y + (alli.y - aqui.y) * e - curva * 0.4)
        if (x < 1) return
        if (gesto === 'pulsa') await page.mouse.down(); else if (gesto === 'suelta') await page.mouse.up(); else if (gesto === 'clic') { await page.mouse.down(); await page.mouse.up() }
        tramo += 1; aqui = alli; alli = undefined
      }
    }
    const pasos = [...(toma.pasos ?? [])].sort((a, b) => a.t - b.t), { desde, dura } = portal ? { desde: 0, dura: 867 } : entera && toma.portal ? { desde: 0, dura: toma.dura + 800 } : { desde: toma.portal ? 800 : 0, ...toma }, velocidad = (t) => typeof toma.vel === 'function' ? toma.vel(t) : toma.vel ?? 1
    let t = 0, hecho = 0, n = 0
    while (t < desde + dura) {
      while (pasos.length && pasos[0].t <= t) { const r = await actua(pasos.shift()); if (r !== true) fallos.push(String(r)) }
      await mueve(t).catch((error) => fallos.push(String(error).slice(0, 120)))
      const antes = t < desde, avance = antes ? 1000 / 30 : 1000 / 30 * velocidad(t), ms = Math.max(1, Math.round(t + avance) - hecho); hecho += ms
      await page.evaluate((t) => { window.__plano = t }, t)
      await page.clock.runFor(ms); await page.evaluate((ms) => window.__tic(ms), ms)
      if (!antes && n % cada) n += 1
      else if (!antes) { const foto = await page.screenshot({ type: 'jpeg', quality: 96 }), file = path.join(dest, String(n).padStart(5, '0') + '.jpg'); if (portal || Math.round(ancho * dpr) === 1920) fs.writeFileSync(file, foto); else await sharp(foto).resize(1920, 1080, { kernel: 'lanczos3' }).jpeg({ quality: 95, chromaSubsampling: '4:4:4' }).toFile(file); n += 1 }
      t += avance
    }
    console.log(id, n, 'fotogramas,', Math.round((Date.now() - inicio) / 1000) + ' s', [...new Set(fallos)].slice(0, 4).join(' | '))
  } catch (error) { console.log(id, 'FALLA', String(error).slice(0, 500), fallos.slice(0, 3).join(' | ')) }
  await context.close()
}
await browser.close()
