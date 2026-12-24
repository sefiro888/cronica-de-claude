import { existsSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { COMMANDER_BY_ID } from '../game'
import { commanderCallFile } from './commanderCalls'

const folder = join(process.cwd(), 'public/assets/audio')

describe('G40 · la llamada de cada comandante', () => {
  // Un comandante nuevo necesita la suya: se añade a `LLAMADAS` en tools/audio/llamadas.py.
  it('todos tienen la suya, propia del proyecto', () => {
    const missing = Object.values(COMMANDER_BY_ID).filter((commander) => !existsSync(join(folder, commanderCallFile(commander)))).map(({ id }) => id)
    expect(missing).toEqual([])
    expect(readFileSync(join(folder, 'llamadas/PROCEDENCIA.txt'), 'utf8')).toMatch(/propias del proyecto/)
  })

  it('son cortas: ninguna pesa más de 40 kB', () => {
    for (const commander of Object.values(COMMANDER_BY_ID)) expect(statSync(join(folder, commanderCallFile(commander))).size, commander.id).toBeLessThan(40_000)
  })

  it('no hay dos con el mismo dibujo de notas', () => {
    const score = readFileSync(join(process.cwd(), 'tools/audio/llamadas.py'), 'utf8')
    const tunes = [...score.matchAll(/^ {4}'([a-z-]+)': \((\d+), [\d.]+, (\[.*\])\),$/gm)].map(([, , base, layers]) => `${base} ${layers}`)
    expect(tunes).toHaveLength(Object.keys(COMMANDER_BY_ID).length)
    expect(new Set(tunes).size).toBe(tunes.length)
  })
})
