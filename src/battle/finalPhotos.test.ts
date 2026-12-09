import { beforeEach, describe, expect, it } from 'vitest'
import { freshFinalPhoto, loadFinalPhotos, saveFinalPhoto } from './finalPhotos'

describe('fotos del desenlace', () => {
  beforeEach(() => localStorage.clear())
  it('guarda solo las seis últimas, la más reciente primero', () => {
    for (let index = 0; index < 8; index += 1) saveFinalPhoto({ takenAt: index, won: true, image: `data:${index}` })
    const photos = loadFinalPhotos()
    expect(photos).toHaveLength(6)
    expect(photos[0]!.image).toBe('data:7')
  })
  it('el resumen solo muestra una foto recién tomada', () => {
    saveFinalPhoto({ takenAt: 1000, won: false, image: 'data:x' })
    expect(freshFinalPhoto(5000)?.image).toBe('data:x')
    expect(freshFinalPhoto(1000 + 60_000)).toBeUndefined()
  })
  it('ignora datos corruptos', () => {
    localStorage.setItem('cronicas-nexo-fotos-finales', '{roto')
    expect(loadFinalPhotos()).toEqual([])
  })
})
