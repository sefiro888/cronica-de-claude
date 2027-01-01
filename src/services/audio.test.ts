import { afterEach, describe, expect, it, vi } from 'vitest'
import { installFakeAudio } from '../test/fakeAudioContext'
import {
  AMBIENCE,
  __resetAudioForTests,
  cueDuration,
  currentMusicTheme,
  playSynthCue,
  setAudioMix,
  startAmbientMusic,
  stopAmbientMusic,
  voicesForCue,
  type SoundCue,
} from './audio'

const CUES: readonly SoundCue[] = [
  'draw', 'resource', 'summon', 'spell', 'move', 'attack', 'impact',
  'destroy', 'freeze', 'shield', 'reveal', 'spotlight', 'land', 'trait', 'turn', 'victory', 'defeat', 'ui', 'ui-select', 'ui-hover',
  'attack-slash', 'attack-claw', 'attack-bite', 'attack-gore', 'attack-peck', 'attack-sting', 'attack-crush', 'attack-spectral', 'attack-arrow', 'attack-shot', 'attack-breath',
  'attack-lightning', 'attack-fire', 'attack-frost', 'attack-water', 'attack-poison', 'attack-light', 'attack-shadow', 'attack-arcane', 'attack-sand', 'attack-wind', 'attack-nature', 'attack-song', 'attack-spore', 'attack-smoke', 'attack-spear', 'attack-net', 'attack-bomb', 'attack-rock',
  'trait-pierce', 'trait-lifelink', 'trait-stun', 'trait-shield', 'shuffle', 'gate', 'rank-up', 'tower-floor', 'your-call',
]

afterEach(() => {
  __resetAudioForTests()
  vi.useRealTimers()
})

describe('timbre de las señales', () => {
  it('cada señal tiene al menos una voz y ninguna dura más de un segundo y medio', () => {
    for (const cue of CUES) {
      const voices = voicesForCue(cue)
      expect(voices.length, cue).toBeGreaterThan(0)
      expect(cueDuration(cue), cue).toBeGreaterThan(0)
      expect(cueDuration(cue), cue).toBeLessThanOrEqual(1.5)
    }
  })

  it('los conjuros que barren la mesa suenan lo que dura su escena', () => {
    for (const cue of ['spectacle-tide', 'spectacle-river', 'spectacle-winter'] as const) {
      expect(voicesForCue(cue).length, cue).toBeGreaterThanOrEqual(6)
      expect(cueDuration(cue), cue).toBeGreaterThan(1.5)
      expect(cueDuration(cue), cue).toBeLessThan(2.55)
    }
  })

  it('las señales de acción apilan varias capas, no un pitido suelto', () => {
    for (const cue of ['summon', 'attack', 'impact', 'destroy', 'victory'] as const) {
      expect(voicesForCue(cue).length, cue).toBeGreaterThanOrEqual(2)
    }
  })

  it('mantiene todas las frecuencias dentro del rango audible', () => {
    for (const cue of CUES) {
      for (const voice of voicesForCue(cue)) {
        expect(voice.freq, cue).toBeGreaterThan(20)
        expect(voice.freq, cue).toBeLessThan(20000)
        if (voice.toFreq !== undefined) {
          expect(voice.toFreq, cue).toBeGreaterThan(20)
          expect(voice.toFreq, cue).toBeLessThan(20000)
        }
        expect(voice.gain, cue).toBeGreaterThan(0)
        expect(voice.gain, cue).toBeLessThanOrEqual(1)
      }
    }
  })

  it('victoria y derrota son sintonías: melodía y acorde final, no un pitido (audio)', () => {
    for (const cue of ['victory', 'defeat'] as const) {
      const voices = voicesForCue(cue)
      expect(voices.length, cue).toBeGreaterThanOrEqual(6)
      expect(cueDuration(cue), cue).toBeGreaterThan(1.2)
      // El acorde final: tres o más voces que empiezan a la vez al final.
      const last = Math.max(...voices.map((voice) => voice.at))
      expect(voices.filter((voice) => voice.at === last).length, cue).toBeGreaterThanOrEqual(3)
    }
  })

  it('la victoria suena mayor y la derrota grave: no son la misma señal', () => {
    const victory = voicesForCue('victory')
    const defeat = voicesForCue('defeat')
    const highest = Math.max(...victory.map((voice) => voice.freq))
    const lowest = Math.min(...defeat.map((voice) => voice.freq))
    expect(highest).toBeGreaterThan(lowest)
  })
})

describe('motor', () => {
  it('reutiliza un único AudioContext para toda la sesión', () => {
    const spy = installFakeAudio()
    playSynthCue('attack')
    playSynthCue('impact')
    playSynthCue('destroy')
    expect(spy.contexts).toBe(1)
  })

  it('crea un nodo sonoro por cada voz de la señal', () => {
    const spy = installFakeAudio()
    playSynthCue('impact')
    const voices = voicesForCue('impact')
    const noise = voices.filter((voice) => voice.wave === 'noise').length
    expect(spy.oscillators).toBe(voices.length - noise)
    expect(spy.bufferSources).toBe(noise)
  })

  it('silenciado no reproduce nada', () => {
    const spy = installFakeAudio()
    setAudioMix({ muted: true })
    playSynthCue('victory')
    expect(spy.oscillators).toBe(0)
  })

  it('no revienta si el navegador no trae WebAudio', () => {
    ;(window as unknown as { AudioContext: unknown }).AudioContext = undefined
    expect(() => playSynthCue('ui')).not.toThrow()
    expect(() => startAmbientMusic('caldera')).not.toThrow()
  })
})

describe('ambiente del escenario', () => {
  it('el menú suena con acordes de fondo y un tema que no calla medio minuto', () => {
    const menu = AMBIENCE.menu
    expect(menu.pad?.chords.length).toBeGreaterThanOrEqual(4)
    expect(menu.motif.rest[1]).toBeLessThanOrEqual(12)
    // Solo el menú lleva acordes: en la batalla se descartaron por sonar a órgano.
    for (const [theme, profile] of Object.entries(AMBIENCE)) if (theme !== 'menu') expect(profile.pad, theme).toBeUndefined()
  })

  it('los acordes del menú se encadenan y paran al salir', () => {
    vi.useFakeTimers()
    const spy = installFakeAudio()
    startAmbientMusic('menu')
    const first = spy.oscillators
    vi.advanceTimersByTime((AMBIENCE.menu.pad!.seconds + 0.5) * 1000)
    expect(spy.oscillators).toBeGreaterThan(first)
    stopAmbientMusic()
    vi.advanceTimersByTime(1000)
    const stopped = spy.oscillators
    vi.advanceTimersByTime(60_000)
    expect(spy.oscillators).toBe(stopped)
  })

  it('elegir una opción del menú suena más rico que el clic de siempre', () => {
    expect(voicesForCue('ui-select').length).toBeGreaterThan(voicesForCue('ui').length)
    expect(cueDuration('ui-hover')).toBeLessThan(0.1)
  })

  it('monta las tres capas y suelta sucesos sueltos con el tiempo', () => {
    vi.useFakeTimers()
    const spy = installFakeAudio()
    startAmbientMusic('caldera')
    expect(currentMusicTheme()).toBe('caldera')
    // Lecho de ruido en bucle + tono grave de varias voces + su modulador.
    expect(spy.bufferSources).toBeGreaterThanOrEqual(1)
    const droneVoices = spy.oscillators
    expect(droneVoices).toBeGreaterThanOrEqual(3)
    // La caldera chisporrotea cada pocos segundos: en medio minuto hay más nodos.
    vi.advanceTimersByTime(30_000)
    expect(spy.bufferSources + spy.oscillators).toBeGreaterThan(droneVoices + 1)
  })

  it('parar deja de programar sucesos nuevos', () => {
    vi.useFakeTimers()
    const spy = installFakeAudio()
    startAmbientMusic('sanctuary')
    vi.advanceTimersByTime(30_000)
    stopAmbientMusic()
    expect(currentMusicTheme()).toBeNull()
    vi.advanceTimersByTime(1000)
    const after = spy.oscillators
    vi.advanceTimersByTime(60_000)
    expect(spy.oscillators).toBe(after)
  })

  it('pedir el ambiente que ya suena no lo reinicia', () => {
    vi.useFakeTimers()
    const spy = installFakeAudio()
    startAmbientMusic('sanctuary')
    const afterFirst = spy.oscillators
    startAmbientMusic('sanctuary')
    expect(spy.oscillators).toBe(afterFirst)
  })

  it('cambiar de escenario cambia el ambiente', () => {
    vi.useFakeTimers()
    installFakeAudio()
    startAmbientMusic('sanctuary')
    startAmbientMusic('aether-citadel')
    expect(currentMusicTheme()).toBe('aether-citadel')
  })

  it('cada sitio tiene un perfil distinto: aire, tono y sucesos propios', () => {
    const cave = AMBIENCE.caldera
    const sky = AMBIENCE['aether-citadel']
    const ruins = AMBIENCE.sanctuary
    // La caldera retumba (corte grave), la ciudadela silba (corte alto).
    expect(cave.air.cutoff).toBeLessThan(sky.air.cutoff)
    // Y sus sucesos son de otra naturaleza y otro ritmo.
    expect(new Set([cave.detail.kind, sky.detail.kind, ruins.detail.kind]).size).toBe(3)
    expect(cave.detail.everyMax).toBeLessThan(ruins.detail.everyMax)
    for (const profile of Object.values(AMBIENCE)) {
      expect(profile.air.breath).toBeLessThan(0.2)
      expect(profile.drone.gain).toBeLessThan(0.15)
      expect(profile.detail.everyMin).toBeLessThan(profile.detail.everyMax)
    }
  })
})

describe('capa melódica', () => {
  it('cada sitio tiene su modo: no son la misma escala transportada', () => {
    const modos = Object.values(AMBIENCE).map((profile) => profile.motif.scale.join(','))
    // Siete perfiles, y al menos seis escalas distintas entre ellos.
    expect(new Set(modos).size).toBeGreaterThanOrEqual(6)
  })

  it('las frases dejan silencio de sobra entre ellas', () => {
    for (const [theme, profile] of Object.entries(AMBIENCE)) {
      const { motif } = profile
      expect(motif.phrase[0], theme).toBeGreaterThan(0)
      expect(motif.phrase[0], theme).toBeLessThanOrEqual(motif.phrase[1])
      expect(motif.rest[0], theme).toBeLessThan(motif.rest[1])
      // El silencio más corto tiene que superar a la frase más larga: si no,
      // las frases se encadenarían y esto dejaría de ser música de fondo.
      expect(motif.rest[0], theme).toBeGreaterThan(motif.phrase[1] * motif.step)
      expect(motif.gain, theme).toBeLessThan(0.1)
    }
  })

  it('el eco nunca se realimenta hasta crecer solo', () => {
    for (const [theme, profile] of Object.entries(AMBIENCE)) {
      // Con realimentación >= 1 el eco se suma a sí mismo y satura la mezcla.
      expect(profile.echo.feedback, theme).toBeLessThan(0.5)
      expect(profile.echo.mix, theme).toBeLessThanOrEqual(0.4)
      expect(profile.echo.time, theme).toBeGreaterThan(0)
      expect(profile.echo.time, theme).toBeLessThanOrEqual(2)
    }
  })

  it('la melodía llega sola al cabo de un rato, no al abrir la partida', () => {
    vi.useFakeTimers()
    const spy = installFakeAudio()
    startAmbientMusic('grove')
    const alArrancar = spy.oscillators
    // El primer silencio del claro es de 6 a 12 s: al segundo no hay nada aún.
    vi.advanceTimersByTime(1000)
    expect(spy.oscillators).toBe(alArrancar)
    vi.advanceTimersByTime(60_000)
    expect(spy.oscillators).toBeGreaterThan(alArrancar)
  })
})

describe('tema musical por facción (mejora 108)', () => {
  it('cada facción tiene un motivo propio y conserva el ambiente del sitio', async () => {
    const { AMBIENCE, FACTION_MOTIF, ambienceFor } = await import('./audio')
    const { FACTION_IDS } = await import('../game/types')
    const keys = FACTION_IDS.map((faction) => {
      const motif = FACTION_MOTIF[faction]
      expect(motif, faction).toBeDefined()
      return `${motif.scale.join('.')}|${motif.root}|${motif.wave}|${motif.harmony}`
    })
    expect(new Set(keys).size).toBe(FACTION_IDS.length)
    const mixed = ambienceFor('caldera', 'arcane')
    expect(mixed.air).toBe(AMBIENCE.caldera.air)
    expect(mixed.echo).toBe(AMBIENCE.caldera.echo)
    expect(mixed.motif.scale).toBe(FACTION_MOTIF.arcane.scale)
    expect(mixed.motif.rest).toBe(AMBIENCE.caldera.motif.rest)
    expect(ambienceFor('caldera')).toEqual(AMBIENCE.caldera)
  })
})

describe('ambiente por escenario (mejora 244)', () => {
  it('los 30 escenarios tienen segunda capa y ninguno suena igual que otro', async () => {
    const { SCENARIO_AMBIENCE, ambienceFor } = await import('./audio')
    const { scenarioMusic } = await import('../battle/scenarios/factionStages')
    const scenarios = Object.keys(SCENARIO_AMBIENCE) as (keyof typeof SCENARIO_AMBIENCE)[]
    expect(scenarios).toHaveLength(30)
    const prints = scenarios.map((id) => {
      const profile = ambienceFor(scenarioMusic(id), undefined, id)
      expect(profile.extra).toBeDefined()
      return JSON.stringify([profile.air, profile.echo, profile.detail, profile.extra, profile.drone])
    })
    expect(new Set(prints).size).toBe(30)
  })

  it('cada suceso nuevo suena sin errores', async () => {
    const { startAmbientMusic, stopAmbientMusic } = await import('./audio')
    for (const scenario of ['valle-colosos', 'llanura-centauros', 'umbral-vacio', 'puerto-corsarios', 'desguace-goblin', 'bastion-alba', 'caverna-micelio'] as const) {
      expect(() => startAmbientMusic('grove', undefined, scenario)).not.toThrow()
      stopAmbientMusic()
    }
  })
})
