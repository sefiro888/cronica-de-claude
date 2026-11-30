import { describe, expect, it } from 'vitest'
import { goblinCellQuad, goblinStairPolygons } from './illustratedGoblinGeometry'

describe('tablero ilustrado goblin', () => {
  it('las escaleras son superficies propias y la vía no invade el abismo', () => {
    expect(goblinStairPolygons.map(({ position }) => position.y)).toEqual([1, 6])
    for (let y = 1; y <= 6; y += 1) {
      const cell = goblinCellQuad({ x: 6, y })!
      expect(cell).toHaveLength(4)
      expect(Math.hypot(cell[0]![0] - cell[1]![0], cell[0]![1] - cell[1]![1])).toBeLessThan(65)
    }
  })

  it('las seis casillas del puente comparten borde sin huecos', () => {
    for (let y = 1; y < 6; y += 1) {
      const current = goblinCellQuad({ x: 6, y })!
      const next = goblinCellQuad({ x: 6, y: y + 1 })!
      expect(current[3]).toEqual(next[0])
      expect(current[2]).toEqual(next[1])
    }
  })

  it('el saliente tiene cuatro superficies distintas para cuatro cartas', () => {
    const cells = [2, 3, 4, 5].map((y) => goblinCellQuad({ x: 7, y }))
    expect(cells.every((polygon) => polygon?.length === 4)).toBe(true)
    expect(new Set(cells.map((polygon) => JSON.stringify(polygon))).size).toBe(4)
  })
})
