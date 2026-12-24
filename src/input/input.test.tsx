import { fireEvent } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PadReader, type PadState } from './padReader'
import { familyOf } from './padStore'
import { nextInDirection, nudgeValue } from './spatialFocus'

const pad = (pressed: readonly number[] = [], axes: readonly number[] = [0, 0, 0, 0]): PadState => ({
  axes, buttons: Array.from({ length: 16 }, (_, index) => ({ pressed: pressed.includes(index), value: pressed.includes(index) ? 1 : 0 })),
})

describe('G49 · leer el mando', () => {
  it('un botón cuenta una vez por pulsación', () => {
    const reader = new PadReader()
    expect(reader.read(pad([0]), 0)).toEqual([{ kind: 'press', button: 'a' }])
    expect(reader.read(pad([0]), 2000)).toEqual([])
    reader.read(pad(), 2016)
    expect(reader.read(pad([0]), 2032)).toHaveLength(1)
  })

  it('la cruceta se repite al dejarla apretada, tras una pausa', () => {
    const reader = new PadReader()
    const moves = Array.from({ length: 60 }, (_, frame) => reader.read(pad([15]), frame * 16.7).length)
    expect(moves[0]).toBe(1)
    expect(moves.slice(1, 22).every((count) => count === 0)).toBe(true)
    expect(moves.reduce((sum, count) => sum + count, 0)).toBeGreaterThanOrEqual(5)
    expect(moves.reduce((sum, count) => sum + count, 0)).toBeLessThanOrEqual(7)
  })

  it('un joystick gastado no se mueve solo', () => {
    const reader = new PadReader()
    expect(reader.read(pad([], [0.3, -0.2, 0, 0]), 0)).toEqual([])
    expect(reader.read(pad([], [0.2, 0.9, 0, 0]), 16)).toEqual([{ kind: 'move', direction: 'down' }])
    expect(reader.read(pad([], [0, 0, -0.8, 0]), 32)).toEqual([{ kind: 'roam', direction: 'left' }])
  })

  it('al volver a la ventana no se dispara lo que ya estaba apretado', () => {
    const reader = new PadReader()
    reader.settle(pad([9]), 0)
    expect(reader.read(pad([9]), 16)).toEqual([])
  })

  it('reconoce los que llevan figuras', () => {
    expect(familyOf('DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)')).toBe('figuras')
    expect(familyOf('Xbox 360 Controller (XInput STANDARD GAMEPAD)')).toBe('letras')
  })
})

describe('G49 · moverse entre botones', () => {
  const box = (left: number, top: number, width = 100, height = 40) => ({ left, top, right: left + width, bottom: top + height })

  it('va a lo de enfrente antes que a lo de al lado', () => {
    const grid = [box(0, 0), box(120, 0), box(240, 0), box(0, 60), box(120, 60)]
    expect(nextInDirection(grid[0]!, grid, 'right')).toBe(1)
    expect(nextInDirection(grid[1]!, grid, 'down')).toBe(4)
    expect(nextInDirection(grid[4]!, grid, 'up')).toBe(1)
    expect(nextInDirection(grid[0]!, grid, 'left')).toBeUndefined()
  })

  afterEach(() => { document.body.innerHTML = '' })

  it('en un deslizador o un desplegable, izquierda y derecha cambian el valor', () => {
    document.body.innerHTML = '<input type="range" min="0" max="1" step="0.1" value="0.5"><select><option>a</option><option>b</option></select>'
    const [range, select] = [document.querySelector('input')!, document.querySelector('select')!]
    const input = vi.fn()
    const change = vi.fn()
    range.addEventListener('input', input)
    select.addEventListener('change', change)
    expect(nudgeValue(range, 'right')).toBe(true)
    expect(Number(range.value)).toBeCloseTo(0.6)
    expect(nudgeValue(select, 'right')).toBe(true)
    expect(select.value).toBe('b')
    nudgeValue(select, 'right')
    expect(input).toHaveBeenCalledTimes(1)
    expect(change).toHaveBeenCalledTimes(1)
    expect(nudgeValue(range, 'down')).toBe(false)
    fireEvent.blur(range)
  })
})
