import { describe, expect, it } from 'vitest'
import { CARDS } from './cards'
import { COMMANDERS } from './decks'
import { NAMED_ABILITIES, abilitiesIn, nameAbilities } from './namedAbilities'

describe('habilidades con nombre', () => {
  it('pone el nombre delante, deja la regla detrás y unifica las dos maneras de escribirla', () => {
    expect(nameAbilities('Al entrar, escruta 1.')).toBe('Augurio: al entrar en juego, escruta 1.')
    expect(nameAbilities('Al entrar en juego, escruta 2.')).toBe('Augurio: al entrar en juego, escruta 2.')
    expect(nameAbilities('Guardia. La primera vez que recibe daño cada turno, reduce ese daño en 1.'))
      .toBe('Guardia. Coraza: la primera vez que recibe daño cada turno, lo reduce en 1.')
    expect(nameAbilities('Al final de tu turno, la unidad aliada sin escudo y con menos Vida gana un escudo de 2.'))
      .toBe('Amparo: al final de tu turno, la unidad aliada sin escudo y con menos Vida gana escudo 2.')
  })

  it('no toca lo que ya tiene nombre ni lo que lleva otra condición', () => {
    for (const rules of ['Juicio: al final de tu turno, cura 1 a tu Nexo.', 'Ofrenda 1: al entrar en juego, roba 1 carta y descarta 1 carta.',
      'Al entrar en juego, escruta 1 y gana escudo 1.', 'Inflige 1 de daño adicional.', 'Roba 1 carta.', 'Escruta 2.', 'Volador. Impulso.']) {
      expect(nameAbilities(rules)).toBe(rules)
    }
    // Nombrar dos veces daría «Coraza: coraza: …».
    const once = nameAbilities('Perforar. Cuando es destruida, roba 1 carta.')
    expect(nameAbilities(once)).toBe(once)
  })

  it('cada nombre lo llevan al menos cuatro cartas de dos pueblos: si no, sobra', () => {
    const thin = NAMED_ABILITIES.flatMap(({ name }) => {
      const cards = CARDS.filter((card) => card.rules.includes(`${name}: `))
      return cards.length >= 4 && new Set(cards.map((card) => card.faction)).size >= 2 ? [] : [`${name}: ${cards.length}`]
    })
    expect(thin).toEqual([])
  })

  it('ninguna carta se queda con la frase suelta: la misma regla lleva siempre el mismo nombre', () => {
    const loose = CARDS.filter((card) => card.type === 'unit' || card.type === 'structure')
      .filter((card) => nameAbilities(card.rules) !== card.rules).map((card) => `${card.id}: ${card.rules}`)
    expect(loose).toEqual([])
  })

  it('el nombre no sale en ningún otro texto: el glosario lo subrayaría donde no toca', () => {
    const clash = NAMED_ABILITIES.flatMap(({ name }) => {
      const word = new RegExp(`(?<![\\p{L}\\p{N}])${name}(?![\\p{L}\\p{N}])(?!: )`, 'iu')
      return [
        ...CARDS.filter((card) => word.test(card.rules)).map((card) => `${name} en ${card.id}`),
        ...COMMANDERS.filter((commander) => word.test(`${commander.rules} ${commander.power.description}`)).map((commander) => `${name} en ${commander.id}`),
      ]
    })
    expect(clash).toEqual([])
  })

  it('si el subtipo de una carta se llama como una habilidad, la carta la tiene: llevar el nombre sin la regla engaña', () => {
    const liars = CARDS.filter((card) => card.type === 'unit' || card.type === 'structure').flatMap((card) => NAMED_ABILITIES
      .filter(({ name }) => card.subtype?.split(/[^\p{L}]+/u).includes(name) && !abilitiesIn(card.rules).some((ability) => ability.name === name))
      .map(({ name }) => `${card.id}: ${name}`))
    expect(liars).toEqual([])
  })

  it('las dice en el orden en que salen en la carta', () => {
    expect(abilitiesIn('Guardia. Púas: la primera vez. Legado: cuando es destruida, roba 1 carta.').map(({ name }) => name)).toEqual(['Púas', 'Legado'])
  })
})
