import { existsSync, readFileSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BOARD_SIZE } from '../../game/board'
import { GROUND_MODELS, groundModelsFor, spoilVariant } from './groundModels'

const readGlb = (file: string) => {
  const bytes = readFileSync(file)
  return JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString('utf8')) as {
    nodes: { mesh?: number; scale?: number[]; translation?: number[] }[]
    meshes: { primitives: { indices: number }[] }[]
    accessors: { count: number }[]
    extensionsUsed?: string[]
  }
}

describe('lo que las facciones dejan en el suelo', () => {
  it.each(Object.values(GROUND_MODELS).flat())('%s existe, es ligero y viene en trozos', (path) => {
    const file = `public${path}`
    expect(existsSync(file), file).toBe(true)
    expect(statSync(file).size, 'peso').toBeLessThan(1.3 * 1024 * 1024)
    const glb = readGlb(file)
    const triangles = glb.meshes.flatMap((mesh) => mesh.primitives).reduce((sum, primitive) => sum + glb.accessors[primitive.indices]!.count / 3, 0)
    expect(triangles).toBeLessThan(15_000)
    const pieces = glb.nodes.filter((node) => node.mesh !== undefined)
    expect(pieces.length).toBeGreaterThanOrEqual(3)
    expect(pieces.every((node) => !node.scale)).toBe(true)
    expect(glb.extensionsUsed).toContain('KHR_texture_basisu')
  })

  it('la puerta tiene un marco centrado y dos hojas, una a cada lado', () => {
    // DwarvenDoor distingue las hojas por dónde están: si el modelo cambia, no se abrirían.
    const sides = readGlb(`public${GROUND_MODELS.gate[0]}`).nodes.filter((node) => node.mesh !== undefined).map((node) => node.translation?.[0] ?? 0)
    expect(sides.filter((x) => x < -0.08)).toHaveLength(1)
    expect(sides.filter((x) => x > 0.08)).toHaveLength(1)
    expect(sides.filter((x) => Math.abs(x) <= 0.08)).toHaveLength(1)
  })

  it('dos despojos vecinos nunca son iguales', () => {
    for (let y = 0; y < BOARD_SIZE; y += 1) for (let x = 0; x < BOARD_SIZE; x += 1) {
      const here = spoilVariant({ x, y })
      expect(GROUND_MODELS.spoils[here]).toBeDefined()
      if (x + 1 < BOARD_SIZE) expect(spoilVariant({ x: x + 1, y })).not.toBe(here)
      if (y + 1 < BOARD_SIZE) expect(spoilVariant({ x, y: y + 1 })).not.toBe(here)
    }
  })

  it('solo se adelantan los modelos de quien los usa', () => {
    expect(groundModelsFor('orcos')).toEqual(GROUND_MODELS.spoils)
    expect(groundModelsFor('enanos')).toEqual(GROUND_MODELS.gate)
    expect(groundModelsFor('fury')).toEqual([])
  })
})
