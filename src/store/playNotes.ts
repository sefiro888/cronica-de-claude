import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { MatchState, PlayerId } from '../game'
import type { MatchTape } from '../game/tape'
import { downloadJson } from '../utils/downloadJson'

/** Lo que se puede decir de una carta mientras se juega (G47). */
export type Verdict = 'fuerte' | 'floja' | 'cara' | 'confusa'
export const VERDICTS: readonly { readonly id: Verdict; readonly label: string; readonly hint: string }[] = [
  { id: 'fuerte', label: 'Demasiado fuerte', hint: 'Gana sola o no tiene respuesta.' },
  { id: 'floja', label: 'Floja', hint: 'Casi nunca apetece jugarla.' },
  { id: 'cara', label: 'Cara', hint: 'Haría lo que dice por menos Esencia.' },
  { id: 'confusa', label: 'No se entiende', hint: 'El texto no deja claro qué hace.' },
]

/** «Esto está mal» (G46): la posición exacta y lo que se estaba viendo raro. */
export interface TroubleReport {
  readonly id: string
  readonly at: string
  readonly text: string
  readonly turn: number
  readonly me: PlayerId
  readonly state: MatchState
  /** Lo último que pasó, tal como lo contaba la crónica. */
  readonly recent: readonly string[]
  readonly tape?: MatchTape
}

/** Cada uno pesa lo que una partida entera; más de esto llenaría el sitio que deja el navegador. */
export const REPORT_LIMIT = 6
const TEXT_LIMIT = 600

interface PlayNotesStore {
  readonly cards: Readonly<Record<string, readonly Verdict[]>>
  readonly reports: readonly TroubleReport[]
  toggleVerdict: (cardId: string, verdict: Verdict) => void
  addReport: (report: Omit<TroubleReport, 'id' | 'at'>) => void
  removeReport: (id: string) => void
  clear: () => void
}

export const usePlayNotes = create<PlayNotesStore>()(persist(
  (set) => ({
    cards: {},
    reports: [],
    toggleVerdict: (cardId, verdict) => set(({ cards }) => {
      const had = cards[cardId] ?? []
      const next = had.includes(verdict) ? had.filter((entry) => entry !== verdict) : [...had, verdict]
      const rest = Object.fromEntries(Object.entries(cards).filter(([id]) => id !== cardId))
      return { cards: next.length ? { ...rest, [cardId]: next } : rest }
    }),
    addReport: (report) => set(({ reports }) => ({
      reports: [...reports, {
        ...report, id: crypto.randomUUID(), at: new Date().toISOString(),
        text: report.text.trim().slice(0, TEXT_LIMIT), state: { ...report.state, animations: [] },
      }].slice(-REPORT_LIMIT),
    })),
    removeReport: (id) => set(({ reports }) => ({ reports: reports.filter((report) => report.id !== id) })),
    clear: () => set({ cards: {}, reports: [] }),
  }),
  { name: 'cronicas-nexo-cuaderno', version: 1 },
))

/**
 * Todo el cuaderno en un archivo. La cinta del último aviso va también suelta:
 * así el mismo archivo se puede abrir en Aprender como una partida guardada.
 */
export const buildNotebook = ({ cards, reports }: Pick<PlayNotesStore, 'cards' | 'reports'>) => ({
  format: 'cronicas-nexo-cuaderno',
  version: __APP_VERSION__,
  savedAt: new Date().toISOString(),
  cards, reports,
  ...((tape) => tape ? { tape } : {})(reports.at(-1)?.tape),
})

export const downloadNotebook = (): void =>
  downloadJson(`cronicas-nexo-cuaderno-${new Date().toISOString().slice(0, 10)}.json`, buildNotebook(usePlayNotes.getState()))
