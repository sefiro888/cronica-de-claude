import { describe, expect, it } from 'vitest'
import { PLAYABLE_FACTIONS, STARTER_DECKS } from '../game'
import { RIVAL_VOICES } from '../battle/rivalVoices'
import type { MatchRecord } from '../store/records'
import { nemesisOf, rivalFarewell, rivalGreeting } from './rivalMemory'

const deckName = (faction: string) => STARTER_DECKS.find((deck) => deck.faction === faction)!.name
const played = (faction: string, won: boolean, extra: Partial<MatchRecord> = {}): MatchRecord => ({
  id: '1', finishedAt: 1, deckId: 'x', deckName: 'x', commanderName: 'x', opponentDeckName: deckName(faction), won, turns: 21, seconds: 60, damageDealt: 1, seed: 1, mode: 'ai', ...extra,
})

describe('tu némesis', () => {
  it('es quien más te ha ganado, a partir de tres derrotas', () => {
    expect(nemesisOf({ fury: { played: 2, won: 0 } })).toBeUndefined()
    expect(nemesisOf({ fury: { played: 3, won: 0 }, jade: { played: 6, won: 2 } })).toBe('jade')
  })
  it('deja de serlo en cuanto le igualas', () => {
    expect(nemesisOf({ jade: { played: 8, won: 4 } })).toBeUndefined()
    expect(nemesisOf({ jade: { played: 8, won: 4 }, fury: { played: 3, won: 0 } })).toBe('fury')
  })
})

describe('un rival que se acuerda de ti', () => {
  const none = { versus: {}, records: [], lost: [] }
  it('no finge conocerte la primera vez', () => {
    expect(rivalGreeting('fury', none)).toBeUndefined()
  })
  it('nombra la carta con la que le ganaste', () => {
    const lost = [{ at: 1, turn: 21, faction: 'fury', cards: ['piquero-de-flandes'] }]
    expect(rivalGreeting('fury', { versus: { fury: { played: 1, won: 1 } }, records: [played('fury', true)], lost })).toContain('me venciste con Piquero de Flandes')
  })
  it('presume de lo que te ha ganado y no cuenta las partidas contra personas', () => {
    const versus = { fury: { played: 2, won: 0 } }
    expect(rivalGreeting('fury', { versus, records: [played('fury', true, { mode: 'pvp' }), played('fury', false)], lost: [] })).toContain('Ya te he ganado 2 veces')
  })
  it('sin historial recuerda al menos el tanteo', () => {
    expect(rivalGreeting('jade', { ...none, versus: { jade: { played: 5, won: 3 } } })).toMatch(/^Van 3 tuyas y 2 mías\./)
  })
  it('al caer dice cómo queda la cuenta', () => {
    expect(rivalFarewell('jade', { jade: { played: 4, won: 2 } })).toContain('empatados a 2')
    expect(rivalFarewell('jade', { jade: { played: 5, won: 3 } })).toContain('Vamos 3 a 2')
    expect(rivalFarewell('jade', { jade: { played: 1, won: 1 } })).toBe(RIVAL_VOICES.jade.yields)
  })
  it('todos los pueblos tienen sus tres frases y ninguna se repite', () => {
    const lines = PLAYABLE_FACTIONS.flatMap(({ id }) => Object.values(RIVAL_VOICES[id]))
    expect(lines).toHaveLength(PLAYABLE_FACTIONS.length * 3)
    expect(new Set(lines).size).toBe(lines.length)
  })
})
