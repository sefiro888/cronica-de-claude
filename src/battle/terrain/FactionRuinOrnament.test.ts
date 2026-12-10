import { describe, expect, it } from 'vitest'
import { FACTION_IDS } from '../../game/types'
import { factionForScenario } from '../scenarioForFaction'
import { FACTION_ORNAMENT } from './FactionRuinOrnament'
import { TERRAIN_STYLE } from './obstacleScans'

describe('remate de facción en las ruinas (mejora 99)', () => {
  it('cada facción tiene su remate y hay variedad entre ellas', () => {
    for (const faction of FACTION_IDS) expect(FACTION_ORNAMENT[faction], faction).toBeDefined()
    expect(new Set(Object.values(FACTION_ORNAMENT)).size).toBe(6)
  })

  it('los escenarios que compartían ruina de piedra se distinguen por su facción', () => {
    const stone = Object.entries(TERRAIN_STYLE).filter(([, style]) => style === 'stone').map(([scenario]) => scenario)
    const factions = stone.map((scenario) => factionForScenario(scenario as keyof typeof TERRAIN_STYLE)).filter(Boolean)
    expect(factions.length).toBeGreaterThan(1)
    expect(new Set(factions).size).toBe(factions.length)
  })
})
