import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/**
 * Mejora 145 · encuesta tras la partida: una pregunta rápida al terminar.
 * Las respuestas se quedan en este navegador; no se envían a ningún sitio.
 */
export type SurveyAnswer = 'si' | 'regular' | 'no'

export interface SurveyEntry {
  readonly seed: number
  readonly answer: SurveyAnswer
  readonly won: boolean
  readonly at: string
}

export const SURVEY_LIMIT = 100

export const SURVEY_OPTIONS: readonly { readonly answer: SurveyAnswer; readonly label: string }[] = [
  { answer: 'si', label: '😀 Sí' },
  { answer: 'regular', label: '😐 Regular' },
  { answer: 'no', label: '🙁 No' },
]

export const addSurveyEntry = (entries: readonly SurveyEntry[], entry: SurveyEntry): readonly SurveyEntry[] =>
  [...entries.filter((current) => current.seed !== entry.seed), entry].slice(-SURVEY_LIMIT)

/** Resumen de las respuestas: cuántas de cada tipo. */
export const surveyTally = (entries: readonly SurveyEntry[]): Readonly<Record<SurveyAnswer, number>> =>
  entries.reduce((tally, entry) => ({ ...tally, [entry.answer]: tally[entry.answer] + 1 }), { si: 0, regular: 0, no: 0 })

interface MatchSurveyState {
  entries: readonly SurveyEntry[]
  answer: (seed: number, answer: SurveyAnswer, won: boolean) => void
  clear: () => void
}

export const useMatchSurvey = create<MatchSurveyState>()(persist((set) => ({
  entries: [],
  answer: (seed, answer, won) => set((state) => ({ entries: addSurveyEntry(state.entries, { seed, answer, won, at: new Date().toISOString() }) })),
  clear: () => set({ entries: [] }),
}), { name: 'cronicas-nexo-encuesta', version: 1 }))
