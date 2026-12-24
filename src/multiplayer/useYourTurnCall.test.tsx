import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { STARTER_DECKS, createMatch } from '../game'
import { playSynthCue } from '../services/audio'
import { BLINK_MS, useYourTurnCall, waitsFor } from './useYourTurnCall'

vi.mock('../services/audio', () => ({ playSynthCue: vi.fn() }))

describe('a quién espera la partida', () => {
  const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7)
  const kept = { ...base, players: { player: { ...base.players.player, mulliganTaken: true }, ai: { ...base.players.ai, mulliganTaken: true } } }
  it('al que aún no ha elegido mano, y después al del turno', () => {
    expect(waitsFor(undefined, 'ai')).toBe(false)
    expect(waitsFor(base, 'ai')).toBe(true)
    expect(waitsFor(kept, 'player')).toBe(true)
    expect(waitsFor(kept, 'ai')).toBe(false)
  })
  it('una elección pendiente manda sobre el turno, y al terminar no espera a nadie', () => {
    const choosing = { ...kept, pendingSpark: { owner: 'ai' as const, cardInstanceId: 'x', offering: false, faces: [] } }
    expect([waitsFor(choosing, 'player'), waitsFor(choosing, 'ai')]).toEqual([false, true])
    expect(waitsFor({ ...kept, winner: 'ai' }, 'player')).toBe(false)
  })
})

describe('«Te toca»', () => {
  let focused = false
  beforeEach(() => {
    vi.useFakeTimers()
    focused = false
    vi.spyOn(document, 'hasFocus').mockImplementation(() => focused)
    vi.mocked(playSynthCue).mockClear()
    document.title = 'Crónicas del Nexo'
  })
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks() })
  const open = (online = true, waiting = false) => renderHook((props: { waiting: boolean }) => useYourTurnCall(online, props.waiting), { initialProps: { waiting } })

  it('fuera de la ventana, llama una vez y el título parpadea hasta volver', () => {
    const { rerender } = open()
    rerender({ waiting: true })
    expect(playSynthCue).toHaveBeenCalledTimes(1)
    expect(document.title).toContain('¡Te toca!')
    act(() => { vi.advanceTimersByTime(BLINK_MS) })
    expect(document.title).toBe('Crónicas del Nexo')
    act(() => { vi.advanceTimersByTime(BLINK_MS) })
    expect(document.title).toContain('¡Te toca!')
    focused = true
    act(() => { window.dispatchEvent(new Event('focus')) })
    expect(document.title).toBe('Crónicas del Nexo')
    act(() => { vi.advanceTimersByTime(BLINK_MS * 3) })
    expect(document.title).toBe('Crónicas del Nexo')
  })
  it('con el juego delante, o contra la IA, no molesta', () => {
    focused = true
    open().rerender({ waiting: true })
    focused = false
    open(false).rerender({ waiting: true })
    expect(playSynthCue).not.toHaveBeenCalled()
    expect(document.title).toBe('Crónicas del Nexo')
  })
  it('si el turno pasa o se cierra la batalla, el título queda como estaba', () => {
    const { rerender, unmount } = open()
    rerender({ waiting: true })
    rerender({ waiting: false })
    expect(document.title).toBe('Crónicas del Nexo')
    rerender({ waiting: true })
    unmount()
    expect(document.title).toBe('Crónicas del Nexo')
  })
})
