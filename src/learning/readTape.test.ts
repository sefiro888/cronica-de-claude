import { describe, expect, it } from 'vitest'
import { STARTER_DECKS, createMatch } from '../game'
import { tapeFrames } from './sampleMatch'
import { readTape } from './readTape'

const opening = createMatch(STARTER_DECKS[2]!, STARTER_DECKS[5]!, 12)
const file = (tape: unknown) => JSON.stringify({ setup: {}, tape })

describe('F97 · abrir el registro de una partida', () => {
  it('lee la cinta de un registro descargado y la cuenta en viñetas', () => {
    const tape = readTape(file({ opening, moves: [{ type: 'end-turn', playerId: opening.activePlayer }] }))
    expect(tape?.moves).toHaveLength(1)
    expect([...tapeFrames(tape!)][0]!.title).toBe('La mesa')
  })

  it.each([['texto suelto', 'hola'], ['sin cinta', '{}'], ['mesa rota', file({ opening: { turn: 1 }, moves: [{ type: 'end-turn', playerId: 'ai' }] })], ['sin jugadas', file({ opening, moves: [] })]])('rechaza %s', (_, text) => {
    expect(readTape(text)).toBeUndefined()
  })
})
