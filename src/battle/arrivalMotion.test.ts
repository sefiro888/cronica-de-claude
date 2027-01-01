import { describe, expect, it } from 'vitest'
import { FACTIONS } from '../game'
import { ARRIVAL_LANDING, arrivalMotion, arrivalStart, type ArrivalCue } from './arrivalMotion'

const PEOPLES = FACTIONS.map(({ id }) => id)
const CUES: readonly ArrivalCue[] = [{ side: 1, hand: 1 }, { side: 1, hand: -1 }, { side: -1, hand: 1 }, { side: -1, hand: -1 }]
/** Un fotograma de una entrada en ritmo Cinemático, a 60 por segundo. */
const FRAME = 1000 / 60 / 1056

describe('entrada de una unidad', () => {
  it.each(PEOPLES)('%s: no se ve hasta que empieza, toca la losa al aterrizar y acaba quieta en su sitio', (people) => {
    for (const cue of CUES) {
      expect(arrivalMotion(people, 0.02, false, cue).visible).toBe(false)
      const landing = arrivalMotion(people, ARRIVAL_LANDING, false, cue)
      expect(landing.visible).toBe(true)
      expect(Math.abs(landing.height)).toBeLessThan(0.02)
      // Ya dentro de su casilla: el polvo y el golpe salen ahí.
      expect(Math.hypot(landing.x, landing.z)).toBeLessThan(0.3)
      expect(arrivalMotion(people, 1, false, cue)).toEqual({ visible: true, x: 0, height: 0, z: 0, scale: 1, stretch: 1, turn: 0, lean: 0, roll: 0, labelOpacity: 1 })
    }
  })

  it.each(PEOPLES)('%s: se mueve sin saltos, tampoco al volver al reposo', (people) => {
    for (const cue of CUES) {
      let before = arrivalMotion(people, 0, false, cue)
      for (let t = FRAME; t < 1 + FRAME; t += FRAME) {
        const now = arrivalMotion(people, Math.min(1, t), false, cue)
        if (before.visible) {
          expect(Math.hypot(now.x - before.x, now.height - before.height, now.z - before.z), `${people} en ${t.toFixed(2)}`).toBeLessThan(0.45)
          expect(Math.abs(now.scale - before.scale), `${people} en ${t.toFixed(2)}`).toBeLessThan(0.3)
        }
        before = now
      }
    }
  })

  it('cada pueblo llega a su manera: no hay dos gestos iguales', () => {
    const trace = (people: typeof PEOPLES[number]) => [0.2, 0.3, 0.4, 0.45, 0.5, 0.55, 0.64].flatMap((t) => {
      const { visible, x, height, z, scale, stretch, turn, lean, roll } = arrivalMotion(people, t, false)
      return visible ? [x, height, z, scale, stretch, turn, lean, roll] : [9, 9, 9, 9, 9, 9, 9, 9]
    })
    const traces = PEOPLES.map((people) => [people, trace(people)] as const)
    for (const [one, a] of traces) for (const [other, b] of traces) {
      if (one < other) expect(Math.max(...a.map((value, index) => Math.abs(value - b[index]!))), `${one} y ${other}`).toBeGreaterThan(0.25)
    }
  })

  it('quien viene corriendo sale del lado de su dueño', () => {
    for (const people of ['bestiario', 'goblins', 'tercios', 'centauros', 'minotauros', 'shadow'] as const) {
      expect(arrivalMotion(people, 0.21, false, { side: 1, hand: 1 }).z).toBeGreaterThan(0.5)
      expect(arrivalMotion(people, 0.21, false, { side: -1, hand: 1 }).z).toBeLessThan(-0.5)
    }
  })

  it('una estructura se construye desde el suelo por capas, sea cual sea su facción', () => {
    expect(arrivalMotion('nature', 0.12, true).height).toBeLessThan(-0.9)
    const heights = [0.2, 0.3, 0.4, 0.5].map((progress) => arrivalMotion('fury', progress, true).height)
    for (let index = 1; index < heights.length; index += 1) expect(heights[index]!).toBeGreaterThan(heights[index - 1]!)
    expect(arrivalMotion('fury', ARRIVAL_LANDING, true).height).toBeCloseTo(0, 2)
  })

  it('la ficha y su escena comparten reloj', () => {
    const at = arrivalStart('llega-a')
    expect(arrivalStart('llega-a')).toBe(at)
    // Solo se guardan las últimas.
    for (let index = 0; index < 40; index += 1) arrivalStart(`otra-${index}`)
    expect(arrivalStart('otra-39')).toBe(arrivalStart('otra-39'))
  })
})
