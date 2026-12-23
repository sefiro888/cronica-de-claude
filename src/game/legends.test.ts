import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LEGENDS_WITHOUT_FULL_ART } from '../pages/album/legendArt'
import { CARDS } from './cards'
import { PLAYABLE_FACTIONS } from './factions'
import { LEGENDS, LEGEND_CARDS, legendEpithet } from './legends'

describe('leyendas de los pueblos', () => {
  it('hay exactamente una por pueblo, mítica, única y de los suyos', () => {
    expect(Object.keys(LEGENDS).sort()).toEqual(PLAYABLE_FACTIONS.map((faction) => faction.id).sort())
    for (const faction of PLAYABLE_FACTIONS) {
      const legends = CARDS.filter((card) => card.faction === faction.id && legendEpithet(card))
      expect(legends.map((card) => card.id), faction.id).toEqual([LEGENDS[faction.id].cardId])
      expect(legends[0]!.rarity, faction.id).toBe('mythic')
    }
  })

  it('ningún sobrenombre se repite', () => {
    expect(new Set(Object.values(LEGENDS).map((legend) => legend.epithet)).size).toBe(LEGEND_CARDS.length)
  })

  it('la sala solo pide la lámina completa a las que la tienen', () => {
    for (const card of LEGEND_CARDS) {
      expect(existsSync(`public/assets/cards/art-full/${card.id}.webp`), card.id).toBe(!LEGENDS_WITHOUT_FULL_ART.has(card.id))
    }
  })
})
