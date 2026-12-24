import { describe, expect, it } from 'vitest'
import { PLAYABLE_FACTIONS } from '../game'
import { PEOPLE_BOOKS, openPages } from './peopleBooks'

describe('el libro de cada pueblo', () => {
  it('todos los pueblos jugables tienen sus cuatro páginas escritas', () => {
    for (const { id } of PLAYABLE_FACTIONS) {
      expect(PEOPLE_BOOKS[id], id).toHaveLength(4)
      for (const { title, text } of PEOPLE_BOOKS[id]) {
        expect(title.length, id).toBeGreaterThan(3)
        // Tiene que caber en una página a 975 × 810 sin barra de desplazamiento.
        expect(text.length, `${id}: ${title}`).toBeGreaterThan(150)
        expect(text.length, `${id}: ${title}`).toBeLessThan(330)
      }
    }
  })
  it('la primera se lee siempre y las demás, ganando', () => {
    expect([0, 1, 2, 3, 5, 6, 40].map(openPages)).toEqual([1, 2, 2, 3, 3, 4, 4])
  })
})
