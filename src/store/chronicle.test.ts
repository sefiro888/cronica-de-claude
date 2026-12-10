import { beforeEach, describe, expect, it } from 'vitest'
import { createMatch, STARTER_DECKS } from '../game'
import { LESSON_BY_ID } from '../game/tutorialLessons'
import type { MatchState } from '../game/types'
import { CARD_BY_ID } from '../game/cards'
import { CHRONICLE_LIMIT, useMatchStore } from './match'

describe('crónica navegable', () => {
  beforeEach(() => useMatchStore.getState().reset())

  it('registra turno y bando de cada jugada resuelta', () => {
    useMatchStore.getState().startMatch(STARTER_DECKS[0]!.id, 0)
    expect(useMatchStore.getState().chronicle).toEqual([{ turn: 1, text: 'La escaramuza comienza. Robas diez cartas.' }])
    const match = LESSON_BY_ID['primeros-pasos'].build()
    useMatchStore.getState().startFromMatch(match)
    const ok = useMatchStore.getState().dispatch({ type: 'play-resource', playerId: 'player', cardInstanceId: 'leccion-mano-0' })
    expect(ok).toBe(true)
    const last = useMatchStore.getState().chronicle.at(-1)!
    expect(last.by).toBe('player')
    expect(last.turn).toBe(match.turn)
    expect(last.text.length).toBeGreaterThan(0)
  })

  it('el comentarista añade una línea cuando el Nexo rival baja de 10 (mejora 71)', () => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 5)
    const attack = CARD_BY_ID['sabueso-brasa']!.attack ?? 1
    const match: MatchState = {
      ...base, turn: 6, activePlayer: 'player', phase: 'main', terrain: [], animations: [], tileEffects: [],
      board: [{ instanceId: 'atacante', cardId: 'sabueso-brasa', owner: 'player', position: { x: 3, y: 0 }, currentHealth: 2, attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [] }],
      players: { ...base.players, player: { ...base.players.player, mulliganTaken: true }, ai: { ...base.players.ai, nexusHealth: 10 + attack, mulliganTaken: true } },
    }
    useMatchStore.getState().startFromMatch(match)
    expect(useMatchStore.getState().dispatch({ type: 'attack-nexus', playerId: 'player', attackerId: 'atacante' })).toBe(true)
    expect(useMatchStore.getState().chronicle.at(-1)!.text).toBe('🎙 El Nexo rival tiembla: le quedan 10 de Vida.')
  })

  it('conserva más jugadas que el historial corto, hasta su límite', () => {
    const match = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 5)
    useMatchStore.getState().startFromMatch(match)
    for (let index = 0; index < CHRONICLE_LIMIT + 10; index += 1) {
      useMatchStore.getState().replaceMatch(useMatchStore.getState().match!, `aviso ${index}`)
    }
    const state = useMatchStore.getState()
    expect(state.history).toHaveLength(10)
    expect(state.chronicle).toHaveLength(CHRONICLE_LIMIT)
    expect(state.chronicle.at(-1)!.text).toBe(`aviso ${CHRONICLE_LIMIT + 9}`)
  })
})
