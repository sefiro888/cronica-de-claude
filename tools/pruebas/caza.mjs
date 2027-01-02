// node tools/pruebas/caza.mjs --partidas 2000 --semilla 1 --facciones todas
// Cada línea de error identifica el cruce, semilla, regla y última acción.
import { fork } from 'node:child_process'
import { availableParallelism, tmpdir } from 'node:os'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs, isDeepStrictEqual } from 'node:util'
import { rolldown } from 'rolldown'

const { values } = parseArgs({ options: Object.fromEntries(
  ['partidas', 'semilla', 'facciones', 'procesos', 'regla'].map(key => [key, { type: 'string' }]),
) })
const number = (name, fallback, min = 1) => {
  const value = Number(values[name] ?? fallback)
  if (!Number.isSafeInteger(value) || value < min) throw Error('Valor no válido para --' + name)
  return value
}
const games = number('partidas', 2000)
const seed = number('semilla', 1, 0)
const limit = Math.max(1, Math.floor(availableParallelism() / 2))
const workers = Math.min(games, limit, number('procesos', limit))

async function run() {
  const dir = await mkdtemp(join(tmpdir(), 'nexo-caza-'))
  try {
    const file = join(dir, 'motor.mjs')
    // Exponer las funciones reales sin arrancar React, las tiendas ni el cliente de red.
    const source = await readFile('src/multiplayer/useNetworkSync.ts', 'utf8')
    const guest = source.match(/export const GUEST_SEED_SALT[\s\S]*?export const guestMatchView[\s\S]*?^}/m)?.[0]
    if (!guest) throw Error('Revisar la extracción de guestMatchView')
    const bundle = await rolldown({
      input: 'src/game/index.ts', platform: 'node',
      plugins: [{
        name: 'caza',
        transform(code, id) {
          const path = id.replaceAll('\\', '/')
          if (path.endsWith('/game/index.ts')) return code + "\nimport { deriveSeed } from './random';\n" + guest
          if (path.endsWith('/game/engine.ts')) return code + "\nexport { maximumPieceHealth } from './rules/status';"
        },
      }],
    })
    await bundle.write({ file, format: 'esm' })
    await bundle.close()
    const counts = await Promise.all(Array.from({ length: workers }, (_, index) => new Promise(resolve => {
      const child = fork(new URL(import.meta.url), process.argv.slice(2), {
        env: { ...process.env, CAZA_FILE: file, CAZA_INDEX: String(index) },
      })
      let summary
      child.on('message', data => { summary = data })
      child.on('exit', code => resolve(code === 0 && summary ? summary : { games: 0, actions: 0, failures: 1 }))
    })))
    const sum = key => counts.reduce((total, item) => total + item[key], 0)
    console.log(JSON.stringify({ partidas: sum('games'), jugadas: sum('actions'), fallos: sum('failures'), procesos: workers }))
    if (sum('failures') || sum('games') !== games) process.exitCode = 1
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

function inspect(G, state, initial) {
  const ids = new Map()
  const cells = new Set()
  function put(card) {
    if (ids.has(card.instanceId)) throw Error('Duplicada ' + card.instanceId)
    ids.set(card.instanceId, card.cardId)
  }
  for (const p of Object.values(state.players)) {
    for (const zone of [p.hand, p.deck, p.discard, p.resources]) zone.forEach(put)
    if (p.preparedReaction) put(p.preparedReaction)
    const mana = G.summarizeMana(p.resources)
    if (mana.available < 0 || mana.available > mana.total || Object.values(mana.byFaction).some(pool => pool.available < 0 || pool.available > pool.total)) throw Error('Esencia inválida')
  }
  for (const piece of state.board) {
    put(piece)
    const { x, y } = piece.position
    if (![x, y].every(n => Number.isInteger(n) && n >= 0 && n < 8)) throw Error('Fuera del tablero')
    if (cells.has(y * 8 + x)) throw Error('Casilla ocupada dos veces')
    cells.add(y * 8 + x)
    const max = G.maximumPieceHealth(piece)
    if (!(piece.currentHealth > 0 && piece.currentHealth <= max)) throw Error('Vida ' + piece.cardId + ' ' + piece.currentHealth + '/' + max)
  }
  state.sunkenUnits?.forEach(put)
  if (initial) {
    // Indrayani da otro identificador al devolver una carta del descarte.
    // Una misma alta solo puede justificar una baja del mismo tipo.
    const returned = [...ids].filter(([id]) => !initial.has(id) && (id.startsWith('indrayani-') || /-ret-\d+$/.test(id)))
    for (const [id, card] of initial) {
      if (ids.has(id) || /^(token|guardada|ficha|ventaja-|temp-)/.test(id)) continue
      const index = returned.findIndex(([newId, name]) => name === card && (newId.startsWith('indrayani-') || newId.replace(/-ret-\d+$/, '') === id))
      if (index < 0) throw Error('Perdida ' + id + ' ' + card)
      returned.splice(index, 1)
    }
  }
  const choice = state.pendingDecisions?.[0]
  if (choice && !choice.optional && !G.decisionOptions(state, choice).length) throw Error('Elección vacía ' + choice.sourceCardId)
  if (state.pendingSpark && !state.pendingSpark.faces.length) throw Error('Moneda sin opciones')
  const host = G.guestMatchView(state).players.player
  if (host.hand.length !== state.players.player.hand.length || [...host.hand, ...host.deck].some(c => c.cardId !== 'hidden-card' || ids.has(c.instanceId))) throw Error('Mano o mazo visible')
  return ids
}

async function play() {
  const G = await import(pathToFileURL(process.env.CAZA_FILE))
  const decks = !values.facciones || values.facciones === 'todas' ? G.STARTER_DECKS
    : values.facciones.split(',').map(id => G.STARTER_DECKS.find(d => d.faction === id))
  const rules = values.regla ? [values.regla] : ['base', ...G.OPTIONAL_RULE_IDS]
  if (decks.some(d => !d) || rules.some(r => r !== 'base' && !G.OPTIONAL_RULE_IDS.includes(r))) throw Error('Facción o regla desconocida')
  const count = { games: 0, actions: 0, failures: 0 }
  for (let i = Number(process.env.CAZA_INDEX); i < games; i += workers) {
    const round = Math.floor(i / decks.length)
    const a = decks[i % decks.length]
    const b = decks[(i + 1 + round) % decks.length]
    const rule = rules[(i + round) % rules.length]
    const info = { seed: (seed + i) >>> 0, a: a.faction, b: b.faction, rule, step: 0 }
    count.games++
    try {
      const start = () => G.createMatch(a, b, info.seed, { rules: rule === 'base' ? [] : [rule] })
      let state = start(), replay = start()
      let initial = inspect(G, state)
      for (; !state.winner && info.step < 1500; info.step++) {
        const next = s => G.chooseNextAiAction(s, new Set(), 'normal', s.pendingDecisions?.[0]?.owner ?? s.pendingSpark?.owner ?? s.activePlayer, { maxSimulations: 54 })
        info.action = next(state)
        const other = next(replay)
        if (!isDeepStrictEqual(info.action, other)) throw Error('Decisión no reproducible')
        const result = G.applyAction(state, info.action)
        if (!result.ok) throw Error(result.error.message)
        state = result.state
        replay = G.applyAction(replay, other).state
        count.actions++
        initial = inspect(G, state, initial)
        if (!isDeepStrictEqual(state, replay)) throw Error('Estado no reproducible')
      }
      if (!state.winner) throw Error('Sin ganador después de 1500 jugadas')
    } catch (error) {
      count.failures++
      console.error(JSON.stringify({ ...info, error: error.message }))
    }
  }
  process.send(count)
}

if (process.env.CAZA_FILE) await play()
else await run()
