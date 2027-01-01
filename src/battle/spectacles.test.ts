import { Box3, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { CARD_BY_ID, type AnimationEvent, type BoardPiece } from '../game'
import { ARRIVAL_END, arrivalMotion } from './arrivalMotion'
import { Place, type Part, type SetCue } from './arrivalStage'
import { SPECTACLE_SPELLS, spectacleOf, type SpectacleId } from './emblematicSpells'
import { SPECTACLES, type SpectacleCue } from './spectacles'
import { spectacleTargets } from './SpellSpectacle'
import { placed } from './stageCast'

const SPELLS = Object.keys(SPECTACLE_SPELLS) as SpectacleId[]
/** Mesa llena: seis criaturas y el comandante repartidos por el campo de enfrente, con las dos orillas. */
const crowd = (side: 1 | -1) => [[-3.22, -3.22], [-1.38, -2.3], [0.46, -0.46], [1.38, -2.3], [3.22, -1.38], [2.3, -3.22], [-0.46, 0.46]].map(([x, z]) => ({ x: x!, z: z! * side, high: 0 }))
const CASTS: readonly SpectacleCue[] = [{ side: 1, sites: [] }, { side: 1, sites: crowd(1) }, { side: -1, sites: crowd(-1) }]
const rest = arrivalMotion('fury', ARRIVAL_END, false)
const now = ({ side }: SpectacleCue): SetCue => ({ side, hand: 1, card: rest, path: () => rest })
const each = (parts: readonly Part[], t: number, cue: SpectacleCue, look: (part: Part, place: Place, which: number, i: number) => void) => {
  const place = new Place(), seen = now(cue)
  parts.forEach((part, which) => {
    if (part.kind === 'slab') return
    for (let i = 0; i < part.count; i += 1) { part.place(t, i, place.clear(), seen); if (place.shown) look(part, place, which, i) }
  })
}

describe('conjuros que barren la mesa', () => {
  it('son el hechizo estrella de su pueblo', () => {
    for (const spell of SPELLS) expect(CARD_BY_ID[spell]).toMatchObject({ type: 'instant', faction: SPECTACLE_SPELLS[spell].faction })
    expect(spectacleOf('marea-viva')).toBe('marea-viva')
    expect(spectacleOf('constructor')).toBeUndefined()
  })

  it.each(SPELLS)('%s: ninguna pieza se pierde ni sale disparada', (spell) => {
    const wrong: string[] = []
    for (const cue of CASTS) {
      const parts = SPECTACLES[spell](cue)
      for (let t = 0; t <= ARRIVAL_END; t += 0.05) each(parts, t, cue, (part, place, which, i) => {
        const numbers = [place.x, place.y, place.z, place.yaw, place.pitch, place.roll, place.spin, place.tipped, place.tipAngle, place.sx, place.sy, place.sz, place.red, place.green, place.blue, place.alpha]
        if (!numbers.every(Number.isFinite) || Math.abs(place.x) > 9 || Math.abs(place.z) > 10 || place.y > 8) wrong.push(`${part.kind} ${which}·${i} en ${t.toFixed(2)}: ${place.x.toFixed(2)}, ${place.y.toFixed(2)}, ${place.z.toFixed(2)}`)
      })
    }
    expect(wrong.slice(0, 5)).toEqual([])
  })

  it.each(SPELLS)('%s: alcanza a cada herido antes de que salga su daño', (spell) => {
    for (const cue of CASTS) {
      const parts = SPECTACLES[spell](cue), reached = new Set<number>()
      for (let t = 0; t <= 1; t += 0.02) each(parts, t, cue, (part, place) => {
        if (part.kind !== 'solid' && place.alpha < 0.3) return
        cue.sites.forEach((site, n) => { if (place.y > 0.02 && place.y < 2 && Math.hypot(place.x - site.x, place.z - site.z) < 0.55) reached.add(n) })
      })
      expect(reached.size, `lado ${cue.side}`).toBe(cue.sites.length)
    }
  })

  it.each(SPELLS)('%s: al acabar no queda nada en la mesa', (spell) => {
    const box = new Box3(), left: string[] = [], t = ARRIVAL_END - 0.01
    for (const cue of CASTS) each(SPECTACLES[spell](cue), t, cue, (part, place, which, i) => {
      if (part.kind === 'solid' && (part.worn?.(t) ?? 0) >= 1 || part.kind === 'veil' && place.alpha < 0.05 || part.kind === 'pit' || part.kind === 'slab') return
      const shape = part.model()
      shape.computeBoundingBox()
      const size = box.copy(shape.boundingBox!).applyMatrix4(placed(place)).getSize(new Vector3()).length()
      if (box.max.y > 0.05 && size > 0.05) left.push(`${part.kind} ${which}·${i}: alto ${box.max.y.toFixed(2)}, tamaño ${size.toFixed(2)}`)
    })
    expect(left.slice(0, 5)).toEqual([])
  })

  it('con la mesa llena tampoco cuestan más que una entrada', () => {
    for (const spell of SPELLS) {
      const parts = SPECTACLES[spell](CASTS[1]!)
      expect(parts.length, spell).toBeLessThanOrEqual(22)
      expect(parts.reduce((sum, part) => sum + part.count, 0), spell).toBeLessThanOrEqual(1700)
    }
  })

  it('por internet no llega a quién hizo daño: son las unidades de enfrente', () => {
    const event: AnimationEvent = { id: 'ola', type: 'spell', actorId: 'player', durationMs: 420, cast: { kind: 'spell', sourceId: 'marea-viva' } }
    const piece = (cardId: string, owner: 'player' | 'ai', x: number) => ({ instanceId: `${cardId}-${x}`, cardId, owner, position: { x, y: 2 } }) as unknown as BoardPiece
    const board = [piece('tejedora-de-algas', 'player', 1), piece('cazador-de-lapones', 'ai', 2), piece('casa-de-troncos', 'ai', 3)]
    expect(spectacleTargets(event, undefined, board)).toEqual([{ x: 2, y: 2 }])
    // Con el detalle, solo a quien de verdad le pasó algo, y donde estaba antes de que lo empujaran.
    const impact = { nexus: {}, pieces: [
      { instanceId: 'a', cardId: 'cazador-de-lapones', owner: 'ai', position: { x: 2, y: 1 }, movedFrom: { x: 2, y: 2 }, changes: [{ label: '−2 Vida', tone: 'harm' }] },
      { instanceId: 'b', cardId: 'tejedora-de-algas', owner: 'player', position: { x: 1, y: 2 }, changes: [{ label: '+1 Vida', tone: 'boon' }] },
    ] } as const
    expect(spectacleTargets(event, impact, board)).toEqual([{ x: 2, y: 2 }])
  })
})
