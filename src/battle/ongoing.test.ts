import { describe, expect, it } from 'vitest'
import { applyAction, settleHandChoices } from '../game'
import { field, unit } from '../game/cardTestKit'
import { groupOngoing, ongoingEffects } from './ongoing'

const table = () => field({ faction: 'order', board: [
  unit('mia', 'oso-forestal', 'player', 3, 6, { attackModifier: 2 }),
  unit('otra', 'oso-forestal', 'player', 4, 6, { attackModifier: 2 }),
  unit('rival', 'oso-forestal', 'ai', 3, 1, { statuses: [{ kind: 'frozen', expiresOnTurn: 7 }] }),
], state: { mist: [{ position: { x: 0, y: 4 }, creator: 'player' }] } })

describe('efectos en marcha', () => {
  it('dice qué está activo, a quién y hasta cuándo', () => {
    const effects = ongoingEffects(table(), 'player')
    expect(effects.find(({ key }) => key === 'rival-frozen')).toMatchObject({ tone: 'good', until: 'hasta acabar el turno del rival' })
    expect(effects.find(({ key }) => key === 'mia-ataque')).toMatchObject({ tone: 'good', until: 'hasta acabar este turno', what: '+2 de Ataque prestado' })
    expect(effects.find(({ key }) => key === 'niebla-0')).toMatchObject({ until: 'hasta acabar el turno del rival', where: 'A5' })
  })

  it('el mismo estado se cuenta al revés desde el otro lado de la mesa', () => {
    expect(ongoingEffects(table(), 'ai').find(({ key }) => key === 'rival-frozen')).toMatchObject({ tone: 'warn', until: 'hasta acabar tu próximo turno' })
  })

  it('lo que anuncia se acaba de verdad cuando dice', () => {
    let state = table()
    const pass = () => {
      const result = applyAction(state, { type: 'end-turn', playerId: state.activePlayer })
      if (!result.ok) throw new Error('no se pudo pasar')
      state = settleHandChoices(result.state)
    }
    const left = () => ongoingEffects(state, 'player').map(({ key }) => key)
    pass()
    expect(left()).toEqual(expect.arrayContaining(['rival-frozen', 'niebla-0']))
    expect(left()).not.toContain('mia-ataque')
    pass()
    expect(left()).not.toContain('rival-frozen')
    expect(left()).not.toContain('niebla-0')
  })

  it('cuenta la Guardia prestada, el Atajo y la red unida, y hasta cuándo', () => {
    const base = table()
    const state = { ...base, board: base.board.map((piece) => piece.instanceId === 'mia' ? { ...piece, grantedGuard: 'round' as const } : piece),
      players: { ...base.players, player: { ...base.players.player, shortcutTurn: base.turn, networkUnitedUntil: base.turn + 2 } } }
    const until = (key: string) => ongoingEffects(state, 'player').find((effect) => effect.key === key)?.until
    expect(until('mia-guardia')).toBe('hasta acabar el turno del rival')
    expect(until('player-atajo')).toBe('hasta acabar este turno')
    expect(until('player-red')).toBe('hasta acabar tu próximo turno')
  })

  it('junta en una línea lo que comparten varias unidades', () => {
    const groups = groupOngoing(ongoingEffects(table(), 'player'))
    expect(groups.find(({ what }) => what.includes('prestado'))?.where).toHaveLength(2)
  })
})
