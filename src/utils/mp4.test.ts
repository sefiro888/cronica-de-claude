import { describe, expect, it } from 'vitest'
import { buildMp4, type Mp4Sample } from './mp4'

const sample = (size: number, fill: number, duration: number, key = false): Mp4Sample => ({ data: new Uint8Array(size).fill(fill), duration, key })
const view = (bytes: Uint8Array) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)

/** Recorre las cajas de un trozo y da su contenido por nombre. */
const boxes = (bytes: Uint8Array): [string, Uint8Array][] => {
  const found: [string, Uint8Array][] = []
  for (let at = 0; at < bytes.length;) {
    const size = view(bytes).getUint32(at)
    found.push([String.fromCharCode(...bytes.subarray(at + 4, at + 8)), bytes.subarray(at + 8, at + size)])
    at += size
  }
  return found
}
const inside = (bytes: Uint8Array, ...path: string[]): Uint8Array => path.reduce((part, name) => boxes(part).find(([type]) => type === name)![1], bytes)

describe('MP4 del vídeo de la mejor jugada', () => {
  const video = [sample(100, 1, 1, true), sample(20, 2, 1), sample(30, 3, 2)]
  const audio = [sample(9, 7, 1024), sample(11, 8, 1024)]
  const build = async (sound: boolean) => new Uint8Array(await buildMp4({
    width: 1280, height: 720,
    video: { description: new Uint8Array([1, 100, 0, 31]), timescale: 30, samples: video },
    ...(sound ? { audio: { description: new Uint8Array([17, 144]), timescale: 48000, channels: 2, samples: audio } } : {}),
  }).arrayBuffer())

  it('lleva el índice delante y cada pista empieza donde dice', async () => {
    const file = await build(true)
    expect(boxes(file).map(([type]) => type)).toEqual(['ftyp', 'moov', 'mdat'])
    const tracks = boxes(inside(file, 'moov')).filter(([type]) => type === 'trak').map(([, body]) => inside(body, 'mdia', 'minf', 'stbl'))
    const starts = tracks.map((table) => view(inside(table, 'stco')).getUint32(8))
    expect(starts.map((at) => file[at])).toEqual([1, 7])
    expect(starts[1]! - starts[0]!).toBe(150)
    expect(file.at(-1)).toBe(8)
  })

  it('apunta las duraciones, los tamaños y desde dónde se puede empezar a ver', async () => {
    const table = inside(await build(false), 'moov', 'trak', 'mdia', 'minf', 'stbl')
    const numbers = (name: string) => { const body = inside(table, name); return Array.from({ length: body.length / 4 }, (_, index) => view(body).getUint32(index * 4)) }
    expect(numbers('stts')).toEqual([0, 2, 2, 1, 1, 2])
    expect(numbers('stsz')).toEqual([0, 0, 3, 100, 20, 30])
    expect(numbers('stss')).toEqual([0, 1, 1])
  })
})
