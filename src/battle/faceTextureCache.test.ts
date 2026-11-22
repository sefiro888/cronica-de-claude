import { afterEach, expect, it, vi } from 'vitest'
import { CanvasTexture } from 'three'
import { FaceTextureCache } from './faceTextureCache'

afterEach(() => { vi.useRealTimers() })

it('comparte solo la misma imagen y la libera tras la última copia', () => {
  vi.useFakeTimers()
  const cache = new FaceTextureCache()
  const create = vi.fn(() => new CanvasTexture())
  const full = cache.get('carta-vida-3', create)
  const dispose = vi.spyOn(full, 'dispose')
  expect(cache.get('carta-vida-3', create)).toBe(full)
  const damaged = cache.get('carta-vida-1', create)
  expect(damaged).not.toBe(full)
  expect(create).toHaveBeenCalledTimes(2)
  cache.retain('carta-vida-3', full)
  cache.retain('carta-vida-3', full)
  cache.release('carta-vida-3', full)
  vi.runAllTimers()
  expect(dispose).not.toHaveBeenCalled()
  cache.release('carta-vida-3', full)
  vi.runAllTimers()
  expect(dispose).toHaveBeenCalledOnce()
  cache.dispose()
})

it('no libera la imagen si otra copia vuelve a usarla antes del siguiente turno', () => {
  vi.useFakeTimers()
  const cache = new FaceTextureCache()
  const texture = cache.get('carta', () => new CanvasTexture())
  const dispose = vi.spyOn(texture, 'dispose')
  cache.retain('carta', texture)
  cache.release('carta', texture)
  expect(cache.get('carta', () => new CanvasTexture())).toBe(texture)
  cache.retain('carta', texture)
  vi.runAllTimers()
  expect(dispose).not.toHaveBeenCalled()
  cache.release('carta', texture)
  vi.runAllTimers()
  expect(dispose).toHaveBeenCalledOnce()
})
