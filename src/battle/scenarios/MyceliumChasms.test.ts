import { describe, expect, it } from 'vitest'
import { MYCELIUM_CROSSROADS_ROWS } from '../../game/terrain'
import { MYCELIUM_CHASMS, chasmNoise } from './MyceliumChasms'

describe('abismos de la Caverna del Micelio', () => {
  it('hay un abismo por cada hueco del tablero', () => {
    const holes = MYCELIUM_CROSSROADS_ROWS.join('').split('').filter((char) => char === '.').length
    expect(MYCELIUM_CHASMS).toHaveLength(holes)
    expect(holes).toBe(10)
  })
  it('el ruido es estable y queda entre 0 y 1', () => {
    for (let index = 0; index < 50; index += 1) {
      const value = chasmNoise(17, index)
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
      expect(chasmNoise(17, index)).toBe(value)
    }
  })
})
