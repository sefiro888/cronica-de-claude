import { describe, expect, it } from 'vitest'
import { incomingNexusDamage } from './ai'
import { LESSON_BY_ID } from './tutorialLessons'
import type { BoardPiece } from './types'

const rival = (id: string, x: number, y: number): BoardPiece => ({
  instanceId: id, cardId: 'heraldo-de-la-ruina', owner: 'ai', position: { x, y },
  currentHealth: 3, attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [],
})

describe('aviso de peligro del Nexo', () => {
  it('cuenta el golpe de una unidad rival pegada a tu Nexo', () => {
    const base = LESSON_BY_ID['primeros-pasos'].build()
    const match = { ...base, board: [...base.board, rival('amenaza', 5, 7)] }
    expect(incomingNexusDamage(match, 'player')).toBeGreaterThanOrEqual(4)
  })

  it('sin rivales cerca no hay peligro', () => {
    const match = LESSON_BY_ID['primeros-pasos'].build()
    expect(incomingNexusDamage(match, 'player')).toBe(0)
  })
})
