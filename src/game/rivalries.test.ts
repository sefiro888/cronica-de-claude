import { describe, expect, it } from 'vitest'
import { FACTION_BY_ID } from './index'
import { RIVALRIES, rivalryFor } from './rivalries'

describe('diálogos de rivalidad', () => {
  it('cada pareja es de dos facciones que existen y no se repite', () => {
    const pairs = new Set<string>()
    for (const rivalry of RIVALRIES) {
      expect(FACTION_BY_ID[rivalry.a], rivalry.a).toBeDefined()
      expect(FACTION_BY_ID[rivalry.b], rivalry.b).toBeDefined()
      expect(rivalry.a).not.toBe(rivalry.b)
      const key = [rivalry.a, rivalry.b].sort().join('|')
      expect(pairs.has(key), key).toBe(false)
      pairs.add(key)
      expect(rivalry.lines.a.length).toBeLessThanOrEqual(80)
      expect(rivalry.lines.b.length).toBeLessThanOrEqual(80)
    }
    expect(RIVALRIES.length).toBeGreaterThanOrEqual(20)
  })

  it('da las frases del lado correcto en cualquier orden', () => {
    const straight = rivalryFor('fury', 'fimbul')!
    const reversed = rivalryFor('fimbul', 'fury')!
    expect(straight.title).toBe(reversed.title)
    expect(straight.first).toBe(reversed.second)
    expect(rivalryFor('fury', 'fury')).toBeUndefined()
  })
})

describe('apertura de rivalidad en la crónica', () => {
  it('pone el título y la frase de cada comandante', async () => {
    const { rivalryOpening } = await import('./rivalries')
    const lines = rivalryOpening({ faction: 'tercios', name: 'Alejandro Farnesio' }, { faction: 'centauros', name: 'Sairon' })
    expect(lines.map((line) => line.by)).toEqual([undefined, 'player', 'ai'])
    expect(lines[0]!.text).toContain('Picas contra galope')
    expect(lines[1]!.text).toContain('Alejandro Farnesio: «¡Cerrad el cuadro!')
    expect(rivalryOpening({ faction: 'fury', name: 'Kaela' }, { faction: 'order', name: 'Veyra' })).toEqual([])
  })
})
