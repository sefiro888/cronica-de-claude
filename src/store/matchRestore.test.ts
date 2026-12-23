import { describe, expect, it } from 'vitest'
import { STARTER_DECKS } from '../game/decks'
import { createMatch } from '../game/engine'
import type { MatchState } from '../game/types'
import { isRestorableMatch, restorePersistedMatch, useMatchStore } from './match'

const initial = { match: undefined as MatchState | undefined, history: [], chronicle: [], matchLog: [], healthHistory: [], resolvedEffects: [], pendingAnimations: [], turnBoards: {} }

describe('recuperación de guardados (mejora 138)', () => {
  const real = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 12)

  it('una partida de verdad se restaura con su registro', () => {
    expect(isRestorableMatch(real)).toBe(true)
    const restored = restorePersistedMatch({ match: real, history: ['hola'] }, initial)
    expect(restored.match?.seed).toBe(12)
    expect(restored.history).toEqual(['hola'])
  })

  it('una partida con forma rota se descarta entera y no rompe nada', () => {
    const broken = { match: { turn: 3, players: {}, board: null }, history: ['de la partida rota'] }
    expect(restorePersistedMatch(broken, initial)).toBe(initial)
    expect(restorePersistedMatch('basura', initial)).toBe(initial)
    expect(isRestorableMatch({ ...real, players: { ...real.players, ai: { ...real.players.ai, nexusHealth: '35' } } })).toBe(false)
  })

  it('las listas que no son listas vuelven a su valor inicial', () => {
    const restored = restorePersistedMatch({ match: real, history: 'x', chronicle: null, turnBoards: 4 }, initial)
    expect(restored.history).toEqual([])
    expect(restored.chronicle).toEqual([])
    expect(restored.turnBoards).toEqual({})
  })
})

describe('recuperación del historial (mejora 138)', () => {
  it('descarta lo que no es una lista y los registros incompletos', async () => {
    const { restoreRecords } = await import('./records')
    expect(restoreRecords('x')).toEqual([])
    const good = { id: 'a', finishedAt: 1, deckId: 'd', deckName: 'D', commanderName: 'C', opponentDeckName: 'R', won: true, turns: 9, seconds: 9, damageDealt: 3, seed: 1 }
    expect(restoreRecords([good, { id: 'b' }, null, 7])).toEqual([good])
  })
})

describe('F13 · retomar la animación a medias', () => {
  const event = { id: 'golpe', type: 'attack' as const, durationMs: 400 }

  it('guarda lo que se estaba viendo y lo que quedaba por ver', () => {
    const { startMatch } = useMatchStore.getState()
    startMatch('furia-caldera', 7)
    useMatchStore.setState({ currentEvent: event, pendingAnimations: [{ ...event, id: 'despues' }] })
    const saved = useMatchStore.persist.getOptions().partialize!(useMatchStore.getState()) as { pendingAnimations: { id: string }[] }
    expect(saved.pendingAnimations.map(({ id }) => id)).toEqual(['golpe', 'despues'])
    useMatchStore.getState().reset()
  })

  it('descarta la cola si un evento llega roto', () => {
    const match = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7)
    const base = initial
    expect(restorePersistedMatch({ match, pendingAnimations: [event] }, base)).toMatchObject({ pendingAnimations: [event] })
    expect(restorePersistedMatch({ match, pendingAnimations: [event, { id: 3 }] }, base)).toMatchObject({ pendingAnimations: [] })
  })
})
