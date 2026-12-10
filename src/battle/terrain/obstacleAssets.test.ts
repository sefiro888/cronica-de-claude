import { existsSync } from 'node:fs'
import { execSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { ALL_SCAN_KINDS, obstacleScanPath, scanKindFor, SCANNED_STYLES, SCENARIO_SCANS, SCENARIO_VARIANTS, TERRAIN_STYLE } from './obstacleScans'

/**
 * Mejora 100 · ningún escenario se queda sin obstáculos en la versión
 * publicada: cada modelo escaneado que puede pedir un escenario está en
 * `public/` y en Git (los .glb nuevos sin subir no cuentan).
 */
const tracked = new Set(execSync('git ls-files public/assets/obstacles', { encoding: 'utf8' }).split(/\r?\n/).filter(Boolean))

describe('modelos de obstáculos publicados (mejora 100)', () => {
  it('conoce todas las losas y escenarios con modelo propio', () => {
    expect(SCANNED_STYLES.size).toBeGreaterThanOrEqual(10)
    expect(Object.keys(SCENARIO_SCANS).length).toBeGreaterThanOrEqual(8)
    expect(ALL_SCAN_KINDS).toContain('colossos')
  })

  it('cada escenario resuelve un modelo que existe (mejora 91: es el que se precarga)', () => {
    for (const [scenario, style] of Object.entries(TERRAIN_STYLE)) {
      const kind = scanKindFor(scenario as keyof typeof TERRAIN_STYLE, style, scenario === 'valle-colosos')
      if (kind) expect(ALL_SCAN_KINDS, scenario).toContain(kind)
    }
  })

  it('mejora 99: las variantes se alternan en damero con el modelo habitual', () => {
    for (const [scenario, variant] of Object.entries(SCENARIO_VARIANTS)) {
      const id = scenario as keyof typeof TERRAIN_STYLE
      const style = TERRAIN_STYLE[id]
      const colossos = id === 'valle-colosos'
      expect(scanKindFor(id, style, colossos, { x: 1, y: 2 }), scenario).toBe(variant)
      const usual = scanKindFor(id, style, colossos, { x: 2, y: 2 })
      expect(usual, scenario).not.toBe(variant)
      expect(usual, scenario).toBe(scanKindFor(id, style, colossos))
    }
  })

  it.each(ALL_SCAN_KINDS)('%s tiene su -scan.glb en public y en Git', (kind) => {
    const file = `public${obstacleScanPath(kind)}`
    expect(existsSync(file), file).toBe(true)
    expect(tracked.has(file), `${file} no está en Git`).toBe(true)
  })
})
