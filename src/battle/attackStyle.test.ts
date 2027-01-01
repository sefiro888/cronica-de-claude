import { describe, expect, it } from 'vitest'
import { CARD_BY_ID } from '../game'
import { attackKindFor, attackWeight, type AttackKind } from './attackStyle'

const card = (subtype: string, faction = 'nature', attack = 2, range = 1) =>
  ({ id: 'de-prueba', subtype, faction, attack, range }) as Parameters<typeof attackKindFor>[0]

describe('attackKindFor', () => {
  it('cuerpo a cuerpo, cada tipo de criatura golpea a su manera', () => {
    expect(attackKindFor(card('Humanoide'), true)).toBe('slash')
    expect(attackKindFor(card('Bestia'), true)).toBe('claw')
    expect(attackKindFor(card('Constructo'), true)).toBe('crush')
    expect(attackKindFor(card('Humanoide', 'nature', 6), true)).toBe('crush')
    // Un zombi muerde; el que atraviesa es el espectro.
    expect(attackKindFor(card('No muerto'), true)).toBe('bite')
    expect(attackKindFor(card('Espectro'), true)).toBe('spectral')
    expect(attackKindFor(card('Dragón', 'fury', 5, 2), false)).toBe('breath')
  })

  it('a distancia manda lo que lanza la carta y no el tipo de criatura', () => {
    expect(attackKindFor(CARD_BY_ID['arquera-del-nilo'], false)).toBe('arrow')
    expect(attackKindFor(CARD_BY_ID['elemental-tormenta'] ?? CARD_BY_ID['elemental-de-tormenta'], false)).toBe('lightning')
    // Una carta nueva sin repartir usa lo que más se parece a su pueblo.
    expect(attackKindFor(card('Hechicera', 'fimbul', 2, 2), false)).toBe('frost')
    expect(attackKindFor(undefined, false)).toBe('orb')
  })

  /** El encargo era que no todos los ataques se vieran igual: con las cartas reales debe haber variedad. */
  it('las cartas reales reparten al menos seis estilos distintos', () => {
    const kinds = new Set<AttackKind>()
    for (const definition of Object.values(CARD_BY_ID)) {
      if (definition.type !== 'unit') continue
      kinds.add(attackKindFor(definition, (definition.range ?? 1) <= 1))
    }
    expect(kinds.size).toBeGreaterThanOrEqual(6)
  })

  it('el peso crece con el ataque y se queda entre 0 y 1', () => {
    expect(attackWeight(1)).toBe(0)
    expect(attackWeight(6)).toBe(1)
    expect(attackWeight(20)).toBe(1)
  })
})
