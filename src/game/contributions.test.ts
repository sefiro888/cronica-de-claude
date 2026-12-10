import { describe, expect, it } from 'vitest'
import { STARTER_DECKS } from './decks'
import { createMatch, applyAction } from './engine'
import { contributionScore, matchMvp, recordContributions } from './contributions'
import type { BoardPiece, MatchState } from './types'

const piece = (instanceId: string, cardId: string, owner: 'player' | 'ai', currentHealth = 5): BoardPiece => ({
  instanceId, cardId, owner, currentHealth, position: { x: owner === 'player' ? 2 : 3, y: 2 },
  attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [],
})

describe('MVP por contribución de cada ejemplar', () => {
  it('cuenta daño real, bajas y contraataques para sus verdaderos autores', () => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 3)
    const before: MatchState = { ...base, board: [piece('ataque', 'sabueso-brasa', 'player', 5), piece('defensa', 'dragon-caldera', 'ai', 2)] }
    const after: MatchState = { ...before, board: [], animations: [
      { id: 'a', type: 'damage', targetId: 'defensa', amount: 5, cardId: 'sabueso-brasa', pieceHealth: { before: 2, after: 0 }, durationMs: 300 },
      { id: 'b', type: 'damage', targetId: 'ataque', amount: 3, cardId: 'dragon-caldera', retaliation: true, pieceHealth: { before: 5, after: 2 }, durationMs: 300 },
    ] }
    const updated = recordContributions(before, { type: 'attack-piece', playerId: 'player', attackerId: 'ataque', defenderId: 'defensa' }, after)
    expect(updated.contributions?.ataque).toMatchObject({ damage: 2, kills: 1, owner: 'player' })
    expect(updated.contributions?.defensa).toMatchObject({ damage: 3, kills: 0, owner: 'ai' })
    expect(matchMvp(updated)?.instanceId).toBe('ataque')
    expect(contributionScore(updated.contributions!.ataque!)).toBe(10)
  })

  it('acumula Vida y apoyo de una carta jugada y los conserva al sincronizar la partida', () => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 4)
    const played = base.players.player.hand[0]!
    const ally = piece('aliado', 'sabueso-brasa', 'player', 2)
    const before: MatchState = { ...base, board: [ally], players: { ...base.players,
      player: { ...base.players.player, nexusHealth: 25 },
    } }
    const after: MatchState = { ...before, board: [{ ...ally, currentHealth: 4, attackModifier: 1,
      statuses: [{ kind: 'shielded', amount: 2 }] }], players: { ...before.players,
      player: { ...before.players.player, nexusHealth: 28 },
    } }
    const updated = recordContributions(before, { type: 'play-card', playerId: 'player', cardInstanceId: played.instanceId }, after)
    expect(updated.contributions?.[played.instanceId]).toMatchObject({ lifeGained: 5, support: 3, damage: 0 })
    const synced = JSON.parse(JSON.stringify(updated)) as MatchState
    expect(matchMvp(synced)?.instanceId).toBe(played.instanceId)
  })

  it('el motor acumula el ataque al Nexo en el estado de partida', () => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 5)
    const before: MatchState = { ...base, board: [{ ...piece('sabueso', 'sabueso-brasa', 'player'), position: { x: 3, y: 0 } }] }
    const result = applyAction(before, { type: 'attack-nexus', playerId: 'player', attackerId: 'sabueso' })
    expect(result.ok, result.error?.message).toBe(true)
    expect(result.state.contributions?.sabueso?.damage).toBeGreaterThan(0)
  })

  it('atribuye a su pieza el daño automático al pasar turno (estructuras, veneno)', () => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 5)
    const tower = { ...piece('atalaya', 'enanos-atalaya-de-piedra', 'ai', 4), position: { x: 4, y: 1 } }
    const before: MatchState = { ...base, board: [piece('blanco', 'sabueso-brasa', 'player', 3), tower] }
    const after: MatchState = { ...before, animations: [...before.animations,
      { id: 'z', type: 'damage', targetId: 'blanco', amount: 3, cardId: tower.cardId, from: tower.position, pieceHealth: { before: 3, after: 0 }, durationMs: 300 },
    ] }
    const updated = recordContributions(before, { type: 'end-turn', playerId: 'player' }, after)
    expect(updated.contributions?.atalaya).toMatchObject({ damage: 3, kills: 1, owner: 'ai' })
  })
})
