import type { SoundCue } from './audio'

/**
 * Golpes grabados (pack «Impact Sounds» de Kenney, licencia CC0, en
 * `public/assets/audio/impacts`). El propietario pidió que los ataques no
 * sonaran «rayantes y mecánicos»: para estas señales suena una grabación real
 * elegida al azar entre sus variantes, con un pequeño cambio de velocidad para
 * que dos golpes seguidos nunca sean idénticos. Las señales sin muestras, o si
 * un archivo no carga, siguen con el sintetizador de `audio.ts`.
 */
export interface SampleLayer {
  /** Nombre base del archivo, sin `_00N.ogg`. */
  readonly name: string
  /** Volumen relativo de esta capa. */
  readonly gain: number
  /** Velocidad de reproducción (por debajo de 1 suena más grave y pesado). */
  readonly rate?: number
  /** Retraso en segundos respecto al comienzo de la señal. */
  readonly at?: number
}

const VARIANTS = 5

export const SAMPLE_CUES: Partial<Record<SoundCue, readonly SampleLayer[]>> = {
  attack: [{ name: 'impactPunch_medium', gain: 0.9 }],
  'attack-slash': [{ name: 'impactMetal_light', gain: 0.85 }, { name: 'impactPlate_light', gain: 0.45, at: 0.02 }],
  'attack-claw': [{ name: 'impactSoft_medium', gain: 0.95, rate: 1.1 }],
  'attack-crush': [{ name: 'impactPunch_heavy', gain: 1 }, { name: 'impactWood_heavy', gain: 0.55, rate: 0.85, at: 0.02 }],
  'attack-arrow': [{ name: 'impactWood_light', gain: 0.8, rate: 1.15 }],
  'attack-shot': [{ name: 'impactPlank_medium', gain: 0.9 }],
  impact: [{ name: 'impactPunch_medium', gain: 0.9 }, { name: 'impactPlate_medium', gain: 0.4, at: 0.015 }],
  destroy: [{ name: 'impactPlate_heavy', gain: 1, rate: 0.9 }, { name: 'impactMetal_heavy', gain: 0.6, rate: 0.8, at: 0.06 }],
  land: [{ name: 'impactSoft_heavy', gain: 0.9, rate: 0.85 }],
  move: [{ name: 'footstep_concrete', gain: 0.55 }],
  'move-heavy': [{ name: 'footstep_wood', gain: 0.8, rate: 0.7 }, { name: 'impactSoft_heavy', gain: 0.35, rate: 0.7 }],
  shield: [{ name: 'impactMetal_medium', gain: 0.75 }],
  freeze: [{ name: 'impactGlass_medium', gain: 0.75 }],
  thunder: [{ name: 'impactMining', gain: 0.9, rate: 0.75 }],
  ui: [{ name: 'impactGeneric_light', gain: 0.45, rate: 1.2 }],
}

/** Todos los archivos que hay que cargar, sin repetir. */
export const sampleFiles = (): readonly string[] => [...new Set(Object.values(SAMPLE_CUES)
  .flatMap((layers) => layers ?? [])
  .flatMap((layer) => Array.from({ length: VARIANTS }, (_, index) => `${layer.name}_${String(index).padStart(3, '0')}.ogg`)))]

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
      const response = await fetch(`${baseUrl()}assets/audio/impacts/${file}`)
      if (!response.ok) return
      buffers.set(file, await context.decodeAudioData(await response.arrayBuffer()))
    } catch {
      // Sin esta variante: se elegirá otra o se usará el sintetizador.
    }
  })).then(() => undefined)
  return loading
}

/** Variante al azar ya cargada de una capa, o nada si no hay ninguna. */
const pickBuffer = (name: string): AudioBuffer | undefined => {
  const ready = Array.from({ length: VARIANTS }, (_, index) => buffers.get(`${name}_${String(index).padStart(3, '0')}.ogg`))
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
  const ready = layers.map((layer) => ({ layer, buffer: pickBuffer(layer.name) }))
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
