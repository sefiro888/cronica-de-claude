import { describe, expect, it } from 'vitest'
import { applyAction, type GameAction } from '../game'
import { field, unit } from '../game/cardTestKit'
import type { MatchTape } from '../game/tape'
import { findBestPlay } from './bestPlay'
import { shotCrop } from '../pages/battle/clip/clipPaint'

const strike = (attackerId: string, playerId: 'player' | 'ai' = 'player'): GameAction => ({ type: 'attack-nexus', playerId, attackerId })

describe('G39 · la mejor jugada de la cinta', () => {
  const opening = (nexus: number) => field({ faction: 'fury', rival: 'arcane', ai: { nexusHealth: nexus }, board: [
    unit('flojo', 'sabueso-brasa', 'player', 2, 0), unit('fuerte', 'dragon-caldera', 'player', 4, 0),
  ] })

  it('se queda con el golpe más fuerte y con la mesa de justo antes', () => {
    const tape: MatchTape = { opening: opening(35), moves: [strike('flojo'), strike('fuerte')] }
    expect(applyAction(tape.opening, tape.moves[0] as GameAction).ok).toBe(true)
    const found = findBestPlay(tape, 'player')!
    expect(found.best.cardId).toBe('dragon-caldera')
    expect(found.before.players.ai.nexusHealth - found.after.players.ai.nexusHealth).toBe(found.best.amount)
    expect(found.events[0]!.type).toBe('attack')
    expect(findBestPlay(tape, 'ai')).toBeUndefined()
  })

  it('si la jugada gana la partida, acaba con la caída del Nexo', () => {
    const found = findBestPlay({ opening: opening(3), moves: [strike('fuerte')] }, 'player')!
    expect(found.after.winner).toBe('player')
    expect(found.events.at(-1)!.type).toBe('victory')
  })
})

describe('G39 · encuadre del vídeo', () => {
  it('es siempre 16:9, no se sale del campo y acaba más cerca', () => {
    for (const [width, height] of [[1280, 720], [1920, 1080], [975, 810]] as const) {
      for (const focus of [[0.5, 0.5], [0, 0], [1, 1], [0.2, 0.9]] as const) {
        for (const push of [0, 0.4, 1, 3]) {
          const { x, y, w, h } = shotCrop(width, height, push, focus)
          expect(w / h).toBeCloseTo(16 / 9, 5)
          expect(Math.min(x, y)).toBeGreaterThanOrEqual(0)
          expect(x + w).toBeLessThanOrEqual(width + 1e-6)
          expect(y + h).toBeLessThanOrEqual(height + 1e-6)
        }
        expect(shotCrop(width, height, 1, focus).w).toBeLessThan(shotCrop(width, height, 0, focus).w)
      }
    }
  })
})
