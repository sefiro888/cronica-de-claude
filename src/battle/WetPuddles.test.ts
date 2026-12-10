import { describe, expect, it } from 'vitest'
import { isCorsairWater } from '../game/terrain'
import { MAX_PUDDLES, puddleCells, WET_SCENARIOS } from './WetPuddles'

describe('charcos de los escenarios húmedos (mejora 103)', () => {
  it('la misma semilla da los mismos charcos, sin repetir casilla ni tocar las filas de los Nexos', () => {
    const cells = puddleCells(1234)
    expect(puddleCells(1234)).toEqual(cells)
    expect(cells.length).toBeGreaterThan(0)
    expect(cells.length).toBeLessThanOrEqual(MAX_PUDDLES)
    expect(new Set(cells.map((cell) => `${cell.x},${cell.y}`)).size).toBe(cells.length)
    expect(cells.every((cell) => cell.y >= 1 && cell.y <= 6)).toBe(true)
  })

  it('en el puerto no caen sobre el agua', () => {
    for (let seed = 1; seed < 60; seed += 1) {
      expect(puddleCells(seed, 'corsair-harbor').some((cell) => isCorsairWater(cell))).toBe(false)
    }
  })

  it('solo hay charcos en escenarios húmedos', () => {
    expect(WET_SCENARIOS.has('shore')).toBe(true)
    expect(WET_SCENARIOS.has('caldera')).toBe(false)
    expect(WET_SCENARIOS.has('duna')).toBe(false)
  })
})
