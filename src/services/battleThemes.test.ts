import { existsSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { installFakeAudio } from '../test/fakeAudioContext'
import { __resetAudioForTests, startAmbientMusic, stopAmbientMusic } from './audio'
import { __loadSampleForTests, __resetSamplesForTests } from './audioSamples'
import { recordedTheme } from './battleThemes'

afterEach(() => {
  __resetAudioForTests()
  __resetSamplesForTests()
  vi.unstubAllGlobals()
})
const settled = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('temas grabados de batalla', () => {
  it('Kalevala, Marea y Horda llevan el suyo a cualquier campo; los demás, solo si pelean en casa de uno de ellos', () => {
    expect(recordedTheme('kalevala', 'caldera')).toBe('temas/kalevala.ogg')
    expect(recordedTheme('marea', 'lago-kalevala')).toBe('temas/marea.ogg')
    expect(recordedTheme('order', 'bastion-orcos')).toBe('temas/orcos.ogg')
    expect(recordedTheme('order', 'caldera')).toBeUndefined()
    expect(recordedTheme()).toBeUndefined()
  })

  it('están en su carpeta y pesan lo justo', () => {
    for (const file of ['kalevala', 'marea', 'orcos'].map((name) => join(process.cwd(), `public/assets/audio/temas/${name}.ogg`))) {
      expect(existsSync(file), file).toBe(true)
      expect(statSync(file).size, file).toBeLessThan(1_200_000)
    }
  })

  it('con el tema cargado no suenan debajo el zumbido ni la melodía sintetizados', async () => {
    const spy = installFakeAudio()
    __loadSampleForTests('temas/marea.ogg', { duration: 69 } as AudioBuffer)
    startAmbientMusic('shore', 'marea', 'shore')
    const [oscillators, sources] = [spy.oscillators, spy.bufferSources]
    await settled()
    expect([spy.oscillators - oscillators, spy.bufferSources - sources]).toEqual([0, 1])
  })

  it('si no se puede cargar, vuelve la música sintetizada', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('sin red'))))
    const spy = installFakeAudio()
    startAmbientMusic('shore', 'marea', 'shore')
    const before = spy.oscillators
    await settled()
    expect(spy.oscillators).toBeGreaterThan(before)
  })

  it('si se sale antes de que cargue, ya no arranca', async () => {
    const spy = installFakeAudio()
    __loadSampleForTests('temas/orcos.ogg', { duration: 69 } as AudioBuffer)
    startAmbientMusic('caldera', 'orcos', 'bastion-orcos')
    stopAmbientMusic()
    const sources = spy.bufferSources
    await settled()
    expect(spy.bufferSources).toBe(sources)
  })
})
