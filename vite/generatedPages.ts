import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import type { Plugin } from 'vite'
import type { License, RoadmapItem, RoadmapPhase } from '../src/pages/info/types'

const read = (path: string) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n')
const LICENSE_FILE = /^(licen[cs]e|copying|ofl)(\.|-|$)/i

interface Manifest {
  readonly name: string
  readonly version: string
  readonly license?: string | { readonly type?: string }
  readonly homepage?: string
  readonly dependencies?: Readonly<Record<string, string>>
}

/** Sube por `node_modules` como hace Node: cada paquete puede llevar dentro su propia versión de otro. */
const locate = (name: string, from: string): string | undefined => {
  for (let folder = from; ; folder = dirname(folder)) {
    const candidate = join(folder, 'node_modules', name)
    if (existsSync(join(candidate, 'package.json'))) return candidate
    if (dirname(folder) === folder) return undefined
  }
}

const filesUnder = (folder: string): string[] =>
  readdirSync(folder).flatMap((name) => {
    const path = join(folder, name)
    return statSync(path).isDirectory() ? filesUnder(path) : [path]
  })

/**
 * Licencias (F99): lo que de verdad viaja en el juego. Se recorre el árbol de
 * dependencias de `package.json` leyendo el archivo de licencia de cada una, y
 * después los que acompañan a los sonidos de terceros. Al añadir o quitar un
 * paquete la página cambia sola.
 */
export const collectLicenses = (root: string): License[] => {
  const found = new Map<string, License>()
  const visit = (name: string, from: string) => {
    const folder = locate(name, from)
    if (!folder) return
    const manifest = JSON.parse(read(join(folder, 'package.json'))) as Manifest
    const key = `${manifest.name}@${manifest.version}`
    if (found.has(key)) return
    const file = readdirSync(folder).find((entry) => LICENSE_FILE.test(entry))
    const text = file && read(join(folder, file)).trim()
    const declared = typeof manifest.license === 'string' ? manifest.license : manifest.license?.type
    found.set(key, {
      kind: 'code', name: manifest.name, version: manifest.version,
      license: declared ?? (text && /\bMIT License\b/i.test(text) ? 'MIT' : 'Sin declarar'),
      ...(text ? { text } : {}),
    })
    for (const child of Object.keys(manifest.dependencies ?? {})) visit(child, folder)
  }
  for (const name of Object.keys((JSON.parse(read(join(root, 'package.json'))) as Manifest).dependencies ?? {})) visit(name, root)
  const assets = join(root, 'public', 'assets')
  const packs = filesUnder(assets).filter((path) => /LICENSE.*\.txt$/i.test(path)).map((path): License => {
    const text = read(path).split('\n').map((line) => line.trim()).join('\n').trim()
    return { kind: 'asset', name: text.split('\n')[0] ?? '', version: relative(assets, dirname(path)).replaceAll('\\', '/'), license: /CC0/i.test(path) ? 'CC0' : 'Ver texto', text }
  })
  return [...found.values()].sort((a, b) => a.name.localeCompare(b.name)).concat(packs)
}

const STATES: Readonly<Record<string, RoadmapItem['state']>> = { '🟢': 'done', '🟡': 'doing', '⬜': 'next' }

const LIMIT = 110

/** Corta por la última coma que quepa: una lista larga se entiende igual con sus primeros puntos. */
const shorten = (text: string): string => {
  if (text.length <= LIMIT) return text
  const comma = text.lastIndexOf(',', LIMIT)
  return comma > 20 ? text.slice(0, comma) : `${text.slice(0, text.lastIndexOf(' ', LIMIT))}…`
}

const tidy = (text: string): string => {
  const plain = text.replace(/[*_`]/g, '').replace(/\s+/g, ' ').replace(/^[\s:]*(\([^)]*\)[\s:,]*)*/, '').trim()
  // «1.359 cartas» no acaba frase, y lo que va entre paréntesis son archivos o aclaraciones.
  const first = plain.replace(/\s*\([^)]*\)/g, '').split(/(?<=\D)[.;](?:\s|$)|:$/)[0]!.trim()
  const short = shorten(first).replace(/, todas$/, '')
  return short.charAt(0).toUpperCase() + short.slice(1)
}

/**
 * Hoja de ruta (149) leída del plan de trabajo. Lo descartado no sale, ni los
 * puntos marcados con «<!-- interno -->», que solo interesan a quien lo ejecuta.
 */
export const readRoadmap = (plan: string): RoadmapPhase[] =>
  plan.split(/^## /m).slice(1).flatMap((section) => {
    const title = /^FASE \d+ · (.+)$/m.exec(section.split('\n')[0]!)?.[1]?.replace(/\s*\([^)]*\)\s*$/, '')
    if (!title) return []
    // Un punto sigue en las líneas siguientes mientras vayan sangradas y no abran otra lista.
    const items = [...section.matchAll(/^- (🟢|🟡|⬜) (\d+\.\d+) ((?:.*)(?:\n {2}(?! *-).*)*)/gmu)].flatMap(([, mark, id, text]): RoadmapItem[] =>
      text!.includes('<!-- interno -->') ? [] : [{ id: id!, state: STATES[mark!]!, text: tidy(text!) }])
    return items.length ? [{ title, items }] : []
  })

/** Módulos `virtual:licencias` y `virtual:hoja-de-ruta`: se calculan al compilar y no hay nada que mantener a mano. */
export const generatedPages = (root = process.cwd()): Plugin => {
  const plan = join(root, 'docs', 'PLAN-DE-ACCION-UNICO-2026-12-23.md')
  const modules: Readonly<Record<string, () => unknown>> = {
    'virtual:licencias': () => collectLicenses(root),
    'virtual:hoja-de-ruta': () => readRoadmap(read(plan)),
  }
  return {
    name: 'paginas-generadas',
    resolveId: (id) => (id in modules ? `\0${id}` : undefined),
    load(id) {
      const make = id.startsWith('\0') ? modules[id.slice(1)] : undefined
      if (!make) return undefined
      if (id.endsWith('hoja-de-ruta')) this.addWatchFile(plan)
      return `export default JSON.parse(${JSON.stringify(JSON.stringify(make()))})`
    },
  }
}
