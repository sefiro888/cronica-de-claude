import { Box3, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { BATTLE_CARD_BY_ID, commanderCardId, COMMANDERS, FACTIONS, type AnimationEvent } from '../game'
import { ARRIVAL_END, arrivalMotion, type ArrivalCue } from './arrivalMotion'
import { arrivalCue, arrivalPeople } from './ArrivalScene'
import { ARRIVAL_SETS, HASTE, honoursOf } from './arrivalSets'
import { placed } from './stageCast'
import { Place, type Part, type SetCue } from './arrivalStage'

const PEOPLES = FACTIONS.map(({ id }) => id)
const CUES: readonly ArrivalCue[] = [{ side: 1, hand: 1 }, { side: -1, hand: -1 }]
const at = (people: typeof PEOPLES[number], cue: ArrivalCue, t: number): SetCue => {
  const path = (when: number) => arrivalMotion(people, when, false, cue)
  return { ...cue, card: path(t), path }
}
/** Cuántas piezas mueve una parte: una losa rota se cuenta trozo a trozo. */
const pieces = (part: Part) => (part.kind === 'slab' ? part.shards().length : part.count)
const put = (part: Part, t: number, i: number, place: Place, now: SetCue) => (part.kind === 'slab' ? part.place(t, part.shards()[i]!, i, place.clear(), now) : part.place(t, i, place.clear(), now))

describe('puesta en escena de cada entrada', () => {
  it.each(PEOPLES)('%s: ninguna pieza se pierde ni sale del encuadre', (people) => {
    const place = new Place()
    const wrong: string[] = []
    for (const cue of CUES) for (let t = 0; t <= ARRIVAL_END; t += 0.02) {
      const now = at(people, cue, t)
      ARRIVAL_SETS[people].parts.forEach((part, which) => {
        for (let i = 0; i < pieces(part); i += 1) {
          put(part, t, i, place, now)
          if (!place.shown) continue
          const numbers = [place.x, place.y, place.z, place.yaw, place.pitch, place.roll, place.spin, place.tipped, place.tipAngle, place.sx, place.sy, place.sz, place.red, place.green, place.blue, place.alpha]
          if (!numbers.every(Number.isFinite) || Math.hypot(place.x, place.z) > 4.5 || place.y > 8) wrong.push(`${part.kind} ${which}·${i} en ${t.toFixed(2)}: ${place.x.toFixed(2)}, ${place.y.toFixed(2)}, ${place.z.toFixed(2)}`)
        }
      })
    }
    expect(wrong.slice(0, 5)).toEqual([])
  })

  it.each(PEOPLES)('%s: al acabar todo se ha hundido, encogido, deshecho o apagado', (people) => {
    const place = new Place(), box = new Box3(), left: string[] = []
    for (const cue of CUES) {
      const t = ARRIVAL_END - 0.01, now = at(people, cue, t)
      ARRIVAL_SETS[people].parts.forEach((part, which) => {
        if ((part.kind === 'solid' && (part.worn?.(t) ?? 0) >= 1) || (part.kind === 'pit' && part.open(t) < 0.01)) return
        for (let i = 0; i < pieces(part); i += 1) {
          put(part, t, i, place, now)
          if (!place.shown || (part.kind === 'veil' && place.alpha < 0.05)) continue
          const shape = part.kind === 'slab' ? part.shards()[i]!.geometry : part.kind === 'pit' ? undefined : part.model()
          shape?.computeBoundingBox()
          const size = shape ? box.copy(shape.boundingBox!).applyMatrix4(placed(place)).getSize(new Vector3()).length() : 1, high = shape ? box.max.y : 1
          if (high > 0.05 && size > 0.05) left.push(`${part.kind} ${which}·${i}: alto ${high.toFixed(2)}, tamaño ${size.toFixed(2)}`)
        }
      })
    }
    expect(left.slice(0, 5)).toEqual([])
  })

  it('lo que añaden la rareza y el Impulso también se apaga a tiempo', () => {
    const place = new Place(), t = ARRIVAL_END - 0.01, left: string[] = []
    for (const part of [...honoursOf('mythic', '#ff8800'), ...honoursOf('rare', '#ff8800'), ...honoursOf('uncommon', '#ff8800'), ...HASTE]) {
      for (let i = 0; i < part.count; i += 1) {
        part.place(t, i, place.clear(), at('fury', CUES[0]!, t))
        if (place.shown && place.alpha >= 0.05) left.push(`${part.order}·${i}: ${place.alpha.toFixed(2)}`)
      }
    }
    expect(left).toEqual([])
  })

  it('no carga la mesa: cada materia va por lotes y hay un tope de dibujos', () => {
    for (const people of PEOPLES) {
      const { parts } = ARRIVAL_SETS[people]
      // Cada parte es un dibujo y cada trozo de losa otro; con sombra, el doble. Con más, una entrada costaba lo que una mesa llena.
      const draws = parts.reduce((sum, part) => sum + (part.kind === 'slab' ? part.shards().length : 1), 0)
      expect(draws, people).toBeLessThanOrEqual(52)
      expect(parts.length, people).toBeLessThanOrEqual(22)
      const copies = parts.filter((part) => part.kind === 'solid').reduce((sum, part) => sum + part.count, 0)
      expect(copies, people).toBeLessThanOrEqual(120)
    }
  })

  it('ningún pueblo llega con lo mismo que otro', () => {
    const own = PEOPLES.map((people) => [people, new Set(ARRIVAL_SETS[people].parts.flatMap((part) => (part.kind === 'solid' || part.kind === 'veil' ? [part.model] : [])))] as const)
    for (const [people, models] of own) {
      const shared = own.filter(([other]) => other !== people)
      expect([...models].some((model) => shared.every(([, others]) => !others.has(model))), people).toBe(true)
    }
  })
})

describe('quién llega con escena', () => {
  const summon = (event: Partial<AnimationEvent>): AnimationEvent => ({ id: 'llega', type: 'summon', durationMs: 440, to: { x: 3, y: 4 }, ...event })
  const unit = Object.values(BATTLE_CARD_BY_ID).find((card) => card.type === 'unit' && card.faction === 'duna')!
  const structure = Object.values(BATTLE_CARD_BY_ID).find((card) => card.type === 'structure')!

  it('las unidades, cada una con la de su pueblo', () => {
    expect(arrivalPeople(summon({}), unit.id)).toBe('duna')
    // Los zombis de la Plaga no traen carta en el suceso, pero sí pueblo.
    expect(arrivalPeople(summon({ faction: 'plaga' }), undefined)).toBe('plaga')
  })

  it('los treinta comandantes, que no dicen su pueblo en el suceso', () => {
    for (const commander of COMMANDERS) expect(arrivalPeople(summon({}), commanderCardId(commander.id)), commander.id).toBe(commander.faction)
  })

  it('las estructuras se construyen y el aura del Vacío solo avisa', () => {
    expect(arrivalPeople(summon({ faction: structure.faction }), structure.id)).toBeUndefined()
    expect(arrivalPeople(summon({ effectId: 'commander-void-aura', faction: 'void' }), unit.id)).toBeUndefined()
    expect(arrivalPeople(summon({ type: 'move' }), unit.id)).toBeUndefined()
  })

  it('el invitado ve el centro de la mesa del otro lado', () => {
    expect(arrivalCue({ x: 1, y: 5 }, true, false)).toEqual({ side: 1, hand: 1 })
    expect(arrivalCue({ x: 1, y: 5 }, false, true)).toEqual({ side: -1, hand: -1 })
    expect(arrivalCue({ x: 6, y: 2 }, true, true)).toEqual({ side: 1, hand: 1 })
  })
})
