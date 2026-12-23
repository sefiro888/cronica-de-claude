import { beforeEach, describe, expect, it } from 'vitest'
import { buildCrashReport, noteError } from './crashReport'

describe('F58 · informe de error', () => {
  beforeEach(() => localStorage.clear())

  it('junta los últimos fallos, los ajustes y la cinta de la partida', () => {
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { graphicsQuality: 'low' }, version: 7 }))
    localStorage.setItem('cronicas-nexo-cinta', JSON.stringify({ state: { opening: { seed: 9 }, moves: [] }, version: 1 }))
    for (let index = 0; index < 30; index += 1) noteError(new Error(`fallo ${index}`), '/battle')
    noteError('un texto suelto')
    const report = buildCrashReport()
    expect(report.errors).toHaveLength(20)
    expect(report.errors.at(-1)?.message).toBe('un texto suelto')
    expect(report.errors.at(-2)).toMatchObject({ message: 'Error: fallo 29', where: '/battle' })
    expect(report.preferences).toEqual({ graphicsQuality: 'low' })
    expect(report.tape).toEqual({ opening: { seed: 9 }, moves: [] })
  })

  it('sale igual con lo guardado roto o vacío', () => {
    localStorage.setItem('cronicas-nexo-preferences', '{roto')
    expect(() => buildCrashReport()).not.toThrow()
    expect(buildCrashReport().tape).toBeUndefined()
  })
})
