import { CARD_BY_ID, FACTION_BY_ID, STARTER_DECKS, type CardDefinition } from '../game'
import type { MatchRecord } from '../store/records'

/** F84 · resumen de los últimos siete días, sacado del historial de este equipo. */
export interface WeekSummary {
  readonly played: number
  readonly won: number
  /** Partidas de cada uno de los siete días, de hace seis días a hoy. */
  readonly days: readonly { readonly label: string; readonly played: number; readonly won: number }[]
  readonly damage: number
  readonly minutes: number
  readonly favourite?: string
  /** La carta cuyos mejores golpes han sumado más daño. */
  readonly star?: { readonly card: CardDefinition; readonly amount: number }
}

const DAY_LETTERS = ['D', 'L', 'M', 'X', 'J', 'V', 'S']

export const summarizeWeek = (records: readonly MatchRecord[], now: number): WeekSummary => {
  const today = new Date(now)
  const starts = Array.from({ length: 7 }, (_, index) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6 + index).getTime())
  const recent = records.filter((record) => record.finishedAt >= starts[0]! && record.finishedAt <= now)
  const days = starts.map((start, index) => {
    const end = starts[index + 1] ?? Infinity
    const games = recent.filter((record) => record.finishedAt >= start && record.finishedAt < end)
    return { label: DAY_LETTERS[new Date(start).getDay()]!, played: games.length, won: games.filter((record) => record.won).length }
  })
  const byDeck = new Map<string, number>()
  const byCard = new Map<string, number>()
  for (const record of recent) {
    byDeck.set(record.deckId, (byDeck.get(record.deckId) ?? 0) + 1)
    if (record.highlight?.cardId) byCard.set(record.highlight.cardId, (byCard.get(record.highlight.cardId) ?? 0) + record.highlight.amount)
  }
  const top = (map: ReadonlyMap<string, number>) => [...map].sort((a, b) => b[1] - a[1])[0]
  const faction = STARTER_DECKS.find((deck) => deck.id === top(byDeck)?.[0])?.faction
  const star = top(byCard)
  const card = star && CARD_BY_ID[star[0]]
  return {
    played: recent.length,
    won: recent.filter((record) => record.won).length,
    days,
    damage: recent.reduce((total, record) => total + record.damageDealt, 0),
    minutes: Math.round(recent.reduce((total, record) => total + record.seconds, 0) / 60),
    ...(faction ? { favourite: FACTION_BY_ID[faction].name } : {}),
    ...(card ? { star: { card, amount: star[1] } } : {}),
  }
}
