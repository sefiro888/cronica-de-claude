import { describe, expect, it } from 'vitest'
import { chooseNextAiAction, runAiTurn } from './ai'
import { CARD_BY_ID } from './cards'
import { STARTER_DECKS } from './decks'
import { applyAction, createMatch } from './engine'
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

/** El turno como lo juega la partida real: decisión a decisión con `chooseNextAiAction`.
 * `runAiTurn` es otro ejecutor, el de las simulaciones; las posiciones de la
 * mejora 37 se comprueban con los dos. */
const playAiTurn = (start: MatchState): MatchState => {
  let state = start
  for (let step = 0; step < 40 && state.activePlayer === 'ai' && !state.winner; step++) {
    const result = applyAction(state, chooseNextAiAction(state, new Set(), 'normal', 'ai'))
    if (!result.ok) break
    state = { ...result.state, animations: [] }
  }
  return state
}

describe('la IA se abre paso entre el terreno (mejora 32)', () => {
  // El movimiento va en línea recta: con una ruina o agua justo delante, la
  // IA tiene que romperla o cambiar de columna. Con el jugador pasando, debe
  // llegar al Nexo (a 1 de Vida) en pocos turnos.
  for (const kind of ['rubble', 'water'] as const) {
    for (const [index, deck] of STARTER_DECKS.entries()) {
      it(`${deck.faction}: supera ${kind === 'rubble' ? 'la ruina' : 'el agua'} y remata en tres turnos`, () => {
        let state: MatchState = { ...position(index, [piece('verdugo', 'sabueso-brasa', 'ai', 2, 5)], { player: 1, ai: 20 }), terrain: [{ kind, position: { x: 2, y: 6 } }] }
        for (let turn = 0; turn < 3 && !state.winner; turn++) {
          state = playAiTurn(state)
          if (state.winner) break
          const passed = applyAction(state, { type: 'end-turn', playerId: 'player' })
          expect(passed.ok).toBe(true)
          state = { ...passed.state, animations: [], players: { ...passed.state.players, player: { ...passed.state.players.player, hand: [] } } }
        }
        expect(state.winner, 'no supo superar el terreno').toBe('ai')
      })
    }
  }
})

describe('la IA se parapeta ante tiradores (mejora 32)', () => {
  it('a igual avance, el paso lateral elige la casilla con cobertura', () => {
    const shooter = Object.values(CARD_BY_ID).find((card) => card.type === 'unit' && (card.range ?? 1) > 1)!
    const start: MatchState = {
      ...position(0, [piece('verdugo', 'sabueso-brasa', 'ai', 2, 5), piece('tirador', shooter.id, 'player', 6, 0)], { player: 20, ai: 20 }),
      terrain: [{ kind: 'water', position: { x: 2, y: 6 } }, { kind: 'cover', position: { x: 3, y: 5 } }],
    }
    const action = chooseNextAiAction(start, new Set(), 'normal', 'ai')
    expect(action).toMatchObject({ type: 'move', pieceId: 'verdugo', to: { x: 3, y: 5 } })
    // Sin tiradores rivales, la cobertura no pesa y manda el desempate de siempre.
    const calm = { ...start, board: start.board.filter((entry) => entry.instanceId !== 'tirador') }
    expect(chooseNextAiAction(calm, new Set(), 'normal', 'ai')).not.toMatchObject({ to: { x: 3, y: 5 } })
  })
})

describe('la IA en finales mira la respuesta del jugador (mejora 29)', () => {
  // La IA tiene el Nexo a 2 y un solo ataque. Puede matar una unidad grande
  // (congelada, no puede actuar) o el sabueso que le ganaría el turno
  // siguiente. Antes de la mejora 29 las 26 facciones mataban la grande.
  const bigId = 'tiranosaurio-rex-el-ultimo-rey'
  for (const [index, deck] of STARTER_DECKS.entries()) {
    it(`${deck.faction}: elimina la amenaza letal antes que la pieza más valiosa`, () => {
      const start = position(index, [
        piece('amenaza', 'sabueso-brasa', 'player', 3, 0, { currentHealth: 1 }),
        piece('grande', bigId, 'player', 4, 1, { currentHealth: 1, statuses: [{ kind: 'frozen', expiresOnTurn: 9 }] }),
        piece('defensa', 'sabueso-brasa', 'ai', 4, 0),
      ], { player: 20, ai: CARD_BY_ID['sabueso-brasa']!.attack ?? 2 })
      const after = playAiTurn(start)
      expect(after.board.some((entry) => entry.instanceId === 'amenaza'), 'dejó viva la amenaza letal').toBe(false)
      expect(after.winner).toBeUndefined()
    })
  }
})

describe('la IA en posiciones difíciles (mejora 37)', () => {
  for (const [index, deck] of STARTER_DECKS.entries()) {
    it(`${deck.faction}: remata al Nexo rival cuando puede`, () => {
      const start = position(index, [piece('verdugo', 'sabueso-brasa', 'ai', 3, 7)], { player: 1, ai: 20 })
      for (const after of [playAiTurn(start), runAiTurn(start, 'ai')]) {
        expect(after.winner, 'tenía el remate a mano y no lo dio').toBe('ai')
      }
    })
  }

  for (const [index, deck] of STARTER_DECKS.entries()) {
    it(`${deck.faction}: avanza una casilla y remata`, () => {
      const start = position(index, [piece('verdugo', 'sabueso-brasa', 'ai', 3, 6)], { player: 1, ai: 20 })
      for (const after of [playAiTurn(start), runAiTurn(start, 'ai')]) {
        expect(after.winner, 'podía mover y rematar en el mismo turno').toBe('ai')
      }
    })
  }

  for (const [index, deck] of STARTER_DECKS.entries()) {
    it(`${deck.faction}: suma dos ataques para el remate`, () => {
      const attack = CARD_BY_ID['sabueso-brasa']!.attack ?? 1
      const start = position(index, [piece('uno', 'sabueso-brasa', 'ai', 2, 7), piece('dos', 'sabueso-brasa', 'ai', 5, 7)], { player: attack + 1, ai: 20 })
      for (const after of [playAiTurn(start), runAiTurn(start, 'ai')]) {
        expect(after.winner, 'entre las dos tenía el remate').toBe('ai')
      }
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
      for (const after of [playAiTurn(start), runAiTurn(start, 'ai')]) {
        expect(after.board.some((entry) => entry.instanceId === 'amenaza'), 'dejó viva la amenaza a su Nexo').toBe(false)
      }
    })
  }

  for (const [index, deck] of STARTER_DECKS.entries()) {
    it(`${deck.faction}: elimina la unidad que le ganaría el turno siguiente`, () => {
      const start = position(index, [
        piece('amenaza', 'sabueso-brasa', 'player', 3, 0, { currentHealth: 1 }),
        piece('defensa', 'sabueso-brasa', 'ai', 3, 1),
      ], { player: 20, ai: 2 })
      for (const after of [playAiTurn(start), runAiTurn(start, 'ai')]) {
        expect(after.board.some((entry) => entry.instanceId === 'amenaza'), 'dejó viva la amenaza a su Nexo').toBe(false)
      }
    })
  }
})
