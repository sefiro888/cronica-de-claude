import { describe, expect, it } from 'vitest'
import { FESTIVALS, festivalAt } from './festivals'

const on = (month: number, day: number) => festivalAt(new Date(2026, month - 1, day))?.id

describe('G34 · fiestas del calendario', () => {
  it('cada una sale en sus fechas, y las que cruzan el año no se cortan en enero', () => {
    expect([on(12, 7), on(12, 8), on(12, 24), on(1, 7), on(1, 8)]).toEqual([undefined, 'noche-blanca', 'noche-blanca', 'noche-blanca', undefined])
    expect([on(6, 19), on(6, 23), on(6, 27)]).toEqual([undefined, 'hogueras', undefined])
    expect([on(10, 24), on(10, 31), on(11, 2), on(11, 3)]).toEqual([undefined, 'faroles', 'faroles', undefined])
  })
  it('Fin de Año gana a la Noche Blanca, que la rodea', () => {
    expect([on(12, 30), on(12, 31), on(1, 1), on(1, 2)]).toEqual(['noche-blanca', 'fuegos', 'fuegos', 'noche-blanca'])
  })
  it('todas tienen nombre y cuento', () => {
    for (const { name, tale } of FESTIVALS) { expect(name).toMatch(/^La Noche/); expect(tale.length).toBeGreaterThan(60) }
  })
})
