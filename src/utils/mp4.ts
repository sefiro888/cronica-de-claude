/**
 * Un MP4 corriente a partir de imagen H.264 y sonido AAC ya comprimidos. Se
 * escribe aquí porque el grabador del navegador solo sabe hacerlo a trozos
 * (fragmentado), y varios programas de mensajes no abren ese tipo de archivo.
 */
export interface Mp4Sample {
  readonly data: Uint8Array<ArrayBuffer>
  /** En unidades de la escala de su pista. */
  readonly duration: number
  readonly key?: boolean
}

export interface Mp4Track {
  /** Descripción del códec: `avcC` en la imagen, `AudioSpecificConfig` en el sonido. */
  readonly description: Uint8Array
  readonly timescale: number
  readonly samples: readonly Mp4Sample[]
}

export interface Mp4Input {
  readonly width: number
  readonly height: number
  readonly video: Mp4Track
  readonly audio?: Mp4Track & { readonly channels: number }
}

type Part = number | readonly number[] | Uint8Array

const u16 = (value: number): readonly number[] => [value >>> 8 & 255, value & 255]
const u32 = (value: number): readonly number[] => [value >>> 24 & 255, value >>> 16 & 255, value >>> 8 & 255, value & 255]
const text = (value: string): readonly number[] => [...value].map((letter) => letter.charCodeAt(0))
const zeros = (count: number): readonly number[] => Array.from({ length: count }, () => 0)

const join = (parts: readonly Part[]): Uint8Array<ArrayBuffer> => {
  const pieces = parts.map((part) => (typeof part === 'number' ? [part] : part))
  const out = new Uint8Array(pieces.reduce((sum, piece) => sum + piece.length, 0))
  let at = 0
  for (const piece of pieces) { out.set(piece, at); at += piece.length }
  return out
}

const box = (type: string, ...parts: readonly Part[]): Uint8Array<ArrayBuffer> => {
  const body = join(parts)
  return join([u32(body.length + 8), text(type), body])
}

const MATRIX = [0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].flatMap(u32)
/** Escala de la película; las pistas llevan la suya. */
const MOVIE_SCALE = 1000

const length = (track: Mp4Track): number => track.samples.reduce((sum, { duration }) => sum + duration, 0)
const inMovie = (track: Mp4Track): number => Math.round(length(track) / track.timescale * MOVIE_SCALE)

/** Duraciones seguidas e iguales se anotan una vez con cuántas son. */
const timing = (samples: readonly Mp4Sample[]): Uint8Array => {
  const runs: [number, number][] = []
  for (const { duration } of samples) {
    const last = runs[runs.length - 1]
    if (last && last[1] === duration) last[0] += 1
    else runs.push([1, duration])
  }
  return box('stts', u32(0), u32(runs.length), runs.flatMap(([count, duration]) => [...u32(count), ...u32(duration)]))
}

const table = (track: Mp4Track, entry: Uint8Array, offset: number, sync: boolean): Uint8Array => box('stbl',
  box('stsd', u32(0), u32(1), entry),
  timing(track.samples),
  ...(sync ? [box('stss', u32(0), u32(track.samples.filter(({ key }) => key).length), track.samples.flatMap(({ key }, index) => (key ? u32(index + 1) : [])))] : []),
  // Toda la pista va seguida en un solo bloque: una entrada basta.
  box('stsc', u32(0), u32(1), u32(1), u32(track.samples.length), u32(1)),
  box('stsz', u32(0), u32(0), u32(track.samples.length), track.samples.flatMap(({ data }) => u32(data.length))),
  box('stco', u32(0), u32(1), u32(offset)),
)

const videoEntry = ({ width, height, video }: Mp4Input): Uint8Array => box('avc1',
  zeros(6), u16(1), zeros(16), u16(width), u16(height), u32(0x480000), u32(0x480000), u32(0), u16(1), zeros(32), u16(24), u16(0xffff),
  box('avcC', video.description),
)

const descriptor = (tag: number, ...parts: readonly Part[]): Uint8Array => {
  const body = join(parts)
  return join([tag, [0x80, 0x80, 0x80, body.length], body])
}

const audioEntry = (audio: NonNullable<Mp4Input['audio']>): Uint8Array => box('mp4a',
  zeros(6), u16(1), zeros(8), u16(audio.channels), u16(16), u32(0), u32(audio.timescale * 65536),
  box('esds', u32(0), descriptor(3, u16(2), 0, descriptor(4, 0x40, 0x15, [0, 0, 0], u32(160_000), u32(160_000), descriptor(5, audio.description)), descriptor(6, 2))),
)

const trackBox = (id: number, track: Mp4Track, kind: 'vide' | 'soun', entry: Uint8Array, offset: number, size: readonly [number, number]): Uint8Array => box('trak',
  box('tkhd', u32(3), u32(0), u32(0), u32(id), u32(0), u32(inMovie(track)), zeros(8), u16(0), u16(0), u16(kind === 'soun' ? 0x100 : 0), u16(0), MATRIX, u32(size[0] * 65536), u32(size[1] * 65536)),
  box('mdia',
    box('mdhd', u32(0), u32(0), u32(0), u32(track.timescale), u32(length(track)), u16(0x55c4), u16(0)),
    box('hdlr', u32(0), u32(0), text(kind), zeros(12), text(kind === 'vide' ? 'Imagen' : 'Sonido'), 0),
    box('minf',
      kind === 'vide' ? box('vmhd', u32(1), zeros(8)) : box('smhd', u32(0), zeros(4)),
      box('dinf', box('dref', u32(0), u32(1), box('url ', u32(1)))),
      table(track, entry, offset, kind === 'vide'),
    ),
  ),
)

export const buildMp4 = (input: Mp4Input): Blob => {
  const { video, audio, width, height } = input
  const bytes = (track: Mp4Track) => track.samples.reduce((sum, { data }) => sum + data.length, 0)
  const head = box('ftyp', text('isom'), u32(512), text('isomiso2avc1mp41'))
  // El índice va delante para que se pueda ver mientras se descarga, pero dice
  // dónde empieza cada pista: se escribe dos veces, la primera para medirlo.
  const index = (start: number) => box('moov',
    box('mvhd', u32(0), u32(0), u32(0), u32(MOVIE_SCALE), u32(Math.max(inMovie(video), audio ? inMovie(audio) : 0)), u32(0x10000), u16(0x100), zeros(10), MATRIX, zeros(24), u32(3)),
    trackBox(1, video, 'vide', videoEntry(input), start, [width, height]),
    ...(audio ? [trackBox(2, audio, 'soun', audioEntry(audio), start + bytes(video), [0, 0])] : []),
  )
  const start = head.length + index(0).length + 8
  return new Blob([
    head, index(start), join([u32(bytes(video) + (audio ? bytes(audio) : 0) + 8), text('mdat')]),
    ...video.samples.map(({ data }) => data), ...(audio?.samples ?? []).map(({ data }) => data),
  ], { type: 'video/mp4' })
}
