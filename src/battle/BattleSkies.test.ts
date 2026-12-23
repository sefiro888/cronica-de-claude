import { describe, expect, it } from 'vitest'
import { TERRAIN_STYLE } from './terrain/obstacleModels'
import { daylightAt, weatherFor } from './BattleSkies'

describe('clima por escenario (mejora 105)', () => {
  it('ningún clima se repite entre escenarios', () => {
    const looks = Object.entries(TERRAIN_STYLE).map(([scenario, style]) => weatherFor(style, scenario as keyof typeof TERRAIN_STYLE))
    expect(new Set(looks).size).toBe(looks.length)
  })
})

describe('ciclo de luz (mejora 106)', () => {
  it('amanece cálido, el mediodía es neutro y la noche, oscura y azul', () => {
    const dawn = daylightAt(1)
    const noon = daylightAt(7)
    const night = daylightAt(30)
    expect(dawn.sky.r).toBeGreaterThan(dawn.sky.b)
    expect(noon.intensity).toBeLessThan(dawn.intensity)
    expect(night.sky.b).toBeGreaterThan(night.sky.r)
    expect(night.exposure).toBeLessThan(noon.exposure)
    expect(night.exposure).toBeGreaterThanOrEqual(0.65)
  })

  it('entre turnos cambia poco a poco', () => {
    for (let turn = 1; turn < 30; turn += 1) {
      const step = Math.abs(daylightAt(turn + 1).exposure - daylightAt(turn).exposure)
      expect(step).toBeLessThan(0.04)
    }
  })
})
