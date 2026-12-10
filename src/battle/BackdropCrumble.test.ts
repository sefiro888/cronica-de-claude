import { describe, expect, it } from 'vitest'
import { borderPoint, crumbleOrigin } from './BackdropCrumble'
import { BOARD_WORLD_HALF, NEXUS_WORLD } from './grid/gridCoordinates'

describe('cascotes del escenario (mejora 210)', () => {
  it('el golpe al Nexo rival deja los cascotes en el borde de su lado', () => {
    const origin = crumbleOrigin({ id: 'a', type: 'nexus-damage', targetId: 'ai-nexus', durationMs: 1 })!
    expect(origin).toEqual(NEXUS_WORLD['ai-nexus'])
    const [x, z] = borderPoint(origin)
    expect(Math.abs(z)).toBeGreaterThan(BOARD_WORLD_HALF)
    expect(Math.sign(z)).toBe(Math.sign(origin[1]))
    expect(Math.abs(x)).toBeLessThanOrEqual(BOARD_WORLD_HALF)
  })

  it('una baja en un lateral va al borde lateral', () => {
    const origin = crumbleOrigin({ id: 'b', type: 'destroy', to: { x: 0, y: 4 }, durationMs: 1 })!
    const [x] = borderPoint(origin)
    expect(x).toBeLessThan(-BOARD_WORLD_HALF)
  })

  it('un suceso sin sitio no deja cascotes', () => {
    expect(crumbleOrigin({ id: 'c', type: 'destroy', durationMs: 1 })).toBeUndefined()
  })
})
