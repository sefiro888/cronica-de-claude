import { closeSync, existsSync, openSync, readSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { CARDS, COMMANDERS } from '../game'
import { miniArt, setAssetSwaps } from './assets'

/** Ancho de un WebP leyendo solo su cabecera: son 1.443 archivos y abrirlos enteros tardaría. */
const webpWidth = (path: string): number => {
  const head = Buffer.alloc(30), file = openSync(path, 'r')
  readSync(file, head, 0, 30, 0)
  closeSync(file)
  const kind = head.toString('latin1', 12, 16)
  if (kind === 'VP8X') return head.readUIntLE(24, 3) + 1
  return kind === 'VP8L' ? (head.readUInt32LE(21) & 0x3fff) + 1 : head.readUInt16LE(26) & 0x3fff
}

describe('F60 · miniaturas', () => {
  afterEach(() => setAssetSwaps(new Map()))

  it('toda ilustración de carta tiene la suya (si falta: python tools/arte/miniaturas.py)', () => {
    const missing = CARDS.map(({ art }) => art.webp.replace('/cards/art/', '/cards/art-mini/')).filter((path) => !existsSync(join(process.cwd(), 'public', path)))
    expect(missing).toEqual([])
  })

  it('la de la mesa pesa poco y la completa existe siempre (si no: python tools/arte/aligerar.py)', () => {
    const paths = [...CARDS, ...COMMANDERS].map(({ art }) => join(process.cwd(), 'public', art.webp))
    expect(paths.filter((path) => webpWidth(path) > 640)).toEqual([])
    expect(paths.filter((path) => !existsSync(path.replace(/([\\/])art([\\/])/, '$1art-full$2')))).toEqual([])
  })

  it('una lámina alternativa se enseña a su tamaño', () => {
    const path = CARDS[0]!.art.webp
    expect(miniArt(path)).toContain('/cards/art-mini/')
    setAssetSwaps(new Map([[path, '/assets/cards/variantes/otra.webp']]))
    expect(miniArt(path)).toContain('/cards/variantes/otra.webp')
  })
})
