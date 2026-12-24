import { beforeEach, describe, expect, it } from 'vitest'
import { createBackup, readBackup, restoreBackup, summarizeBackup } from './backup'

/** Almacén de mentira con el sitio justo que se le diga. */
const storage = (limit = Infinity): Storage => {
  const data = new Map<string, string>()
  const used = () => [...data.values()].reduce((sum, value) => sum + value.length, 0)
  return {
    get length() { return data.size }, key: (index: number) => [...data.keys()][index] ?? null,
    getItem: (key: string) => data.get(key) ?? null, removeItem: (key: string) => { data.delete(key) }, clear: () => data.clear(),
    setItem: (key: string, value: string) => { if (used() - (data.get(key)?.length ?? 0) + value.length > limit) throw new Error('sin sitio'); data.set(key, value) },
  }
}
const dump = (from: Storage) => Object.fromEntries(Array.from({ length: from.length }, (_, index) => from.key(index)!).map((key) => [key, from.getItem(key)]))

describe('copia de seguridad', () => {
  let here: Storage
  beforeEach(() => {
    here = storage()
    here.setItem('cronicas-nexo-coleccion', JSON.stringify({ state: { owned: { a: 1, b: 2 } }, version: 1 }))
    here.setItem('cronicas-nexo-mazos', JSON.stringify({ state: { lists: [{}] }, version: 1 }))
    here.setItem('cronicas-nexo-sala', '{"code":"X"}')
    here.setItem('otra-web', 'no es nuestro')
  })

  it('va y vuelve entera por un archivo, sin la sala abierta ni lo que no es del juego', () => {
    const file = JSON.stringify(createBackup(here))
    expect(file).not.toContain('otra-web')
    expect(file).not.toContain('cronicas-nexo-sala')
    const there = storage()
    there.setItem('cronicas-nexo-liga', 'vieja')
    there.setItem('otra-web', 'se queda')
    expect(restoreBackup(readBackup(file)!, there)).toBe(true)
    expect(dump(there)).toEqual({
      'otra-web': 'se queda', 'cronicas-nexo-coleccion': here.getItem('cronicas-nexo-coleccion'), 'cronicas-nexo-mazos': here.getItem('cronicas-nexo-mazos'),
    })
  })

  it('si no cabe, no se pierde lo que había', () => {
    const small = storage(60)
    small.setItem('cronicas-nexo-coleccion', 'lo mío')
    small.setItem('cronicas-nexo-records', 'mis partidas')
    const before = dump(small)
    expect(restoreBackup(createBackup(here), small)).toBe(false)
    expect(dump(small)).toEqual(before)
  })

  it('cuenta lo que lleva dentro y aguanta datos ilegibles', () => {
    expect(summarizeBackup(createBackup(here))).toEqual({ cards: 2, decks: 1, matches: 0 })
    here.setItem('cronicas-nexo-coleccion', 'roto')
    expect(summarizeBackup(createBackup(here)).cards).toBe(0)
  })

  it('rechaza lo que no es una copia o trae claves de fuera', () => {
    for (const text of ['', '{}', '[1]', '{"format":"cronicas-nexo-copia","savedAt":"x","entries":{}}', '{"format":"cronicas-nexo-copia","savedAt":"x","entries":{"token":"y"}}']) expect(readBackup(text)).toBeUndefined()
  })
})
