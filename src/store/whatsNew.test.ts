import { beforeEach, describe, expect, it } from 'vitest'
import { RELEASE_NOTES } from '../pages/home/releaseNotes'
import { daysAgo, freshItems, noteKey, useWhatsNew } from './whatsNew'

const notes = [{ items: ['Nueva: una', 'Nueva: dos'] }, { items: ['Vieja'] }]

beforeEach(() => useWhatsNew.setState({ seen: undefined, shown: [] }))

describe('G50 · lo nuevo desde tu última partida', () => {
  it('la primera vez cuenta lo último; después, solo lo que no se ha enseñado', () => {
    expect(freshItems(notes, undefined)).toEqual(['Nueva: una', 'Nueva: dos'])
    useWhatsNew.getState().show(notes.flatMap(({ items }) => items))
    useWhatsNew.getState().settle()
    expect(freshItems(notes, useWhatsNew.getState().seen)).toEqual([])
    const later = [{ items: ['Nueva: tres', ...notes[0]!.items] }, notes[1]!]
    expect(freshItems(later, useWhatsNew.getState().seen)).toEqual(['Nueva: tres'])
  })

  it('jugar sin haber pasado por Inicio no da nada por leído', () => {
    useWhatsNew.getState().settle()
    expect(useWhatsNew.getState().seen).toBeUndefined()
  })

  it('no hay dos novedades con la misma huella', () => {
    const items = RELEASE_NOTES.flatMap((note) => note.items)
    expect(new Set(items.map(noteKey)).size).toBe(items.length)
  })

  it('cuenta días de calendario', () => {
    const now = new Date(2026, 11, 24, 0, 30).getTime()
    expect(daysAgo(new Date(2026, 11, 24, 0, 5).getTime(), now)).toBe('hoy')
    expect(daysAgo(new Date(2026, 11, 23, 23, 50).getTime(), now)).toBe('ayer')
    expect(daysAgo(new Date(2026, 11, 19, 12).getTime(), now)).toBe('hace 5 días')
  })
})
