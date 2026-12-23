import { existsSync, readFileSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { ScenarioId } from '../../store/preferences'
import { factionForScenario } from '../scenarioForFaction'
import { obstacleModelPath, TERRAIN_STYLE } from './obstacleModels'

const scenarios = Object.keys(TERRAIN_STYLE) as Exclude<ScenarioId, 'auto'>[]

/** Cabecera JSON de un .glb: basta para contar mallas y triángulos. */
const readGlb = (file: string) => {
  const bytes = readFileSync(file)
  return JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString('utf8')) as {
    nodes: { mesh?: number; scale?: number[] }[]
    meshes: { primitives: { indices: number }[] }[]
    accessors: { count: number }[]
    extensionsUsed?: string[]
  }
}

describe('modelos de obstáculos de cada escenario', () => {
  it('cada escenario pertenece a una facción distinta', () => {
    expect(scenarios).toHaveLength(28)
    expect(new Set(scenarios.map((scenario) => factionForScenario(scenario))).size).toBe(28)
  })

  it.each(scenarios.flatMap((scenario) => (['ruina', 'cobertura'] as const).map((kind) => [scenario, kind] as const)))('%s tiene su %s, ligera y en trozos', (scenario, kind) => {
    const file = `public${obstacleModelPath(scenario, kind)}`
    expect(existsSync(file), file).toBe(true)
    expect(statSync(file).size, 'peso').toBeLessThan(1.6 * 1024 * 1024)
    const glb = readGlb(file)
    const triangles = glb.meshes.flatMap((mesh) => mesh.primitives).reduce((sum, primitive) => sum + glb.accessors[primitive.indices]!.count / 3, 0)
    expect(triangles).toBeGreaterThan(3_000)
    expect(triangles).toBeLessThan(16_000)
    // El derrumbe mueve trozo a trozo y repone la escala a 1: ningún trozo
    // puede traer una escala propia (la dejaría la cuantización de posiciones).
    const pieces = glb.nodes.filter((node) => node.mesh !== undefined)
    expect(pieces.length).toBeGreaterThanOrEqual(4)
    expect(pieces.every((node) => !node.scale)).toBe(true)
    expect(glb.extensionsUsed).toContain('KHR_texture_basisu')
  })
})
