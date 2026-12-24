import { describe, expect, it } from 'vitest'
import { chooseNextAiAction } from './ai'
import { field, unit } from './cardTestKit'
import { applyAction } from './engine'
import type { MatchState } from './types'

/** Encadena las jugadas de la IA normal hasta que cierra el turno y dice qué cartas ha usado. */
const playedInTurn = (start: MatchState): string[] => {
  let state = start
  const played: string[] = []
  for (let step = 0; step < 40 && !state.winner && state.activePlayer === start.activePlayer; step += 1) {
    const action = chooseNextAiAction(state, new Set(), 'normal', start.activePlayer)
    if (action.type === 'play-card') played.push(state.players[start.activePlayer].hand.find((card) => card.instanceId === action.cardInstanceId)!.cardId)
    const result = applyAction(state, action)
    expect(result.ok).toBe(true)
    state = result.state
  }
  return played
}

describe('la IA no se guarda para siempre cartas que puede usar', () => {
  const table = (health: number) => field({
    faction: 'plaga', hand: ['resurreccion-forzada', 'fuente-plaga', 'megalodon-sombra-del-abismo'],
    board: [unit('herida', 'elefante-de-guerra', 'player', 3, 6, { currentHealth: health })],
  })

  it('Resurrección Forzada recoge a la aliada malherida', () => {
    expect(playedInTurn(table(1))).toContain('resurreccion-forzada')
  })

  it('pero no deshace a una unidad entera', () => {
    expect(playedInTurn(table(6))).not.toContain('resurreccion-forzada')
  })
})
