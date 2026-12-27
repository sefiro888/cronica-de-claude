import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMatch, STARTER_DECKS } from '../game'
import type { BoardPiece, MatchState } from '../game'
import { useMatchStore } from './match'
import { usePreferences } from './preferences'

const aiPiece = (instanceId: string, cardId: string, x: number, y: number): BoardPiece => ({
  instanceId,
  cardId,
  owner: 'ai',
  position: { x, y },
  currentHealth: 3,
  attackModifier: 0,
  movedThisTurn: false,
  attackedThisTurn: false,
  enteredOnTurn: 0,
  statuses: [],
})

const playerPiece = (instanceId: string, cardId: string, x: number, y: number): BoardPiece => ({
  instanceId,
  cardId,
  owner: 'player',
  position: { x, y },
  currentHealth: 3,
  attackModifier: 0,
  movedThisTurn: false,
  attackedThisTurn: false,
  enteredOnTurn: 0,
  statuses: [],
})

const baseMatch = (): MatchState => createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 123)

const latest = () => {
  const history = useMatchStore.getState().history
  return history[history.length - 1]
}

describe('store de partida: descripciones del historial', () => {
  beforeEach(() => {
    useMatchStore.getState().reset()
  })

  it('startMatch anota el saludo inicial', () => {
    useMatchStore.getState().startMatch(STARTER_DECKS[0]!.id, 0)
    expect(useMatchStore.getState().history).toEqual(['La escaramuza comienza. Robas diez cartas.'])
  })

  it('Corsarios usa el puerto jugable en automático y al elegirlo a mano', () => {
    const original = usePreferences.getState().scenario
    const corsarios = STARTER_DECKS.find((deck) => deck.faction === 'corsarios')!
    try {
      usePreferences.getState().setScenario('auto')
      useMatchStore.getState().startMatch(corsarios.id, 42)
      expect(useMatchStore.getState().match?.boardLayout).toBe('corsair-harbor')
      usePreferences.getState().setScenario('puerto-corsarios')
      useMatchStore.getState().startMatch(STARTER_DECKS[0]!.id, 42)
      expect(useMatchStore.getState().match?.boardLayout).toBe('corsair-harbor')
    } finally {
      usePreferences.getState().setScenario(original)
    }
  })

  it('Enanos usa la Puerta Profunda en automático y al elegirla a mano', () => {
    const original = usePreferences.getState().scenario
    const enanos = STARTER_DECKS.find((deck) => deck.faction === 'enanos')!
    try {
      usePreferences.getState().setScenario('auto')
      useMatchStore.getState().startMatch(enanos.id, 42)
      expect(useMatchStore.getState().match?.boardLayout).toBe('dwarven-gate')
      usePreferences.getState().setScenario('puerta-profunda')
      useMatchStore.getState().startMatch(STARTER_DECKS[0]!.id, 42)
      expect(useMatchStore.getState().match?.boardLayout).toBe('dwarven-gate')
    } finally {
      usePreferences.getState().setScenario(original)
    }
  })

  it('Hongos usa los Cruces del Micelio en automático y al elegirlos a mano', () => {
    const original = usePreferences.getState().scenario
    const hongos = STARTER_DECKS.find((deck) => deck.faction === 'hongos')!
    try {
      usePreferences.getState().setScenario('auto')
      useMatchStore.getState().startMatch(hongos.id, 42)
      expect(useMatchStore.getState().match?.boardLayout).toBe('mycelium-crossroads')
      usePreferences.getState().setScenario('caverna-micelio')
      useMatchStore.getState().startMatch(STARTER_DECKS[0]!.id, 42)
      expect(useMatchStore.getState().match?.boardLayout).toBe('mycelium-crossroads')
    } finally {
      usePreferences.getState().setScenario(original)
    }
  })

  it('startMatch nunca elige la propia facción como rival, y varía entre semillas', () => {
    const seen = new Set<string>()
    for (let seed = 0; seed < 40; seed += 1) {
      useMatchStore.getState().startMatch(STARTER_DECKS[0]!.id, seed)
      const aiCommanderId = useMatchStore.getState().match!.players.ai.commanderId
      expect(aiCommanderId).not.toBe(STARTER_DECKS[0]!.commanderId)
      seen.add(aiCommanderId)
    }
    // Con 40 semillas y 5 rivales posibles, deberían aparecer varias facciones
    // distintas — si solo apareciera una, el mezclador estaría roto de nuevo.
    expect(seen.size).toBeGreaterThan(1)
  })

  it('el rival alterna a sus dos líderes, y con una semilla pedida trae al de siempre o al que se diga', () => {
    const rival = STARTER_DECKS.find((deck) => deck.faction === 'jade')!
    const leader = () => useMatchStore.getState().match!.players.ai.commanderId
    const seen = new Set<string>()
    vi.useFakeTimers()
    for (let turn = 0; turn < 24; turn += 1) {
      vi.setSystemTime(1_800_000_000_000 + turn * 9_731)
      useMatchStore.getState().startMatch(STARTER_DECKS[0]!.id, undefined, rival.id)
      seen.add(leader())
    }
    vi.useRealTimers()
    expect([...seen].sort()).toEqual(['shen-luo-maestro-de-las-esclusas', 'xiwangmu-la-reina-madre'].sort())
    useMatchStore.getState().startMatch(STARTER_DECKS[0]!.id, 77, rival.id)
    expect(leader()).toBe(rival.commanderId)
    useMatchStore.getState().startMatch(STARTER_DECKS[0]!.id, 77, rival.id, { aiCommanderId: 'shen-luo-maestro-de-las-esclusas' })
    expect(leader()).toBe('shen-luo-maestro-de-las-esclusas')
  })

  it('jugar una fuente nombra la carta real', () => {
    const match = baseMatch()
    useMatchStore.setState({
      match: {
        ...match,
        players: {
          ...match.players,
          player: { ...match.players.player, hand: [{ instanceId: 'src', cardId: 'fuente-furia' }], resourcePlayedThisTurn: false },
        },
      },
      history: [],
    })
    useMatchStore.getState().dispatch({ type: 'play-resource', playerId: 'player', cardInstanceId: 'src' })
    expect(latest()).toBe('Fuente de Furia entra en la reserva.')
  })

  it('desplegar una unidad dice que entra en juego', () => {
    const match = baseMatch()
    useMatchStore.setState({
      match: {
        ...match,
        players: {
          ...match.players,
          player: {
            ...match.players.player,
            hand: [{ instanceId: 'unit', cardId: 'sabueso-brasa' }],
            resources: [
              { instanceId: 'r1', cardId: 'fuente-furia', faction: 'fury', exhausted: false },
              { instanceId: 'r2', cardId: 'fuente-furia', faction: 'fury', exhausted: false },
            ],
          },
        },
      },
      history: [],
    })
    useMatchStore.getState().dispatch({ type: 'play-card', playerId: 'player', cardInstanceId: 'unit', position: { x: 3, y: 7 } })
    expect(latest()).toBe('Sabueso de Brasa entra en juego por 1 de Esencia.')
  })

  it('lanzar un hechizo sobre una unidad nombra a ambas cartas', () => {
    const match = baseMatch()
    useMatchStore.setState({
      match: {
        ...match,
        players: {
          ...match.players,
          player: {
            ...match.players.player,
            hand: [{ instanceId: 'spell', cardId: 'lluvia-ceniza' }],
            resources: [
              { instanceId: 'r1', cardId: 'fuente-furia', faction: 'fury', exhausted: false },
              { instanceId: 'r2', cardId: 'fuente-furia', faction: 'fury', exhausted: false },
              { instanceId: 'r3', cardId: 'fuente-furia', faction: 'fury', exhausted: false },
            ],
          },
        },
        board: [aiPiece('target', 'sabueso-brasa', 3, 1)],
      },
      history: [],
    })
    useMatchStore.getState().dispatch({
      type: 'play-card',
      playerId: 'player',
      cardInstanceId: 'spell',
      target: { kind: 'piece', pieceId: 'target' },
    })
    expect(latest()).toBe('¡Hechizo! Lluvia de Ceniza inflige 2 de daño a Sabueso de Brasa.')
  })

  it('mover una pieza la nombra', () => {
    const match = baseMatch()
    useMatchStore.setState({
      match: { ...match, board: [playerPiece('mover', 'sabueso-brasa', 3, 6)] },
      history: [],
    })
    useMatchStore.getState().dispatch({ type: 'move', playerId: 'player', pieceId: 'mover', to: { x: 3, y: 5 } })
    expect(latest()).toBe('Sabueso de Brasa se reposiciona.')
  })

  it('atacar una pieza nombra al atacante y al defensor', () => {
    const match = baseMatch()
    useMatchStore.setState({
      match: {
        ...match,
        board: [
          { ...playerPiece('atk', 'sabueso-brasa', 3, 6), movedThisTurn: true },
          aiPiece('def', 'duelista-prisma', 3, 5),
        ],
      },
      history: [],
    })
    useMatchStore.getState().dispatch({ type: 'attack-piece', playerId: 'player', attackerId: 'atk', defenderId: 'def' })
    expect(latest()).toBe('Sabueso de Brasa ataca a Duelista del Prisma (−2).')
  })

  it('la mejor jugada atribuye el contraataque al defensor y cuenta daño real', () => {
    const match = baseMatch()
    useMatchStore.setState({
      match: {
        ...match,
        terrain: [],
        board: [
          { ...playerPiece('atk', 'sabueso-brasa', 3, 6), movedThisTurn: true },
          { ...aiPiece('def', 'gigante-magma', 3, 5), currentHealth: 6 },
        ],
      },
    })
    expect(useMatchStore.getState().dispatch({ type: 'attack-piece', playerId: 'player', attackerId: 'atk', defenderId: 'def' })).toBe(true)
    expect(useMatchStore.getState().bestPlay).toEqual({ turn: match.turn, amount: 3, cardId: 'gigante-magma', by: 'ai' })
  })

  it('guarda los eventos de la mejor jugada y los repite a cámara lenta (mejora 235)', () => {
    const match = baseMatch()
    useMatchStore.setState({
      match: { ...match, terrain: [], board: [
        { ...playerPiece('atk', 'sabueso-brasa', 3, 6), movedThisTurn: true },
        { ...aiPiece('def', 'gigante-magma', 3, 5), currentHealth: 6 },
      ] },
      bestPlay: undefined, bestPlayEvents: undefined, pendingAnimations: [], currentEvent: undefined,
    })
    expect(useMatchStore.getState().dispatch({ type: 'attack-piece', playerId: 'player', attackerId: 'atk', defenderId: 'def' })).toBe(true)
    const saved = useMatchStore.getState().bestPlayEvents
    expect(saved?.some((event) => event.type === 'attack')).toBe(true)
    useMatchStore.setState({ pendingAnimations: [], currentEvent: undefined })
    useMatchStore.getState().replayBestPlay()
    const queued = useMatchStore.getState().pendingAnimations
    expect(queued).toHaveLength(saved!.length)
    expect(queued[0]!.durationMs).toBe(Math.round(saved![0]!.durationMs * 1.6))
    expect(queued[0]!.id).not.toBe(saved![0]!.id)
  })

  it('atacar el Nexo nombra al atacante', () => {
    const match = baseMatch()
    useMatchStore.setState({
      match: { ...match, board: [{ ...playerPiece('atk', 'sabueso-brasa', 3, 0), movedThisTurn: true }] },
      history: [],
    })
    useMatchStore.getState().dispatch({ type: 'attack-nexus', playerId: 'player', attackerId: 'atk' })
    expect(latest()).toBe('Sabueso de Brasa golpea el Nexo enemigo (−2).')
  })

  it('viewPiece guarda la ficha consultada sin tocar la selección de acción', () => {
    const match = baseMatch()
    useMatchStore.setState({
      match: { ...match, board: [playerPiece('mia', 'sabueso-brasa', 3, 6), aiPiece('rival', 'duelista-prisma', 3, 5)] },
    })
    useMatchStore.getState().selectPiece('mia')
    useMatchStore.getState().viewPiece('rival')
    expect(useMatchStore.getState().viewedPieceId).toBe('rival')
    // Consultar una ficha rival no debe deseleccionar la propia que ya tenías
    // elegida para actuar: son estados independientes a propósito.
    expect(useMatchStore.getState().selectedPieceId).toBe('mia')
  })

  it('viewPiece se puede alternar (mismo id apaga la consulta)', () => {
    useMatchStore.getState().viewPiece('rival')
    useMatchStore.getState().viewPiece(undefined)
    expect(useMatchStore.getState().viewedPieceId).toBeUndefined()
  })

  it('seleccionar una carta de la mano o una ficha propia cancela la consulta en curso', () => {
    const match = baseMatch()
    useMatchStore.setState({
      match: { ...match, board: [playerPiece('mia', 'sabueso-brasa', 3, 6)] },
    })
    useMatchStore.getState().viewPiece('otra')
    useMatchStore.getState().selectPiece('mia')
    expect(useMatchStore.getState().viewedPieceId).toBeUndefined()

    useMatchStore.getState().viewPiece('otra')
    useMatchStore.getState().selectHand('carta-en-mano')
    expect(useMatchStore.getState().viewedPieceId).toBeUndefined()
  })

  it('el historial conserva como mucho las últimas 10 entradas', () => {
    const match = baseMatch()
    useMatchStore.setState({ match: { ...match, board: [playerPiece('mover', 'sabueso-brasa', 3, 6)] }, history: [] })
    // Alterna la pieza entre dos casillas: cada movimiento es una acción válida más para el historial.
    for (let i = 0; i < 12; i += 1) {
      const to = i % 2 === 0 ? { x: 3, y: 5 } : { x: 3, y: 6 }
      useMatchStore.getState().dispatch({ type: 'move', playerId: 'player', pieceId: 'mover', to })
      const current = useMatchStore.getState().match!
      useMatchStore.setState({
        match: { ...current, board: current.board.map((piece) => ({ ...piece, movedThisTurn: false })) },
      })
    }
    expect(useMatchStore.getState().history).toHaveLength(10)
  })
})

describe('rival elegido a mano', () => {
  it('respeta el mazo de rival pedido en vez de sortearlo', () => {
    useMatchStore.getState().reset()
    useMatchStore.getState().startMatch('furia-caldera', 12345, 'secretos-arcano')
    const arcane = STARTER_DECKS.find((deck) => deck.id === 'secretos-arcano')!
    expect(useMatchStore.getState().match?.players.ai.commanderId).toBe(arcane.commanderId)
  })

  it('un rival inexistente cae en el sorteo de siempre, no rompe la partida', () => {
    useMatchStore.getState().reset()
    useMatchStore.getState().startMatch('furia-caldera', 12345, 'no-existe')
    const match = useMatchStore.getState().match
    expect(match).toBeDefined()
    const furia = STARTER_DECKS.find((deck) => deck.id === 'furia-caldera')!
    expect(match?.players.ai.commanderId).not.toBe(furia.commanderId)
  })

  it('pedir el propio mazo como rival tampoco te enfrenta a ti mismo', () => {
    useMatchStore.getState().reset()
    useMatchStore.getState().startMatch('furia-caldera', 999, 'furia-caldera')
    const furia = STARTER_DECKS.find((deck) => deck.id === 'furia-caldera')!
    expect(useMatchStore.getState().match?.players.ai.commanderId).not.toBe(furia.commanderId)
  })
})
