import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { COMMANDER_BY_ID, createMatch, deckLedBy, STARTER_DECKS, type AnimationEvent, type GameAction } from '../game'
import { useMatchStore } from '../store/match'
import { usePreferences } from '../store/preferences'
import { useDecks } from '../store/decks'
import { useDuel } from '../store/duel'
import { currentTape, useMatchTape } from '../store/matchTape'
import { tapeEnd } from '../game/tape'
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

  it('toda jugada del motor pasa del invitado al anfitrión', () => {
    // El tipo obliga a tenerlas todas: una jugada nueva no compila aquí hasta que se le dé paso.
    const samples: { readonly [Type in GameAction['type']]: Omit<Extract<GameAction, { readonly type: Type }>, 'type' | 'playerId'> } = {
      'deploy-commander': { position: { x: 3, y: 0 } },
      'return-commander': {},
      'resolve-choice': { decisionId: 'eleccion' },
      'choose-spark': { face: 'cara' },
      draw: {},
      'play-resource': { cardInstanceId: 'carta' },
      'play-card': { cardInstanceId: 'carta', position: { x: 1, y: 1 } },
      move: { pieceId: 'pieza', to: { x: 1, y: 1 } },
      'attack-piece': { attackerId: 'pieza', defenderId: 'otra' },
      'break-obstacle': { attackerId: 'pieza', position: { x: 1, y: 1 } },
      'toggle-gate': { gateId: 'puerta' },
      'devour-ally': { attackerId: 'pieza', targetId: 'otra' },
      'attack-nexus': { attackerId: 'pieza' },
      'commander-power': {},
      'prepare-reaction': { cardInstanceId: 'carta' },
      'build-terrain': { kind: 'cover', position: { x: 1, y: 1 } },
      ascend: { ascension: 'bulwark' },
      'end-turn': {},
    }
    const { room, receive, send } = fakeRoom('host')
    renderHook(() => useNetworkSync(room, 'host', STARTER_DECKS[0]!.id))
    for (const [type, rest] of Object.entries(samples)) {
      useMatchStore.getState().startFromMatch({ ...match(), activePlayer: 'ai' })
      send.mockClear()
      receive('intent', { kind: 'action', action: { type, playerId: 'ai', ...rest } })
      // Muchas las rechaza el motor, porque esas piezas no existen. Lo que no puede pararlas es el filtro de la red.
      const answers = send.mock.calls.filter(([event]) => event === 'error').map(([, text]) => text as string)
      expect(answers, type).not.toContain('La petición recibida no es válida.')
      expect(answers, type).not.toContain('El tipo de acción recibido no es válido.')
    }
  })

  it('el invitado saca a su comandante a la mesa', () => {
    const table = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7701, { commanderTrial: true })
    useMatchStore.getState().startFromMatch({ ...table, activePlayer: 'ai', turn: 3 })
    const { room, receive, send } = fakeRoom('host')
    renderHook(() => useNetworkSync(room, 'host', STARTER_DECKS[0]!.id))
    receive('intent', { kind: 'action', action: { type: 'deploy-commander', playerId: 'ai', position: { x: 3, y: 0 } } })
    expect(send.mock.calls.filter(([event]) => event === 'error')).toEqual([])
    expect(useMatchStore.getState().match!.board.filter((piece) => piece.owner === 'ai')).toHaveLength(1)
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

describe('lo pactado en la sala llega a la mesa', () => {
  const rival = { id: 'amigo', name: 'Leo', title: 'Aprendiz', rank: 'Recluta', deckId: STARTER_DECKS[1]!.id }
  const pact = (over = {}) => useDuel.getState().begin('TESTX', rival, { arenas: ['fimbul'], rules: ['center'], series: true, ...over })
  const current = () => useMatchStore.getState().match!
  beforeEach(() => { useDuel.setState({ duel: undefined, rivals: {} }); useDecks.setState({ lists: [], active: {} }) })

  it('el anfitrión siembra con el campo, las reglas y el mazo propio del invitado', () => {
    pact()
    const { room, receive, send } = fakeRoom('host')
    renderHook(() => useNetworkSync(room, 'host', STARTER_DECKS[0]!.id))
    const theirs = STARTER_DECKS[1]!
    const swap = theirs.cards.filter((entry) => entry.cardId.startsWith('fuente'))[0]!
    receive('deck', { deckId: theirs.id, cards: theirs.cards, deckName: 'La de Leo' })
    expect(current().rules).toEqual(['center'])
    expect(useNetworkStore.getState().scenario).toBe('fimbul')
    expect([...current().players.ai.hand, ...current().players.ai.deck].filter((card) => card.cardId === swap.cardId)).toHaveLength(swap.count)
    expect(send).toHaveBeenCalledWith('state', expect.objectContaining({ scenario: 'fimbul', series: true }))
  })

  it('un mazo tramposo se cambia por la baraja y se le avisa', () => {
    pact()
    const { room, receive, send } = fakeRoom('host')
    renderHook(() => useNetworkSync(room, 'host', STARTER_DECKS[0]!.id))
    receive('deck', { deckId: STARTER_DECKS[1]!.id, cards: [{ cardId: STARTER_DECKS[1]!.cards[0]!.cardId, count: 50 }] })
    expect(current().players.ai.hand).toHaveLength(10)
    expect(send).toHaveBeenCalledWith('error', expect.stringContaining('baraja de tu facción'))
  })

  it('el anfitrión no le manda al invitado la lista de su mazo; el invitado sí al anfitrión', () => {
    for (const [index, role] of (['host', 'guest'] as const).entries()) {
      const deck = STARTER_DECKS[index]!
      useDecks.setState({ lists: [{ id: 'mia', name: 'La mía', deckId: deck.id, cards: deck.cards, versions: [] }], active: { [deck.id]: 'mia' } })
      const { room, send } = fakeRoom(role)
      renderHook(() => useNetworkSync(room, role, deck.id))
      const sent = send.mock.calls.find(([event]) => event === 'deck')?.[1]
      expect('cards' in sent).toBe(role === 'guest')
      cleanup()
    }
  })

  it('H11: los mazos se cruzan solo si lo piden los dos, y al volver a pedirlo regresan', () => {
    const [mine, theirs] = [STARTER_DECKS[0]!, STARTER_DECKS[1]!]
    const { room, receive } = fakeRoom('host')
    const { result } = renderHook(() => useNetworkSync(room, 'host', mine.id))
    receive('deck', { deckId: theirs.id })
    const seats = () => { const { player, ai } = useMatchStore.getState().match!.players; return [player.commanderId, ai.commanderId] }
    const own = [mine.commanderId, theirs.commanderId]
    // La revancha solo se pide con la partida acabada: es lo que reinicia el acuerdo anterior.
    const finish = () => act(() => { const { match, replaceMatch } = useMatchStore.getState(); replaceMatch({ ...match!, phase: 'finished', winner: 'player' }) })
    expect(seats()).toEqual(own)
    finish()
    receive('rematch', {})
    act(() => result.current.requestRematch(undefined, true))
    expect(seats()).toEqual(own)
    finish()
    receive('rematch', { swap: true })
    expect(result.current.rematchPeer).toBe('swap')
    act(() => result.current.requestRematch(undefined, true))
    expect(seats()).toEqual([...own].reverse())
    finish()
    receive('rematch', { swap: true })
    act(() => result.current.requestRematch(undefined, true))
    expect(seats()).toEqual(own)
  })

  it('en la revancha empieza quien perdió, y elige el campo', () => {
    pact({ arenas: ['fimbul', 'lago-kalevala'] })
    const { room, receive } = fakeRoom('host')
    const { result } = renderHook(() => useNetworkSync(room, 'host', STARTER_DECKS[0]!.id))
    receive('deck', { deckId: STARTER_DECKS[1]!.id })
    const first = current()
    act(() => useDuel.getState().recordEnd(first.seed, true))
    act(() => useMatchStore.setState({ match: { ...first, winner: 'player' } }))
    receive('rematch', { arena: 'ciudadela-alba' })
    act(() => result.current.requestRematch('puerta-profunda'))
    expect(current().winner).toBeUndefined()
    expect(current().activePlayer).toBe('ai')
    expect(useNetworkStore.getState().scenario).toBe('ciudadela-alba')
  })
})

describe('H12 · la serie de tres mazos en la sala', () => {
  const rival = { id: 'amigo', name: 'Leo', title: 'Aprendiz', rank: 'Recluta', deckId: STARTER_DECKS[9]!.id }
  const ids = STARTER_DECKS.map((deck) => deck.id)
  const factionAt = (seat: 'player' | 'ai') => COMMANDER_BY_ID[useMatchStore.getState().match!.players[seat].commanderId]!.faction
  const seats = () => [factionAt('player'), factionAt('ai')]
  const factions = (...decks: readonly number[]) => decks.map((index) => STARTER_DECKS[index]!.faction)
  // Los dos llevan el 1: así se ve que dos mazos iguales no se toman por un cruce (H11).
  const trio = { mine: [ids[0]!, ids[1]!, ids[2]!], theirs: [ids[1]!, ids[3]!, ids[4]!], banned: { mine: ids[2]!, theirs: ids[4]! }, games: [] }
  const begin = (deckId: string) => useDuel.getState().begin('TESTX', rival, { arenas: ['fimbul'], rules: [], series: true }, trio, deckId)
  const finish = (won: boolean) => act(() => {
    const { match, replaceMatch } = useMatchStore.getState()
    useDuel.getState().recordEnd(match!.seed, won, { mine: deckLedBy(match!.players.player.commanderId)!.id, theirs: deckLedBy(match!.players.ai.commanderId)!.id })
    replaceMatch({ ...match!, phase: 'finished', winner: won ? 'player' : 'ai' })
  })
  beforeEach(() => { useDuel.setState({ duel: undefined, rivals: {} }); useDecks.setState({ lists: [], active: {} }) })

  it('cada partida se siembra con lo que acaba de elegir cada uno, y no con el mazo de siempre', () => {
    begin(ids[0]!)
    const { room, receive } = fakeRoom('host')
    const { result } = renderHook(() => useNetworkSync(room, 'host', ids[7]!))
    receive('deck', { deckId: ids[1] })
    expect(seats()).toEqual(factions(0, 1))
    finish(true)
    // El invitado sigue con el que perdió; el anfitrión ya no puede repetir el suyo y saca el que acaba de jugar el otro.
    receive('rematch', { deck: { deckId: ids[1] } })
    act(() => result.current.requestRematch(undefined, false, ids[1]))
    expect(seats()).toEqual(factions(1, 1))
    finish(false)
    receive('rematch', { deck: { deckId: ids[3] } })
    act(() => result.current.requestRematch(undefined, false, ids[1]))
    expect(seats()).toEqual(factions(1, 3))
  })

  it('quien trae un mazo prohibido o ya ganado juega con el primero que le queda, y se le dice', () => {
    begin(ids[0]!)
    const { room, receive, send } = fakeRoom('host')
    renderHook(() => useNetworkSync(room, 'host', ids[7]!))
    receive('deck', { deckId: ids[4] })
    expect(seats()).toEqual(factions(0, 1))
    expect(send).toHaveBeenCalledWith('error', expect.stringContaining('no entra en la serie'))
  })

  it('el invitado manda su elección con la petición; el anfitrión no cuenta la suya', () => {
    for (const role of ['host', 'guest'] as const) {
      begin(ids[0]!)
      const { room, send } = fakeRoom(role)
      const { result } = renderHook(() => useNetworkSync(room, role, ids[7]!))
      act(() => result.current.requestRematch(undefined, false, ids[1]))
      expect(send.mock.calls.find(([event]) => event === 'rematch')?.[1]).toEqual(role === 'guest' ? { deck: { deckId: ids[1], commanderId: undefined } } : {})
      expect(useDuel.getState().duel?.deckId).toBe(ids[1])
      cleanup()
    }
  })
})

describe('la partida guardada', () => {
  it('al acabar, el invitado recibe la partida entera y puede volver a verla', () => {
    const { room, receive, send } = fakeRoom('host')
    useMatchStore.getState().startFromMatch(match())
    renderHook(() => useNetworkSync(room, 'host', STARTER_DECKS[0]!.id))
    // La mano que cambia el invitado también queda grabada: sin ella la repetición se rompía.
    receive('intent', { kind: 'mulligan', ids: [match().players.ai.hand[0]!.instanceId] })
    act(() => { useMatchStore.getState().dispatch({ type: 'end-turn', playerId: 'player' }) })
    expect(send).not.toHaveBeenCalledWith('tape', expect.anything())
    const last = useMatchStore.getState().match!
    act(() => useMatchStore.setState({ match: { ...last, winner: 'player' } }))
    const sent = send.mock.calls.find(([event]) => event === 'tape')?.[1]
    expect(tapeEnd(sent.tape)).toMatchObject({ played: 2, state: { turn: 2, activePlayer: 'ai' } })
    cleanup()

    useMatchTape.setState({ opening: undefined, moves: [] })
    const guest = fakeRoom('guest')
    renderHook(() => useNetworkSync(guest.room, 'guest', STARTER_DECKS[1]!.id))
    guest.receive('tape', { tape: { opening: {}, moves: [] } })
    expect(currentTape()).toBeUndefined()
    guest.receive('tape', JSON.parse(JSON.stringify(sent)))
    expect(currentTape()?.moves).toHaveLength(2)
  })
})
