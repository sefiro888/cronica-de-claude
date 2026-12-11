import { describe, expect, it } from 'vitest'
import { FACTION_IDS } from '../game/types'
import { BURST_SECONDS, BURST_STYLE, MAX_CRYSTALS, SHARDS_PER_CRYSTAL, burstScale, crystalSlot, ringScale, shardFlight, type BurstStyle } from './EssenceCrystals'
import { BOARD_WORLD_HALF, NEXUS_WORLD } from './grid/gridCoordinates'

describe('cristales de Esencia en el campo (mejora 228)', () => {
  for (const owner of ['player', 'ai'] as const) it(`los de ${owner} rodean su altar sin entrar en el tablero`, () => {
    const [, nz] = NEXUS_WORLD[`${owner}-nexus`]!
    const slots = Array.from({ length: MAX_CRYSTALS }, (_, index) => crystalSlot(index, MAX_CRYSTALS, owner))
    for (const [x, z] of slots) {
      expect(Math.abs(z)).toBeGreaterThanOrEqual(Math.abs(nz))
      expect(Math.sign(z)).toBe(Math.sign(nz))
      expect(Math.abs(x)).toBeLessThan(BOARD_WORLD_HALF)
    }
    expect(new Set(slots.map(([x, z]) => `${x.toFixed(3)},${z.toFixed(3)}`)).size).toBe(MAX_CRYSTALS)
  })

  it('al gastarse, el cristal se hincha y desaparece en el fogonazo', () => {
    expect(burstScale(0)).toBe(1)
    expect(burstScale(.12)).toBeGreaterThan(1.8)
    expect(burstScale(.35)).toBe(0)
  })

  it('las esquirlas salen en todas direcciones, suben, caen y se apagan', () => {
    const early = Array.from({ length: SHARDS_PER_CRYSTAL }, (_, shard) => shardFlight(shard, .2))
    expect(new Set(early.map(({ dx, dz }) => `${Math.sign(dx)},${Math.sign(dz)}`)).size).toBeGreaterThanOrEqual(3)
    for (const flight of early) {
      expect(flight.dy).toBeGreaterThan(0)
      expect(flight.size).toBeGreaterThan(0)
    }
    for (let shard = 0; shard < SHARDS_PER_CRYSTAL; shard++) {
      expect(shardFlight(shard, BURST_SECONDS).size).toBe(0)
      expect(shardFlight(shard, BURST_SECONDS * .9).dy).toBeLessThan(shardFlight(shard, .2).dy)
    }
  })

  it('cada facción tiene su estilo de estallido y los ocho estilos se distinguen', () => {
    for (const faction of FACTION_IDS) expect(BURST_STYLE[faction], faction).toBeDefined()
    const styles = [...new Set(Object.values(BURST_STYLE))] as BurstStyle[]
    expect(styles.length).toBe(8)
    // Huella de cada estilo: dónde está la esquirla 4 a mitad del estallido.
    const prints = styles.map((style) => {
      const { dx, dy, dz } = shardFlight(4, BURST_SECONDS / 2, style)
      return `${dx.toFixed(2)},${dy.toFixed(2)},${dz.toFixed(2)}`
    })
    expect(new Set(prints).size).toBe(styles.length)
  })

  it('la onda del suelo crece y se apaga antes de acabar el estallido', () => {
    expect(ringScale(.1)).toBeLessThan(ringScale(.5))
    expect(ringScale(BURST_SECONDS * .75)).toBe(0)
  })
})
