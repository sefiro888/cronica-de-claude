import { afterEach, describe, expect, it } from 'vitest'
import type { BoardPiece, Keyword } from '../game/types'
import { KEYWORDS } from '../game/types'
import { KEYWORD_TIPS, loadSeenTips, markTipSeen, nextMechanicTip } from './mechanicTips'

const piece = (id: string, keywords: readonly Keyword[]) => ({ piece: { instanceId: id } as BoardPiece, keywords })

afterEach(() => localStorage.clear())

describe('consejo la primera vez que aparece una mecánica', () => {
  it('cada palabra clave del juego tiene su explicación', () => {
    for (const keyword of KEYWORDS) expect(KEYWORD_TIPS[keyword]?.length).toBeGreaterThan(20)
  })

  it('explica la primera palabra no vista y no repite las ya vistas', () => {
    const entries = [piece('a', ['guard']), piece('b', ['flying', 'pierce'])]
    const keywordsOf = (target: BoardPiece) => entries.find((entry) => entry.piece === target)!.keywords
    const board = entries.map((entry) => entry.piece)
    expect(nextMechanicTip(board, keywordsOf, loadSeenTips())?.keyword).toBe('guard')
    markTipSeen('guard')
    expect(nextMechanicTip(board, keywordsOf, loadSeenTips())?.keyword).toBe('flying')
    markTipSeen('flying')
    markTipSeen('pierce')
    expect(nextMechanicTip(board, keywordsOf, loadSeenTips())).toBeUndefined()
  })
})

describe('consejo de mecánicas de campo (Niebla, Despojos, puertas)', () => {
  it('explica cada mecánica la primera vez que aparece', async () => {
    const { loadSeenFieldTips, markFieldTipSeen, nextFieldTip } = await import('./mechanicTips')
    expect(nextFieldTip({}, loadSeenFieldTips())).toBeUndefined()
    const field = { mist: [{}], spoils: [{}] }
    expect(nextFieldTip(field, loadSeenFieldTips())?.mechanic).toBe('mist')
    markFieldTipSeen('mist')
    expect(nextFieldTip(field, loadSeenFieldTips())?.mechanic).toBe('spoils')
    markFieldTipSeen('spoils')
    expect(nextFieldTip(field, loadSeenFieldTips())).toBeUndefined()
  })
})
