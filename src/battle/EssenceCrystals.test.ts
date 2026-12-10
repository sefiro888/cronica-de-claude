import { describe, expect, it } from 'vitest'
import { MAX_CRYSTALS, crystalSlot } from './EssenceCrystals'
import { BOARD_WORLD_HALF, NEXUS_WORLD } from './grid/gridCoordinates'

describe('cristales de Esencia en el campo (mejora 228)', () => {
  for (const owner of ['player', 'ai'] as const) it(`los de ${owner} rodean su altar sin entrar en el tablero`, () => {
    const [, nz] = NEXUS_WORLD[`${owner}-nexus`]!
    const slots = Array.from({ length: MAX_CRYSTALS }, (_, index) => crystalSlot(index, MAX_CRYSTALS, owner))
    for (const [x, z] of slots) {
      expect(Math.abs(z)).toBeGreaterThanOrEqual(Math.abs(nz))
      expect(Math.sign(z)).toBe(Math.sign(nz))
      expect(Math.abs(x)).toBeLessThan(BOARD_WORLD_HALF)
    }
    expect(new Set(slots.map(([x, z]) => `${x.toFixed(3)},${z.toFixed(3)}`)).size).toBe(MAX_CRYSTALS)
  })
})
