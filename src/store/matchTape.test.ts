import { beforeEach, describe, expect, it } from 'vitest'
import { STARTER_DECKS, mulliganOpeningHand } from '../game'
import { tapeEnd } from '../game/tape'
import { useMatchStore } from './match'
import { currentTape, useMatchTape } from './matchTape'

const store = () => useMatchStore.getState()

describe('la cinta sigue a la partida', () => {
  beforeEach(() => { store().reset(); useMatchTape.setState({ opening: undefined, moves: [] }) })

  it('graba lo jugado, rebobina al deshacer y sobrevive a la partida', () => {
    store().startMatch(STARTER_DECKS[0]!.id, 903)
    expect(currentTape()).toBeUndefined()
    const start = store().match!
    const ids = [start.players.player.hand[0]!.instanceId]
    const swapped = mulliganOpeningHand(start, 'player', ids)
    store().replaceMatch(swapped.state, 'Cambias 1 carta.', { type: 'mulligan', playerId: 'player', ids })
    const before = store().match!
    expect(store().dispatch({ type: 'end-turn', playerId: before.activePlayer })).toBe(true)
    expect(currentTape()!.moves.map(({ type }) => type)).toEqual(['mulligan', 'end-turn'])
    expect(tapeEnd(currentTape()!).state.turn).toBe(store().match!.turn)

    store().replaceMatch(before, 'Deshaces.')
    expect(currentTape()!.moves).toHaveLength(1)
    // Tras deshacer se puede seguir grabando desde ahí.
    store().dispatch({ type: 'end-turn', playerId: before.activePlayer })
    expect(tapeEnd(currentTape()!).played).toBe(2)
    store().reset()
    expect(currentTape()!.moves).toHaveLength(2)
  })

  it('un estado que no salió de la cinta la invalida', () => {
    store().startMatch(STARTER_DECKS[0]!.id, 903)
    store().dispatch({ type: 'end-turn', playerId: 'player' })
    store().replaceMatch({ ...store().match!, turn: 40 })
    expect(currentTape()).toBeUndefined()
  })
})
