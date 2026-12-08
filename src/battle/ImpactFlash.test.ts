import { describe, expect, it } from 'vitest'
import type { AnimationEvent } from '../game'
import { impactFlashFor } from './ImpactFlash'

const event = (partial: Partial<AnimationEvent> & { type: AnimationEvent['type'] }): AnimationEvent => ({ id: 'e', durationMs: 300, ...partial })

describe('destello de impacto', () => {
  it('reserva el destello a los golpes que importan', () => {
    expect(impactFlashFor(event({ type: 'damage', amount: 1 }))).toBeUndefined()
    expect(impactFlashFor(event({ type: 'draw' }))).toBeUndefined()
    expect(impactFlashFor(undefined)).toBeUndefined()
  })

  it('un golpazo destella más fuerte y más largo que un golpe medio', () => {
    const medium = impactFlashFor(event({ type: 'damage', amount: 3 }))!
    const heavy = impactFlashFor(event({ type: 'damage', amount: 8 }))!
    expect(heavy.strength).toBeGreaterThan(medium.strength)
    expect(heavy.durationMs).toBeGreaterThan(medium.durationMs)
  })

  it('el golpe al Nexo es el más intenso', () => {
    const nexus = impactFlashFor(event({ type: 'nexus-damage', amount: 2 }))!
    const heavy = impactFlashFor(event({ type: 'damage', amount: 10 }))!
    expect(nexus.strength).toBeGreaterThan(heavy.strength)
  })
})
