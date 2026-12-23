import { beforeEach, describe, expect, it } from 'vitest'
import { shouldOpen, useOpening } from './openingStore'

const portada = { enabled: true, reducedMotion: false, seen: false, path: '/', automated: false, forced: false }

describe('presentación de apertura', () => {
  beforeEach(() => { sessionStorage.clear(); useOpening.setState({ stage: 'closed' }) })

  it('sale al entrar por la portada', () => { expect(shouldOpen(portada)).toBe(true) })

  it('no interrumpe a quien llega por un enlace, la apagó, pide menos movimiento o ya la vio', () => {
    expect(shouldOpen({ ...portada, path: '/battle' })).toBe(false)
    expect(shouldOpen({ ...portada, enabled: false })).toBe(false)
    expect(shouldOpen({ ...portada, reducedMotion: true })).toBe(false)
    expect(shouldOpen({ ...portada, seen: true })).toBe(false)
    expect(shouldOpen({ ...portada, automated: true })).toBe(false)
  })

  it('se puede pedir a mano aunque esté apagada', () => {
    expect(shouldOpen({ ...portada, enabled: false, reducedMotion: true, forced: true })).toBe(true)
  })

  it('una vez cerrada no vuelve a salir en la misma visita', () => {
    const { begin, close } = useOpening.getState()
    begin(portada)
    expect(useOpening.getState().stage).toBe('gate')
    close()
    begin(portada)
    expect(useOpening.getState().stage).toBe('closed')
  })
})
