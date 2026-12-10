import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { installFakeAudio } from '../test/fakeAudioContext'
import { __resetAudioForTests, playSynthCue } from './audio'
import { SAMPLE_CUES, __loadSampleForTests, __resetSamplesForTests, sampleFiles } from './audioSamples'

afterEach(() => {
  __resetAudioForTests()
  __resetSamplesForTests()
})

describe('golpes grabados (Kenney, CC0)', () => {
  it('cada archivo que pide el juego existe en public/assets/audio/impacts', () => {
    const missing = sampleFiles().filter((file) => !existsSync(join(process.cwd(), 'public/assets/audio/impacts', file)))
    expect(missing).toEqual([])
    expect(existsSync(join(process.cwd(), 'public/assets/audio/impacts/LICENSE-Kenney-CC0.txt'))).toBe(true)
  })

  it('los golpes tienen grabación y la señal de victoria sigue sintetizada', () => {
    for (const cue of ['attack-slash', 'attack-crush', 'impact', 'destroy'] as const) expect(SAMPLE_CUES[cue]?.length).toBeGreaterThan(0)
    expect(SAMPLE_CUES.victory).toBeUndefined()
  })

  it('sin muestras cargadas el golpe sigue sonando con el sintetizador', () => {
    const spy = installFakeAudio()
    playSynthCue('impact')
    expect(spy.oscillators + spy.bufferSources).toBeGreaterThan(0)
  })

  it('con la muestra cargada, el golpe añade una fuente por capa grabada', () => {
    const spy = installFakeAudio()
    playSynthCue('impact')
    const synthOnly = spy.bufferSources
    for (const layer of SAMPLE_CUES.impact!) __loadSampleForTests(`${layer.name}_000.ogg`, {} as AudioBuffer)
    playSynthCue('impact')
    expect(spy.bufferSources - 2 * synthOnly).toBe(SAMPLE_CUES.impact!.length)
  })
})
