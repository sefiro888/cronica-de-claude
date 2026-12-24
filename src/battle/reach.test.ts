import { describe, expect, it } from 'vitest'
import { field, unit } from '../game/cardTestKit'
import { reachSummary, whoReachesCell, whoReachesTarget } from './reach'

const table = () => field({ faction: 'order', board: [
  unit('cerca', 'oso-forestal', 'player', 3, 4),
  unit('lejos', 'oso-forestal', 'player', 3, 6),
  unit('cansada', 'oso-forestal', 'player', 2, 3, { attackedThisTurn: true, movedThisTurn: true }),
  unit('rival', 'oso-forestal', 'ai', 3, 3),
] })
const rival = (state = table()) => ({ piece: state.board.find(({ instanceId }) => instanceId === 'rival')! })

describe('¿quién llega aquí?', () => {
  it('separa a la que ya puede golpear de la que tiene que acercarse', () => {
    const far = table()
    // Con la de delante cerrando el paso, la de detrás rodea si le da el movimiento.
    const reachers = whoReachesTarget(far, 'player', rival(far))
    expect(reachers.find(({ pieceId }) => pieceId === 'cerca')).toEqual({ pieceId: 'cerca', how: 'now' })
    expect(reachers.some(({ pieceId }) => pieceId === 'cansada')).toBe(false)
  })

  it('cuenta el golpe tras moverse haciendo el movimiento de verdad', () => {
    const state = { ...table(), board: table().board.filter(({ instanceId }) => instanceId !== 'cerca').map((piece) => piece.instanceId === 'lejos' ? { ...piece, position: { x: 3, y: 5 } } : piece) }
    expect(whoReachesTarget(state, 'player', rival(state))).toEqual([{ pieceId: 'lejos', how: 'moving' }])
  })

  it('en una casilla vacía dice quién puede ir andando', () => {
    expect(whoReachesCell(table(), 'player', { x: 4, y: 4 }).map(({ pieceId }) => pieceId)).toEqual(['cerca'])
    expect(whoReachesCell(table(), 'player', { x: 7, y: 0 })).toEqual([])
  })

  it('al Nexo solo llegan las que están a tiro', () => {
    const state = { ...table(), board: [unit('asalto', 'oso-forestal', 'player', 4, 1), unit('casa', 'oso-forestal', 'player', 4, 7)] }
    expect(whoReachesTarget(state, 'player', 'nexus').map(({ pieceId }) => pieceId)).toEqual(['asalto'])
  })

  it('lo resume en una frase', () => {
    expect(reachSummary([], 'enemy')).toBe('Nadie tuyo puede golpearle este turno')
    expect(reachSummary([{ pieceId: 'a', how: 'now' }, { pieceId: 'b', how: 'moving' }, { pieceId: 'c', how: 'moving' }], 'enemy')).toBe('1 puede golpear ya · 2 más si se mueven antes')
    expect(reachSummary([{ pieceId: 'a', how: 'walk' }], 'cell')).toBe('1 unidad tuya llega aquí')
  })
})
