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

describe('cuarta lección del comandante', () => {
  it('se completan todas las metas con las reglas reales', () => {
    const lesson = LESSON_BY_ID['comandante-y-estandarte']
    const start = lesson.build()
    expect(start.commanderTrial).toBe(true)
    let now = act(start, { type: 'deploy-commander', playerId: 'player', position: { x: 3, y: 7 } })
    expect(lessonProgress(lesson, start, now)).toEqual([true, false, false, false, false])
    expect(getValidAttacks(now, 'leccion-escolta').canAttackNexus).toBe(false)
    now = act(now, { type: 'end-turn', playerId: 'player' })
    now = act(now, { type: 'end-turn', playerId: 'ai' })
    now = act(now, { type: 'move', playerId: 'player', pieceId: 'commander-player', to: { x: 3, y: 6 } })
    now = act(now, { type: 'attack-piece', playerId: 'player', attackerId: 'leccion-escolta', defenderId: 'commander-ai' })
    expect(lessonProgress(lesson, start, now)).toEqual([true, true, true, true, true])
    expect(now.players.ai.nexusHealth).toBe(0)
    expect(now.board.find(piece => piece.instanceId === 'commander-ai')?.currentHealth).toBe(0)
  })
})

describe('guías por facción (mejora 76)', async () => {
  const { FACTION_LESSONS, isLessonMatch } = await import('./tutorialLessons')
  const { applyAction, getValidAttacks } = await import('./engine')
  const { chooseBaselineAiAction, chooseNextAiAction } = await import('./ai')
  const { FACTION_IDS } = await import('./types')

  it('hay una guía para cada una de las 26 facciones', () => {
    expect(FACTION_LESSONS.map((lesson) => lesson.faction)).toEqual([...FACTION_IDS])
  })

  for (const lesson of FACTION_LESSONS) {
    it(`${lesson.title}: fuente, poder y golpe al Nexo son posibles desde el principio y se puede ganar`, () => {
      const start = lesson.build()
      expect(isLessonMatch(start)).toBe(true)
      const mana = start.players.player.hand.find((card) => card.cardId.length && start.players.player.hand.indexOf(card) === 0)!
      expect(applyAction(start, { type: 'play-resource', playerId: 'player', cardInstanceId: mana.instanceId }).ok).toBe(true)
      expect(getValidAttacks(start, 'leccion-avanzada').canAttackNexus).toBe(true)
      const targets = [undefined, ...start.board.map((piece) => ({ kind: 'piece' as const, pieceId: piece.instanceId }))]
      expect(targets.some((target) => applyAction(start, { type: 'commander-power', playerId: 'player', ...(target ? { target } : {}) }).ok)).toBe(true)
      let state = start
      let skipped = new Set<string>()
      for (let step = 0; step < 1500 && !state.winner && state.turn < 60; step += 1) {
        const active = state.activePlayer
        const action = active === 'player'
          ? chooseNextAiAction(state, skipped, 'hard', 'player', { maxSimulations: 30 })
          : chooseBaselineAiAction(state, skipped, 'normal', 'ai')
        const result = applyAction(state, action)
        if (!result.ok) {
          if (action.type === 'play-card' || action.type === 'play-resource') { skipped.add(action.cardInstanceId); continue }
          state = { ...applyAction(state, { type: 'end-turn', playerId: active }).state, animations: [] }
          continue
        }
        if (result.state.activePlayer !== active) skipped = new Set()
        state = { ...result.state, animations: [] }
      }
      expect(state.winner).toBe('player')
    }, 30_000)
  }
})
