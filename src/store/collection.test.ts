import { beforeEach, describe, expect, it } from 'vitest'
import { CARD_BY_ID, FACTION_IDS, RARITIES } from '../game'
import { COLLECTIBLE_CARDS, CRAFT_COST, DUPLICATE_SHARDS, PACK_SIZE, STARTER_KNOWN_IDS, completedFactions, isCardDiscovered, migrateCollection, rollFactionPack, rollPack, useCollection } from './collection'
import { activeTitle, streakLevel, unlockedFrames } from './profile'
import type { Achievement } from './achievements'

describe('sobres', () => {
  beforeEach(() => useCollection.setState({ packs: 0, factionPacks: {}, shards: 0, opened: 0, owned: {}, claimed: [], recentRewards: [] }))

  it('un sobre tiene cinco cartas, sin fuentes, y la mítica solo puede ir al final', () => {
    for (let seed = 1; seed < 200; seed += 1) {
      const pack = rollPack(seed)
      expect(pack).toHaveLength(PACK_SIZE)
      pack.forEach((entry, index) => {
        const card = CARD_BY_ID[entry.cardId]!
        expect(card.type).not.toBe('mana')
        if (index < PACK_SIZE - 1) expect(card.rarity).not.toBe('mythic')
      })
    }
  })

  it('la misma semilla da el mismo sobre', () => {
    expect(rollPack(42)).toEqual(rollPack(42))
  })

  it('abrir un sobre lo gasta y llena el álbum; sin sobres no se abre', () => {
    expect(useCollection.getState().openPack(7)).toBeUndefined()
    useCollection.getState().grantPack()
    const cards = useCollection.getState().openPack(7)!
    expect(cards).toHaveLength(PACK_SIZE)
    expect(useCollection.getState().packs).toBe(0)
    expect(cards.every((entry) => entry.isNew === !STARTER_KNOWN_IDS.has(entry.cardId))).toBe(true)
    expect(Object.values(useCollection.getState().owned).reduce((sum, entry) => sum + entry.count, 0)).toBe(PACK_SIZE)
  })

  it('los sobres de facción garantizan una carta no descubierta y las repetidas dan Esquirlas para forjar', () => {
    const col = useCollection.getState()
    col.grantFactionPack('fury', 2)
    const pack1 = useCollection.getState().openFactionPack('fury', 17)!
    expect(pack1).toHaveLength(PACK_SIZE)
    expect(pack1.every((entry) => CARD_BY_ID[entry.cardId]!.faction === 'fury')).toBe(true)
    expect(pack1.some((entry) => entry.isNew)).toBe(true)

    // Forjar una carta nueva de Furia con Esquirlas
    const target = Object.values(CARD_BY_ID).find((c) => c.faction === 'fury' && c.type !== 'mana' && !isCardDiscovered(c.id, useCollection.getState().owned))!
    useCollection.setState({ shards: CRAFT_COST[target.rarity] })
    expect(useCollection.getState().craftCard(target.id)).toBe(true)
    expect(isCardDiscovered(target.id, useCollection.getState().owned)).toBe(true)
    // Una carta que ya tienes no se puede forjar otra vez: sería tirar las Esquirlas.
    useCollection.setState({ shards: 999 })
    expect(useCollection.getState().craftCard(target.id)).toBe(false)
  })

  it('un sobre de facción va de menos a más rara, sin repetir, y siempre trae algo nuevo mientras quede', () => {
    for (const faction of FACTION_IDS) {
      const pool = COLLECTIBLE_CARDS.filter((card) => card.faction === faction)
      const last = pool.find((card) => !STARTER_KNOWN_IDS.has(card.id))!
      const owned = Object.fromEntries(pool.filter((card) => card !== last).map((card) => [card.id, { count: 1, foils: 0 }]))
      for (let seed = 1; seed <= 12; seed += 1) {
        const pack = rollFactionPack(faction, seed, owned)
        const ranks = pack.map((entry) => RARITIES.indexOf(CARD_BY_ID[entry.cardId]!.rarity))
        expect(ranks).toEqual([...ranks].sort((a, b) => a - b))
        expect(new Set(pack.map((entry) => entry.cardId)).size).toBe(PACK_SIZE)
        expect(pack.map((entry) => entry.cardId)).toContain(last.id)
      }
    }
  })

  it('una carta del mazo inicial ya se conoce: da Esquirlas y no sale como nueva', () => {
    useCollection.getState().grantFactionPack('fury', 1)
    const everything = Object.fromEntries(COLLECTIBLE_CARDS.map((card) => [card.id, { count: 1, foils: 0 }]))
    const owned = Object.fromEntries(Object.entries(everything).filter(([id]) => !STARTER_KNOWN_IDS.has(id)))
    useCollection.setState({ owned })
    const pack = useCollection.getState().openFactionPack('fury', 5)!
    expect(pack.some((entry) => entry.isNew)).toBe(false)
    expect(useCollection.getState().shards).toBe(pack.reduce((sum, entry) => sum + DUPLICATE_SHARDS[CARD_BY_ID[entry.cardId]!.rarity], 0))
  })

  it('un premio de una sola vez no se cobra dos veces', () => {
    const { claimFactionPack } = useCollection.getState()
    expect(claimFactionPack('reto:hoy', 'jade', 1, 'Reto')).toBe(true)
    expect(claimFactionPack('reto:hoy', 'jade', 1, 'Reto')).toBe(false)
    expect(useCollection.getState().factionPacks.jade).toBe(1)
  })

  it('completar una facción la marca como completa', () => {
    const owned = Object.fromEntries(COLLECTIBLE_CARDS.filter((card) => card.faction === 'alba').map((card) => [card.id, { count: 1, foils: 0 }]))
    expect([...completedFactions(owned)]).toEqual(['alba'])
    expect(completedFactions({}).size).toBe(0)
  })

  it('al actualizar no se pierde nada: ni el álbum ni las cartas de un mazo ya montado', () => {
    const locked = COLLECTIBLE_CARDS.find((card) => card.faction === 'fury' && !STARTER_KNOWN_IDS.has(card.id))!
    localStorage.setItem('cronicas-nexo-deck-furia-caldera', JSON.stringify([{ cardId: locked.id, count: 2 }, { cardId: 'no-existe', count: 1 }]))
    const migrated = migrateCollection({ packs: 3, opened: 9, owned: { 'dragon-caldera': { count: 2, foils: 1 } }, titleId: 'veterano' })
    localStorage.removeItem('cronicas-nexo-deck-furia-caldera')
    expect(migrated).toMatchObject({ packs: 3, opened: 9, titleId: 'veterano', factionPacks: {}, shards: 0, claimed: [] })
    expect(migrated.owned).toEqual({ 'dragon-caldera': { count: 2, foils: 1 }, [locked.id]: { count: 1, foils: 0 } })
    expect(migrateCollection(undefined)).toMatchObject({ owned: {}, shards: 0 })
  })
})

describe('perfil', () => {
  const achievement = (id: string, unlocked: boolean): Achievement => ({ id, name: id, description: '', icon: '', unlocked, progress: unlocked ? 1 : 0 })

  it('un título bloqueado cae al de siempre y los marcos siguen a los logros', () => {
    expect(activeTitle('leyenda', [achievement('racha-legendaria', false)]).id).toBe('aspirante')
    expect(activeTitle('leyenda', [achievement('racha-legendaria', true)]).id).toBe('leyenda')
    expect(unlockedFrames([achievement('racha', true)]).map((frame) => frame.id)).toEqual(['bronce', 'llamas'])
  })

  it('el emblema de racha crece a las 1, 3, 5 y 10 victorias', () => {
    expect([0, 1, 3, 5, 10].map(streakLevel)).toEqual([0, 1, 2, 3, 4])
  })
})
