import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { usePreferences } from '../store/preferences'
import { HintLayer } from './HintLayer'

const mount = () => render(<><HintLayer /><button title="Cede el turno al rival"><i>⏳</i> Finalizar</button><button title="Silencio" data-testid="mudo" /><p>fuera</p></>)

describe('F70 · ayudas emergentes', () => {
  beforeEach(() => { vi.useFakeTimers(); usePreferences.setState({ hintDelay: 'normal' }) })
  afterEach(() => { cleanup(); vi.useRealTimers() })

  it('espera lo elegido, quita la del navegador mientras tanto y la devuelve al salir', () => {
    mount()
    const button = screen.getByRole('button', { name: /Finalizar/ })
    fireEvent.pointerOver(button.querySelector('i')!)
    expect(button).not.toHaveAttribute('title')
    act(() => { vi.advanceTimersByTime(300) })
    expect(screen.queryByRole('tooltip')).toBeNull()
    act(() => { vi.advanceTimersByTime(200) })
    expect(screen.getByRole('tooltip')).toHaveTextContent('Cede el turno al rival')
    fireEvent.pointerOver(screen.getByText('fuera'))
    expect(screen.queryByRole('tooltip')).toBeNull()
    expect(button).toHaveAttribute('title', 'Cede el turno al rival')
  })

  it('un botón que solo tenía título no se queda sin nombre', () => {
    mount()
    const mute = screen.getByTestId('mudo')
    fireEvent.pointerOver(mute)
    expect(mute).toHaveAccessibleName('Silencio')
    fireEvent.pointerOver(screen.getByText('fuera'))
    expect(mute).not.toHaveAttribute('aria-label')
  })

  it('con «Nunca» no sale ninguna', () => {
    usePreferences.setState({ hintDelay: 'never' })
    mount()
    fireEvent.pointerOver(screen.getByRole('button', { name: /Finalizar/ }))
    act(() => { vi.advanceTimersByTime(20_000) })
    expect(screen.queryByRole('tooltip')).toBeNull()
  })
})
