import type { MatchRecord } from './records'

/**
 * Mejora 114 · rango por facción: crece con las victorias contra la IA con
 * los mazos de esa facción. Es solo un reconocimiento: no cambia cartas ni
 * reglas.
 */
export const FACTION_RANKS: readonly { readonly name: string; readonly wins: number }[] = [
  { name: 'Recluta', wins: 0 },
  { name: 'Iniciado', wins: 1 },
  { name: 'Adepto', wins: 3 },
  { name: 'Veterano', wins: 6 },
  { name: 'Campeón', wins: 10 },
  { name: 'Leyenda', wins: 20 },
]

export interface FactionRank {
  readonly name: string
  readonly wins: number
  readonly next?: { readonly name: string; readonly missing: number }
}

export const factionRank = (records: readonly MatchRecord[], deckIds: ReadonlySet<string>): FactionRank =>
  rankFromWins(records.filter((record) => record.won && record.mode !== 'pvp' && deckIds.has(record.deckId)).length)

/** A partir de las victorias de siempre: el historial solo guarda cincuenta partidas y el rango no debe bajar. */
export const rankFromWins = (wins: number): FactionRank => {
  const index = FACTION_RANKS.reduce((best, rank, i) => (wins >= rank.wins ? i : best), 0)
  const upcoming = FACTION_RANKS[index + 1]
  return {
    name: FACTION_RANKS[index]!.name,
    wins,
    ...(upcoming ? { next: { name: upcoming.name, missing: upcoming.wins - wins } } : {}),
  }
}

export const factionRankLine = (factionName: string, rank: FactionRank): string =>
  `Tu rango con ${factionName}: ${rank.name} · ${rank.wins} ${rank.wins === 1 ? 'victoria' : 'victorias'}`
  + (rank.next ? ` · ${rank.next.missing === 1 ? 'falta 1' : `faltan ${rank.next.missing}`} para ${rank.next.name}` : ' · rango máximo')
