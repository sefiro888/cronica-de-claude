import { describe, expect, it } from 'vitest'
import { LOUDNESS, isNightSound, outputLevel } from './nightSound'

describe('G42 · sonido de noche', () => {
  it('se pone solo de diez a ocho, siempre o nunca, según se elija', () => {
    expect([21, 22, 3, 7, 8, 15].map((hour) => isNightSound('auto', hour))).toEqual([false, true, true, true, false, false])
    expect(isNightSound('on', 15)).toBe(true)
    expect(isNightSound('off', 3)).toBe(false)
  })

  it('baja lo fuerte, sube lo flojo y quita graves', () => {
    expect(outputLevel(0, LOUDNESS.night)).toBeLessThan(outputLevel(0, LOUDNESS.day) - 5)
    expect(outputLevel(-40, LOUDNESS.night)).toBeGreaterThan(outputLevel(-40, LOUDNESS.day) + 3)
    expect(LOUDNESS.night.bass).toBeLessThan(0)
    expect(LOUDNESS.day.bass).toBe(0)
  })
})
