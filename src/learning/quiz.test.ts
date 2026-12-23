import { describe, expect, it } from 'vitest'
import { CARD_BY_ID, STARTER_DECKS, applyAction, createMatch, getValidAttacks, getValidMoves, type BoardPiece, type CardDefinition, type MatchState } from '../game'
import { KEYWORD_MATCHUPS } from '../components/keywordMatchups'
import { QUIZ_LENGTH, SITUATIONS, buildQuiz } from './quiz'

const plain = Object.values(CARD_BY_ID).find((card) => card.type === 'unit' && !card.effects.length && !card.keywords.length)! as CardDefinition
const piece = (instanceId: string, owner: 'player' | 'ai', x: number, y: number, extra: Partial<BoardPiece> = {}): BoardPiece => ({
  instanceId, cardId: plain.id, owner, position: { x, y }, currentHealth: plain.health ?? 1, attackModifier: 0,
  movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [], ...extra,
})
const match = (board: readonly BoardPiece[]): MatchState => {
  const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7)
  return { ...base, turn: 5, phase: 'main', activePlayer: 'player', terrain: [], board }
}
const options = (extra: Partial<BoardPiece>) => {
  const state = match([piece('mia', 'player', 3, 4, extra), piece('suya', 'ai', 3, 3)])
  return { moves: getValidMoves(state, 'mia').length, attacks: getValidAttacks(state, 'mia').pieceIds.length }
}

const CHECKS: Record<string, () => void> = {
  'recien-llegada': () => expect(options({ enteredOnTurn: 5 })).toEqual({ moves: 0, attacks: 0 }),
  'aturdir-mover': () => {
    const { moves, attacks } = options({ statuses: [{ kind: 'stunned', expiresOnTurn: 7 }] })
    expect(moves).toBeGreaterThan(0)
    expect(attacks).toBe(0)
  },
  'una-fuente': () => {
    const base = match([])
    const source = STARTER_DECKS[0]!.cards.find(({ cardId }) => CARD_BY_ID[cardId]?.type === 'mana')!.cardId
    const state = { ...base, players: { ...base.players, player: { ...base.players.player, hand: [{ instanceId: 'a', cardId: source }, { instanceId: 'b', cardId: source }] } } }
    const first = applyAction(state, { type: 'play-resource', playerId: 'player', cardInstanceId: 'a' })
    expect(first.ok).toBe(true)
    expect(applyAction(first.state, { type: 'play-resource', playerId: 'player', cardInstanceId: 'b' }).ok).toBe(false)
  },
  'vida-nexo': () => {
    // Un ataque en la fila del Nexo con 1 de Vida acaba la partida aunque queden unidades.
    const base = match([piece('mia', 'player', 3, 0), piece('suya', 'ai', 7, 5)])
    const state = { ...base, players: { ...base.players, ai: { ...base.players.ai, nexusHealth: 1 } } }
    expect(applyAction(state, { type: 'attack-nexus', playerId: 'player', attackerId: 'mia' }).state.winner).toBe('player')
  },
}

describe('F26 · cuestionario', () => {
  const covered = new Set(KEYWORD_MATCHUPS.map(({ id }) => id))
  for (const { id } of SITUATIONS) {
    // Las que también salen en el glosario ya se comprueban en keywordMatchups.test.ts.
    it(`la situación «${id}» es verdad en el motor`, () => { if (!covered.has(id)) CHECKS[id]!() })
  }

  it('monta rondas completas, sin repetir y con una sola respuesta', () => {
    for (let seed = 1; seed <= 60; seed += 1) {
      const quiz = buildQuiz(seed)
      expect(quiz).toHaveLength(QUIZ_LENGTH)
      expect(new Set(quiz.map(({ id }) => id)).size).toBe(QUIZ_LENGTH)
      for (const { options: choices, answer, prompt } of quiz) {
        expect(new Set(choices).size).toBe(choices.length)
        // La respuesta no puede leerse en el enunciado.
        expect(prompt.toLowerCase()).not.toContain(`«${choices[answer]!.toLowerCase()}»`)
        if (prompt.startsWith('¿Qué palabra')) expect(prompt).not.toMatch(new RegExp(`(?<!\\p{L})${choices[answer]!.split(' / ')[0]}(?!\\p{L})`, 'iu'))
      }
    }
  })

  it('la misma semilla da el mismo cuestionario y otra, uno distinto', () => {
    expect(buildQuiz(9)).toEqual(buildQuiz(9))
    expect(buildQuiz(9)).not.toEqual(buildQuiz(10))
  })
})
