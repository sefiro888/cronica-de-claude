import { CARD_BY_ID } from '../game'
import type { MatchRecord } from './records'

/**
 * Mejora 116 · diario del comandante: las últimas partidas con un
 * comandante, contadas como entradas de diario a partir del historial.
 */
export interface DiaryEntry {
  readonly id: string
  readonly finishedAt: number
  readonly text: string
  readonly won: boolean
}

const minutes = (seconds: number): string => {
  const total = Math.max(1, Math.round(seconds / 60))
  return total === 1 ? '1 minuto' : `${total} minutos`
}

export const diaryEntries = (records: readonly MatchRecord[], commanderName: string, limit = 8): readonly DiaryEntry[] =>
  records.filter((record) => record.commanderName === commanderName).slice(0, limit).map((record) => {
    const rival = record.mode === 'pvp' ? 'otra persona' : record.opponentDeckName
    const opening = record.won
      ? `Victoria frente a ${rival} en el turno ${record.turns}`
      : `Derrota frente a ${rival} en el turno ${record.turns}`
    const card = record.highlight?.cardId ? CARD_BY_ID[record.highlight.cardId]?.name : undefined
    const blow = record.highlight ? ` Mi mejor golpe: ${card ?? 'un ataque'}, por ${record.highlight.amount}.` : ''
    return {
      id: record.id,
      finishedAt: record.finishedAt,
      won: record.won,
      text: `${opening}, tras ${minutes(record.seconds)} de combate; causé ${record.damageDealt} de daño.${blow}`,
    }
  })
