import { describe, expect, it } from 'vitest'
import { eventDuration } from './eventTiming'
import type { AnimationEvent } from '../game'

const attack: AnimationEvent = { id: 'attack', type: 'attack', durationMs: 400 }

describe('reloj visual compartido', () => {
  it('conserva todo el recorrido al acelerar o ralentizar', () => {
    expect(eventDuration(attack, { animationSpeed: 2, reducedMotion: false })).toBe(300)
    expect(eventDuration(attack, { animationSpeed: 0.5, reducedMotion: false })).toBe(1200)
  })
  it('deja visible el robo sin alterar el ritmo de los golpes', () => {
    expect(eventDuration({ ...attack, type: 'draw' }, { animationSpeed: 1, reducedMotion: false })).toBe(280)
    // En Normal el golpe se estira ×1,5 desde diciembre de 2026 para poder seguirlo.
    expect(eventDuration(attack, { animationSpeed: 1, reducedMotion: false })).toBe(600)
  })
  it('mantiene un mínimo visible y una duración breve con movimiento reducido', () => {
    expect(eventDuration({ ...attack, durationMs: 20 }, { animationSpeed: 2, reducedMotion: false })).toBe(70)
    expect(eventDuration(attack, { animationSpeed: 1, reducedMotion: true })).toBe(40)
  })
})

describe('ritmo de cadenas largas (mejora 21)', () => {
  const base = { id: 'x', durationMs: 600 } as const
  it('aprieta los efectos secundarios solo con seis o más eventos detrás', async () => {
    const { chainScale } = await import('./eventTiming')
    expect(chainScale({ ...base, type: 'destroy' } as never, 3)).toBe(1)
    expect(chainScale({ ...base, type: 'destroy' } as never, 8)).toBeCloseTo(6 / 9)
    expect(chainScale({ ...base, type: 'damage' } as never, 40)).toBe(0.6)
  })
  it('nunca aprieta ataques, hechizos lanzados ni invocaciones', async () => {
    const { chainScale } = await import('./eventTiming')
    expect(chainScale({ ...base, type: 'attack' } as never, 20)).toBe(1)
    expect(chainScale({ ...base, type: 'summon' } as never, 20)).toBe(1)
    expect(chainScale({ ...base, type: 'spell', cast: true } as never, 20)).toBe(1)
  })
})
