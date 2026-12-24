import { beforeEach, describe, expect, it } from 'vitest'
import { CARD_BY_ID, STARTER_DECKS } from '../game'
import { hardestRivals } from '../pages/versusRanking'
import { COLLECTIBLE_CARDS, PICK_EVERY, STARTER_KNOWN_IDS, isCardDiscovered, rollPick, useCollection } from './collection'
import { MAX_WISHES, SHOWCASE_SIZE, tallyFromRecords, useKeepsakes } from './keepsakes'
import type { MatchRecord } from './records'

const missing = COLLECTIBLE_CARDS.filter((card) => !STARTER_KNOWN_IDS.has(card.id))
const cheap = missing.find((card) => card.rarity === 'common')!

beforeEach(() => {
  useCollection.setState({ packs: 0, factionPacks: {}, shards: 0, opened: 0, owned: {}, pick: undefined })
  useKeepsakes.setState({ wishes: [], showcase: [], found: {}, premieres: {}, versus: undefined, combos: [], freshCombos: [] })
})

describe('lista de deseos y diario', () => {
  it('admite tres deseos y al conseguir la carta deja sitio a otro', () => {
    const { toggleWish } = useKeepsakes.getState()
    for (const card of missing.slice(0, 5)) toggleWish(card.id)
    expect(useKeepsakes.getState().wishes).toHaveLength(MAX_WISHES)
    useKeepsakes.setState({ wishes: [cheap.id] })
    useCollection.setState({ shards: 500 })
    expect(useCollection.getState().craftCard(cheap.id)).toBe(true)
    expect(useKeepsakes.getState().wishes).toEqual([])
    expect(useKeepsakes.getState().found[cheap.id]?.how).toBe('forja')
  })

  it('apunta como «sobre» lo que sale de un sobre, y no lo que ya se conocía', () => {
    useCollection.setState({ packs: 1 })
    const cards = useCollection.getState().openPack(4)!
    const { found } = useKeepsakes.getState()
    for (const { cardId, isNew } of cards) expect(found[cardId]?.how).toBe(isNew ? 'sobre' : undefined)
  })

  it('la vitrina se queda en seis', () => {
    for (const card of missing.slice(0, 9)) useKeepsakes.getState().toggleShowcase(card.id)
    expect(useKeepsakes.getState().showcase).toHaveLength(SHOWCASE_SIZE)
  })

  it('solo es estreno la primera partida de la carta', () => {
    const { noteMatch } = useKeepsakes.getState()
    noteMatch(['coselete'], ['coselete'], { against: 'Bestiario', won: true, rival: 'bestiario' })
    noteMatch(['coselete'], [], { against: 'Reyes Minotauro', won: false, rival: 'minotauros' })
    const state = useKeepsakes.getState()
    expect(state.premieres.coselete).toMatchObject({ against: 'Bestiario', won: true })
    expect(state.versus).toMatchObject({ bestiario: { played: 1, won: 1 }, minotauros: { played: 1, won: 0 } })
  })
})

describe('sobre a elegir', () => {
  it('llega al décimo sobre, ofrece tres raras distintas y no se pisa', () => {
    useCollection.setState({ factionPacks: { fury: 25 }, opened: 0 })
    for (let index = 1; index < PICK_EVERY; index += 1) useCollection.getState().openFactionPack('fury', index)
    expect(useCollection.getState().pick).toBeUndefined()
    useCollection.getState().openFactionPack('fury', 99)
    const { pick } = useCollection.getState()
    expect(new Set(pick).size).toBe(3)
    expect(pick!.every((id) => ['rare', 'mythic'].includes(CARD_BY_ID[id]!.rarity) && CARD_BY_ID[id]!.faction === 'fury')).toBe(true)
    for (let index = 0; index < PICK_EVERY; index += 1) useCollection.getState().openFactionPack('fury', 200 + index)
    expect(useCollection.getState().pick).toEqual(pick)
    expect(useCollection.getState().takePick('no-existe')).toBe(false)
    expect(useCollection.getState().takePick(pick![0]!)).toBe(true)
    expect(useCollection.getState().pick).toBeUndefined()
    expect(isCardDiscovered(pick![0]!, useCollection.getState().owned)).toBe(true)
  })

  it('ofrece primero las que faltan', () => {
    const lacking = missing.filter((card) => card.faction === 'tercios' && (card.rarity === 'rare' || card.rarity === 'mythic'))
    const offer = rollPick(5, 'tercios', {})
    expect(offer.filter((id) => lacking.some((card) => card.id === id))).toHaveLength(Math.min(3, lacking.length))
  })
})

describe('tú contra cada pueblo', () => {
  const record = (rival: number, won: boolean, mode: 'ai' | 'pvp' = 'ai') => ({ opponentDeckName: STARTER_DECKS[rival]!.name, won, mode }) as MatchRecord
  it('arranca con el historial, sin contar las partidas con otra persona', () => {
    expect(tallyFromRecords([record(0, true), record(0, false), record(1, true, 'pvp')])).toEqual({ [STARTER_DECKS[0]!.faction]: { played: 2, won: 1 } })
  })
  it('señala los que se atragantan, del peor al menos malo', () => {
    expect(hardestRivals({ fury: { played: 4, won: 1 }, arcane: { played: 1, won: 0 }, nature: { played: 3, won: 0 }, order: { played: 4, won: 3 } })).toEqual(['nature', 'fury'])
  })
})

it('una combinación repetida suma veces y conserva su mejor turno', () => {
  const { noteCombos } = useKeepsakes.getState()
  noteCombos([{ cards: ['coselete', 'rodelero'], damage: 9, kills: 0, turn: 5 }], 'A')
  noteCombos([{ cards: ['rodelero', 'coselete'], damage: 15, kills: 1, turn: 9 }], 'B')
  const { combos, freshCombos } = useKeepsakes.getState()
  expect(combos).toHaveLength(1)
  expect(combos[0]).toMatchObject({ damage: 15, times: 2, against: 'B' })
  expect(freshCombos).toEqual([])
})
