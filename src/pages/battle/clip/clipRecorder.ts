import { tapAudio } from '../../../services/audio'
import { buildMp4, type Mp4Sample } from '../../../utils/mp4'

const FPS = 30
/** Con partículas y chispas, menos de esto se ve a cuadros. */
const BITS = 8_000_000
const AUDIO_BITS = 160_000
/** Trama fija del AAC. */
const AAC_FRAME = 1024
/** Un fotograma en espera ocupa casi 4 MB: si el equipo no da abasto, se salta alguno. */
const MAX_QUEUE = 45

export interface Film {
  readonly blob: Blob
  readonly extension: string
}

export interface FilmRoll {
  /** Guarda lo que hay ahora en el lienzo. Se llama después de pintar cada fotograma. */
  readonly capture: () => void
  readonly finish: () => Promise<Film | undefined>
  readonly discard: () => void
}

/** Lee una pista de sonido trozo a trozo. Está en el navegador, pero aún no en los tipos de TypeScript. */
interface TrackReader { readonly readable: ReadableStream<AudioData> }
const trackReader = (track: MediaStreamTrack): TrackReader | undefined => {
  const Reader = (window as unknown as { MediaStreamTrackProcessor?: new (init: { track: MediaStreamTrack }) => TrackReader }).MediaStreamTrackProcessor
  return Reader && new Reader({ track })
}

export const canFilm = (): boolean => typeof VideoEncoder !== 'undefined'
  || (typeof MediaRecorder !== 'undefined' && typeof HTMLCanvasElement.prototype.captureStream === 'function')

const videoConfig = ({ width, height }: HTMLCanvasElement): VideoEncoderConfig =>
  ({ codec: 'avc1.64001F', width, height, bitrate: BITS, framerate: FPS, avc: { format: 'avc' } })

const bytesOf = (source: AllowSharedBufferSource | undefined): Uint8Array | undefined => source
  && (ArrayBuffer.isView(source) ? new Uint8Array(source.buffer, source.byteOffset, source.byteLength) : new Uint8Array(source))

const dataOf = (chunk: EncodedVideoChunk | EncodedAudioChunk): Uint8Array<ArrayBuffer> => {
  const data = new Uint8Array(chunk.byteLength)
  chunk.copyTo(data)
  return data
}

/** El sonido, comprimido según llega. Sin él el vídeo sale igual, pero mudo. */
const recordSound = () => {
  const tap = tapAudio()
  const track = tap?.stream.getAudioTracks()[0]
  const source = track && typeof AudioEncoder !== 'undefined' ? trackReader(track) : undefined
  const samples: Mp4Sample[] = []
  let description: Uint8Array | undefined
  let rate = 0
  let channels = 0
  let broken = false
  const encoder = source && new AudioEncoder({
    output: (chunk, meta) => {
      description ??= bytesOf(meta?.decoderConfig?.description)
      samples.push({ data: dataOf(chunk), duration: AAC_FRAME })
    },
    error: () => { broken = true },
  })
  const reader = source?.readable.getReader()
  const listen = async () => {
    for (;;) {
      const { value, done } = await reader!.read()
      if (done) return
      if (encoder!.state === 'unconfigured') {
        rate = value.sampleRate
        channels = value.numberOfChannels
        encoder!.configure({ codec: 'mp4a.40.2', sampleRate: rate, numberOfChannels: channels, bitrate: AUDIO_BITS })
      }
      if (encoder!.state === 'configured') encoder!.encode(value)
      value.close()
    }
  }
  if (reader) listen().catch(() => { broken = true })
  let listening = true
  const stop = () => {
    if (!listening) return
    listening = false
    track?.stop()
    void reader?.cancel().catch(() => undefined)
    tap?.close()
  }
  return {
    finish: async () => {
      stop()
      if (encoder?.state === 'configured') await encoder.flush().catch(() => { broken = true })
      if (encoder && encoder.state !== 'closed') encoder.close()
      return !broken && description && samples.length > 0 ? { description, timescale: rate, channels, samples } : undefined
    },
    discard: () => {
      stop()
      if (encoder && encoder.state !== 'closed') encoder.close()
    },
  }
}

/**
 * Comprime fotograma a fotograma, con el reloj en la mano. El grabador normal
 * del navegador tira los de los primeros segundos mientras el codificador
 * arranca en frío, y justo ahí está la portada.
 */
const filmByFrames = (canvas: HTMLCanvasElement): FilmRoll => {
  const shots: { readonly data: Uint8Array<ArrayBuffer>; readonly at: number; readonly key: boolean }[] = []
  let description: Uint8Array | undefined
  let failed = false
  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      description ??= bytesOf(meta?.decoderConfig?.description)
      shots.push({ data: dataOf(chunk), at: chunk.timestamp, key: chunk.type === 'key' })
    },
    error: () => { failed = true },
  })
  encoder.configure(videoConfig(canvas))
  const sound = recordSound()
  const start = performance.now()
  let next = 0
  let taken = 0
  return {
    capture: () => {
      const slot = Math.floor((performance.now() - start) / 1000 * FPS)
      if (failed || slot < next || encoder.state !== 'configured' || encoder.encodeQueueSize > MAX_QUEUE) return
      next = slot + 1
      const frame = new VideoFrame(canvas, { timestamp: Math.round(slot * 1_000_000 / FPS) })
      encoder.encode(frame, { keyFrame: taken % (FPS * 2) === 0 })
      frame.close()
      taken += 1
    },
    finish: async () => {
      const total = Math.floor((performance.now() - start) / 1000 * FPS)
      const audio = await sound.finish()
      await encoder.flush().catch(() => { failed = true })
      if (encoder.state !== 'closed') encoder.close()
      if (failed || !description || shots.length === 0) return undefined
      const slots = shots.map(({ at }) => Math.round(at * FPS / 1_000_000))
      const samples = shots.map(({ data, key }, index) => ({ data, key, duration: Math.max(1, (slots[index + 1] ?? total) - slots[index]!) }))
      return { blob: buildMp4({ width: canvas.width, height: canvas.height, video: { description, timescale: FPS, samples }, audio }), extension: 'mp4' }
    },
    discard: () => {
      sound.discard()
      if (encoder.state !== 'closed') encoder.close()
    },
  }
}

/** Para los navegadores que no comprimen a mano: el grabador de siempre. */
const filmByStream = (canvas: HTMLCanvasElement): FilmRoll | undefined => {
  const mime = ['video/webm;codecs=vp9,opus', 'video/webm'].find((type) => MediaRecorder.isTypeSupported(type))
  if (!mime) return undefined
  const audio = tapAudio()
  const stream = canvas.captureStream(FPS)
  audio?.stream.getAudioTracks().forEach((track) => stream.addTrack(track))
  const chunks: Blob[] = []
  const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: BITS, audioBitsPerSecond: AUDIO_BITS })
  recorder.ondataavailable = ({ data }) => { if (data.size > 0) chunks.push(data) }
  let open = true
  const close = () => {
    if (!open) return
    open = false
    stream.getTracks().forEach((track) => track.stop())
    audio?.close()
  }
  recorder.start()
  return {
    capture: () => undefined,
    finish: () => new Promise((resolve) => {
      recorder.onstop = () => {
        close()
        resolve(chunks.length > 0 ? { blob: new Blob(chunks, { type: 'video/webm' }), extension: 'webm' } : undefined)
      }
      if (recorder.state === 'inactive') { close(); resolve(undefined) } else recorder.stop()
    }),
    discard: () => {
      recorder.ondataavailable = null
      if (recorder.state !== 'inactive') recorder.stop()
      close()
    },
  }
}

/** Graba lo que se va pintando en un lienzo, con el sonido del juego. */
export const startFilm = async (canvas: HTMLCanvasElement): Promise<FilmRoll | undefined> => {
  const byFrames = typeof VideoEncoder !== 'undefined'
    && await VideoEncoder.isConfigSupported(videoConfig(canvas)).then(({ supported }) => supported, () => false)
  return byFrames ? filmByFrames(canvas) : filmByStream(canvas)
}
