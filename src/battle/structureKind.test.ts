import { describe, expect, it } from 'vitest'
import { CARDS } from '../game'
import { liveliness, structureKind, type StructureKind } from './structureKind'

const structures = CARDS.filter((card) => card.type === 'structure')

describe('G38 · estructuras con vida', () => {
  it('toda estructura tiene la suya y ninguna unidad la tiene', () => {
    const count = new Map<StructureKind, number>()
    for (const card of structures) {
      const kind = structureKind(card.id)
      expect(kind, card.id).toBeDefined()
      count.set(kind!, (count.get(kind!) ?? 0) + 1)
    }
    // Si un tipo se come a los demás, todas las mesas se verían igual.
    expect(count.size).toBe(6)
    for (const [kind, total] of count) expect(total, kind).toBeLessThan(structures.length / 2)
    expect(CARDS.filter((card) => card.type !== 'structure').every((card) => structureKind(card.id) === undefined)).toBe(true)
  })

  it('manda lo que es, no cómo se llama', () => {
    expect(structureKind('torre-del-tambor')).toBe('guardia')
    expect(structureKind('forja-carmesi')).toBe('obra')
    expect(structureKind('cripta-olvidada')).toBe('cripta')
    expect(structureKind('arboleda-sagrada')).toBe('vivo')
  })

  it('se apaga con la Vida, pero no del todo hasta que cae', () => {
    expect(liveliness(6, 6)).toBe(1)
    expect(liveliness(3, 6)).toBe(0.5)
    expect(liveliness(1, 40)).toBe(0.25)
    expect(liveliness(9, 6)).toBe(1)
  })
})
