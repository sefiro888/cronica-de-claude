import { describe, expect, it } from 'vitest'
import { applyAction, CARDS, type GameAction, type MatchState } from '../game'
import { field, unit } from '../game/cardTestKit'
import { finaleLine, finaleMark, finaleOf, finaleText, type Finale } from './finale'
import { isSeal, markPaths } from '../pages/battle/finaleMarks'

const finish = (state: MatchState, action: GameAction) => {
  const result = applyAction({ ...state, animations: [] }, action)
  if (!result.ok) throw new Error(result.error?.message)
  expect(result.state.winner).toBe('player')
  return { after: result.state, told: finaleOf(state, result.state, result.state.animations, action)!, seen: finaleOf(state, result.state, result.state.animations)! }
}

describe('G35 · un final para cada forma de ganar', () => {
  it('sabe qué unidad ha dado el último golpe, también en una sala donde solo llega lo que pasó', () => {
    const state = field({ faction: 'fury', ai: { nexusHealth: 3 }, player: { nexusHealth: 2 }, board: [unit('d', 'dragon-caldera', 'player', 3, 0)] })
    const { after, told, seen } = finish(state, { type: 'attack-nexus', playerId: 'player', attackerId: 'd' })
    expect(told).toMatchObject({ kind: 'golpe', cardId: 'dragon-caldera', winner: 'player', left: 2 })
    expect(seen).toEqual(told)
    expect(finaleMark(told)).toBe('breath')
    // Con dos de Vida, por los pelos: se dice a los dos, cada uno desde su lado.
    expect(finaleText(told, after, 'player')).toMatchObject({ over: 'Por los pelos', title: 'Dragón de la Caldera' })
    expect(finaleText(told, after, 'player').line).toContain('A ti te quedaban 2 de Vida.')
    expect(finaleText(told, after, 'ai').line).toContain('Al rival le quedaban 2 de Vida.')
  })

  it('distingue el hechizo que remata', () => {
    const spell = CARDS.find((card) => card.type === 'instant' && card.effects.length === 1 && card.effects[0]?.kind === 'damage-enemy-nexus')!
    const state = field({ faction: spell.faction, ai: { nexusHealth: 1 }, hand: [spell.id] })
    const card = state.players.player.hand.find(({ cardId }) => cardId === spell.id)!
    const { told, seen } = finish(state, { type: 'play-card', playerId: 'player', cardInstanceId: card.instanceId, target: { kind: 'none' } })
    expect(told).toMatchObject({ kind: 'conjuro', cardId: spell.id })
    expect(seen.kind).toBe('conjuro')
    expect(finaleMark(told)).toBe('seal')
  })

  it('no inventa un final si la partida sigue o ya había terminado', () => {
    const state = field({ faction: 'fury', board: [unit('d', 'dragon-caldera', 'player', 3, 0)] })
    expect(finaleOf(state, state, [])).toBeUndefined()
    const over = { ...state, winner: 'player' as const }
    expect(finaleOf(over, over, [])).toBeUndefined()
  })

  it('cada desenlace tiene su texto y su marca, ganando y perdiendo', () => {
    const match = field({ faction: 'fury', rival: 'olimpo' })
    const base = { winner: 'player', left: 20, amount: 4 } as const
    const all: Finale[] = [
      { ...base, kind: 'golpe', cardId: 'dragon-caldera' }, { ...base, kind: 'conjuro', cardId: 'dragon-caldera' }, { ...base, kind: 'llegada', cardId: 'dragon-caldera' },
      { ...base, kind: 'orden' }, { ...base, kind: 'goteo' }, { ...base, kind: 'agotamiento' }, { ...base, kind: 'centro' }, { ...base, kind: 'ruina' },
    ]
    const seen = new Set<string>()
    for (const finale of all) {
      for (const me of ['player', 'ai'] as const) {
        const { over, title, line } = finaleText(finale, match, me)
        for (const text of [over, title, line, finaleLine(finale, me)]) expect(text).toMatch(/^[\p{Lu}«¡¿0-9].+/u)
        seen.add(`${over}${me}`)
      }
      const mark = finaleMark(finale)
      if (mark !== 'ash' && !isSeal(mark)) expect(markPaths(mark).length).toBeGreaterThan(0)
      for (const path of markPaths(mark)) expect(path).not.toMatch(/NaN|undefined/)
    }
    expect(seen.size).toBe(all.length * 2)
  })
})
