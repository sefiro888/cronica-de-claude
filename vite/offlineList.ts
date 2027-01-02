import { readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import type { Plugin } from 'vite'

/**
 * Lo que se guarda en el aparato según se va viendo. El tope de cada caja deja
 * sitio al juego entero: con cuatrocientas láminas, guardar las mil seiscientas
 * para un viaje borraba las primeras antes de llegar a las últimas.
 */
export const KEPT = [
  // Las miniaturas aparte: con su propio cupo caben todas las cartas del juego.
  { cacheName: 'game-mini', urlPattern: /\/assets\/cards\/art-mini\/.*\.webp$/, maxEntries: 2500 },
  { cacheName: 'game-art', urlPattern: /\/assets\/cards\/(?:art|frames|variantes)\/.*\.(webp|svg|png)$/, maxEntries: 2500 },
  // El campo entero (F55): sin obstáculos, suelos ni sonidos, una partida sin conexión se jugaba sobre un tablero a medio hacer.
  // El vídeo de apertura no entra: pesa cien megas y se pide a trozos.
  { cacheName: 'game-field', urlPattern: /\/assets\/(?:scenarios|terrain|obstacles|nexus|basis|interface|commanders|territorios|essences|factions|icons|audio|bestiario)\/.*\.(webp|svg|png|jpg|glb|ktx2|wasm|js|ogg|mp3|json)$/, maxEntries: 1200 },
] as const

/** Sin la película de apertura, ni las láminas a tamaño de cartel (sale la normal), ni los dibujos de reserva que solo se ven si falta la lámina. */
const LEFT_OUT = /^assets\/(?:intro\/|cards\/art-full\/|cards\/art\/.*\.svg$)/

const filesUnder = (folder: string): string[] =>
  readdirSync(folder, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? filesUnder(join(folder, entry.name)) : [join(folder, entry.name)]))

/** Todo lo que hace falta para jugar sin conexión: ruta y bytes. */
export const offlineFiles = (root = process.cwd()): (readonly [path: string, bytes: number])[] =>
  filesUnder(join(root, 'public', 'assets')).flatMap((file) => {
    const path = relative(join(root, 'public'), file).replaceAll('\\', '/')
    return !LEFT_OUT.test(path) && KEPT.some(({ urlPattern }) => urlPattern.test(`/${path}`)) ? [[path, statSync(file).size] as const] : []
  })

/** Deja la lista en `offline.json` al compilar: la lee «Jugar sin internet», en Ajustes. */
export const offlineList = (): Plugin => ({
  name: 'lista-sin-conexion',
  apply: 'build',
  generateBundle() { this.emitFile({ type: 'asset', fileName: 'offline.json', source: JSON.stringify(offlineFiles()) }) },
})
