import { afterEach, describe, expect, it } from 'vitest'
import { DEFAULT_KEY_BINDINGS, usePreferences } from './preferences'

afterEach(() => usePreferences.getState().resetKeyBindings())

describe('atajos configurables (mejora 77)', () => {
  it('por defecto la vista de jugadas va en J, sin chocar con la vista cenital (V)', () => {
    expect(DEFAULT_KEY_BINDINGS.overview).toBe('j')
    expect(Object.values(DEFAULT_KEY_BINDINGS)).not.toContain('v')
  })

  it('acepta una letra libre y rechaza las reservadas o ya usadas', () => {
    const { setKeyBinding } = usePreferences.getState()
    expect(setKeyBinding('endTurn', 'T')).toBe(true)
    expect(usePreferences.getState().keyBindings.endTurn).toBe('t')
    expect(setKeyBinding('tuckHand', 'v')).toBe(false)
    expect(setKeyBinding('tuckHand', '3')).toBe(false)
    expect(setKeyBinding('tuckHand', 't')).toBe(false)
    expect(setKeyBinding('tuckHand', 'Enter')).toBe(false)
    expect(usePreferences.getState().keyBindings.tuckHand).toBe('h')
  })
})
