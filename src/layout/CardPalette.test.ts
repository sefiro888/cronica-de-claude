import { describe, expect, it } from 'vitest'
import { searchCards } from './CardPalette'

describe('paleta de cartas (Ctrl+K)', () => {
  it('encuentra cartas sin tildes y pone primero las que empiezan por el texto', () => {
    const results = searchCards('dragon')
    expect(results.length).toBeGreaterThan(0)
    expect(results[0]!.name.toLocaleLowerCase('es').startsWith('drag')).toBe(true)
  })

  it('un texto vacío no devuelve nada y nunca pasa del límite', () => {
    expect(searchCards('  ')).toEqual([])
    expect(searchCards('a', 5).length).toBeLessThanOrEqual(5)
  })
})
