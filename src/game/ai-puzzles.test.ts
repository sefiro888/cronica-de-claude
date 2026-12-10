import { describe, expect, it } from 'vitest'
import { runAiTurn } from './ai'
import { CARD_BY_ID } from './cards'
import { STARTER_DECKS } from './decks'
import { createMatch } from './engine'
import type { BoardPiece, MatchState, PlayerId } from './types'

/**
 * Mejora 37 · la IA en posiciones difíciles, para las 26 facciones. Son
 * posiciones con una jugada correcta clara; si alguna facción falla, es un
 * error de la IA, no una cuestión de equilibrio.
 */
const piece = (id: string, cardId: string, owner: PlayerId, x: number, y: number, overrides: Partial<BoardPiece> = {}): BoardPiece => ({
  instanceId: id, cardId, owner, position: { x, y },
  currentHealth: CARD_BY_ID[cardId]!.health ?? 1,
  attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [], ...overrides,
})

const position = (index: number, board: readonly BoardPiece[], nexus: { player: number; ai: number }): MatchState => {
  const deck = STARTER_DECKS[index]!
  const rival = STARTER_DECKS[(index + 1) % STARTER_DECKS.length]!
  const state = createMatch(rival, deck, 500 + index)
  return {
    ...state, turn: 6, activePlayer: 'ai', phase: 'main', board, terrain: [], animations: [], tileEffects: [],
    players: {
      player: { ...state.players.player, nexusHealth: nexus.player, mulliganTaken: true, hand: [] },
      ai: { ...state.players.ai, nexusHealth: nexus.ai, mulliganTaken: true, hand: [], commanderPowerUsed: true, resourcePlayedThisTurn: true },
    },
  }
}

describe('la IA en posiciones difíciles (mejora 37)', () => {
  for (const [index, deck] of STARTER_DECKS.entries()) {
    it(`${deck.faction}: remata al Nexo rival cuando puede`, () => {
      const start = position(index, [piece('verdugo', 'sabueso-brasa', 'ai', 3, 7)], { player: 1, ai: 20 })
      const after = runAiTurn(start, 'ai')
      expect(after.winner, 'tenía el remate a mano y no lo dio').toBe('ai')
    })
  }

  for (const [index, deck] of STARTER_DECKS.entries()) {
    it(`${deck.faction}: avanza una casilla y remata`, () => {
      const start = position(index, [piece('verdugo', 'sabueso-brasa', 'ai', 3, 6)], { player: 1, ai: 20 })
      const after = runAiTurn(start, 'ai')
      expect(after.winner, 'podía mover y rematar en el mismo turno').toBe('ai')
    })
  }

  for (const [index, deck] of STARTER_DECKS.entries()) {
    it(`${deck.faction}: suma dos ataques para el remate`, () => {
      const attack = CARD_BY_ID['sabueso-brasa']!.attack ?? 1
      const start = position(index, [piece('uno', 'sabueso-brasa', 'ai', 2, 7), piece('dos', 'sabueso-brasa', 'ai', 5, 7)], { player: attack + 1, ai: 20 })
      const after = runAiTurn(start, 'ai')
      expect(after.winner, 'entre las dos tenía el remate').toBe('ai')
    })
  }

  for (const [index, deck] of STARTER_DECKS.entries()) {
    it(`${deck.faction}: usa dos unidades contra una amenaza que una sola no tumba`, () => {
      const attack = CARD_BY_ID['sabueso-brasa']!.attack ?? 1
      const start = position(index, [
        piece('amenaza', 'sabueso-brasa', 'player', 3, 0, { currentHealth: attack + 1 }),
        piece('izquierda', 'sabueso-brasa', 'ai', 2, 0),
        piece('derecha', 'sabueso-brasa', 'ai', 4, 0),
      ], { player: 20, ai: 2 })
      const after = runAiTurn(start, 'ai')
      expect(after.board.some((entry) => entry.instanceId === 'amenaza'), 'dejó viva la amenaza a su Nexo').toBe(false)
    })
  }

  for (const [index, deck] of STARTER_DECKS.entries()) {
    it(`${deck.faction}: elimina la unidad que le ganaría el turno siguiente`, () => {
      const start = position(index, [
        piece('amenaza', 'sabueso-brasa', 'player', 3, 0, { currentHealth: 1 }),
        piece('defensa', 'sabueso-brasa', 'ai', 3, 1),
      ], { player: 20, ai: 2 })
      const after = runAiTurn(start, 'ai')
      expect(after.board.some((entry) => entry.instanceId === 'amenaza'), 'dejó viva la amenaza a su Nexo').toBe(false)
    })
  }
})
