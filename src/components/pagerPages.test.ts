import { describe, expect, it } from 'vitest'
import { pagerPages } from './pagerPages'

const shown = (page: number, count: number) => pagerPages(page, count).map((entry) => (entry === 'gap' ? '…' : entry + 1)).join(' ')

describe('páginas que enseña el paginador', () => {
  it('las enseña todas si caben', () => {
    expect(shown(0, 3)).toBe('1 2 3')
    expect(shown(6, 7)).toBe('1 2 3 4 5 6 7')
  })

  it('siempre deja a mano la primera, la última y las vecinas', () => {
    expect(shown(0, 63)).toBe('1 2 3 4 5 … 63')
    expect(shown(3, 63)).toBe('1 2 3 4 5 … 63')
    expect(shown(4, 63)).toBe('1 … 4 5 6 … 63')
    expect(shown(58, 63)).toBe('1 … 58 59 60 … 63')
    expect(shown(59, 63)).toBe('1 … 59 60 61 62 63')
    expect(shown(62, 63)).toBe('1 … 59 60 61 62 63')
  })

  it('no cambia de ancho al avanzar: «Siguiente» se queda bajo el ratón', () => {
    for (let page = 0; page < 41; page += 1) expect(pagerPages(page, 41)).toHaveLength(7)
  })
})
