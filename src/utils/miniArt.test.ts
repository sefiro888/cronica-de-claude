import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { CARDS } from '../game'
import { miniArt, setAssetSwaps } from './assets'

describe('F60 · miniaturas', () => {
  afterEach(() => setAssetSwaps(new Map()))

  it('toda ilustración de carta tiene la suya (si falta: python tools/arte/miniaturas.py)', () => {
    const missing = CARDS.map(({ art }) => art.webp.replace('/cards/art/', '/cards/art-mini/')).filter((path) => !existsSync(join(process.cwd(), 'public', path)))
    expect(missing).toEqual([])
  })

  it('una lámina alternativa se enseña a su tamaño', () => {
    const path = CARDS[0]!.art.webp
    expect(miniArt(path)).toContain('/cards/art-mini/')
    setAssetSwaps(new Map([[path, '/assets/cards/variantes/otra.webp']]))
    expect(miniArt(path)).toContain('/cards/variantes/otra.webp')
  })
})
