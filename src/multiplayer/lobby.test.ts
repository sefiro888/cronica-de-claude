import { describe, expect, it } from 'vitest'
import { STARTER_DECKS } from '../game'
import { agree, agreeTrio, arenaPool, commanderOfDuelist, deckOfDuelist, drawArena, drawStarter, readWish, trioStep, type LobbyWish } from './lobby'

const wish = (over: Partial<LobbyWish> = {}, deckIndex = 0): LobbyWish => ({
  duelist: { id: `j${deckIndex}`, name: 'Marta', title: 'Aprendiz', rank: 'Recluta', deckId: STARTER_DECKS[deckIndex]!.id },
  arenas: [], rules: [], series: false, ...over,
})

describe('acuerdo de la sala', () => {
  it('los dos lados llegan a lo mismo, mire quien mire', () => {
    const mine = wish({ arenas: ['fimbul', 'puerta-profunda'], veto: 'ciudadela-alba', rules: ['fatigue', 'center'], series: true })
    const theirs = wish({ arenas: ['ciudadela-alba', 'lago-kalevala'], veto: 'fimbul', rules: ['center', 'ambient'], series: true }, 1)
    expect(agree(mine, theirs)).toEqual(agree(theirs, mine))
    expect(agree(mine, theirs)).toEqual({ arenas: ['lago-kalevala', 'puerta-profunda'], rules: ['center'], series: true })
  })

  it('una regla o la serie que solo quiere uno se queda fuera', () => {
    expect(agree(wish({ rules: ['fatigue'], series: true }), wish({}, 1))).toMatchObject({ rules: [], series: false })
  })

  it('sin propuestas, o si se vetan todas, se juega en casa de uno de los dos', () => {
    const home = arenaPool(wish(), wish({}, 1))
    expect(home).toHaveLength(2)
    expect(arenaPool(wish({ arenas: ['fimbul'] }), wish({ veto: 'fimbul' }, 1))).toEqual(home)
  })

  it('el veto es sobre lo que propone el otro, no sobre lo tuyo', () => {
    expect(arenaPool(wish({ arenas: ['fimbul'], veto: 'fimbul' }), wish({}, 1))).toEqual(['fimbul'])
  })

  it('el campo sorteado sale siempre de la lista y los dos abren partidas por igual', () => {
    const pool = ['fimbul', 'lago-kalevala'] as const
    const seeds = Array.from({ length: 2000 }, (_, index) => 1_700_000_000 + index * 977)
    const fimbul = seeds.filter((seed) => drawArena(pool, seed) === 'fimbul').length
    const host = seeds.filter((seed) => drawStarter(seed) === 'player').length
    for (const count of [fimbul, host]) expect(Math.abs(count - 1000)).toBeLessThan(110)
    expect(drawArena([], 3)).toBeUndefined()
  })
})

describe('H12 · serie de tres mazos entre dos personas', () => {
  const ids = STARTER_DECKS.map((deck) => deck.id)
  const mine = (ban?: string) => wish({ trio: { decks: ids.slice(0, 3), ban } })
  const theirs = (ban?: string) => wish({ trio: { decks: ids.slice(2, 5), ban } }, 1)

  it('pide primero los mazos, luego las prohibiciones, y no empieza hasta tenerlas las dos', () => {
    expect(trioStep(mine(), undefined)).toBeUndefined()
    expect(trioStep(mine(), wish({}, 1))).toBeUndefined()
    expect(trioStep(mine(), wish({ trio: { decks: ids.slice(0, 2) } }, 1))).toBe('decks')
    expect(trioStep(mine(ids[4]), theirs())).toBe('ban')
    expect(agreeTrio(mine(ids[4]), theirs())).toBeUndefined()
    expect(trioStep(mine(ids[4]), theirs(ids[0]))).toBe('ready')
  })

  it('cada uno la ve desde su lado, y cuenta como serie', () => {
    const [one, other] = [mine(ids[4]), theirs(ids[0])]
    expect(agreeTrio(one, other)).toEqual({ mine: ids.slice(0, 3), theirs: ids.slice(2, 5), banned: { mine: ids[0], theirs: ids[4] }, games: [] })
    expect(agreeTrio(other, one)).toEqual({ mine: ids.slice(2, 5), theirs: ids.slice(0, 3), banned: { mine: ids[4], theirs: ids[0] }, games: [] })
    expect(agree(one, other).series).toBe(true)
  })

  it('si el otro cambia sus mazos, la prohibición de uno que ya no lleva no vale', () => {
    expect(trioStep(mine(ids[4]), wish({ trio: { decks: ids.slice(1, 4), ban: ids[0] } }, 1))).toBe('ban')
  })

  it('unos mazos repetidos, de más o inventados dejan sin serie, no sin sala', () => {
    for (const decks of [[ids[0], ids[0]], ids.slice(0, 4), ['no-existe']]) {
      const heard = readWish({ ...wish(), trio: { decks } })
      expect(heard?.duelist.name).toBe('Marta')
      expect(heard?.trio).toBeUndefined()
    }
    expect(readWish(JSON.parse(JSON.stringify(mine(ids[4]))))?.trio).toEqual(mine(ids[4]).trio)
  })
})

describe('lo que llega del otro lado', () => {
  it('acepta una propuesta bien hecha y descarta campos, reglas y cifras inventadas', () => {
    expect(readWish(JSON.parse(JSON.stringify(wish({ arenas: ['fimbul'] }))))).toMatchObject({ arenas: ['fimbul'] })
    expect(readWish({ ...wish(), arenas: ['castillo-inventado'] })).toBeUndefined()
    expect(readWish({ ...wish(), rules: ['vida-infinita'] })).toBeUndefined()
    expect(readWish({ ...wish(), arenas: ['fimbul', 'puerta-profunda', 'lago-kalevala'] })).toBeUndefined()
    expect(readWish({ ...wish(), duelist: { ...wish().duelist, name: 'x'.repeat(200) } })).toBeUndefined()
    expect(readWish(null)).toBeUndefined()
  })

  it('un mazo propio válido se respeta; uno que no cumple las reglas se cambia por la baraja y se dice', () => {
    const base = STARTER_DECKS[0]!
    const own = deckOfDuelist({ deckId: base.id, cards: base.cards, deckName: 'Fuego lento' })
    expect(own).toMatchObject({ replaced: false, deck: { name: 'Fuego lento', faction: base.faction } })
    const cheat = deckOfDuelist({ deckId: base.id, cards: [{ cardId: base.cards[0]!.cardId, count: 50 }] })
    expect(cheat).toEqual({ replaced: true, deck: base })
    expect(deckOfDuelist({ deckId: 'no-existe' })).toBeUndefined()
  })

  it('un comandante de otra facción no se cuela', () => {
    const base = STARTER_DECKS[0]!
    expect(commanderOfDuelist({ deckId: base.id, commanderId: STARTER_DECKS[1]!.commanderId })?.id).toBe(base.commanderId)
  })
})
