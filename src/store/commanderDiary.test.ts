import { describe, expect, it } from 'vitest'
import { diaryEntries } from './commanderDiary'
import type { MatchRecord } from './records'

const rec = (id: string, commanderName: string, won: boolean, extra: Partial<MatchRecord> = {}): MatchRecord => ({
  id, finishedAt: 1, deckId: 'd', deckName: 'D', commanderName, opponentDeckName: 'Tercios', won,
  turns: 9, seconds: 400, damageDealt: 22, seed: 1, mode: 'ai', ...extra,
})

describe('diario del comandante (mejora 116)', () => {
  it('cuenta solo las partidas de ese comandante, con su mejor golpe si lo hubo', () => {
    const entries = diaryEntries([
      rec('a', 'Kaela', true, { highlight: { cardId: 'sabueso-brasa', amount: 7, turn: 4 } }),
      rec('b', 'Oriel', false),
      rec('c', 'Kaela', false, { mode: 'pvp', seconds: 50 }),
    ], 'Kaela')
    expect(entries.map((entry) => entry.id)).toEqual(['a', 'c'])
    expect(entries[0]!.text).toBe('Victoria frente a Tercios en el turno 9, tras 7 minutos de combate; causé 22 de daño. Mi mejor golpe: Sabueso de Brasa, por 7.')
    expect(entries[1]!.text).toBe('Derrota frente a otra persona en el turno 9, tras 1 minuto de combate; causé 22 de daño.')
  })
})
