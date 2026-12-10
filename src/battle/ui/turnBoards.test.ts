import { describe, expect, it } from 'vitest'
import { STARTER_DECKS } from '../../game/decks'
import { createMatch } from '../../game/engine'
import { TURN_BOARD_LIMIT, recordTurnBoard } from './turnBoards'

describe('fotos del tablero por turno (mejora 78)', () => {
  it('guarda la última foto de cada turno y descarta las más antiguas', () => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 4)
    let boards = recordTurnBoard({}, { ...base, turn: 1 })
    boards = recordTurnBoard(boards, { ...base, turn: 1, players: { ...base.players, ai: { ...base.players.ai, nexusHealth: 20 } } })
    expect(boards[1]!.nexus.ai).toBe(20)
    for (let turn = 2; turn <= TURN_BOARD_LIMIT + 5; turn += 1) boards = recordTurnBoard(boards, { ...base, turn })
    expect(Object.keys(boards)).toHaveLength(TURN_BOARD_LIMIT)
    expect(boards[1]).toBeUndefined()
    expect(boards[TURN_BOARD_LIMIT + 5]).toBeDefined()
  })
})
