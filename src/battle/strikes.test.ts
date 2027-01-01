import { describe, expect, it } from 'vitest'
import type { BufferGeometry } from 'three'
import { BATTLE_CARD_BY_ID, CARD_BY_ID, COMMANDER_BY_ID, FACTIONS, type AnimationEvent, type CardDefinition } from '../game'
import { archeryFor, arrowOf, bowOf, spearFor, spearOf } from './archery'
import { bladeFor, bladeModel, crushFor, crushModel } from './armoury'
import { LOOSE } from './ArrowStrike'
import { attackKindFor, blowFor, gripFor, jawFor } from './attackStyle'
import { SPEAR_LOOSE } from './AttackStyles'
import { looseFeatherModel, plumageFor, shankModel, thighModel, toeModels, wingModel } from './birdModels'
import { HIT } from './elementShaders'
import { eventDuration, exchangeTiming } from './eventTiming'
import { factionBattleSignature } from './factionSignatures'
import { assignedEffect } from './elements'
import { JAW_LOOK, jawModel, type JawKind } from './jawModels'
import { mantisTint, pawFor, pawModels, pincerModels, shellFor } from './pawModels'
import { ownMatter, PEOPLE_STRIKE } from './peopleShaders'
import { castStrike, duelStrike, looseAt, markOfBlow, mattersOfAttack } from './strikeMatters'

const PREFERENCES = { animationSpeed: 1, reducedMotion: false, presentationPace: 'normal' } as const
const event = (fields: Partial<AnimationEvent>) => ({ id: 'event-1', type: 'damage', durationMs: 300, ...fields }) as AnimationEvent

describe('con qué golpea cada criatura', () => {
  it.each([
    ['lobo-salvaje', 'bite'], ['minotauros-heredero-del-asta-rota', 'gore'], ['cuervo-de-la-horca', 'peck'], ['avispon-del-horno-abierto', 'sting'],
    ['tigresa-de-la-diosa', 'claw'], ['berserker-de-la-pira', 'slash'], ['enanos-portador-del-gran-escudo', 'crush'],
    // Se llama devorador, pero en su ilustración todo son garras.
    ['devorador-de-ecos', 'claw'],
  ] as const)('%s → %s', (id, kind) => {
    expect(CARD_BY_ID[id], id).toBeDefined()
    expect(attackKindFor(CARD_BY_ID[id], true)).toBe(kind)
  })

  /** Con una sola boca, la del lobo, mordían también los zombis, los sapos y los dinosaurios. */
  it.each([
    ['lobo-salvaje', 'beast'], ['sabueso-tumba', 'beast'], ['raptor-emplumado', 'saurian'], ['tiranosaurio-rex-el-ultimo-rey', 'saurian'], ['cocodrilo-del-fango-profundo', 'saurian'],
    ['serpiente-del-rio-vivo', 'snake'], ['sanajeh-la-que-espera-en-el-nido', 'snake'], ['tiburon-del-canal-estrecho', 'shark'], ['xiphactinus-fauces-de-plata', 'shark'],
    ['mordedor-recien-alzado', 'undead'], ['vampiro-siniestro', 'undead'], ['sapo-de-la-charca-ciega', 'toad'], ['arana-de-escarcha-azul', 'spider'], ['devorador-entropico', 'maw'],
  ] as const)('%s muerde con boca de %s', (id, jaw) => {
    expect(CARD_BY_ID[id], id).toBeDefined()
    expect(blowFor(CARD_BY_ID[id]).kind).toBe('bite')
    expect(jawFor(CARD_BY_ID[id])).toBe(jaw)
  })

  it('todas las bocas se construyen enteras', () => {
    for (const kind of Object.keys(JAW_LOOK) as JawKind[]) for (const [part, geometry] of Object.entries(jawModel(kind))) {
      if (!geometry) continue
      const points = geometry.getAttribute('position')
      expect(points.count, `${kind} ${part}`).toBeGreaterThan(20)
      expect(Array.from(points.array as Float32Array).every(Number.isFinite), `${kind} ${part}`).toBe(true)
    }
  })

  /** El águila arañaba con la zarpa de un oso, y el cangrejo también. */
  it.each([
    ['roc-de-las-cumbres', 'talon'], ['condor-de-las-cinco-sombras', 'talon'], ['garuda-de-alas-de-sol', 'talon'], ['figura-comandante-odran-pastor-de-grifos', 'talon'],
    ['cangrejo-de-la-bodega-hundida', 'pincer'], ['cangrejo-del-hielo-invertido', 'pincer'], ['oso-forestal', 'paw'], ['licantropos-alfa-de-la-garganta', 'paw'],
  ] as const)('%s araña con %s', (id, grip) => {
    const beast = BATTLE_CARD_BY_ID[id]
    expect(beast, id).toBeDefined()
    expect(attackKindFor(beast, true)).toBe('claw')
    expect(gripFor(beast)).toBe(grip)
    expect(markOfBlow('claw', beast)).toBe(grip === 'talon' ? 'talon' : grip === 'pincer' ? 'crush' : 'claw')
  })

  it('la mantis corta con sus guadañas y las monturas cocean', () => {
    const mantises = Object.values(CARD_BY_ID).filter((card) => /mantis/.test(card.id))
    expect(mantises.length).toBeGreaterThanOrEqual(4)
    for (const mantis of mantises) expect([attackKindFor(mantis, true), bladeFor(mantis)], mantis.id).toEqual(['slash', 'mantis'])
    expect(new Set(mantises.map(mantisTint)).size).toBe(mantises.length)
    for (const id of ['pesadilla-mortal', 'pegaso-de-corinto']) expect([attackKindFor(CARD_BY_ID[id], true), crushFor(CARD_BY_ID[id])], id).toEqual(['crush', 'hoof'])
  })

  it('cada pueblo lleva su arma, y el nombre pesa más que el pueblo', () => {
    expect(bladeFor(CARD_BY_ID['berserker-de-la-pira'])).toBe('axe')
    expect(bladeFor({ id: 'guadana-espectral', faction: 'nature' })).toBe('scythe')
    expect(bladeFor({ id: 'una-cualquiera', faction: 'jade' })).toBe('katana')
    expect(bladeFor({ id: 'una-cualquiera', faction: 'tercios' })).toBe('rapier')
    expect(crushFor(CARD_BY_ID['enanos-portador-del-gran-escudo'])).toBe('hammer')
    // «Lohuecotitan» lleva «titan» dentro, pero es un saurópodo y pisa.
    expect(crushFor(CARD_BY_ID['lohuecotitan-el-gigante-de-cuenca'])).toBe('foot')
  })
})

/** Cartas y comandantes que usan este golpe, sea al atacar o con su hechizo. */
const everyone = [...Object.values(BATTLE_CARD_BY_ID), ...Object.values(COMMANDER_BY_ID)]
const using = (kind: string) => everyone.filter((source) => {
  const striker = source as Partial<CardDefinition> & Pick<CardDefinition, 'id'>
  return assignedEffect(striker.id) === kind || (striker.attack !== undefined && attackKindFor(striker as CardDefinition, (striker.range ?? 1) <= 1) === kind)
}) as readonly CardDefinition[]
const whole = (geometry: BufferGeometry, name: string) => {
  const points = geometry.getAttribute('position').array as Float32Array
  expect(points.length, name).toBeGreaterThan(60)
  expect(Array.from(points).every(Number.isFinite), name).toBe(true)
  expect(geometry.getAttribute('color'), name).toBeDefined()
}

describe('quien dispara y quien araña', () => {
  it('no hay dos pueblos con el mismo arco ni con la misma lanza', () => {
    for (const [kind, lookOf] of [['arrow', archeryFor], ['spear', spearFor]] as const) {
      const byPeople = new Map<unknown, Set<string>>()
      for (const source of using(kind)) { const look = lookOf(source); byPeople.set(look, (byPeople.get(look) ?? new Set()).add(source.faction)) }
      expect(byPeople.size, kind).toBeGreaterThanOrEqual(10)
      for (const peoples of byPeople.values()) expect([...peoples], kind).toHaveLength(1)
    }
  })

  it('las aves no comparten plumaje ni las fieras pelaje', () => {
    const clawed = using('claw').filter((card) => card.attack !== undefined)
    expect(new Set(clawed.filter((card) => gripFor(card) === 'talon').map(plumageFor)).size).toBeGreaterThanOrEqual(8)
    expect(new Set(clawed.filter((card) => gripFor(card) === 'paw').map(pawFor)).size).toBeGreaterThanOrEqual(14)
    expect(new Set(clawed.filter((card) => gripFor(card) === 'pincer').map(shellFor)).size).toBe(4)
  })

  it('todas las armas y garras se construyen enteras', () => {
    for (const source of using('arrow')) { const { bow, arrow } = archeryFor(source); whole(bowOf(bow), source.id); whole(arrowOf(arrow), source.id) }
    for (const source of using('spear')) whole(spearOf(spearFor(source)), source.id)
    for (const source of using('claw')) for (const part of gripFor(source) === 'pincer' ? pincerModels(shellFor(source)) : pawModels(pawFor(source))) whole(part, source.id)
    for (const part of [wingModel(), thighModel(), shankModel(), ...toeModels(), looseFeatherModel(), bladeModel('mantis'), crushModel('hoof')]) whole(part, 'ave, mantis y casco')
  })

  /** La carta grande se echa hacia delante al soltar: con otro número, la flecha salía sola. */
  it('la carta suelta la flecha y la lanza a la vez que el dibujo', () => {
    expect(looseAt('arrow')).toBe(LOOSE)
    expect(looseAt('spear')).toBe(SPEAR_LOOSE)
  })
})

describe('cada pueblo con su propia versión', () => {
  it('los treinta tienen lo suyo y ninguno copia a otro', () => {
    const emblems = new Set<string>()
    const ribbons = new Set<string>()
    const motes = new Set<string>()
    for (const { id, name } of FACTIONS) {
      const strike = PEOPLE_STRIKE[id]
      expect(strike, name).toBeDefined()
      ribbons.add(strike.ribbon); motes.add(strike.mote)
      emblems.add(factionBattleSignature(id).motif)
    }
    expect(FACTIONS).toHaveLength(30)
    expect([ribbons.size, motes.size, emblems.size]).toEqual([30, 30, 30])
  })

  it('lo que aprobó el propietario: el fuego de Furia no es el de los Genios', () => {
    expect(ownMatter('fury', 'fire')).toBeDefined()
    expect(ownMatter('genios', 'fire')).toBeDefined()
    expect(ownMatter('fury', 'fire')).not.toEqual(ownMatter('genios', 'fire'))
    expect(ownMatter(undefined, 'fire')).toBeUndefined()
  })
})

describe('el golpe y las cartas grandes van con el mismo reloj', () => {
  it('cuerpo a cuerpo toca antes que un disparo, y el remate se hace esperar', () => {
    const near = duelStrike('bite', 570, { melee: true })
    const far = duelStrike('fire', 800, { melee: false })
    expect(near.hitMs).toBeLessThan(570)
    expect(far.hitMs).toBeLessThan(800)
    expect(near.totalMs * near.hitAt).toBeCloseTo(near.hitMs, -1)
    expect(duelStrike('bite', 570, { melee: true, finisher: true }).hitMs).toBeGreaterThan(near.hitMs)
  })

  it('la respuesta de quien defiende sale a tiempo para caer con su daño', () => {
    const attack = event({ id: 'event-1', type: 'attack', actorId: 'a', targetId: 'b', durationMs: 570 })
    const hurt = event({ id: 'event-2', actorId: 'a', targetId: 'b' })
    const answer = event({ id: 'event-3', actorId: 'b', targetId: 'a', retaliation: true } as Partial<AnimationEvent>)
    const { strikeMs, counterMs } = exchangeTiming(attack, [hurt, answer], PREFERENCES)
    expect(strikeMs).toBe(eventDuration(attack, PREFERENCES))
    expect(counterMs).toBe(strikeMs + eventDuration(hurt, PREFERENCES))
    expect(exchangeTiming(attack, [hurt], PREFERENCES).counterMs).toBeUndefined()
  })

  it('la carta lanzada suelta su golpe cuando ya se ha leído y antes de irse', () => {
    const card = CARD_BY_ID['prision-glacial'] as CardDefinition
    for (const durationMs of [800, 1500, 2500, 3200, 5000]) {
      const strike = castStrike({ card, kind: 'spell', target: { label: 'Gólem Azur', cardId: 'golem-azur' }, durationMs })
      expect(strike.effect).toBe('frost')
      expect(strike.aimed).toBe(true)
      expect(strike.startMs, String(durationMs)).toBeGreaterThan(0)
      // La carta empieza a marcharse al 86 %: para entonces el golpe ya ha llegado.
      expect(strike.hitMs / durationMs).toBeLessThan(0.86)
      expect(strike.startMs + strike.totalMs * HIT).toBeCloseTo(strike.hitMs, -1)
    }
  })

  it('un poder usa lo de su comandante y una torre recién puesta no dispara', () => {
    const power = { ...CARD_BY_ID['prision-glacial'], id: 'kaela-corazon-caldera-power' } as CardDefinition
    expect(castStrike({ card: power, kind: 'power', durationMs: 2500 })).toMatchObject({ sourceId: 'kaela-corazon-caldera', effect: 'fire', aimed: false })
    const tower = Object.values(CARD_BY_ID).find((card) => card.type === 'structure')!
    expect(castStrike({ card: tower, kind: 'structure', durationMs: 2500 }).effect).toBeUndefined()
  })

  it('prepara la marca del golpe además de lo que lleva encima', () => {
    expect(mattersOfAttack(CARD_BY_ID['lobo-salvaje'], true)).toContain('bite')
    expect(mattersOfAttack(CARD_BY_ID['minotauros-heredero-del-asta-rota'], true)).toContain('pierce')
  })
})
