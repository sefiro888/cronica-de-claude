import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { STARTER_DECKS } from '../game'
import { useLastFaction } from './lastFaction'
import { usePreferences } from './preferences'
import { useRecords, type MatchRecord } from './records'

const deckOf = (faction: string) => STARTER_DECKS.find((deck) => deck.faction === faction)!.id

describe('última facción jugada (F38)', () => {
  beforeEach(() => {
    useRecords.setState({ records: [] })
    usePreferences.setState({ selectedDeckId: deckOf('arcane') })
  })

  it('antes de la primera partida es la del mazo elegido; después, la de la última partida', () => {
    expect(renderHook(() => useLastFaction()).result.current).toBe('arcane')
    useRecords.setState({ records: [{ deckId: deckOf('fimbul') } as MatchRecord] })
    expect(renderHook(() => useLastFaction()).result.current).toBe('fimbul')
  })

  it('un mazo que ya no existe no rompe el menú', () => {
    usePreferences.setState({ selectedDeckId: 'mazo-retirado' })
    expect(renderHook(() => useLastFaction()).result.current).toBe('fury')
  })
})
