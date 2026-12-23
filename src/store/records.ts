import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AiDifficulty } from './preferences'

/** Resultado de una escaramuza terminada, tal y como se guarda en el historial local. */
export interface MatchRecord {
  /** Identificador propio del registro; también sirve de clave de render. */
  readonly id: string
  /** Marca de tiempo en milisegundos del momento en que terminó la partida. */
  readonly finishedAt: number
  readonly deckId: string
  readonly deckName: string
  readonly commanderName: string
  readonly opponentDeckName: string
  readonly won: boolean
  readonly turns: number
  readonly seconds: number
  readonly damageDealt: number
  /** Semilla de la partida: permite repetirla con «/battle?seed=N». */
  readonly seed: number
  /**
   * 'pvp' si el rival era otra persona por multijugador. Ausente en los
   * registros guardados antes de que existiera el PvP: tratar como 'ai'.
   */
  readonly mode?: 'ai' | 'pvp'
  /** Mejora 122: tu golpe más fuerte de la partida, si fue el mayor de los dos bandos. */
  /** Fase 7: escenario, dificultad y balance de la partida, para misiones, desafíos y medallas. Ausentes en registros antiguos. */
  readonly scenario?: string
  readonly difficulty?: AiDifficulty
  readonly nexusLeft?: number
  readonly cardsPlayed?: number
  /** Unidades propias caídas y unidades rivales derrotadas. */
  readonly losses?: number
  readonly kills?: number
  readonly highlight?: { readonly cardId?: string; readonly amount: number; readonly turn: number }
}

/** Mejora 122 · las jugadas más memorables: los golpes más fuertes de tus partidas, del mayor al menor. */
export const memorablePlays = (records: readonly MatchRecord[], limit = 6): readonly MatchRecord[] =>
  records.filter((record) => record.highlight && record.highlight.amount > 0)
    .slice()
    .sort((a, b) => b.highlight!.amount - a.highlight!.amount || b.finishedAt - a.finishedAt)
    .slice(0, limit)

/** Recuento agregado que se muestra junto al historial. */
export interface RecordSummary {
  readonly played: number
  readonly won: number
  readonly lost: number
  /** Porcentaje entero de victorias; 0 cuando aún no se ha jugado nada. */
  readonly winRate: number
}

const MAX_RECORDS = 50

interface RecordsState {
  records: readonly MatchRecord[]
  addRecord: (record: Omit<MatchRecord, 'id'>) => void
  clear: () => void
}

/** Mejora 138: se quedan solo los registros con los campos que usan el historial y los logros. */
export const restoreRecords = (value: unknown): MatchRecord[] =>
  Array.isArray(value)
    ? value.filter((entry): entry is MatchRecord => typeof entry === 'object' && entry !== null
      && typeof entry.id === 'string' && typeof entry.finishedAt === 'number' && typeof entry.deckId === 'string'
      && typeof entry.won === 'boolean' && typeof entry.turns === 'number' && typeof entry.seed === 'number')
    : []

export const useRecords = create<RecordsState>()(
  persist(
    (set) => ({
      records: [],
      addRecord: (record) =>
        set((current) => ({
          // Las partidas más recientes van primero y la lista se recorta para no crecer sin límite.
          records: [
            { ...record, id: `${record.finishedAt}-${record.seed}` },
            ...current.records,
          ].slice(0, MAX_RECORDS),
        })),
      clear: () => set({ records: [] }),
    }),
    {
      name: 'cronicas-nexo-records',
      version: 1,
      // Mejora 138: un historial con forma rota no debe tumbar Inicio ni los logros.
      merge: (persisted, current) => ({ ...current, records: restoreRecords((persisted as { records?: unknown } | undefined)?.records) }),
    },
  ),
)

/** Registros de partidas contra otra persona por multijugador, no contra la IA. */
export const pvpRecords = (records: readonly MatchRecord[]): readonly MatchRecord[] =>
  records.filter((record) => record.mode === 'pvp')

/** Registros de escaramuzas contra la IA (todo lo que no sea PvP, incluidos los guardados antes de que existiera). */
export const aiRecords = (records: readonly MatchRecord[]): readonly MatchRecord[] =>
  records.filter((record) => record.mode !== 'pvp')

export const summarizeRecords = (records: readonly MatchRecord[]): RecordSummary => {
  const won = records.filter((record) => record.won).length
  return {
    played: records.length,
    won,
    lost: records.length - won,
    winRate: records.length === 0 ? 0 : Math.round((won / records.length) * 100),
  }
}

/**
 * Racha en curso a partir de las partidas más recientes (records[0] es la
 * última). Positiva si son victorias, negativa si son derrotas, 0 sin partidas.
 */
export const currentStreak = (records: readonly MatchRecord[]): number => {
  if (records.length === 0) return 0
  const winning = records[0]!.won
  let streak = 0
  for (const record of records) {
    if (record.won !== winning) break
    streak += 1
  }
  return winning ? streak : -streak
}

/** Victorias y derrotas por mazo, ordenadas de más a menos jugadas. */
export const summarizeByDeck = (
  records: readonly MatchRecord[],
): readonly { deckId: string; deckName: string; played: number; won: number }[] => {
  const byDeck = new Map<string, { deckId: string; deckName: string; played: number; won: number }>()
  for (const record of records) {
    const entry = byDeck.get(record.deckId) ?? {
      deckId: record.deckId,
      deckName: record.deckName,
      played: 0,
      won: 0,
    }
    byDeck.set(record.deckId, {
      ...entry,
      played: entry.played + 1,
      won: entry.won + (record.won ? 1 : 0),
    })
  }
  return [...byDeck.values()].sort((left, right) => right.played - left.played || left.deckName.localeCompare(right.deckName))
}

/**
 * Victorias y derrotas contra cada rival, ordenadas de más a menos
 * enfrentamientos. `opponentDeckName` ya se guardaba en cada registro pero
 * nunca se agregaba — solo se veía suelto, fila a fila, en el historial.
 */
export const summarizeByOpponent = (
  records: readonly MatchRecord[],
): readonly { opponentDeckName: string; played: number; won: number }[] => {
  const byOpponent = new Map<string, { opponentDeckName: string; played: number; won: number }>()
  for (const record of records) {
    const entry = byOpponent.get(record.opponentDeckName) ?? {
      opponentDeckName: record.opponentDeckName,
      played: 0,
      won: 0,
    }
    byOpponent.set(record.opponentDeckName, {
      ...entry,
      played: entry.played + 1,
      won: entry.won + (record.won ? 1 : 0),
    })
  }
  return [...byOpponent.values()].sort((left, right) => right.played - left.played || left.opponentDeckName.localeCompare(right.opponentDeckName))
}
