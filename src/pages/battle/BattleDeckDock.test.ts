import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CARD_BY_ID, FACTION_IDS } from '../../game'

describe('reversos ilustrados de todos los mazos', () => {
  for (const faction of FACTION_IDS) {
    it(`usa la ilustración de la fuente de ${faction}`, () => {
      const source = Object.values(CARD_BY_ID).find((card) => card.faction === faction && card.type === 'mana')
      expect(source?.art.webp).toBeTruthy()
      expect(existsSync(resolve('public', source!.art.webp.replace(/^\//, '')))).toBe(true)
    })
  }
})
