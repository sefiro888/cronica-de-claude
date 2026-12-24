import { beforeEach, describe, expect, it } from 'vitest'
import { field, unit } from '../game/cardTestKit'
import { readTape } from '../learning/readTape'
import { buildNotebook, REPORT_LIMIT, usePlayNotes } from './playNotes'

const notes = () => usePlayNotes.getState()
const state = field({ faction: 'order', board: [unit('mia', 'oso-forestal', 'player', 3, 6)] })

describe('cuaderno de juego', () => {
  beforeEach(() => notes().clear())

  it('marca y desmarca una carta sin dejar restos', () => {
    notes().toggleVerdict('oso-forestal', 'floja')
    notes().toggleVerdict('oso-forestal', 'cara')
    expect(notes().cards['oso-forestal']).toEqual(['floja', 'cara'])
    notes().toggleVerdict('oso-forestal', 'floja')
    notes().toggleVerdict('oso-forestal', 'cara')
    expect(notes().cards).toEqual({})
  })

  it('guarda la posición exacta y no pasa del tope', () => {
    for (let index = 0; index < REPORT_LIMIT + 2; index += 1) {
      notes().addReport({ text: `  aviso ${index}  `, turn: index, me: 'player', state, recent: ['algo'] })
    }
    expect(notes().reports).toHaveLength(REPORT_LIMIT)
    expect(notes().reports.at(-1)).toMatchObject({ text: `aviso ${REPORT_LIMIT + 1}` })
    expect(notes().reports.at(-1)!.state.board).toEqual(state.board)
  })

  it('el archivo se abre también como partida guardada', () => {
    notes().addReport({ text: 'raro', turn: 5, me: 'player', state, recent: [], tape: { opening: state, moves: [{ type: 'end-turn', playerId: 'player' }] } })
    expect(readTape(JSON.stringify(buildNotebook(notes())))?.moves).toHaveLength(1)
    expect(buildNotebook(notes())).toMatchObject({ format: 'cronicas-nexo-cuaderno' })
  })
})
