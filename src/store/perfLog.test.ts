import { describe, expect, it } from 'vitest'
import { PERF_MIN_SECONDS, perfSummaryLine, summarizePerf, type PerfSession } from './perfLog'

describe('telemetría local (mejora 147)', () => {
  it('resume media y percentil 10, y descarta visitas cortas', () => {
    expect(summarizePerf(Array(PERF_MIN_SECONDS - 1).fill(60), 0)).toBeUndefined()
    const fps = [60, 60, 60, 60, 60, 60, 60, 60, 30, 10]
    expect(summarizePerf(fps, 2)).toEqual({ seconds: 10, averageFps: 52, lowFps: 30, pauses: 2 })
  })

  it('escribe una línea legible para Ajustes', () => {
    const session = (averageFps: number, lowFps: number): PerfSession => ({ at: '', scenario: 'caldera', quality: 'high', seconds: 20, averageFps, lowFps, pauses: 0 })
    expect(perfSummaryLine([])).toBe('Aún no hay medidas guardadas.')
    expect(perfSummaryLine([session(60, 50), session(40, 22)])).toBe('2 batallas medidas · media 50 FPS · peor tramo 22 FPS.')
  })
})
