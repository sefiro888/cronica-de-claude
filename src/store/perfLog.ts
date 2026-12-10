import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/**
 * Mejora 147 · telemetría local opcional. Con «Mostrar rendimiento»
 * activado, cada visita al tablero deja un resumen de FPS en este
 * navegador. Nada sale del equipo: solo se ve y se descarga en Ajustes.
 */
export interface PerfSession {
  readonly at: string
  readonly scenario: string
  readonly quality: string
  readonly seconds: number
  readonly averageFps: number
  /** FPS del segundo más lento de cada diez (percentil 10). */
  readonly lowFps: number
  readonly pauses: number
}

export const PERF_LOG_LIMIT = 30
/** Visitas más cortas no dicen nada del rendimiento y no se guardan. */
export const PERF_MIN_SECONDS = 10

/** Resume los FPS medidos segundo a segundo; sin datos suficientes no hay resumen. */
export const summarizePerf = (fpsPerSecond: readonly number[], pauses: number): Pick<PerfSession, 'seconds' | 'averageFps' | 'lowFps' | 'pauses'> | undefined => {
  if (fpsPerSecond.length < PERF_MIN_SECONDS) return undefined
  const sorted = [...fpsPerSecond].sort((left, right) => left - right)
  const average = fpsPerSecond.reduce((sum, value) => sum + value, 0) / fpsPerSecond.length
  return { seconds: fpsPerSecond.length, averageFps: Math.round(average), lowFps: Math.round(sorted[Math.floor(sorted.length * 0.1)]!), pauses }
}

export const perfSummaryLine = (sessions: readonly PerfSession[]): string => {
  if (!sessions.length) return 'Aún no hay medidas guardadas.'
  const average = Math.round(sessions.reduce((sum, session) => sum + session.averageFps, 0) / sessions.length)
  const low = Math.min(...sessions.map((session) => session.lowFps))
  return `${sessions.length} ${sessions.length === 1 ? 'batalla medida' : 'batallas medidas'} · media ${average} FPS · peor tramo ${low} FPS.`
}

interface PerfLogState {
  sessions: readonly PerfSession[]
  record: (session: PerfSession) => void
  clear: () => void
}

export const usePerfLog = create<PerfLogState>()(persist((set) => ({
  sessions: [],
  record: (session) => set((state) => ({ sessions: [...state.sessions, session].slice(-PERF_LOG_LIMIT) })),
  clear: () => set({ sessions: [] }),
}), { name: 'cronicas-nexo-telemetria', version: 1 }))
