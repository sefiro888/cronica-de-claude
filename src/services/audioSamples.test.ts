import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { installFakeAudio } from '../test/fakeAudioContext'
import { __resetAudioForTests, playSynthCue, voicesForCue } from './audio'
import { SAMPLE_CUES, __loadSampleForTests, __resetSamplesForTests, sampleFiles } from './audioSamples'

afterEach(() => {
  __resetAudioForTests()
  __resetSamplesForTests()
})

describe('golpes grabados (Kenney, CC0)', () => {
  it('cada archivo que pide el juego existe en public/assets/audio, con la licencia de su paquete', () => {
    const missing = sampleFiles().filter((file) => !existsSync(join(process.cwd(), 'public/assets/audio', file)))
    expect(missing).toEqual([])
    for (const folder of new Set(sampleFiles().map((file) => file.split('/')[0]))) {
      expect(existsSync(join(process.cwd(), 'public/assets/audio', folder!, folder === 'criaturas' ? 'PROCEDENCIA.txt' : 'LICENSE-Kenney-CC0.txt')), folder).toBe(true)
    }
  })

  it('golpes, cartas, interfaz y fanfarrias tienen grabación', () => {
    for (const cue of ['attack-slash', 'attack-crush', 'impact', 'destroy', 'draw', 'resource', 'ui', 'turn', 'victory', 'defeat'] as const) {
      expect(SAMPLE_CUES[cue]?.length, cue).toBeGreaterThan(0)
    }
    // Las señales sin grabación adecuada siguen sintetizadas.
    expect(SAMPLE_CUES.summon).toBeUndefined()
  })

  it('F46: una criatura sin su voz cargada calla; con ella, suena sin sintetizador debajo', () => {
    const spy = installFakeAudio()
    for (const kind of ['beast', 'giant', 'flyer', 'spirit', 'plant', 'goblin', 'soldier', 'machine'] as const) {
      expect(voicesForCue(`cry-${kind}`), kind).toEqual([])
      expect(SAMPLE_CUES[`cry-${kind}`]?.length, kind).toBeGreaterThan(0)
    }
    playSynthCue('cry-beast')
    const silent = spy.bufferSources
    __loadSampleForTests(SAMPLE_CUES['cry-beast']![0]!.files[1]!, {} as AudioBuffer)
    playSynthCue('cry-beast')
    expect(spy.bufferSources).toBe(silent + 1)
  })

  it('con la fanfarria grabada no suena la sintetizada debajo', () => {
    const spy = installFakeAudio()
    playSynthCue('victory')
    expect(spy.oscillators).toBeGreaterThan(0)
    const before = spy.oscillators
    __loadSampleForTests(SAMPLE_CUES.victory![0]!.files[0]!, {} as AudioBuffer)
    playSynthCue('victory')
    expect(spy.oscillators).toBe(before)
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
    for (const layer of SAMPLE_CUES.impact!) __loadSampleForTests(layer.files[0]!, {} as AudioBuffer)
    playSynthCue('impact')
    expect(spy.bufferSources - 2 * synthOnly).toBe(SAMPLE_CUES.impact!.length)
  })
})
