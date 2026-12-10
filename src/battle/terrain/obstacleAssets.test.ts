import { existsSync, readFileSync } from 'node:fs'
import { execSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'

/**
 * Mejora 100 · ningún escenario se queda sin obstáculos en la versión
 * publicada: cada tipo escaneado que pide TerrainMarks tiene su modelo en
 * `public/` y está en Git (los .glb nuevos sin subir no cuentan).
 */
const source = readFileSync('src/battle/terrain/TerrainMarks.tsx', 'utf8')
const styles = [...source.match(/const scannedStyles = new Set<[^>]+>\(\[([^\]]+)\]/)![1]!.matchAll(/'([^']+)'/g)].map((m) => m[1]!)
const scenarios = [...source.match(/const scenarioScans[^{]+\{([^}]+)\}/)![1]!.matchAll(/:\s*'([^']+)'/g)].map((m) => m[1]!)
const kinds = [...new Set([...styles, ...scenarios, 'colossos'])]
const tracked = new Set(execSync('git ls-files public/assets/obstacles', { encoding: 'utf8' }).split(/\r?\n/).filter(Boolean))

describe('modelos de obstáculos publicados (mejora 100)', () => {
  it('lee las dos tablas de TerrainMarks', () => {
    expect(styles.length).toBeGreaterThanOrEqual(10)
    expect(scenarios.length).toBeGreaterThanOrEqual(8)
  })

  it.each(kinds)('%s tiene su -scan.glb en public y en Git', (kind) => {
    const file = `public/assets/obstacles/${kind}-scan.glb`
    expect(existsSync(file), file).toBe(true)
    expect(tracked.has(file), `${file} no está en Git`).toBe(true)
  })
})
