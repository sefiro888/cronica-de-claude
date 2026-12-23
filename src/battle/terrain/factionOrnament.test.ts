import { describe, expect, it } from 'vitest'
import { FACTION_IDS } from '../../game/types'
import { FACTION_ORNAMENT } from './factionOrnament'

describe('emblema de facción', () => {
  it('cada facción tiene el suyo y hay variedad entre ellas', () => {
    for (const faction of FACTION_IDS) expect(FACTION_ORNAMENT[faction], faction).toBeDefined()
    expect(new Set(Object.values(FACTION_ORNAMENT)).size).toBe(6)
  })
})
