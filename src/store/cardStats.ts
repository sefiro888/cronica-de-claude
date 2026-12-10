import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { MatchLogEntry } from './match'

/**
 * Mejora 121 · estadísticas por carta: en cuántas de tus partidas jugaste
 * cada carta y cuántas de esas ganaste. Cada carta cuenta una vez por
 * partida, aunque se jugaran varias copias.
 */
export interface CardStat {
  readonly played: number
  readonly won: number
}

/** Cartas que este bando jugó desde la mano (sin repetir) según el registro de la partida. */
export const cardsPlayedBy = (log: readonly MatchLogEntry[], side: 'player' | 'ai'): readonly string[] =>
  [...new Set(log.filter((entry) => entry.ok && entry.by === side && entry.type === 'play-card' && entry.card).map((entry) => entry.card!))]

export const addCardStats = (
  stats: Readonly<Record<string, CardStat>>,
  cards: readonly string[],
  won: boolean,
): Readonly<Record<string, CardStat>> => {
  const next = { ...stats }
  for (const cardId of cards) {
    const current = next[cardId] ?? { played: 0, won: 0 }
    next[cardId] = { played: current.played + 1, won: current.won + (won ? 1 : 0) }
  }
  return next
}

export const cardStatLine = (stat: CardStat | undefined): string =>
  !stat || stat.played === 0
    ? 'Aún no la has jugado en ninguna partida.'
    : `La jugaste en ${stat.played} ${stat.played === 1 ? 'partida' : 'partidas'} · ganaste ${stat.won} (${Math.round((stat.won / stat.played) * 100)} %).`

interface CardStatsState {
  stats: Readonly<Record<string, CardStat>>
  record: (cards: readonly string[], won: boolean) => void
  clear: () => void
}

export const useCardStats = create<CardStatsState>()(
  persist(
    (set) => ({
      stats: {},
      record: (cards, won) => set((state) => ({ stats: addCardStats(state.stats, cards, won) })),
      clear: () => set({ stats: {} }),
    }),
    { name: 'cronicas-nexo-estadisticas-cartas', version: 1 },
  ),
)
