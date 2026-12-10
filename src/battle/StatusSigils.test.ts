import { describe, expect, it } from 'vitest'
import { activeSigils } from './StatusSigils'

describe('iconos de estado flotantes (mejora 222)', () => {
  it('muestra los estados activos en orden fijo y sin repetir', () => {
    expect(activeSigils({ statuses: [
      { kind: 'cursed', amount: 1 }, { kind: 'frozen', expiresOnTurn: 9 }, { kind: 'shielded', amount: 1 }, { kind: 'shielded', amount: 2 },
    ] }, 6)).toEqual(['frozen', 'shielded', 'cursed'])
  })

  it('oculta los estados caducados y los escudos vacíos', () => {
    expect(activeSigils({ statuses: [{ kind: 'frozen', expiresOnTurn: 6 }, { kind: 'shielded', amount: 0 }] }, 6)).toEqual([])
  })
})
