import { Box3, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import type { AnimationEvent, BoardPiece } from '../game'
import { ARRIVAL_END, arrivalMotion } from './arrivalMotion'
import { Place, type Part, type SetCue } from './arrivalStage'
import { damageKind } from './creatureFx'
import { HIT_KINDS, hitParts } from './hitScenes'
import { hitKindOf, hitWeight } from './Moments'
import type { CombatExchange } from './presentation'
import { placed } from './stageCast'
import { justArrived, traitsIn } from './traitFx'
import { GUARD_HIT, TRAIT_KINDS, traitParts } from './traitScenes'

const rest = arrivalMotion('fury', ARRIVAL_END, false)
const still: SetCue = { side: 1, hand: 1, card: rest, path: () => rest }
const WAYS = [[1, 0], [0, 1], [0, -1], [-0.7, 0.7]] as const
const scenes: readonly (readonly [string, readonly (readonly Part[])[]])[] = [
  ...HIT_KINDS.map((kind) => [`golpe: ${kind}`, WAYS.flatMap(([dx, dz]) => [0, 1].map((weight) => hitParts(kind, { dx, dz, weight, body: 'flesh' })))] as const),
  ...TRAIT_KINDS.map((kind) => [`habilidad: ${kind}`, WAYS.flatMap(([dx, dz]) => [traitParts(kind, { dx, dz, far: 2, duel: false }), traitParts(kind, { dx, dz, far: 3, duel: true })])] as const),
]
const each = (parts: readonly Part[], t: number, look: (part: Part, place: Place, which: number, i: number) => void) => {
  const place = new Place()
  parts.forEach((part, which) => {
    if (part.kind === 'slab') return
    for (let i = 0; i < part.count; i += 1) { part.place(t, i, place.clear(), still); if (place.shown) look(part, place, which, i) }
  })
}

describe('escenas cortas sobre una carta', () => {
  it.each(scenes)('%s: ninguna pieza se pierde ni sale disparada', (_name, casts) => {
    const wrong: string[] = []
    for (const parts of casts) for (let t = 0; t <= ARRIVAL_END; t += 0.05) each(parts, t, (part, place, which, i) => {
      const numbers = [place.x, place.y, place.z, place.yaw, place.pitch, place.roll, place.spin, place.sx, place.sy, place.sz, place.red, place.green, place.blue, place.alpha]
      if (!numbers.every(Number.isFinite) || Math.hypot(place.x, place.z) > 5 || place.y > 4) wrong.push(`${part.kind} ${which}·${i} en ${t.toFixed(2)}`)
    })
    expect(wrong.slice(0, 5)).toEqual([])
  })

  it.each(scenes)('%s: al acabar no queda nada', (_name, casts) => {
    const box = new Box3(), left: string[] = [], t = ARRIVAL_END - 0.01
    for (const parts of casts) each(parts, t, (part, place, which, i) => {
      if (part.kind === 'solid' && (part.worn?.(t) ?? 0) >= 1 || part.kind === 'veil' && place.alpha < 0.05 || part.kind === 'pit' || part.kind === 'slab') return
      const shape = part.model()
      shape.computeBoundingBox()
      const size = box.copy(shape.boundingBox!).applyMatrix4(placed(place)).getSize(new Vector3()).length()
      if (box.max.y > 0.05 && size > 0.05) left.push(`${part.kind} ${which}·${i}: ${size.toFixed(2)}`)
    })
    expect(left.slice(0, 5)).toEqual([])
  })

  it.each(scenes)('%s: no cuesta más que la entrada de un pueblo', (_name, casts) => {
    for (const parts of casts) {
      expect(parts.length).toBeLessThanOrEqual(18)
      expect(parts.reduce((sum, { count }) => sum + count, 0)).toBeLessThanOrEqual(560)
    }
  })
})

describe('qué golpe se cuenta', () => {
  const hit = (event: Partial<AnimationEvent>) => ({ id: 'x', type: 'damage', durationMs: 400, amount: 3, ...event }) as AnimationEvent
  it('sin daño, la chapa; con daño, lo que es la carta que pega', () => {
    expect(hitKindOf(hit({ amount: 0 }))).toBe('nothing')
    expect(hitKindOf(hit({ cardId: 'congelacion-rapida' }))).toBe(damageKind(hit({ cardId: 'congelacion-rapida' })))
    expect(hitWeight(1)).toBe(0)
    expect(hitWeight(9)).toBe(1)
  })
})

describe('qué habilidades se cuentan en un duelo', () => {
  const piece = (over: Partial<BoardPiece> = {}) => ({ instanceId: 'a', enteredOnTurn: 1, position: { x: 0, y: 0 }, ...over }) as BoardPiece
  const duel = (attacker: object = {}, defender: object = {}) => ({
    key: 'd', phase: 'clash', attacker: { owner: 'player', piece: piece(), triggered: [], ...attacker }, defender: { owner: 'ai', piece: piece(), triggered: [], ...defender },
  }) as unknown as CombatExchange
  const kinds = (exchange: CombatExchange, turn?: number) => traitsIn(exchange, turn).map(({ kind, on }) => `${kind}:${on}`)

  it('solo cuando actúan y en el choque', () => {
    expect(kinds(duel({ triggered: ['pierce', 'stun'] }, { triggered: ['shield'] }))).toEqual(['shield:defender', 'pierce:defender', 'stun:defender'])
    expect(traitsIn({ ...duel({ triggered: ['pierce'] }), phase: 'aim' } as unknown as CombatExchange)).toEqual([])
    expect(traitsIn(undefined)).toEqual([])
  })
  it('Golpe veloz solo el turno en que entra: después no ha adelantado a nadie', () => {
    const swift = duel({ piece: piece({ enteredOnTurn: 4, grantedKeywords: ['swift-strike'] }) })
    expect(kinds(swift, 4)).toEqual(['swift:attacker'])
    expect(kinds(swift, 5)).toEqual([])
    expect(justArrived(undefined, undefined)).toBe(false)
  })
  it('el muro de la Guardia aguanta plantado hasta que le llega el golpe', () => {
    expect(GUARD_HIT).toBeGreaterThan(0.3)
    expect(kinds(duel({}, { piece: piece({ grantedGuard: 'round' }) }))).toEqual(['guard:defender'])
    expect(kinds(duel({}, { nexus: true, piece: piece({ grantedGuard: 'round' }) }))).toEqual([])
  })
})
