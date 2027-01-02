import { Box3, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { FACTIONS, type AnimationEvent, type BoardPiece } from '../game'
import { aidsOf, drawnBy, pulledBy, tollOf, usualAid } from './aidFx'
import { AID_KINDS, aidParts, drawnPose, drawParts, fireworkParts, shoveParts, tollParts, undertowParts } from './aidScenes'
import { ARRIVAL_END, arrivalMotion } from './arrivalMotion'
import { Place, type Part, type SetCue } from './arrivalStage'
import type { CastImpact } from './castImpact'
import { damageKind } from './creatureFx'
import { HIT_KINDS, hitParts } from './hitScenes'
import { MATTER_KINDS, matterParts } from './matterScenes'
import { hitKindOf, hitWeight } from './Moments'
import type { CombatExchange } from './presentation'
import { placed } from './stageCast'
import { justArrived, traitsIn } from './traitFx'
import { GUARD_HIT, TRAIT_KINDS, traitParts } from './traitScenes'

const rest = arrivalMotion('fury', ARRIVAL_END, false)
const still: SetCue = { side: 1, hand: 1, card: rest, path: () => rest }
const WAYS = [[1, 0], [0, 1], [0, -1], [-0.7, 0.7]] as const
/** La mesa entera, de Nexo a Nexo, medida en cartas. */
const ACROSS = 7
const PEOPLES = FACTIONS.map(({ id }) => id)
/** Nombre, escenas, hasta dónde puede llegar una pieza y cuántas puede llevar. */
type Casts = readonly (readonly Part[])[]
const scenes: [name: string, casts: Casts, reach: number, most: number][] = ([
  ...AID_KINDS.map((kind) => [`ayuda: ${kind}`, PEOPLES.flatMap((people, i) => { const [dx, dz] = WAYS[i % WAYS.length]!; return [false, true].map((nexus) => aidParts(kind, { people, nexus, dx, dz, far: i % 3 ? ACROSS : 0, way: i % 2 ? 1 : -1, many: false })) })] as const),
  ['robar', PEOPLES.flatMap((people, i) => [drawParts(people, 1 + i % 4, i % 2 ? 1 : -1, i % 3 === 0)])],
  // Es un solo conjuro y cae de uno en uno: puede gastar más que lo que sale sobre ocho cartas a la vez.
  ['cohetes', WAYS.map(([dx, dz]) => fireworkParts({ dx, dz, far: ACROSS })), undefined, 1100],
  ['peaje', WAYS.map(([dx, dz]) => tollParts({ dx, dz, far: ACROSS }))],
  ['empujón', [1, 3, ACROSS].flatMap((far) => WAYS.map(([dx, dz]) => shoveParts({ dx, dz, far })))],
  ['resaca', [undertowParts()]],
  ...MATTER_KINDS.map((kind) => [`materia: ${kind}`, (['jet', 'sky', 'burst'] as const).flatMap((way) => [true, false].flatMap((duel) => WAYS.map(([dx, dz]) => matterParts(kind, { dx, dz, far: way === 'burst' ? 0 : ACROSS, way, weight: 1, duel, light: false })))), undefined, 820] as const),
  ...HIT_KINDS.map((kind) => [`golpe: ${kind}`, WAYS.flatMap(([dx, dz]) => [0, 1].map((weight) => hitParts(kind, { dx, dz, weight, body: 'flesh' })))] as const),
  ...TRAIT_KINDS.map((kind) => [`habilidad: ${kind}`, WAYS.flatMap(([dx, dz]) => [traitParts(kind, { dx, dz, far: 2, duel: false }), traitParts(kind, { dx, dz, far: 3, duel: true })])] as const),
] as readonly (readonly [string, Casts, number?, number?])[]).map(([name, casts, reach = ACROSS + 2, most = 560]) => [name, casts, reach, most])
const each = (parts: readonly Part[], t: number, look: (part: Part, place: Place, which: number, i: number) => void) => {
  const place = new Place()
  parts.forEach((part, which) => {
    if (part.kind === 'slab') return
    for (let i = 0; i < part.count; i += 1) { part.place(t, i, place.clear(), still); if (place.shown) look(part, place, which, i) }
  })
}

describe('escenas cortas sobre una carta', () => {
  it.each(scenes)('%s: ninguna pieza se pierde ni sale disparada', (_name, casts, reach) => {
    const wrong: string[] = []
    for (const parts of casts) for (let t = 0; t <= ARRIVAL_END; t += 0.05) each(parts, t, (part, place, which, i) => {
      const numbers = [place.x, place.y, place.z, place.yaw, place.pitch, place.roll, place.spin, place.sx, place.sy, place.sz, place.red, place.green, place.blue, place.alpha]
      if (!numbers.every(Number.isFinite) || Math.hypot(place.x, place.z) > reach || place.y > 4) wrong.push(`${part.kind} ${which}·${i} en ${t.toFixed(2)}`)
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

  it.each(scenes)('%s: no cuesta más que la entrada de un pueblo', (_name, casts, _reach, most) => {
    for (const parts of casts) {
      expect(parts.length).toBeLessThanOrEqual(20)
      expect(parts.reduce((sum, { count }) => sum + count, 0)).toBeLessThanOrEqual(most)
    }
  })
})

describe('qué ayuda se cuenta y sobre quién', () => {
  const cast = (sourceId: string, over: Partial<AnimationEvent> = {}) => ({ id: 'x', type: 'spell', durationMs: 756, actorId: 'player', cast: { kind: 'spell', sourceId }, ...over }) as AnimationEvent
  const touched = (owner: 'player' | 'ai', label: string, tone: 'boon' | 'harm' | 'neutral', over: object = {}) => ({ instanceId: `${owner}-${label}`, cardId: 'rodelero', owner, position: { x: 2, y: 5 }, changes: [{ label, tone }], ...over })
  const impact = (pieces: readonly object[], nexus: object = {}) => ({ pieces, nexus }) as unknown as CastImpact

  it('se lee de lo que cambió: la Vida se cura, el Escudo protege y al rival no se le ayuda', () => {
    const kinds = (label: string, glossaryId?: string) => aidsOf(cast('savia-restauradora'), impact([{ ...touched('player', label, 'boon'), changes: [{ label, tone: 'boon', glossaryId }] }])).map(({ kind }) => kind)
    expect(kinds('+2 Vida')).toEqual(['mend'])
    expect(kinds('Escudo 2', 'escudo')).toEqual(['ward'])
    expect(kinds('+Impulso', 'impulso')).toEqual(['stride'])
    expect(kinds('+2 Ataque')).toEqual(['might'])
    expect(aidsOf(cast('savia-restauradora'), impact([touched('ai', '−3 Vida', 'harm')]))).toEqual([])
    expect(aidsOf(cast('savia-restauradora'), impact([], { player: 5 })).map(({ kind, cell }) => [kind, cell])).toEqual([['mend', undefined]])
  })
  it('como mucho ocho a la vez', () => {
    expect(aidsOf(cast('savia-restauradora'), impact(Array.from({ length: 12 }, () => touched('player', '+1 Vida', 'boon'))))).toHaveLength(8)
  })
  it('sin nada que leer, para lo que sirve la carta', () => {
    expect(usualAid({ kind: 'spell', sourceId: 'corsarios-abordaje-entre-brumas' })).toBe('mist')
    expect(usualAid({ kind: 'spell', sourceId: 'hongos-espora-protectora' })).toBe('ward')
    expect(aidsOf(cast('hongos-espora-protectora', { to: { x: 2, y: 5 } })).map(({ kind }) => kind)).toEqual(['ward'])
  })
  it('enseña tantas cartas como se roban, y se van hacia su dueño', () => {
    expect(drawnBy(cast('corsarios-tesoro-del-naufragio'))).toEqual({ count: 2, peek: false })
    expect(drawnBy(cast('fuegos-de-artificio'))).toBeUndefined()
    expect(drawnPose(1.1, 0, 2, 1, false)!.z).toBeGreaterThan(0.5)
    expect(drawnPose(1.1, 0, 2, -1, false)!.z).toBeLessThan(-0.5)
  })
  it('el peaje, solo si al Nexo rival le costó Vida; el agua, solo la de la Marea', () => {
    expect(tollOf(cast('peaje-del-abismo'), impact([], { ai: -2 }))).toBe('ai-nexus')
    expect(tollOf(cast('peaje-del-abismo'), impact([], { player: 2 }))).toBeUndefined()
    const pushed = impact([touched('ai', 'Desplazada', 'neutral', { movedFrom: { x: 4, y: 3 } })])
    expect(pulledBy(cast('resaca-subita'), pushed)).toEqual([{ x: 4, y: 3 }])
    expect(pulledBy(cast('savia-restauradora'), pushed)).toEqual([])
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
