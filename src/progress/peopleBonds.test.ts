import { describe, expect, it } from 'vitest'
import { REUNIONS, reunionOn } from '../battle/reunions'
import { CARD_BY_ID, PLAYABLE_FACTIONS } from '../game'
import { field, unit } from '../game/cardTestKit'
import { BONDS, bondsOf, talkBetween } from './peopleBonds'

describe('alianzas, odios y personajes que se conocen', () => {
  it('cada pueblo tiene al menos un amigo y un enemigo, y ninguna pareja se repite', () => {
    for (const { id } of PLAYABLE_FACTIONS) {
      const kinds = bondsOf(id).map(({ kind }) => kind)
      expect(kinds, id).toContain('amistad')
      expect(kinds, id).toContain('odio')
    }
    expect(new Set(BONDS.map(({ between }) => [...between].sort().join())).size).toBe(BONDS.length)
  })
  it('cada uno dice lo suyo, se pregunte en el orden que se pregunte', () => {
    const [ysolde, corvan] = talkBetween('alba', 'grillete')!
    expect(talkBetween('grillete', 'alba')).toEqual([corvan, ysolde])
    expect(talkBetween('fury', 'fury')).toBeUndefined()
  })
  it('las cartas que se conocen existen y solo se hablan si están en bandos contrarios', () => {
    expect(REUNIONS.flatMap(({ cards }) => cards).filter((id) => !CARD_BY_ID[id])).toEqual([])
    const [a, b] = REUNIONS[0]!.cards
    const facing = field({ faction: 'alba', board: [unit('a', a, 'player', 3, 6), unit('b', b, 'ai', 3, 2)] })
    const meeting = reunionOn(facing, new Set())
    expect(meeting?.speakers.map(({ cardId }) => cardId)).toEqual([a, b])
    expect(reunionOn(facing, new Set([meeting!.id]))).toBeUndefined()
    expect(reunionOn(field({ faction: 'alba', board: [unit('a', a, 'player', 3, 6), unit('b', b, 'player', 3, 7)] }), new Set())).toBeUndefined()
  })
})
