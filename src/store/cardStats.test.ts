import { describe, expect, it } from 'vitest'
import { addCardStats, cardStatLine, cardsPlayedBy } from './cardStats'
import type { MatchLogEntry } from './match'

describe('estadísticas por carta (mejora 121)', () => {
  const log: MatchLogEntry[] = [
    { turn: 1, by: 'player', type: 'play-card', card: 'sabueso-brasa', ok: true },
    { turn: 3, by: 'player', type: 'play-card', card: 'sabueso-brasa', ok: true },
    { turn: 3, by: 'player', type: 'play-card', card: 'golem-azur', ok: false },
    { turn: 2, by: 'ai', type: 'play-card', card: 'rodelero', ok: true },
    { turn: 4, by: 'player', type: 'attack-nexus', card: 'sabueso-brasa', ok: true },
  ]

  it('cuenta cada carta jugada con éxito una sola vez por partida y por bando', () => {
    expect(cardsPlayedBy(log, 'player')).toEqual(['sabueso-brasa'])
    expect(cardsPlayedBy(log, 'ai')).toEqual(['rodelero'])
  })

  it('acumula partidas y victorias y lo resume en una frase', () => {
    let stats = addCardStats({}, ['sabueso-brasa'], true)
    stats = addCardStats(stats, ['sabueso-brasa', 'rodelero'], false)
    expect(stats['sabueso-brasa']).toEqual({ played: 2, won: 1 })
    expect(cardStatLine(stats['sabueso-brasa'])).toBe('La jugaste en 2 partidas · ganaste 1 (50 %).')
    expect(cardStatLine(undefined)).toBe('Aún no la has jugado en ninguna partida.')
  })
})
