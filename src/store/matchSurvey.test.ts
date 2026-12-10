import { describe, expect, it } from 'vitest'
import { addSurveyEntry, SURVEY_LIMIT, surveyTally, type SurveyEntry } from './matchSurvey'

const entry = (seed: number, answer: SurveyEntry['answer']): SurveyEntry => ({ seed, answer, won: true, at: '2026-12-10T05:00:00Z' })

describe('encuesta tras la partida (mejora 145)', () => {
  it('una respuesta por partida: responder de nuevo sustituye la anterior', () => {
    const entries = addSurveyEntry(addSurveyEntry([], entry(1, 'no')), entry(1, 'si'))
    expect(entries).toEqual([entry(1, 'si')])
  })

  it('cuenta las respuestas y conserva solo las últimas', () => {
    let entries: readonly SurveyEntry[] = []
    for (let seed = 0; seed < SURVEY_LIMIT + 5; seed++) entries = addSurveyEntry(entries, entry(seed, seed % 3 === 0 ? 'si' : 'regular'))
    expect(entries).toHaveLength(SURVEY_LIMIT)
    expect(entries[0]!.seed).toBe(5)
    expect(surveyTally([entry(1, 'si'), entry(2, 'no'), entry(3, 'si')])).toEqual({ si: 2, regular: 0, no: 1 })
  })
})
