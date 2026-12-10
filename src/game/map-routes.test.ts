import { appendFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CARD_BY_ID } from './cards'
import { STARTER_DECKS } from './decks'
import { createMatch, getValidAttacks, getValidDeploymentPositions, getValidMoves } from './engine'
import type { BoardLayoutId, BoardPiece, MatchState, PlayerId, Position } from './types'

/**
 * Mejora 98 · valorar rutas y accesos al Nexo de cada mapa.
 *
 * Con las reglas reales del motor, una unidad terrestre de movimiento 2
 * (Sabueso de Brasa) sale de cada casilla de despliegue y busca el camino
 * más corto hasta una casilla desde la que pueda golpear el Nexo rival.
 * Cada mapa debe dejar llegar a los dos bandos, y en el mismo número de
 * turnos (el campo es simétrico).
 */
const LAYOUTS: readonly BoardLayoutId[] = ['standard', 'corsair-harbor', 'dwarven-gate', 'mycelium-crossroads',
  'centaur-steppe', 'minotaur-maze', 'orc-bastion', 'colossus-valley', 'goblin-illustrated']
const RUNNER = 'sabueso-brasa'
const key = (position: Position) => `${position.x},${position.y}`

const runner = (owner: PlayerId, position: Position): BoardPiece => ({
  instanceId: 'corredor', cardId: RUNNER, owner, position, currentHealth: CARD_BY_ID[RUNNER]!.health ?? 1,
  attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [],
})

/** Turnos mínimos para golpear el Nexo rival desde `start`, o `null` si no se llega. */
const turnsToNexus = (base: MatchState, owner: PlayerId, start: Position): number | null => {
  const at = (position: Position): MatchState => ({ ...base, activePlayer: owner, board: [runner(owner, position)] })
  let frontier = [start]
  const seen = new Set([key(start)])
  for (let turn = 1; turn <= 12; turn++) {
    const next: Position[] = []
    for (const cell of frontier) {
      if (getValidAttacks(at(cell), 'corredor').canAttackNexus) return turn
      for (const move of getValidMoves(at(cell), 'corredor')) {
        if (seen.has(key(move))) continue
        seen.add(key(move))
        // Mover y golpear el mismo turno cuenta como ese turno.
        if (getValidAttacks(at(move), 'corredor').canAttackNexus) return turn
        next.push(move)
      }
    }
    if (!next.length) return null
    frontier = next
  }
  return null
}

const summary = (layout: BoardLayoutId, seed = 1) => {
  const match = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, seed, { boardLayout: layout })
  const base: MatchState = { ...match, board: [], phase: 'main', turn: 3 }
  return (['player', 'ai'] as const).map((owner) => {
    const starts = getValidDeploymentPositions(base, owner)
    const turns = starts.map((start) => turnsToNexus(base, owner, start))
    const reached = turns.filter((value): value is number => value !== null)
    return { owner, starts: starts.length, reached: reached.length, best: Math.min(...reached), worst: Math.max(...reached) }
  })
}

describe('rutas y accesos al Nexo de cada mapa (mejora 98)', () => {
  it.each(LAYOUTS)('%s: los dos bandos llegan al Nexo rival y en los mismos turnos', (layout) => {
    const [player, ai] = summary(layout)
    expect(player!.starts, 'sin casillas de despliegue').toBeGreaterThan(0)
    expect(player!.reached, 'alguna salida no llega al Nexo').toBe(player!.starts)
    expect(ai!.reached, 'alguna salida no llega al Nexo').toBe(ai!.starts)
    expect([player!.best, player!.worst]).toEqual([ai!.best, ai!.worst])
    if (process.env.MAP_ROUTES_REPORT) appendFileSync(process.env.MAP_ROUTES_REPORT, `| ${layout} | ${player!.starts} | ${player!.best} | ${player!.worst} |\n`)
  })

  it('el mapa estándar aleatorio nunca corta el acceso (40 semillas)', () => {
    for (let seed = 1; seed <= 40; seed++) {
      for (const side of summary('standard', seed)) expect(side.reached, `semilla ${seed}, ${side.owner}`).toBe(side.starts)
    }
  })
})
