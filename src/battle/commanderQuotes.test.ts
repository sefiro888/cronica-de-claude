import { describe, expect, it } from 'vitest'
import { COMMANDERS, FACTION_IDS } from '../game'
import { FACTION_QUOTES, quoteFor } from './commanderQuotes'
import { LEADER_QUOTES } from './leaderQuotes'
import { RIVAL_VOICES, rivalVoice } from './rivalVoices'

describe('frases de los comandantes', () => {
  it('cada facción tiene al menos dos frases por momento', () => {
    for (const faction of FACTION_IDS) {
      for (const moment of ['power', 'hurt', 'win'] as const) {
        expect(FACTION_QUOTES[faction][moment].length, `${faction} ${moment}`).toBeGreaterThanOrEqual(2)
      }
    }
  })

  it('el mismo evento elige siempre la misma frase', () => {
    expect(quoteFor('goblins', 'power', 'event-12')).toBe(quoteFor('goblins', 'power', 'event-12'))
  })

  it('el segundo comandante de cada pueblo habla con su propia voz', () => {
    const seconds = FACTION_IDS.flatMap((faction) => COMMANDERS.filter((commander) => commander.faction === faction).slice(1))
    expect(Object.keys(LEADER_QUOTES).sort()).toEqual(seconds.map(({ id }) => id).sort())
    for (const { id, faction } of seconds) {
      expect(LEADER_QUOTES[id]!.power).toContain(quoteFor(faction, 'power', 'event-3', [], id))
      expect(rivalVoice(faction, id).back).toBe(LEADER_QUOTES[id]!.back)
    }
    // Eldrik no puede decir lo que solo dice Hildr.
    expect(FACTION_QUOTES.fimbul.power).toContain(quoteFor('fimbul', 'power', 'event-3', [], 'hildr-la-que-elige'))
    expect(rivalVoice('fimbul', 'hildr-la-que-elige')).toBe(RIVAL_VOICES.fimbul)
  })

  it('ninguna frase se repite', () => {
    const lines = [
      ...Object.values(FACTION_QUOTES).flatMap(({ power, hurt, win }) => [...power, ...hurt, ...win]),
      ...Object.values(LEADER_QUOTES).flatMap(({ power, hurt, win, back, proud, yields }) => [...power, ...hurt, ...win, back, proud, yields]),
      ...Object.values(RIVAL_VOICES).flatMap((voice) => Object.values(voice)),
    ]
    expect(lines.filter((line, index) => lines.indexOf(line) !== index)).toEqual([])
  })
})
