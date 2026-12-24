import { describe, expect, it } from 'vitest'
import { daylight, lightAt, moonPhase } from './sceneClock'

const at = (month: number, day: number, hour: number, minute = 0) => new Date(2026, month - 1, day, hour, minute)

describe('G37 · la hora de verdad', () => {
  it('amanece por la mañana, atardece por la tarde y de noche hay luna', () => {
    expect(lightAt(at(12, 24, 4))).toBe('moonlight')
    expect(lightAt(at(12, 24, 9))).toBe('dawn')
    expect(lightAt(at(12, 24, 13))).toBe('native')
    expect(lightAt(at(12, 24, 17, 30))).toBe('dusk')
    expect(lightAt(at(12, 24, 22))).toBe('moonlight')
  })

  it('en verano el día dura casi seis horas más que en invierno', () => {
    const span = (now: Date) => daylight(now).set - daylight(now).rise
    expect(span(at(6, 21, 12)) - span(at(12, 21, 12))).toBeGreaterThan(5.5)
    expect(lightAt(at(6, 21, 20))).not.toBe('moonlight')
    expect(lightAt(at(12, 21, 20))).toBe('moonlight')
  })

  it('bajo tierra no entra el reloj', () => {
    for (const place of ['caldera', 'puerta-profunda', 'caverna-micelio'] as const) expect(lightAt(at(12, 24, 23), place)).toBe('native')
    expect(lightAt(at(12, 24, 23), 'grove')).toBe('moonlight')
  })

  it('la luna lleva su fase', () => {
    // Llena el 24 de diciembre de 2026 y nueva el 9: calendario lunar.
    expect(moonPhase(at(12, 24, 2))).toBeCloseTo(0.5, 1)
    const fresh = moonPhase(at(12, 9, 2))
    expect(Math.min(fresh, 1 - fresh)).toBeLessThan(0.05)
  })
})
