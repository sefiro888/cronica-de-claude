import { beforeEach, describe, expect, it } from 'vitest'
import type { DuelistCard, DuelTerms } from '../multiplayer/lobby'
import { trioAvailable } from '../series/trio'
import { seriesDone, seriesLine, tallyLine, useDuel } from './duel'

const rival: DuelistCard = { id: 'amigo', name: 'Leo', title: 'Aprendiz', rank: 'Recluta', deckId: 'x' }
const terms: DuelTerms = { arenas: ['fimbul'], rules: [], series: true }
const duel = () => useDuel.getState().duel!

beforeEach(() => useDuel.setState({ duel: undefined, rivals: {} }))

describe('marcador con tu amigo', () => {
  it('cuenta cada partida una sola vez aunque se recargue la página', () => {
    const { begin, recordEnd } = useDuel.getState()
    begin('SALA', rival, terms)
    recordEnd(11, true); recordEnd(11, true); recordEnd(12, false)
    expect(duel().wins).toEqual([1, 1])
    expect(useDuel.getState().rivals.amigo).toMatchObject({ name: 'Leo', won: 1, lost: 1 })
    expect(duel().lostLast).toBe(true)
  })

  it('volver a la misma sala sigue la serie; otra sala empieza otra, y el marcador se conserva', () => {
    const { begin, recordEnd } = useDuel.getState()
    begin('SALA', rival, terms); recordEnd(1, true)
    begin('SALA', rival, terms)
    expect(duel().wins).toEqual([1, 0])
    begin('OTRA', rival, terms)
    expect(duel().wins).toEqual([0, 0])
    expect(useDuel.getState().rivals.amigo).toMatchObject({ won: 1, lost: 0 })
  })

  it('la serie acaba al ganar dos y la siguiente partida abre otra', () => {
    const { begin, recordEnd } = useDuel.getState()
    begin('SALA', rival, terms)
    recordEnd(1, true); recordEnd(2, false); recordEnd(3, true)
    expect(seriesDone(duel().wins)).toBe(true)
    expect(seriesLine(duel().wins, 'Leo')).toBe('Has ganado la serie, 2 a 1.')
    recordEnd(4, false)
    expect(duel().wins).toEqual([0, 1])
  })

  it('H12: la serie de tres mazos recuerda con cuál ha ganado cada uno y, al acabar, abre otra con los mismos', () => {
    const { begin, recordEnd } = useDuel.getState()
    const trio = { mine: ['a', 'b', 'c'], theirs: ['d', 'e', 'f'], banned: { mine: 'c', theirs: 'f' }, games: [] }
    begin('SALA', rival, terms, trio, 'a')
    recordEnd(1, true, { mine: 'a', theirs: 'd' }); recordEnd(1, true, { mine: 'a', theirs: 'd' })
    expect(trioAvailable(duel().trio!, 'mine')).toEqual(['b'])
    expect(trioAvailable(duel().trio!, 'theirs')).toEqual(['d', 'e'])
    // Recargar y volver a la misma sala con los mismos mazos, en otro orden, la sigue donde estaba.
    begin('SALA', rival, terms, { ...trio, mine: ['c', 'a', 'b'] }, 'b')
    expect(duel()).toMatchObject({ wins: [1, 0], deckId: 'b' })
    expect(duel().trio!.games).toHaveLength(1)
    recordEnd(2, false, { mine: 'b', theirs: 'd' }); recordEnd(3, true, { mine: 'b', theirs: 'e' })
    expect(seriesLine(duel().wins, 'Leo', true)).toBe('Has ganado la serie, 2 a 1.')
    recordEnd(4, false, { mine: 'a', theirs: 'd' })
    expect(duel().wins).toEqual([0, 1])
    expect(duel().trio!.games).toEqual([{ mine: 'a', theirs: 'd', won: false }])
    // Con otros mazos pactados es otra serie.
    begin('SALA', rival, terms, { ...trio, banned: { mine: 'a', theirs: 'f' } }, 'b')
    expect(duel()).toMatchObject({ wins: [0, 0], trio: { games: [] } })
  })

  it('sin duelo en marcha no se apunta nada', () => {
    useDuel.getState().recordEnd(9, true)
    expect(useDuel.getState().rivals).toEqual({})
  })

  it('el marcador se lee desde tu lado', () => {
    const tally = (won: number, lost: number) => tallyLine({ name: 'Leo', won, lost, lastAt: 0 })
    expect(tallyLine(undefined)).toBe('Es vuestro primer duelo.')
    expect(tally(7, 5)).toBe('Vas por delante: 7 a 5.')
    expect(tally(2, 4)).toBe('Vas por detrás: 2 a 4.')
    expect(tally(3, 3)).toBe('Vais empatados a 3.')
  })
})
