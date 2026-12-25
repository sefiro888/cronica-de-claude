import { describe, expect, it } from 'vitest'
import { PLAYABLE_FACTIONS } from '../game'
import { sampleMatch } from './sampleMatch'

describe('F25 · partida de ejemplo', () => {
  it.each(PLAYABLE_FACTIONS.map(({ id }) => id))('%s: se juega entera, siempre igual y explica algo', (faction) => {
    const frames = [...sampleMatch(faction)]
    expect(frames[frames.length - 1]!.title).toMatch(/^Gana /)
    expect(frames.length).toBeGreaterThan(15)
    expect(frames.some(({ lesson }) => lesson)).toBe(true)
    // Cada término se explica una sola vez: repetirlo cansaría.
    const terms = frames.flatMap(({ lesson }) => (lesson ? [lesson.term] : []))
    expect(new Set(terms).size).toBe(terms.length)
    expect(frames.map(({ caption }) => caption).join(' ')).not.toMatch(/undefined|NaN/)
  // Son partidas enteras: con el ordenador ocupado, alguna pasa de los 5 s de serie.
  }, 30_000)

  it('es determinista', () => {
    expect([...sampleMatch('fury')]).toEqual([...sampleMatch('fury')])
  })
})
