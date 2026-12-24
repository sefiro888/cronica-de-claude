import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMatch, STARTER_DECKS, type AnimationEvent } from '../game'
import { useMatchStore } from '../store/match'
import { usePreferences } from '../store/preferences'
import { useNetworkStore } from '../store/network'
import type { Room, RoomRole, RoomStatus } from './room'
import { OFFLINE_INTENT_MESSAGE, useNetworkSync } from './useNetworkSync'

function fakeRoom(role: RoomRole, status: RoomStatus = 'connected') {
  const listeners = new Map<string, (payload: unknown) => void>()
  const send = vi.fn()
  const room: Room = {
    code: 'TESTX', role, send,
    getStatus: () => status, getError: () => undefined, hasVersionGap: () => false,
    onStatusChange: () => () => undefined,
    onMessage: (event, callback) => { listeners.set(event, callback); return () => { listeners.delete(event) } },
    leave: () => undefined,
  }
  return { room, send, receive: (event: string, payload: unknown) => act(() => listeners.get(event)?.(payload)) }
}
const match = () => createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7701)
const attack: AnimationEvent = { id: 'network-hit', type: 'attack', durationMs: 200, actorId: 'attacker', targetId: 'victim', cardId: 'lobo-salvaje' }
const death: AnimationEvent = { id: 'network-death', type: 'destroy', durationMs: 200, targetId: 'victim', cardId: 'sabueso-brasa' }

beforeEach(() => { useMatchStore.getState().reset(); useNetworkStore.getState().clear() })
afterEach(cleanup)

describe('presentación de partidas en red', () => {
  it('el invitado sin conexión no pierde la jugada en silencio (mejora 137)', () => {
    useMatchStore.getState().startFromMatch(match())
    const offline = fakeRoom('guest', 'waiting')
    const { result } = renderHook(() => useNetworkSync(offline.room, 'guest', STARTER_DECKS[1]!.id))
    offline.send.mockClear()
    let sent = true
    act(() => { sent = result.current.sendIntent({ kind: 'action', action: { type: 'end-turn', playerId: 'ai' } }) })
    expect(sent).toBe(false)
    expect(offline.send).not.toHaveBeenCalledWith('intent', expect.anything())
    expect(useMatchStore.getState().message).toBe(OFFLINE_INTENT_MESSAGE)
    cleanup()
    const online = fakeRoom('guest')
    const { result: connected } = renderHook(() => useNetworkSync(online.room, 'guest', STARTER_DECKS[1]!.id))
    act(() => { sent = connected.current.sendIntent({ kind: 'action', action: { type: 'end-turn', playerId: 'ai' } }) })
    expect(sent).toBe(true)
    expect(online.send).toHaveBeenCalledWith('intent', { kind: 'action', action: { type: 'end-turn', playerId: 'ai' } })
  })

  it('rechaza una intención del invitado que intenta actuar por el anfitrión', () => {
    const initial = match()
    useMatchStore.getState().startFromMatch(initial)
    const { room, receive, send } = fakeRoom('host')
    renderHook(() => useNetworkSync(room, 'host', STARTER_DECKS[0]!.id))
    receive('intent', { kind: 'action', action: { type: 'end-turn', playerId: 'player' } })
    expect(useMatchStore.getState().match?.activePlayer).toBe('player')
    expect(send).toHaveBeenCalledWith('error', 'La acción no corresponde al asiento del invitado.')
  })

  it('acepta una intención válida del invitado cuando es su turno', () => {
    const initial = { ...match(), activePlayer: 'ai' as const }
    useMatchStore.getState().startFromMatch(initial)
    const { room, receive } = fakeRoom('host')
    renderHook(() => useNetworkSync(room, 'host', STARTER_DECKS[0]!.id))
    receive('intent', { kind: 'action', action: { type: 'end-turn', playerId: 'ai' } })
    expect(useMatchStore.getState().match?.activePlayer).toBe('player')
  })

  it('rechaza un tipo de acción desconocido sin interrumpir al anfitrión', () => {
    const initial = { ...match(), activePlayer: 'ai' as const }
    useMatchStore.getState().startFromMatch(initial)
    const { room, receive, send } = fakeRoom('host')
    renderHook(() => useNetworkSync(room, 'host', STARTER_DECKS[0]!.id))
    receive('intent', { kind: 'action', action: { type: 'accion-desconocida', playerId: 'ai' } })
    expect(useMatchStore.getState().match?.activePlayer).toBe('ai')
    expect(send).toHaveBeenCalledWith('error', 'El tipo de acción recibido no es válido.')
  })

  it('rechaza mensajes incompletos o con datos incorrectos antes de llegar al motor', () => {
    const initial = { ...match(), activePlayer: 'ai' as const }
    useMatchStore.getState().startFromMatch(initial)
    const { room, receive, send } = fakeRoom('host')
    renderHook(() => useNetworkSync(room, 'host', STARTER_DECKS[0]!.id))
    const invalid = [
      { kind: 'action', action: { type: 'move', playerId: 'ai', pieceId: 'p' } },
      { kind: 'action', action: { type: 'move', playerId: 'ai', pieceId: 'p', to: { x: 9, y: 0 } } },
      { kind: 'action', action: { type: 'devour-ally', playerId: 'ai', attackerId: 'p', targetId: 3 } },
      { kind: 'mulligan', ids: null },
      { kind: 'action', action: { type: 'resolve-choice', playerId: 'ai', decisionId: 'd', order: ['carta', 2] } },
      { kind: 'desconocido' },
    ]
    for (const message of invalid) receive('intent', message)
    expect(useMatchStore.getState().match).toEqual(initial)
    expect(send.mock.calls.filter(([event, message]) => event === 'error' && message === 'La petición recibida no es válida.')).toHaveLength(invalid.length)
  })

  it('el anfitrión envía los eventos drenados, sin repetir los de jugadas anteriores', () => {
    const initial = match()
    useMatchStore.getState().startFromMatch(initial)
    const { room, send } = fakeRoom('host')
    renderHook(() => useNetworkSync(room, 'host', STARTER_DECKS[0]!.id))
    act(() => useMatchStore.getState().replaceMatch({ ...initial, animations: [attack, death] }))
    const first = send.mock.calls.filter(([event]) => event === 'state').at(-1)![1]
    expect(first.match.animations).toEqual([attack, death])
    expect(first.match.players.player.hand).toHaveLength(initial.players.player.hand.length)
    expect(first.match.players.player.hand.every((card: { cardId: string }) => card.cardId === 'hidden-card')).toBe(true)
    expect(first.match.players.player.deck.every((card: { cardId: string }) => card.cardId === 'hidden-card')).toBe(true)
    expect(first.match.players.ai.hand).toEqual(initial.players.ai.hand)
    expect(useMatchStore.getState().match?.players.player.hand).toEqual(initial.players.player.hand)
    expect(first.presentation.lastPlay).toEqual([attack, death])
    act(() => useMatchStore.getState().replaceMatch({ ...initial, turn: 3, animations: [] }))
    expect(send.mock.calls.filter(([event]) => event === 'state').at(-1)![1].match.animations).toEqual([])
  })

  it('también oculta mano y mazo del anfitrión al atender una reconexión', () => {
    const initial = match()
    useMatchStore.getState().startFromMatch(initial)
    const { room, receive, send } = fakeRoom('host')
    renderHook(() => useNetworkSync(room, 'host', STARTER_DECKS[0]!.id))
    receive('resync', {})
    const packet = send.mock.calls.filter(([event]) => event === 'state').at(-1)![1]
    expect(packet.match.players.player.hand.every((card: { cardId: string }) => card.cardId === 'hidden-card')).toBe(true)
    expect(packet.match.players.player.deck.every((card: { cardId: string }) => card.cardId === 'hidden-card')).toBe(true)
    expect(packet.match.players.ai.deck).toEqual(initial.players.ai.deck)
  })

  it('tras recargar, el anfitrión manda el campo ya resuelto y no «según tu facción»', () => {
    usePreferences.setState({ scenario: 'auto' })
    useMatchStore.getState().startFromMatch(match())
    const { room, receive, send } = fakeRoom('host')
    renderHook(() => useNetworkSync(room, 'host', STARTER_DECKS[0]!.id))
    receive('resync', {})
    expect(send.mock.calls.filter(([event]) => event === 'state').at(-1)![1].scenario).toBe('caldera')
  })

  it('el invitado conserva ataque, muerte y repetición y evita eventos duplicados', () => {
    const initial = match()
    useMatchStore.getState().startFromMatch(initial)
    const { room, receive } = fakeRoom('guest')
    renderHook(() => useNetworkSync(room, 'guest', STARTER_DECKS[1]!.id))
    const packet = { match: { ...initial, animations: [attack, death] }, scenario: 'fimbul' }
    receive('state', packet)
    receive('state', packet)
    expect(useMatchStore.getState().pendingAnimations).toEqual([attack, death])
    expect(useMatchStore.getState().lastPlay).toEqual([attack, death])
    expect(useNetworkStore.getState().scenario).toBe('fimbul')
    // Una recuperación de estado conserva la cola local y no vuelve a lanzarla.
    receive('state', { match: { ...initial, animations: [] }, scenario: 'fimbul' })
    expect(useMatchStore.getState().pendingAnimations).toEqual([attack, death])
  })

  it('recupera la última jugada y el registro en una reconexión sin reproducirlos automáticamente', () => {
    const { room, receive } = fakeRoom('guest')
    renderHook(() => useNetworkSync(room, 'guest', STARTER_DECKS[1]!.id))
    receive('state', { match: { ...match(), animations: [] }, presentation: { lastPlay: [attack, death], castImpacts: {}, history: ['Ataque resuelto'], matchLog: [], bestPlay: undefined } })
    expect(useMatchStore.getState().pendingAnimations).toEqual([])
    expect(useMatchStore.getState().lastPlay).toEqual([attack, death])
    expect(useMatchStore.getState().history).toEqual(['Ataque resuelto'])
  })
})
