import { describe, expect, it } from 'vitest'
import { banDecks, chooseTrioDeck, createTrio, recordTrio, rivalBan, trioAvailable, trioWinner, type TrioSeries } from './trio'

const ALL = Array.from({ length: 30 }, (_, index) => `mazo-${index}`)
const MINE = ['mazo-1', 'mazo-2', 'mazo-3']
const banned = (): TrioSeries => { const series = createTrio(MINE, ALL, 77); return banDecks(series, series.theirs[0]!, 'mazo-2') }

describe('H12 · serie de tres mazos', () => {
  it('el rival trae otros tres y siempre los mismos con la misma semilla', () => {
    const series = createTrio(MINE, ALL, 77)
    expect(new Set([...series.mine, ...series.theirs]).size).toBe(6)
    expect(createTrio(MINE, ALL, 77)).toEqual(series)
    expect(() => createTrio(['mazo-1', 'mazo-1', 'mazo-2'], ALL, 1)).toThrow()
  })
  it('prohíbe el mazo con el que más ganas', () => {
    expect(rivalBan(createTrio(MINE, ALL, 77), (deck) => (deck === 'mazo-3' ? 9 : 1))).toBe('mazo-3')
  })
  it('sin prohibir no se juega, y lo prohibido no sale', () => {
    const series = createTrio(MINE, ALL, 77)
    expect(chooseTrioDeck(series, 'mazo-1')).toBe(series)
    const ready = banned()
    expect(trioAvailable(ready, 'mine')).toEqual(['mazo-1', 'mazo-3'])
    expect(chooseTrioDeck(ready, 'mazo-2')).toBe(ready)
    expect(chooseTrioDeck(ready, 'mazo-1').next!.theirs).not.toBe(ready.theirs[0])
  })
  it('con el que ya has ganado no repites; con el que pierdes, sí', () => {
    let series = recordTrio(chooseTrioDeck(banned(), 'mazo-1'), true)
    expect(trioAvailable(series, 'mine')).toEqual(['mazo-3'])
    expect(trioAvailable(series, 'theirs')).toHaveLength(2)
    expect(recordTrio(series, true)).toBe(series)
    series = recordTrio(chooseTrioDeck(series, 'mazo-3'), false)
    expect(trioAvailable(series, 'mine')).toEqual(['mazo-3'])
    expect(trioAvailable(series, 'theirs')).toHaveLength(1)
    expect(trioWinner(series)).toBeUndefined()
    expect(trioWinner(recordTrio(chooseTrioDeck(series, 'mazo-3'), true))).toBe('mine')
  })
})
