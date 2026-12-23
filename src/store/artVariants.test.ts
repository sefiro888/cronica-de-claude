import { existsSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { CARD_BY_ID } from '../game'
import { ART_VARIANTS, artVariantPath } from '../presentation/artVariants'
import { withBase } from '../utils/assets'
import { CRAFT_COST, STARTER_KNOWN_IDS, migrateCollection, useCollection } from './collection'

const known = ART_VARIANTS.find(({ cardId }) => STARTER_KNOWN_IDS.has(cardId))!
const original = `/assets/cards/art/${known.cardId}.webp`

describe('láminas alternativas', () => {
  beforeEach(() => useCollection.setState({ shards: 0, owned: {}, artVariants: {} }))

  it('cada una es de una carta real, tiene título propio y su archivo existe', () => {
    for (const { cardId } of ART_VARIANTS) {
      expect(CARD_BY_ID[cardId], cardId).toBeDefined()
      expect(existsSync(`public${artVariantPath(cardId)}`), cardId).toBe(true)
    }
    expect(new Set(ART_VARIANTS.map(({ title }) => title)).size).toBe(ART_VARIANTS.length)
  })

  it('sin Esquirlas suficientes no se consigue ni se cobra nada', () => {
    const cost = CRAFT_COST[CARD_BY_ID[known.cardId]!.rarity]
    useCollection.setState({ shards: cost - 1 })
    expect(useCollection.getState().craftArtVariant(known.cardId)).toBe(false)
    expect(useCollection.getState()).toMatchObject({ shards: cost - 1, artVariants: {} })
  })

  it('al conseguirla se cobra una vez, se estrena en todo el juego y se puede guardar', () => {
    const cost = CRAFT_COST[CARD_BY_ID[known.cardId]!.rarity]
    useCollection.setState({ shards: cost * 2 })
    expect(withBase(original)).toContain('/cards/art/')
    expect(useCollection.getState().craftArtVariant(known.cardId)).toBe(true)
    expect(useCollection.getState().craftArtVariant(known.cardId)).toBe(false)
    expect(useCollection.getState().shards).toBe(cost)
    expect(withBase(original)).toContain('/cards/variantes/')
    expect(withBase(original.replace('/art/', '/art-full/'))).toBe(withBase(original))
    useCollection.getState().showArtVariant(known.cardId, false)
    expect(withBase(original)).toContain('/cards/art/')
  })

  it('no vende la lámina de una carta sin descubrir ni de una carta que no la tiene', () => {
    useCollection.setState({ shards: 9999 })
    const hidden = ART_VARIANTS.find(({ cardId }) => !STARTER_KNOWN_IDS.has(cardId))
    if (hidden) expect(useCollection.getState().craftArtVariant(hidden.cardId)).toBe(false)
    expect(useCollection.getState().craftArtVariant('draco-magma')).toBe(false)
    useCollection.getState().showArtVariant(known.cardId, true)
    expect(useCollection.getState().artVariants).toEqual({})
  })

  it('una colección guardada antes de que existieran se carga sin ellas', () => {
    expect(migrateCollection({ shards: 7 }).artVariants).toEqual({})
  })
})
