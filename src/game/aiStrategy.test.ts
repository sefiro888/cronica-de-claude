import { describe, expect, it } from 'vitest'
import { chooseNextAiAction } from './ai'
import { rivalTell } from './aiExplain'
import { changesTheBattle, strategicValue, strategyMood } from './aiStrategy'
import { CARD_BY_ID } from './cards'
import { STARTER_DECKS } from './decks'
import { applyAction, createMatch } from './engine'
import type { BoardPiece, GameAction, MatchState, PlayerId } from './types'

const piece = (id: string, cardId: string, owner: PlayerId, x: number, y: number, extra: Partial<BoardPiece> = {}): BoardPiece => ({
  instanceId: id, cardId, owner, position: { x, y }, currentHealth: CARD_BY_ID[cardId]!.health ?? CARD_BY_ID[cardId]!.resistance ?? 1,
  attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [], ...extra,
})

const mesa = (board: readonly BoardPiece[], nexus = { player: 35, ai: 35 }, extra: Partial<MatchState> = {}): MatchState => {
  const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7)
  return {
    ...base, turn: 8, activePlayer: 'ai', phase: 'main', terrain: [], animations: [], board,
    players: {
      player: { ...base.players.player, hand: [], mulliganTaken: true, nexusHealth: nexus.player },
      ai: { ...base.players.ai, hand: [], mulliganTaken: true, nexusHealth: nexus.ai, commanderPowerUsed: true, resourcePlayedThisTurn: true },
    },
    ...extra,
  }
}
const levels = ['hard', 'master'] as const
const decide = (state: MatchState, level: 'hard' | 'master') => chooseNextAiAction(state, new Set(), level, 'ai', { maxSimulations: 54 })

describe('IA estratégica (fase 2 del plan del 23 de diciembre)', () => {
  for (const level of levels) {
    it(`${level}: no gasta el golpe en quien ya va a morir solo`, () => {
      // Los dos osos son iguales, pero uno está maldito y cae al acabar el turno.
      const state = mesa([
        piece('tirador', 'elemental-tormenta', 'ai', 3, 3),
        piece('a-condenado', 'sabueso-brasa', 'player', 3, 4, { statuses: [{ kind: 'cursed', amount: 1 }], currentHealth: 1 }),
        piece('z-sano', 'sabueso-brasa', 'player', 4, 3, { currentHealth: 1 }),
      ])
      expect(decide(state, level)).toMatchObject({ type: 'attack-piece', defenderId: 'z-sano' })
    })

    it(`${level}: remata el Nexo aunque pueda ganar una ficha`, () => {
      const state = mesa([
        piece('sabueso', 'sabueso-brasa', 'ai', 3, 7),
        piece('presa', 'elemental-tormenta', 'player', 4, 7, { currentHealth: 1 }),
      ], { player: 2, ai: 35 })
      expect(decide(state, level)).toMatchObject({ type: 'attack-nexus' })
    })

    it(`${level}: con su Nexo a punto de caer, atiende a la amenaza y no a otra presa`, () => {
      const state = mesa([
        piece('defensor', 'elemental-tormenta', 'ai', 3, 2),
        piece('verdugo', 'sabueso-brasa', 'player', 3, 0),
        piece('otra', 'sabueso-brasa', 'player', 3, 4),
      ], { player: 35, ai: 2 })
      expect(decide(state, level)).toMatchObject({ type: 'attack-piece', defenderId: 'verdugo' })
    })

    it(`${level}: es determinista sin límite de tiempo`, () => {
      const state = mesa([piece('a', 'lancera-magma', 'ai', 1, 3), piece('b', 'sabueso-brasa', 'player', 1, 5)])
      expect(decide(state, level)).toEqual(decide(state, level))
    })
  }

  it('una unidad herida al alcance del enemigo vale menos que esa misma unidad a salvo', () => {
    const enemy = piece('oso', 'oso-forestal', 'player', 3, 4)
    const exposed = mesa([piece('herida', 'lancera-magma', 'ai', 3, 3, { currentHealth: 1 }), enemy])
    const safe = mesa([piece('herida', 'lancera-magma', 'ai', 7, 3, { currentHealth: 1 }), enemy])
    expect(strategicValue(safe, 'ai')).toBeGreaterThan(strategicValue(exposed, 'ai'))
  })

  it('el recuerdo de una carta temida y el carácter cambian la valoración, no las reglas', () => {
    const state = mesa([piece('oso', 'oso-forestal', 'player', 3, 6)])
    expect(strategicValue(state, 'ai', { feared: { 'oso-forestal': 3 } })).toBeLessThan(strategicValue(state, 'ai'))
    expect(strategyMood('guarded', { rush: 1 }).besieged).toBeGreaterThan(strategyMood('guarded', { rush: 0 }).besieged)
  })

  it('reconoce una jugada que no cambia nada', () => {
    const state = mesa([])
    expect(changesTheBattle(state, { type: 'move', playerId: 'ai', pieceId: 'nadie', to: { x: 0, y: 0 } })).toBe(false)
  })

  it('el gesto al ceder el turno solo aparece con Esencia y cartas de sobra', () => {
    const state = mesa([])
    const end: GameAction = { type: 'end-turn', playerId: 'ai' }
    expect(rivalTell(state, end)).toBeUndefined()
    const loaded: MatchState = { ...state, players: { ...state.players, ai: {
      ...state.players.ai, hand: [{ instanceId: 'c', cardId: 'oso-forestal' }],
      resources: [1, 2, 3].map((n) => ({ instanceId: `r${n}`, cardId: 'fuente-arcana', faction: 'arcane' as const, exhausted: false })),
    } } }
    expect(rivalTell(loaded, end)).toContain('3 de Esencia')
    expect(rivalTell(loaded, { type: 'end-turn', playerId: 'player' })).toBeUndefined()
  })

  it('Maestro juega partidas completas de todas las facciones sin jugadas ilegales', () => {
    for (const index of [2, 9, 17, 26]) {
      let state = createMatch(STARTER_DECKS[index]!, STARTER_DECKS[(index + 5) % STARTER_DECKS.length]!, 900 + index)
      for (let step = 0; step < 500 && !state.winner && state.turn < 26; step += 1) {
        const action = chooseNextAiAction(state, new Set(), 'master', state.activePlayer, { maxSimulations: 54 })
        const result = applyAction(state, action)
        expect(result.ok, `${STARTER_DECKS[index]!.faction}: ${JSON.stringify(action)}`).toBe(true)
        state = { ...result.state, animations: [] }
      }
    }
  }, 60_000)
})
