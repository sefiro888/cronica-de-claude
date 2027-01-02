import { describe, expect, it } from 'vitest'
import { CARDS } from '../game'
import { attackKindFor } from './attackStyle'
import { damageMark } from './damageArt'

const striker = (kind: string, melee: boolean) => CARDS.find((card) => card.type === 'unit' && ((card.range ?? 1) <= 1) === melee && attackKindFor(card, melee) === kind && !/drag/i.test(card.subtype ?? ''))!

describe('el sello que acompaña a la cifra de daño', () => {
  it('es el arma que se ha visto pegar: una cornada no lleva una flecha al lado', () => {
    for (const [kind, melee] of [['gore', true], ['peck', true], ['shot', false], ['bomb', false], ['rock', false]] as const)
      expect(damageMark({ cardId: striker(kind, melee).id }), kind).toBe(kind)
    expect(damageMark({ cardId: 'corsarios-cazador-de-recompensas' })).toBe('shot')
    expect(damageMark({ cardId: 'rayo-del-olimpo' })).toBe('lightning')
  })

  it('un arquero al que atacan de cerca contesta con lo que lleva en la mano, no con el arco', () => {
    expect(damageMark({ cardId: 'centauro-cazador' })).toBe('pierce')
    expect(damageMark({ cardId: 'centauro-cazador', retaliation: true })).not.toBe('pierce')
  })

  it('el suceso manda sobre la carta: una quemadura es una llama la deje quien la deje', () => {
    expect(damageMark({ cardId: 'centauro-cazador', effectId: 'burn-tick' })).toBe('fire')
    expect(damageMark({ cardId: 'centauro-cazador', effectId: 'poison-tick' })).toBe('poison')
  })

  it('sin saber quién ha sido, el color lo pone el tipo de daño', () => {
    expect(damageMark({ faction: 'fimbul' })).toBe('frost')
    expect(damageMark({})).toBe('slash')
  })
})
