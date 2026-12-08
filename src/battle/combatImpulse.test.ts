import { describe, expect, it } from 'vitest'
import { combatPose, impulsesForEvent } from './combatImpulse'
import type { AnimationEvent, BoardPiece } from '../game'

const piece = (instanceId: string, x: number, y: number, owner: 'player' | 'ai' = 'player'): BoardPiece => ({
  instanceId,
  cardId: 'sabueso-brasa',
  owner,
  position: { x, y },
  currentHealth: 3,
  attackModifier: 0,
  movedThisTurn: false,
  attackedThisTurn: false,
  enteredOnTurn: 1,
  statuses: [],
})

const board = [piece('att', 3, 4), piece('def', 3, 2, 'ai')]

const event = (partial: Partial<AnimationEvent> & { type: AnimationEvent['type'] }): AnimationEvent => ({
  id: 'e1',
  durationMs: 300,
  ...partial,
})

describe('impulso de combate', () => {
  it('el disparo a distancia mantiene al tirador dentro de su apoyo', () => {
    const ranged = { ...board[0]!, cardId: 'tejedora-escarcha' }
    const map = impulsesForEvent(event({ type: 'attack', actorId: ranged.instanceId, to: { x: 3, y: 2 } }), [ranged, board[1]!])
    expect(map.get(ranged.instanceId)?.kind).toBe('release')
    for (let step = 0; step <= 100; step += 1) {
      expect(Math.abs(combatPose('release', step / 100).reach)).toBeLessThan(0.1)
    }
    expect(combatPose('release', 1)).toEqual({ reach: 0, lift: 0, lean: 0 })
  })

  it('el ataque carga hacia atrás, alcanza su objetivo y recupera su posición', () => {
    expect(combatPose('lunge', 0.15).reach).toBeLessThan(0)
    expect(combatPose('lunge', 0.46).reach).toBeCloseTo(0.5)
    expect(combatPose('lunge', 0)).toEqual({ reach: 0, lift: 0, lean: 0 })
    expect(combatPose('lunge', 1)).toEqual({ reach: 0, lift: 0, lean: 0 })
  })

  it('la defensora retrocede en el sentido de alejamiento, sin deslizarse hacia el atacante', () => {
    for (let step = 0; step <= 100; step += 1) {
      expect(combatPose('recoil', step / 100).reach).toBeGreaterThanOrEqual(0)
    }
    expect(combatPose('recoil', 1)).toEqual({ reach: 0, lift: 0, lean: 0 })
  })

  it('no hay saltos de posición al pasar de preparación a impacto y recuperación', () => {
    for (const t of [0.2, 0.46]) {
      expect(Math.abs(combatPose('lunge', t - 0.0001).reach - combatPose('lunge', t + 0.0001).reach)).toBeLessThan(0.001)
    }
  })
  it('el atacante embiste en la dirección de su objetivo', () => {
    const map = impulsesForEvent(
      event({ type: 'attack', actorId: 'att', targetId: 'def', from: { x: 3, y: 4 }, to: { x: 3, y: 2 } }),
      board,
    )
    const lunge = map.get('att')
    expect(lunge?.kind).toBe('lunge')
    // El objetivo está en una fila menor: la embestida va hacia -Z.
    expect(lunge?.dz).toBeLessThan(0)
    expect(Math.abs(lunge?.dx ?? 1)).toBeLessThan(0.001)
  })

  it('contra el Nexo, sin casilla de destino, apunta al Nexo rival', () => {
    const map = impulsesForEvent(event({ type: 'attack', actorId: 'att', targetId: 'ai-nexus' }), board)
    expect(map.get('att')?.kind).toBe('lunge')
    expect(map.get('att')?.dz).toBeLessThan(0)
  })

  it('el golpeado retrocede alejándose de quien le pegó', () => {
    const map = impulsesForEvent(
      event({ type: 'damage', targetId: 'def', from: { x: 3, y: 4 }, to: { x: 3, y: 2 }, amount: 2 }),
      board,
    )
    const recoil = map.get('def')
    expect(recoil?.kind).toBe('recoil')
    // El golpe vino de una fila mayor: el retroceso continúa hacia -Z.
    expect(recoil?.dz).toBeLessThan(0)
  })

  it('sin origen marcado no se inventa una dirección rara', () => {
    const map = impulsesForEvent(event({ type: 'damage', targetId: 'def', to: { x: 3, y: 2 } }), board)
    const recoil = map.get('def')
    expect(recoil).toBeDefined()
    expect(Number.isFinite(recoil?.dx ?? NaN)).toBe(true)
    expect(Number.isFinite(recoil?.dz ?? NaN)).toBe(true)
  })

  it('los eventos que no son golpes no mueven a nadie', () => {
    expect(impulsesForEvent(event({ type: 'draw' }), board).size).toBe(0)
    expect(impulsesForEvent(event({ type: 'turn', actorId: 'att' }), board).size).toBe(0)
    expect(impulsesForEvent(undefined, board).size).toBe(0)
  })

  it('un id desconocido no rompe nada', () => {
    expect(impulsesForEvent(event({ type: 'attack', actorId: 'fantasma' }), board).size).toBe(0)
  })

  it('el golpe mortal se queda clavado más tiempo en el contacto', () => {
    const map = impulsesForEvent(event({ type: 'attack', actorId: 'att', targetId: 'def', to: { x: 3, y: 2 } }), board, new Set(['def']))
    expect(map.get('att')?.lethal).toBe(true)
    // En 0,62 el golpe normal ya se retira y el remate sigue en el contacto.
    expect(combatPose('lunge', 0.62, 1, true).reach).toBeGreaterThan(0.495)
    expect(combatPose('lunge', 0.62, 1, true).reach - combatPose('lunge', 0.62, 1, false).reach).toBeGreaterThan(0.01)
    expect(combatPose('lunge', 1, 1, true)).toEqual({ reach: 0, lift: 0, lean: 0 })
  })
})
