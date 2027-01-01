import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LAST_CARD_HOLD_MS, useEmptyHand } from './useEmptyHand'

describe('plegar la mano al quedarse sin cartas', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })
  const hand = (cards: number) => renderHook((props: { cards: number }) => useEmptyHand(props.cards), { initialProps: { cards } })
  const pass = (ms: number) => act(() => { vi.advanceTimersByTime(ms) })

  it('espera a que termine el estallido de la última carta', () => {
    const { result, rerender } = hand(1)
    pass(50)
    rerender({ cards: 0 })
    expect(result.current).toBe(false)
    pass(LAST_CARD_HOLD_MS - 10)
    expect(result.current).toBe(false)
    pass(20)
    expect(result.current).toBe(true)
  })

  it('no se pliega si llega otra carta mientras tanto, y vuelve a esperar la siguiente vez', () => {
    const { result, rerender } = hand(1)
    rerender({ cards: 0 })
    pass(600)
    rerender({ cards: 5 })
    pass(LAST_CARD_HOLD_MS)
    expect(result.current).toBe(false)
    rerender({ cards: 0 })
    pass(LAST_CARD_HOLD_MS - 10)
    expect(result.current).toBe(false)
  })

  it('al abrir una partida con la mano vacía ya está plegada, y se abre en cuanto entra una carta', () => {
    const { result, rerender } = hand(0)
    expect(result.current).toBe(true)
    rerender({ cards: 1 })
    expect(result.current).toBe(false)
  })
})
