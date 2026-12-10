import { describe, expect, it } from 'vitest'
import { TERRAIN_STYLE } from './terrain/obstacleScans'
import { weatherFor } from './BattleSkies'

describe('clima por escenario (mejora 105)', () => {
  it('ningún clima se repite entre escenarios', () => {
    const looks = Object.entries(TERRAIN_STYLE).map(([scenario, style]) => weatherFor(style, scenario as keyof typeof TERRAIN_STYLE))
    expect(new Set(looks).size).toBe(looks.length)
  })
})
