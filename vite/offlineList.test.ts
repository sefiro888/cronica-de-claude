import { readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { KEPT, offlineFiles } from './offlineList'

describe('jugar sin internet', () => {
  const files = offlineFiles().map(([path]) => path)

  it('cada caja tiene sitio para todo lo suyo: si no, al guardar las últimas se borran las primeras', () => {
    for (const { cacheName, urlPattern, maxEntries } of KEPT) {
      const own = files.filter((path) => urlPattern.test(`/${path}`))
      expect(own.length, cacheName).toBeGreaterThan(0)
      expect(own.length, cacheName).toBeLessThan(maxEntries)
    }
  })

  it('no se deja ninguna carpeta del juego: una partida sin su escenario no llega a abrirse', () => {
    const folders = readdirSync('public/assets').filter((name) => !name.includes('.') && name !== 'intro')
    for (const folder of folders) expect(files.some((path) => path.startsWith(`assets/${folder}/`)), folder).toBe(true)
  })

  it('deja fuera la película de apertura y los carteles: pesan más que el resto del juego', () => {
    expect(files.filter((path) => /\/intro\/|art-full|\.mp4$/.test(path))).toEqual([])
  })
})
