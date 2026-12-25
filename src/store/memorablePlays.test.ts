import { describe, expect, it } from 'vitest'
import { COMMANDERS, STARTER_DECKS } from '../game/decks'
import { createMatch } from '../game/engine'
import { buildMatchRecord } from '../battle/hooks/useMatchRecorder'
import { memorablePlays, type MatchRecord } from './records'

const record = (id: string, amount: number | undefined, finishedAt: number): MatchRecord => ({
  id, finishedAt, deckId: 'd', deckName: 'D', commanderName: 'C', opponentDeckName: 'R', won: true,
  turns: 9, seconds: 300, damageDealt: 20, seed: 1,
  ...(amount === undefined ? {} : { highlight: { cardId: 'sabueso-brasa', amount, turn: 4 } }),
})

describe('jugadas memorables (mejora 122)', () => {
  it('ordena por daño, desempata por la más reciente y descarta partidas sin golpe propio', () => {
    const plays = memorablePlays([record('a', 5, 1), record('b', undefined, 2), record('c', 9, 3), record('d', 5, 4)])
    expect(plays.map((play) => play.id)).toEqual(['c', 'd', 'a'])
    expect(memorablePlays([record('a', 5, 1), record('c', 9, 3)], 1).map((play) => play.id)).toEqual(['c'])
  })

  it('solo guarda la mejor jugada si la hiciste tú', () => {
    const match = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 3)
    // Con el segundo comandante la partida se apuntaba como «Mazo desconocido».
    const second = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 3, { playerCommanderId: COMMANDERS.filter(({ faction }) => faction === STARTER_DECKS[0]!.faction)[1]!.id })
    expect(buildMatchRecord(second, 'player', 'ai', 'x', { won: true, seconds: 60, mode: 'ai' })).toMatchObject({ deckId: STARTER_DECKS[0]!.id, deckName: STARTER_DECKS[0]!.name })
    const mine = buildMatchRecord(match, 'player', 'ai', 'x', { won: true, seconds: 60, mode: 'ai', bestPlay: { cardId: 'sabueso-brasa', amount: 6, turn: 5, by: 'player' } })
    const theirs = buildMatchRecord(match, 'player', 'ai', 'x', { won: false, seconds: 60, mode: 'ai', bestPlay: { amount: 6, turn: 5, by: 'ai' } })
    expect(mine.highlight).toEqual({ cardId: 'sabueso-brasa', amount: 6, turn: 5 })
    expect(theirs.highlight).toBeUndefined()
  })
})
