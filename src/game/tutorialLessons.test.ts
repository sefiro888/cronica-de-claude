import { describe, expect, it } from 'vitest'
import { applyAction, getValidAttacks } from './engine'
import { LESSONS, LESSON_BY_ID, lessonProgress } from './tutorialLessons'
import type { GameAction, MatchState } from './types'

const act = (state: MatchState, action: GameAction): MatchState => {
  const result = applyAction(state, action)
  expect(result.ok, JSON.stringify(result.error)).toBe(true)
  return result.state
}

describe('tutorial jugable', () => {
  it('cada lección arranca en el turno del jugador con metas sin cumplir', () => {
    for (const lesson of LESSONS) {
      const start = lesson.build()
      expect(start.activePlayer).toBe('player')
      expect(start.phase).toBe('main')
      expect(lessonProgress(lesson, start, start).every((done) => !done)).toBe(true)
    }
  })

  it('primeros pasos: fuente, despliegue y golpe al Nexo se reconocen', () => {
    const lesson = LESSON_BY_ID['primeros-pasos']
    const start = lesson.build()
    let now = act(start, { type: 'play-resource', playerId: 'player', cardInstanceId: 'leccion-mano-0' })
    now = act(now, { type: 'play-card', playerId: 'player', cardInstanceId: 'leccion-mano-1', position: { x: 1, y: 7 } })
    expect(getValidAttacks(now, 'leccion-lancera').canAttackNexus).toBe(true)
    now = act(now, { type: 'attack-nexus', playerId: 'player', attackerId: 'leccion-lancera' })
    expect(lessonProgress(lesson, start, now)).toEqual([true, true, true, false])
  })

  it('el choque: las dos bajas posibles están a tiro', () => {
    const lesson = LESSON_BY_ID['el-choque']
    const start = lesson.build()
    let now = act(start, { type: 'attack-piece', playerId: 'player', attackerId: 'leccion-heraldo', defenderId: 'leccion-rival-1' })
    now = act(now, { type: 'attack-piece', playerId: 'player', attackerId: 'leccion-ariete', defenderId: 'leccion-rival-2' })
    expect(lessonProgress(lesson, start, now).slice(0, 2)).toEqual([true, true])
  })

  it('magia y mando: el poder de Kaela barre a los defensores', () => {
    const lesson = LESSON_BY_ID['magia-y-mando']
    const start = lesson.build()
    const now = act(start, { type: 'commander-power', playerId: 'player' } as GameAction)
    expect(now.board.filter((unit) => unit.owner === 'ai')).toHaveLength(0)
    expect(lessonProgress(lesson, start, now)[1]).toBe(true)
  })
})
