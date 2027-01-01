import { describe, expect, it } from 'vitest'
import { CARD_BY_ID, COMMANDER_BY_ID, COMMANDERS } from '../game'
import { breathElementFor } from './attackStyle'
import { assignedEffect, ELEMENTS, fallsFromSky, isElement } from './elements'
import { dustFragment, dustVertex, ELEMENT_LOOK, groundFragment, ribbonFragment } from './elementShaders'
import { spellKindFor } from './spellStyle'
import { mattersOf } from './strikeMatters'

const cardOf = (id: string) => CARD_BY_ID[id]

/** Los que golpean o frenan: los demás (curar, robar, mejorar) tienen su propia escena. */
const HARMFUL = new Set(['fireball', 'bolt', 'storm', 'frost', 'judgement'])

describe('de qué está hecho lo que lanza cada carta', () => {
  it('ninguna unidad a distancia se queda sin su efecto', () => {
    const missing = Object.values(CARD_BY_ID).filter((card) => card.type === 'unit' && (card.range ?? 1) > 1 && !assignedEffect(card.id))
    expect(missing.map((card) => card.id)).toEqual([])
  })

  it('ningún hechizo ni poder que haga daño o frene se queda sin su efecto', () => {
    const spells = Object.values(CARD_BY_ID).filter((card) => card.type !== 'unit' && card.type !== 'mana' && card.type !== 'structure')
      .filter((card) => HARMFUL.has(spellKindFor(card.id)) && !assignedEffect(card.id)).map((card) => card.id)
    const powers = COMMANDERS.filter((commander) => HARMFUL.has(spellKindFor(commander.id, 'power')) && !assignedEffect(commander.id)).map((commander) => commander.id)
    expect([...spells, ...powers]).toEqual([])
  })

  it('lo que pidió el propietario: el rayo es rayo, el fuego es fuego y cada dragón echa lo suyo', () => {
    for (const id of ['rayo-del-olimpo', 'sobrecarga', 'genios-corte-del-relampago']) expect(assignedEffect(id), id).toBe('lightning')
    for (const id of ['erupcion-volcanica', 'ofrenda-de-fuego']) expect(assignedEffect(id), id).toBe('fire')
    expect(assignedEffect('tormenta-de-arena')).toBe('sand')
    expect(assignedEffect('mordisco-infeccioso')).toBe('poison')
    expect(breathElementFor(CARD_BY_ID['dragon-escarcha'])).toBe('frost')
    expect(breathElementFor(CARD_BY_ID['dragon-del-rio-amarillo'])).toBe('water')
    expect(breathElementFor(CARD_BY_ID['dragon-caldera'])).toBe('fire')
  })

  it('un arquero dispara flechas y quien no lleva arco, no', () => {
    const archers = Object.values(CARD_BY_ID).filter((card) => card.type === 'unit' && (card.range ?? 1) > 1 && /^arquer/i.test(card.name))
    expect(archers.length).toBeGreaterThan(8)
    for (const card of archers) expect(assignedEffect(card.id), card.name).toBe('arrow')
    for (const id of ['medica-de-la-peste', 'sacerdote-solar', 'nigromante-oscuro']) if (CARD_BY_ID[id]) expect(assignedEffect(id), id).not.toBe('arrow')
  })

  it('prepara también lo que levanta una bomba al caer', () => {
    expect([...mattersOf(['mecha-corta'], cardOf)].sort()).toEqual(['fire', 'smoke'])
    expect(mattersOf(['rayo-del-olimpo', 'sobrecarga'], cardOf)).toEqual(['lightning'])
    expect(mattersOf(['no-existe'], cardOf)).toEqual([])
  })

  it('un rayo cae siempre del cielo; el veneno sale de quien lo lanza', () => {
    expect(fallsFromSky('lightning', 1)).toBe(true)
    expect(fallsFromSky('fire', 1)).toBe(false)
    expect(fallsFromSky('fire', 3)).toBe(true)
    expect(fallsFromSky('poison', 3)).toBe(false)
  })

  it('cada elemento trae su color y sus cuatro programas completos', () => {
    for (const element of ELEMENTS) {
      expect(isElement(element)).toBe(true)
      expect(ELEMENT_LOOK[element].shed, element).toBeLessThanOrEqual(0.4)
      for (const source of [ribbonFragment(element), groundFragment(element), dustFragment(element), dustVertex(element)]) expect(source, element).not.toMatch(/undefined|NaN/)
    }
  })

  it('no nombra cartas que ya no existen', () => {
    // Un nombre mal escrito no da error: la carta se queda con el efecto de su pueblo y nadie se entera.
    for (const id of Object.keys(CARD_BY_ID)) if (assignedEffect(id)) expect(CARD_BY_ID[id] ?? COMMANDER_BY_ID[id]).toBeDefined()
  })
})
