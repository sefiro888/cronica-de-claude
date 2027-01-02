import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { __resetAudioForTests, currentMusicTheme, startAmbientMusic } from './audio'
import { useAudioMix, useSoundtrack } from './useAudioMix'
import { installFakeAudio } from '../test/fakeAudioContext'
import { usePreferences } from '../store/preferences'

// jsdom no sabe reproducir: se hace como si el archivo de silencio ya hubiera sonado.
beforeEach(() => { vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined) })
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  __resetAudioForTests()
  usePreferences.getState().reset()
})

describe('capa ambiental', () => {
  it('suena mientras está habilitada y calla al deshabilitarse', async () => {
    installFakeAudio()
    const view = renderHook(({ on }: { on: boolean }) => useSoundtrack('menu', on), {
      initialProps: { on: true },
    })
    await vi.waitFor(() => expect(currentMusicTheme()).toBe('menu'))
    view.rerender({ on: false })
    expect(currentMusicTheme()).toBeNull()
  })

  it('al apagarse no corta la música que ya puso otra pantalla', () => {
    installFakeAudio()
    const view = renderHook(({ on }: { on: boolean }) => useSoundtrack('menu', on), {
      initialProps: { on: true },
    })
    // La batalla arranca su tema de escenario: es el que manda ahora.
    startAmbientMusic('caldera')
    view.rerender({ on: false })
    expect(currentMusicTheme()).toBe('caldera')
  })

  it('con la música a cero no arranca nada', () => {
    installFakeAudio()
    usePreferences.getState().setVolume('musicVolume', 0)
    renderHook(() => useSoundtrack('menu', true))
    expect(currentMusicTheme()).toBeNull()
  })

  it('silenciar todo también calla el fondo', async () => {
    installFakeAudio()
    const view = renderHook(() => useSoundtrack('sanctuary', true))
    await vi.waitFor(() => expect(currentMusicTheme()).toBe('sanctuary'))
    usePreferences.getState().setMuted(true)
    view.rerender()
    expect(currentMusicTheme()).toBeNull()
  })

  it('si se apaga antes de que el motor esté montado, ya no arranca', async () => {
    installFakeAudio()
    const view = renderHook(({ on }: { on: boolean }) => useSoundtrack('menu', on), { initialProps: { on: true } })
    view.rerender({ on: false })
    await new Promise((resolve) => { setTimeout(resolve, 30) })
    expect(currentMusicTheme()).toBeNull()
  })
})

describe('encender el sonido', () => {
  it('en silencio no monta nada, ni con el primer clic', async () => {
    const spy = installFakeAudio()
    usePreferences.getState().setMuted(true)
    renderHook(() => useAudioMix())
    window.dispatchEvent(new Event('pointerdown'))
    await new Promise((resolve) => { setTimeout(resolve, 30) })
    expect(spy.contexts).toBe(0)
  })

  it('con sonido se monta una sola vez, y después de que el navegador encienda los altavoces', async () => {
    const spy = installFakeAudio()
    let lit: () => void = () => undefined
    vi.mocked(HTMLMediaElement.prototype.play).mockReturnValue(new Promise<void>((resolve) => { lit = resolve }))
    renderHook(() => { useAudioMix(); useSoundtrack('menu', true) })
    window.dispatchEvent(new Event('pointerdown'))
    await new Promise((resolve) => { setTimeout(resolve, 30) })
    expect(spy.contexts).toBe(0)
    lit()
    await vi.waitFor(() => expect(currentMusicTheme()).toBe('menu'))
    expect(spy.contexts).toBe(1)
  })

  it('al quitar el silencio se monta', async () => {
    const spy = installFakeAudio()
    usePreferences.getState().setMuted(true)
    const view = renderHook(() => useAudioMix())
    usePreferences.getState().setMuted(false)
    view.rerender()
    await vi.waitFor(() => expect(spy.contexts).toBe(1))
  })
})
