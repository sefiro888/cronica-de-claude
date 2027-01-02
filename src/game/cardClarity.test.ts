import { describe, expect, it } from 'vitest'
import { BATTLE_CARD_BY_ID } from './battleCards'
import { unit } from './cardTestKit'
import { CARDS } from './cards'
import { STARTER_DECKS } from './decks'
import { createMatch, validSpellTargets } from './engine'
import type { MatchState, PlayerId } from './types'

/** El único que nombra a una enemiga sin apuntarle: golpea a quien elijas y luego busca él a la más débil de enfrente. */
const SECOND_VICTIM = 'colapso-dimensional'
/** Pasadas las 200 letras, el texto de la carta encoge hasta no leerse en la mano. */
const LONGEST_TEXT = 200

/** Un poco de todo a cada lado y malherido, para que no falte objetivo a los hechizos que solo rematan. */
const mixedTable = (): MatchState => {
  const cards = ['oso-forestal', 'licantropos-cachorro-del-valle', 'esqueleto-guerrero', 'agora', 'el-tirano-de-las-marismas']
  const side = (owner: PlayerId, y: number) => cards.map((id, x) => unit(`${owner}-${x}`, id, owner, x, y, {
    currentHealth: 2, statuses: x === 2 ? [{ kind: 'infected', infectorId: owner === 'player' ? 'ai' : 'player' }] : [],
  }))
  return { ...createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 5), phase: 'main', activePlayer: 'player', turn: 7, terrain: [], board: [...side('player', 5), ...side('ai', 2)] }
}

describe('lo que dice la carta es lo que se puede hacer', () => {
  it('un hechizo contra «una unidad enemiga» no deja señalar a una propia', () => {
    const state = mixedTable()
    const confusing = CARDS.filter((card) => card.type === 'instant' && /enemig/i.test(card.rules) && card.id !== SECOND_VICTIM).filter((card) => {
      const owners = new Set(validSpellTargets(state, 'player', card).map((piece) => piece.owner))
      return owners.size > 1
    })
    expect(confusing.map(({ id }) => id)).toEqual([])
  })

  it('los que congelan o cazan a una enemiga siguen teniendo a quién apuntar', () => {
    const state = mixedTable()
    for (const id of ['congelacion-rapida', 'niebla-de-niflheim', 'genios-de-vuelta-a-la-lampara', 'cazadores-tras-la-niebla']) {
      const owners = validSpellTargets(state, 'player', BATTLE_CARD_BY_ID[id]!).map((piece) => piece.owner)
      expect(owners.length, id).toBeGreaterThan(0)
      expect(new Set(owners), id).toEqual(new Set(['ai']))
    }
  })

  it('ninguna carta se llama como otra', () => {
    const seen = new Map<string, string>()
    const repeated = CARDS.flatMap(({ id, name }) => {
      const other = seen.get(name.toLowerCase())
      seen.set(name.toLowerCase(), id)
      return other ? [`${name}: ${other} y ${id}`] : []
    })
    expect(repeated).toEqual([])
  })

  it('ningún texto pasa de doscientas letras', () => {
    expect(CARDS.filter((card) => card.rules.length > LONGEST_TEXT).map(({ id, rules }) => `${id}: ${rules.length}`)).toEqual([])
  })
})
