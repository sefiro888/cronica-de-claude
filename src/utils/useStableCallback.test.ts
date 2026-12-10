import { renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useStableCallback } from './useStableCallback'

describe('useStableCallback', () => {
  it('conserva la misma función entre renders', () => {
    const { result, rerender } = renderHook(({ value }) => useStableCallback(() => value), { initialProps: { value: 1 } })
    const first = result.current
    rerender({ value: 2 })
    expect(result.current).toBe(first)
  })

  it('llama siempre a la versión más reciente', () => {
    const { result, rerender } = renderHook(({ value }) => useStableCallback((extra: number) => value + extra), { initialProps: { value: 1 } })
    expect(result.current(10)).toBe(11)
    rerender({ value: 5 })
    expect(result.current(10)).toBe(15)
  })
})
