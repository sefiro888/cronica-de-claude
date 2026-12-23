import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useDeparted } from './useDeparted'

const keyOf = (cell: { x: number }) => String(cell.x)

describe('lo que acaba de irse del tablero', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  it('acompaña lo que se va mientras dura su despedida y luego lo olvida', () => {
    const { result, rerender } = renderHook(({ items }: { items: { x: number }[] | undefined }) => useDeparted(items, keyOf, 900), { initialProps: { items: [{ x: 1 }, { x: 2 }] as { x: number }[] | undefined } })
    act(() => { vi.advanceTimersByTime(10) })
    expect(result.current).toHaveLength(0)
    rerender({ items: [{ x: 2 }] })
    act(() => { vi.advanceTimersByTime(10) })
    expect(result.current.map(({ item }) => item.x)).toEqual([1])
    act(() => { vi.advanceTimersByTime(1000) })
    expect(result.current).toHaveLength(0)
  })

  it('si el estado se vacía del todo, se despiden todas', () => {
    const { result, rerender } = renderHook(({ items }: { items: { x: number }[] | undefined }) => useDeparted(items, keyOf, 900), { initialProps: { items: [{ x: 1 }, { x: 2 }] as { x: number }[] | undefined } })
    rerender({ items: undefined })
    act(() => { vi.advanceTimersByTime(10) })
    expect(result.current).toHaveLength(2)
  })
})
