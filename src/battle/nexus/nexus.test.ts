import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { FACTIONS } from '../../game/factions'
import { eventDuration } from '../eventTiming'
import { nexusModelPath } from './nexusPaths'
import { agonyFor, fallEnergy, heartbeat, NEXUS_CHARGE, NEXUS_FALL, NEXUS_RUINS, strikeForce, strikePulse } from './nexusTimeline'

interface Glb { meshes: { extras: { trozos: number[][] } }[]; accessors: { count: number }[] }
const readGlb = (path: string): Glb => {
  const file = readFileSync(join('public', path))
  return JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)).toString('utf8')) as Glb
}

describe('Nexo de cada facción', () => {
  it.each(FACTIONS.map(({ id }) => id))('%s tiene su monumento, partido en trozos que saben cuándo ceder y dónde caer', (faction) => {
    const model = readGlb(nexusModelPath(faction))
    const pieces = model.meshes[0]!.extras.trozos
    // El trozo de cada vértice viaja en un byte.
    expect(pieces.length).toBeGreaterThan(50)
    expect(pieces.length).toBeLessThan(256)
    expect(model.accessors[0]!.count).toBeLessThan(40_000)
    for (const piece of pieces) {
      expect(piece).toHaveLength(16)
      expect(piece.every(Number.isFinite)).toBe(true)
      const [, , , , order, , falls, , groundX] = piece as [number, number, number, number, number, number, number, number, number]
      expect(order).toBeGreaterThan(0)
      // Con toda la Vida no falta nada; lo que cae, cae a los lados y no sobre las casillas.
      expect(falls).toBeGreaterThan(0.1)
      expect(Math.abs(groundX)).toBeGreaterThan(1.2)
    }
    // Ha de verse pelado antes de morir: hay trozos que caen en vida.
    expect(pieces.filter((piece) => piece[6]! < 1).length).toBeGreaterThan(15)
  })
})

describe('tiempos del Nexo', () => {
  it('el golpe empuja al instante, rebota y se apaga', () => {
    expect(strikePulse(-1)).toBe(0)
    expect(strikePulse(0.06)).toBeGreaterThan(0.6)
    expect(strikePulse(0.4)).toBeLessThan(0)
    expect(strikePulse(2)).toBe(0)
    expect(strikeForce(7)).toBeGreaterThan(strikeForce(1))
    expect(strikeForce(40)).toBeLessThanOrEqual(1.35)
  })

  it('late solo con diez de Vida o menos, y al máximo justo antes de caer', () => {
    expect(agonyFor(11)).toBe(0)
    expect(agonyFor(5)).toBeGreaterThan(0)
    expect(agonyFor(0)).toBe(1)
    expect(heartbeat(0, 0)).toBe(0)
    expect(heartbeat(0, 1)).toBe(1)
  })

  it('carga, estalla y queda en brasas', () => {
    expect(fallEnergy(-1)).toBe(1)
    expect(fallEnergy(NEXUS_CHARGE * 0.99)).toBeGreaterThan(3)
    expect(fallEnergy(NEXUS_RUINS)).toBeCloseTo(0.16)
    const victory = { id: 'v', type: 'victory', durationMs: 900 } as const
    expect(eventDuration(victory, { animationSpeed: 1, reducedMotion: false })).toBe(NEXUS_FALL * 1000)
    expect(eventDuration(victory, { animationSpeed: 1, reducedMotion: true })).toBe(40)
  })
})
