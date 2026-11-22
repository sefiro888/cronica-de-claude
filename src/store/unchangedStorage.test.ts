import { afterEach, expect, it, vi } from 'vitest'
import { unchangedStorage } from './unchangedStorage'

afterEach(() => { vi.restoreAllMocks(); localStorage.clear() })

it('omite presentación repetida y guarda inmediatamente los cambios reales', () => {
  const storage = unchangedStorage<{ match: { turn: number } }>()
  const write = vi.spyOn(Storage.prototype, 'setItem')
  const match = { turn: 1 }
  storage.setItem('partida', { state: { match }, version: 2 })
  storage.setItem('partida', { state: { match }, version: 2 })
  expect(write).toHaveBeenCalledTimes(1)
  storage.setItem('partida', { state: { match: { turn: 2 } }, version: 2 })
  expect(storage.getItem('partida')).toEqual({ state: { match: { turn: 2 } }, version: 2 })
  expect(write).toHaveBeenCalledTimes(2)
  storage.removeItem('partida')
  storage.setItem('partida', { state: { match }, version: 2 })
  expect(storage.getItem('partida')).toEqual({ state: { match }, version: 2 })
})

it('reintenta una escritura que falló', () => {
  const storage = unchangedStorage<{ turn: number }>()
  const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => { throw new Error('cuota') })
  const value = { state: { turn: 2 }, version: 2 }
  expect(() => storage.setItem('partida', value)).toThrow('cuota')
  storage.setItem('partida', value)
  expect(write).toHaveBeenCalledTimes(2)
  expect(storage.getItem('partida')).toEqual(value)
})
