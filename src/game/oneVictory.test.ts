import { describe, expect, it } from 'vitest'
import { STARTER_DECKS, applyAction, commanderCardId, createMatch, type BoardPiece, type GameAction, type MatchState, type PlayerId } from '.'

const piece = (instanceId: string, cardId: string, owner: PlayerId, x: number, y: number, more: Partial<BoardPiece> = {}): BoardPiece => ({
  instanceId, cardId, owner, position: { x, y }, currentHealth: 4, attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 1, statuses: [], ...more,
})

const table = (board: (leaders: Record<PlayerId, string>) => readonly BoardPiece[], health: Partial<Record<PlayerId, number>> = {}): MatchState => {
  const state = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 128, { commanderTrial: true })
  const seat = (id: PlayerId) => ({ ...state.players[id], mulliganTaken: true, nexusHealth: health[id] ?? 30 })
  return { ...state, turn: 9, phase: 'main', activePlayer: 'player', terrain: [], animations: [],
    board: board({ player: commanderCardId(state.players.player.commanderId), ai: commanderCardId(state.players.ai.commanderId) }),
    players: { player: seat('player'), ai: seat('ai') } }
}

/** Lo que se ve desde que se ordena la jugada. Cada victoria hunde el Nexo entero: no puede haber dos, ni nada detrás. */
const ending = (match: MatchState, action: GameAction) => {
  const result = applyAction(match, action)
  expect(result.ok).toBe(true)
  const shown = result.state.animations.map(({ type }) => type)
  return { state: result.state, shown, victories: shown.filter((type) => type === 'victory').length, last: shown.at(-1) }
}

const ATTACK: GameAction = { type: 'attack-piece', playerId: 'player', attackerId: 'verdugo', defenderId: 'commander-ai' }

describe('la partida se gana una sola vez', () => {
  it('matar al comandante en la mesa no vuelve a hundir el Nexo', () => {
    const { state, shown, victories, last } = ending(table((leaders) => [
      piece('verdugo', 'sabueso-brasa', 'player', 3, 1), piece('commander-ai', leaders.ai, 'ai', 3, 0, { commander: true, currentHealth: 1 }),
    ], { ai: 1 }), ATTACK)
    expect(state.winner).toBe('player')
    expect(shown.filter((type) => type === 'damage')).toHaveLength(1)
    expect({ victories, last }).toEqual({ victories: 1, last: 'victory' })
  })

  it('tampoco cuando es tu comandante quien mata al suyo y los dos estaban al límite', () => {
    const { state, victories, last } = ending(table((leaders) => [
      piece('verdugo', leaders.player, 'player', 3, 1, { commander: true, currentHealth: 1 }),
      piece('commander-ai', leaders.ai, 'ai', 3, 0, { commander: true, currentHealth: 1 }),
    ], { player: 1, ai: 1 }), ATTACK)
    // Gana quien llega primero: el golpe entra antes que la respuesta.
    expect(state.winner).toBe('player')
    expect({ victories, last }).toEqual({ victories: 1, last: 'victory' })
  })

  it('derribar el Nexo con un ataque lo cuenta una vez', () => {
    const { victories, last } = ending(table(() => [piece('verdugo', 'sabueso-brasa', 'player', 3, 0)], { ai: 1 }), { type: 'attack-nexus', playerId: 'player', attackerId: 'verdugo' })
    expect({ victories, last }).toEqual({ victories: 1, last: 'victory' })
  })
})
