import { beforeEach, describe, expect, it } from 'vitest'
import { createMatch, STARTER_DECKS } from '../game'
import { LESSON_BY_ID } from '../game/tutorialLessons'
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
