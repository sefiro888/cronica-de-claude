import { beforeEach, describe, expect, it } from 'vitest'
import { PLAYABLE_FACTIONS, STARTER_DECKS } from '../game'
import { useRecords, type MatchRecord } from '../store/records'
import { COMMANDER_LETTERS } from './commanderLetters'
import { useProgress } from './store'

const deck = STARTER_DECKS.find(({ faction }) => faction === 'alba')!
const record = (won: boolean, id: number): MatchRecord => ({
  id: String(id), finishedAt: id, deckId: deck.id, deckName: deck.name, commanderName: 'Ysolde', opponentDeckName: STARTER_DECKS[0]!.name,
  won, turns: 10, seconds: 100, damageDealt: 10, seed: id, mode: 'ai',
})
const play = (...results: boolean[]) => {
  results.forEach((won, index) => {
    useRecords.setState((state) => ({ records: [record(won, state.records.length + index + 1), ...state.records] }))
    useProgress.getState().settle(new Date(2026, 11, 24))
  })
  return useProgress.getState().letters.map(({ faction, moment }) => `${faction}:${moment}`)
}

describe('cartas del comandante', () => {
  beforeEach(() => {
    useRecords.setState({ records: [] })
    useProgress.setState({ letters: [], conquests: {}, factionWins: {}, paid: [], recent: [] })
  })
  it('cada pueblo tiene las tres escritas y caben en una hoja', () => {
    for (const { id } of PLAYABLE_FACTIONS) for (const moment of ['first', 'slump', 'legend'] as const) {
      expect(COMMANDER_LETTERS[id][moment].length, `${id}:${moment}`).toBeGreaterThan(120)
      expect(COMMANDER_LETTERS[id][moment].length, `${id}:${moment}`).toBeLessThan(340)
    }
  })
  it('escribe tras la primera victoria y solo una vez', () => {
    expect(play(true)).toEqual(['alba:first'])
    expect(useProgress.getState().recent.some(({ kind }) => kind === 'carta')).toBe(true)
    expect(play(true, true)).toEqual(['alba:first'])
  })
  it('anima tras tres derrotas seguidas y felicita al llegar a Leyenda', () => {
    expect(play(false, false)).toEqual([])
    expect(play(false)).toEqual(['alba:slump'])
    useProgress.setState({ factionWins: { alba: 19 } })
    expect(play(true)).toContain('alba:legend')
  })
  it('una carta leída queda guardada', () => {
    play(true)
    useProgress.getState().readLetter({ faction: 'alba', moment: 'first' })
    expect(useProgress.getState().letters).toMatchObject([{ faction: 'alba', moment: 'first', read: true }])
  })
})
