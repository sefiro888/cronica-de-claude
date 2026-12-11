import { describe, expect, it } from 'vitest'
import type { BurstStyle } from '../essenceBurst'
import { BURST_STYLE } from '../essenceBurst'
import { PIP_SHARDS, pipShard } from './EssenceBursts'

describe('estallido de las gemas de la reserva', () => {
  const styles = [...new Set(Object.values(BURST_STYLE))] as BurstStyle[]

  it('cada estilo de facción traza un vuelo distinto', () => {
    const prints = styles.map((style) => Array.from({ length: PIP_SHARDS }, (_, index) => {
      const { x, y } = pipShard(style, index)
      return `${Math.round(x)},${Math.round(y)}`
    }).join(' '))
    expect(new Set(prints).size).toBe(styles.length)
  })

  it('las brasas suben, la arena y los cascotes caen', () => {
    for (let index = 0; index < PIP_SHARDS; index++) {
      expect(pipShard('embers', index).y).toBeLessThan(-60)
      expect(pipShard('sand', index).y).toBeGreaterThan(0)
      expect(pipShard('rubble', index).y).toBeGreaterThan(0)
    }
  })

  it('todas las esquirlas tienen tamaño y duración', () => {
    for (const style of styles) for (let index = 0; index < PIP_SHARDS; index++) {
      const shard = pipShard(style, index)
      expect(shard.size).toBeGreaterThan(0)
      expect(shard.duration).toBeGreaterThan(.5)
    }
  })
})
