import { describe, expect, it } from 'vitest'
import { readDuelist } from '../../multiplayer/lobby'
import { useKeepsakes } from '../../store/keepsakes'
import { emblemOf, PEOPLE_STANDARD, randomStandard, readStandard, standardKey, type Standard } from './standard'

const mine: Standard = { shape: 'punta', field: 'cabrio', first: 'azur', second: 'marfil', emblem: 'colosos' }

describe('G36 · tu estandarte', () => {
  it('no se iza nada que no se entienda entero', () => {
    expect(readStandard(mine)).toEqual(mine)
    for (const bad of [undefined, 'azul', { ...mine, shape: 'estrella' }, { ...mine, first: '#fff' }, { ...mine, emblem: 'toString' }, { shape: 'punta' }]) {
      expect(readStandard(bad)).toBeUndefined()
    }
  })

  it('sigue al pueblo del mazo solo si se le pide', () => {
    expect(emblemOf(undefined, 'jade')).toBe('jade')
    expect(emblemOf(PEOPLE_STANDARD, 'jade')).toBe('jade')
    expect(emblemOf(mine, 'jade')).toBe('colosos')
    expect(standardKey('jade', mine)).toBe(standardKey('fury', mine))
    expect(standardKey('jade', PEOPLE_STANDARD)).not.toBe(standardKey('fury', PEOPLE_STANDARD))
  })

  it('el del azar siempre lleva dos tintes distintos', () => {
    for (let index = 0; index < 60; index += 1) {
      const standard = randomStandard()
      expect(standard.first).not.toBe(standard.second)
      expect(readStandard(standard)).toEqual(standard)
    }
  })

  it('viaja a la sala, y uno desconocido no impide jugar', () => {
    const card = { id: 'abc', name: 'Marta', title: 'Aprendiz', rank: 'Bronce', deckId: 'furia-caldera' }
    expect(readDuelist({ ...card, standard: mine })?.standard).toEqual(mine)
    expect(readDuelist({ ...card, standard: { shape: 'del-futuro' } })).toMatchObject({ name: 'Marta' })
    expect(readDuelist({ ...card, standard: { shape: 'del-futuro' } })?.standard).toBeUndefined()
    expect(readDuelist(card)?.standard).toBeUndefined()
  })

  it('se guarda con los recuerdos', () => {
    useKeepsakes.getState().setStandard(mine)
    expect(JSON.parse(localStorage.getItem('cronicas-nexo-recuerdos')!).state.standard).toEqual(mine)
    useKeepsakes.getState().setStandard(undefined)
    expect(useKeepsakes.getState().standard).toBeUndefined()
  })
})
