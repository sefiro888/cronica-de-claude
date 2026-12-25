import type { SoundCue } from './audio'

/**
 * Sonidos grabados de Kenney, todos con licencia CC0, en `public/assets/audio`:
 * `impacts` (Impact Sounds), `rpg` (RPG Audio), `interface` (Interface
 * Sounds), `ui` (UI Audio) y `jingles` (Music Jingles). Golpes grabados: El propietario pidió que los ataques no
 * sonaran «rayantes y mecánicos»: para estas señales suena una grabación real
 * elegida al azar entre sus variantes, con un pequeño cambio de velocidad para
 * que dos golpes seguidos nunca sean idénticos. Las señales sin muestras, o si
 * un archivo no carga, siguen con el sintetizador de `audio.ts`.
 */
export interface SampleLayer {
  /** Variantes de la capa, relativas a `assets/audio/`; suena una al azar. */
  readonly files: readonly string[]
  /** Volumen relativo de esta capa. */
  readonly gain: number
  /** Velocidad de reproducción (por debajo de 1 suena más grave y pesado). */
  readonly rate?: number
  /** Retraso en segundos respecto al comienzo de la señal. */
  readonly at?: number
}

/** Voces de criatura propias (tools/audio/criaturas.py). */
const cry = (name: string): readonly string[] => [0, 1, 2].map((variant) => `criaturas/${name}_${variant}.ogg`)
/** Las cinco variantes `_000…_004` de un golpe de Impact Sounds. */
const impact = (name: string): readonly string[] => Array.from({ length: 5 }, (_, index) => `impacts/${name}_${String(index).padStart(3, '0')}.ogg`)
const numbered = (folder: string, name: string, from: number, to: number, pad = 0): readonly string[] =>
  Array.from({ length: to - from + 1 }, (_, index) => `${folder}/${name}${String(from + index).padStart(pad, '0')}.ogg`)

export const SAMPLE_CUES: Partial<Record<SoundCue, readonly SampleLayer[]>> = {
  attack: [{ files: impact('impactPunch_medium'), gain: 0.9 }],
  // El tajo suma el corte de una hoja (RPG Audio) al choque de metal.
  'attack-slash': [{ files: impact('impactMetal_light'), gain: 0.85 }, { files: impact('impactPlate_light'), gain: 0.45, at: 0.02 },
    { files: ['rpg/knifeSlice.ogg', 'rpg/knifeSlice2.ogg'], gain: 0.5 }],
  'attack-claw': [{ files: impact('impactSoft_medium'), gain: 0.95, rate: 1.1 }],
  'attack-crush': [{ files: impact('impactPunch_heavy'), gain: 1 }, { files: impact('impactWood_heavy'), gain: 0.55, rate: 0.85, at: 0.02 }],
  'attack-arrow': [{ files: impact('impactWood_light'), gain: 0.8, rate: 1.15 }],
  'attack-shot': [{ files: impact('impactPlank_medium'), gain: 0.9 }],
  impact: [{ files: impact('impactPunch_medium'), gain: 0.9 }, { files: impact('impactPlate_medium'), gain: 0.4, at: 0.015 }],
  destroy: [{ files: impact('impactPlate_heavy'), gain: 1, rate: 0.9 }, { files: impact('impactMetal_heavy'), gain: 0.6, rate: 0.8, at: 0.06 }],
  land: [{ files: impact('impactSoft_heavy'), gain: 0.9, rate: 0.85 }],
  move: [{ files: impact('footstep_concrete'), gain: 0.55 }],
  'move-heavy': [{ files: impact('footstep_wood'), gain: 0.8, rate: 0.7 }, { files: impact('impactSoft_heavy'), gain: 0.35, rate: 0.7 }],
  shield: [{ files: impact('impactMetal_medium'), gain: 0.75 }],
  freeze: [{ files: impact('impactGlass_medium'), gain: 0.75 }],
  thunder: [{ files: impact('impactMining'), gain: 0.9, rate: 0.75 }],
  // F45: palabras clave que actúan en un golpe.
  'trait-pierce': [{ files: ['rpg/knifeSlice.ogg', 'rpg/knifeSlice2.ogg'], gain: 0.7, rate: 0.72 }, { files: impact('impactPlate_light'), gain: 0.4, rate: 0.8, at: 0.09 }],
  'trait-shield': [{ files: impact('impactMetal_medium'), gain: 0.55, rate: 0.72 }, { files: impact('impactGlass_medium'), gain: 0.35, rate: 0.7, at: 0.05 }],
  // F46: suenan al posarse la carta, por debajo del golpe de la losa.
  'cry-beast': [{ files: cry('bestia'), gain: 0.42, at: 0.3 }],
  'cry-giant': [{ files: cry('gigante'), gain: 0.5, at: 0.3 }],
  'cry-flyer': [{ files: cry('ave'), gain: 0.3, at: 0.15 }],
  'cry-spirit': [{ files: cry('espiritu'), gain: 0.34, at: 0.15 }],
  'cry-plant': [{ files: cry('planta'), gain: 0.34, at: 0.25 }],
  'cry-goblin': [{ files: cry('duende'), gain: 0.34, at: 0.3 }],
  'cry-soldier': [{ files: cry('tropa'), gain: 0.32, at: 0.3 }, { files: impact('impactPlate_light'), gain: 0.3, at: 0.34 }],
  'cry-machine': [{ files: impact('impactMetal_heavy'), gain: 0.4, rate: 0.62, at: 0.26 }, { files: impact('impactMetal_light'), gain: 0.3, rate: 0.8, at: 0.4 },
    { files: impact('impactMetal_light'), gain: 0.24, rate: 1.1, at: 0.52 }],
  shuffle: [0, 0.1, 0.19, 0.27, 0.42].map((at, index) => ({ files: numbered('rpg', 'bookFlip', 1, 3), gain: 0.42 + index * 0.05, rate: 1.35 - index * 0.08, at })),
  gate: [{ files: impact('impactMining'), gain: 0.5, rate: 0.5 }],
  // Cartas y Esencia (RPG Audio): papel al robar, monedas al bajar una fuente,
  // libro que se abre al revelar.
  draw: [{ files: numbered('rpg', 'bookFlip', 1, 3), gain: 0.7 }],
  resource: [{ files: ['rpg/handleCoins.ogg', 'rpg/handleCoins2.ogg'], gain: 0.6 }],
  reveal: [{ files: ['rpg/bookOpen.ogg'], gain: 0.7 }],
  // Interfaz (UI Audio e Interface Sounds).
  ui: [{ files: numbered('ui', 'click', 1, 5), gain: 0.5 }],
  turn: [{ files: numbered('interface', 'confirmation_', 1, 4, 3), gain: 0.55 }],
  // Fanfarrias de orquesta (Music Jingles): elegidas por análisis, la de
  // victoria acaba en acorde mayor y sube; la de derrota, menor y baja.
  victory: [{ files: ['jingles/jingles_HIT15.ogg'], gain: 0.85 }],
  defeat: [{ files: ['jingles/jingles_HIT03.ogg'], gain: 0.85 }],
}

/** Todos los archivos que hay que cargar, sin repetir. */
export const sampleFiles = (): readonly string[] => [...new Set(Object.values(SAMPLE_CUES)
  .flatMap((layers) => layers ?? [])
  .flatMap((layer) => layer.files))]

const baseUrl = (): string => {
  try {
    return import.meta.env.BASE_URL ?? '/'
  } catch {
    return '/'
  }
}

const buffers = new Map<string, AudioBuffer>()
let loading: Promise<void> | null = null

/**
 * Carga las muestras una sola vez, en segundo plano. Si `fetch` o la
 * decodificación fallan (navegador sin Ogg, sin red, entorno de pruebas), no
 * pasa nada: esas señales siguen sintetizadas.
 */
export const preloadSamples = (context: BaseAudioContext): Promise<void> => {
  if (loading) return loading
  if (typeof fetch !== 'function' || typeof context.decodeAudioData !== 'function') return Promise.resolve()
  loading = Promise.all(sampleFiles().map(async (file) => {
    try {
      const response = await fetch(`${baseUrl()}assets/audio/${file}`)
      if (!response.ok) return
      buffers.set(file, await context.decodeAudioData(await response.arrayBuffer()))
    } catch {
      // Sin esta variante: se elegirá otra o se usará el sintetizador.
    }
  })).then(() => undefined)
  return loading
}

/** Carga aparte un sonido que no hace falta desde el principio. Devuelve nada si no se puede. */
export const loadSample = async (context: BaseAudioContext, file: string, keep = true): Promise<AudioBuffer | undefined> => {
  const known = buffers.get(file)
  if (known || typeof fetch !== 'function') return known
  try {
    const response = await fetch(`${baseUrl()}assets/audio/${file}`)
    if (!response.ok) return undefined
    const buffer = await context.decodeAudioData(await response.arrayBuffer())
    if (keep) buffers.set(file, buffer)
    return buffer
  } catch {
    return undefined
  }
}

/** Variante al azar ya cargada de una capa, o nada si no hay ninguna. */
const pickBuffer = (files: readonly string[]): AudioBuffer | undefined => {
  const ready = files.map((file) => buffers.get(file))
    .filter((buffer): buffer is AudioBuffer => buffer !== undefined)
  return ready[Math.floor(Math.random() * ready.length)]
}

/**
 * Hace sonar la señal con grabaciones si están listas. Devuelve `false` si no
 * hay muestras para ella, para que `audio.ts` use el sintetizador.
 */
export const playSampleCue = (
  context: BaseAudioContext,
  cue: SoundCue,
  output: AudioNode,
  send: AudioNode,
  startAt: number,
): boolean => {
  const layers = SAMPLE_CUES[cue]
  if (!layers) return false
  const ready = layers.map((layer) => ({ layer, buffer: pickBuffer(layer.files) }))
  if (!ready[0]?.buffer) return false
  const jitter = 0.94 + Math.random() * 0.12
  for (const { layer, buffer } of ready) {
    if (!buffer) continue
    const source = context.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = (layer.rate ?? 1) * jitter
    const gain = context.createGain()
    gain.gain.value = layer.gain
    source.connect(gain)
    gain.connect(output)
    gain.connect(send)
    source.start(startAt + (layer.at ?? 0))
  }
  return true
}

export const __resetSamplesForTests = (): void => {
  buffers.clear()
  loading = null
}

export const __loadSampleForTests = (file: string, buffer: AudioBuffer): void => {
  buffers.set(file, buffer)
}
