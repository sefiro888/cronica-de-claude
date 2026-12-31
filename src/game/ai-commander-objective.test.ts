import { describe, expect, it } from 'vitest'
import { field, unit } from './cardTestKit'
import { commanderCardId } from './battleCards'
import { chooseBaselineAiAction, chooseNextAiAction, incomingNexusDamage } from './ai'
import { genieCardIsUseful } from './aiGenios'
import { CARD_BY_ID } from './cards'
import { applyAction } from './engine'
import { lethalAction, strategicValue } from './aiStrategy'
import { objectiveDistance } from './aiObjective'
import type { BoardPiece, MatchState, PlayerId } from './types'

const leader = (state: MatchState, owner: PlayerId, x: number, y: number, hp = 35): BoardPiece => ({
  instanceId: `commander-${owner}`, cardId: commanderCardId(state.players[owner].commanderId), commander: true,
  owner, position: { x, y }, currentHealth: hp, attackModifier: 0, movedThisTurn: true, attackedThisTurn: true, enteredOnTurn: 1, statuses: [],
})

describe('IA: persigue al comandante, no al Nexo vacío', () => {
  it.each(['player', 'ai'] as const)('el bando %s vuelve desde el fondo para buscar al comandante rival', me => {
    const rival = me === 'player' ? 'ai' : 'player'
    const base = field({ faction: 'genios', rival: 'licantropos', hand: [], player: { resources: [] }, state: { commanderTrial: true, activePlayer: me } })
    const y = me === 'player' ? 0 : 7
    const targetY = me === 'player' ? 6 : 1
    const hunter = unit('cazadora', 'genios-ifrit-encadenado', me, 3, y)
    const state = { ...base, board: [hunter, leader(base, rival, 3, targetY)] }
    const action = chooseNextAiAction(state, new Set(), 'normal', me, { maxSimulations: 24 })
    expect(action.type).toBe('move')
    const after = applyAction(state, action)
    expect(after.ok).toBe(true)
    expect(objectiveDistance(after.state, me, after.state.board[0]!.position)).toBeLessThan(objectiveDistance(state, me, hunter.position))
  })

  it('un paso hacia el comandante cuenta más que seguir hacia su Nexo vacío', () => {
    const base = field({ faction: 'genios', state: { commanderTrial: true } })
    const target = leader(base, 'ai', 5, 6)
    const army = unit('propia', 'genios-ifrit-encadenado', 'player', 3, 3)
    const state = { ...base, board: [army, target] }
    const nearer = { ...state, board: [{ ...army, position: { x: 4, y: 3 } }, target] }
    const wrongWay = { ...state, board: [{ ...army, position: { x: 3, y: 2 } }, target] }
    expect(strategicValue(nearer, 'player')).toBeGreaterThan(strategicValue(wrongWay, 'player'))
  })

  it('reconoce el remate lateral contra la Vida compartida y lo ejecuta', () => {
    const base = field({ faction: 'genios', ai: { nexusHealth: 4 }, state: { commanderTrial: true } })
    const state = { ...base, board: [unit('propia', 'genios-ifrit-encadenado', 'player', 3, 5), leader(base, 'ai', 4, 5, 4)] }
    const action = lethalAction(state, 'player')
    expect(action).toEqual({ type: 'attack-piece', playerId: 'player', attackerId: 'propia', defenderId: 'commander-ai' })
    expect(applyAction(state, action!).state.winner).toBe('player')
  })

  it('sin comandante desplegado conserva el objetivo clásico', () => {
    const state = field({ faction: 'genios', state: { commanderTrial: true } })
    expect(objectiveDistance(state, 'player', { x: 7, y: 5 })).toBe(6)
  })

  it('el aviso de peligro ve el daño al comandante lejos del Nexo', () => {
    const base = field({ faction: 'genios', state: { commanderTrial: true } })
    const state = { ...base, board: [leader(base, 'player', 3, 3), unit('enemiga', 'genios-ifrit-encadenado', 'ai', 4, 3)] }
    expect(incomingNexusDamage(state, 'player')).toBeGreaterThanOrEqual(4)
  })

  it('no gasta Deseo de Poder si todas las tropas ya han atacado', () => {
    const state = field({ faction: 'genios', hand: ['genios-deseo-de-poder'], player: { commanderPowerUsed: true },
      board: [unit('propia', 'genios-ifrit-encadenado', 'player', 3, 4, { attackedThisTurn: true, movedThisTurn: true }), unit('enemiga', 'oso-forestal', 'ai', 3, 3)] })
    expect(genieCardIsUseful(state, 'player', CARD_BY_ID['genios-deseo-de-poder']!)).toBe(false)
    expect(chooseNextAiAction(state, new Set(), 'normal', 'player', { maxSimulations: 24 }).type).toBe('end-turn')
  })

  it('sí conserva la opción del Deseo cuando hay un ataque tras moverse', () => {
    const state = field({ faction: 'genios', board: [unit('propia', 'genios-ifrit-encadenado', 'player', 3, 5), unit('enemiga', 'oso-forestal', 'ai', 3, 2)] })
    expect(genieCardIsUseful(state, 'player', CARD_BY_ID['genios-deseo-de-poder']!)).toBe(true)
  })

  it('Favor Prestado apunta a una recién llegada y no a la veterana', () => {
    const state = field({ faction: 'genios', hand: ['genios-favor-prestado'], player: { commanderPowerUsed: true }, board: [
      unit('veterana', 'genios-ave-roc', 'player', 3, 5), unit('nueva', 'genios-ifrit-encadenado', 'player', 4, 5, { enteredOnTurn: 5 }),
    ] })
    const action = chooseBaselineAiAction(state, new Set(), 'normal', 'player')
    expect(action).toMatchObject({ type: 'play-card', target: { kind: 'piece', pieceId: 'nueva' } })
  })
})
