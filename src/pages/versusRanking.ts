import type { FactionId } from '../game'
import type { Tally } from '../store/keepsakes'

/** Hacen falta dos partidas para decir que un pueblo se atraganta: una derrota suelta no es un patrón. */
const ENOUGH = 2
const SHOWN = 3

/** Los que peor se le dan al jugador, del peor al menos malo; nunca uno al que ya gana la mitad de las veces. */
export const hardestRivals = (tally: Readonly<Partial<Record<FactionId, Tally>>>): readonly FactionId[] =>
  (Object.entries(tally) as [FactionId, Tally][])
    .filter(([, { played, won }]) => played >= ENOUGH && won * 2 < played)
    .sort(([, a], [, b]) => a.won / a.played - b.won / b.played || b.played - a.played)
    .slice(0, SHOWN)
    .map(([id]) => id)
