import { describe, expect, it } from 'vitest'
import { applyAction, CARD_BY_ID, createMatch, STARTER_DECKS, type BoardPiece, type CardDefinition, type MatchState } from '../game'
import { KEYWORD_MATCHUPS } from './keywordMatchups'

type StatusEffect = BoardPiece['statuses'][number]

const buscar = (test: (card: CardDefinition) => boolean): CardDefinition => {
  const found = Object.values(CARD_BY_ID).find((card) => card.type === 'unit' && test(card))
  if (!found) throw new Error('No hay carta para este caso')
  return found
}
const lisa = (card: CardDefinition) => card.effects.length === 0 && card.keywords.length === 0
const pieza = (instanceId: string, card: CardDefinition, owner: 'player' | 'ai', x: number, y: number, extra: Partial<BoardPiece> = {}): BoardPiece => ({
  instanceId, cardId: card.id, owner, position: { x, y }, currentHealth: card.health ?? 1, attackModifier: 0,
  movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [], ...extra,
})
const partida = (board: BoardPiece[], terrain: MatchState['terrain'] = []): MatchState => ({
  ...createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7), turn: 5, phase: 'main', activePlayer: 'player', terrain, board,
})
const atacar = (state: MatchState) => applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'mio', defenderId: 'suyo' })
const vida = (state: MatchState, id: string) => state.board.find((piece) => piece.instanceId === id)?.currentHealth

const cuerpo = buscar((card) => lisa(card) && (card.range ?? 1) === 1 && (card.attack ?? 0) >= 2 && (card.health ?? 0) >= 4)
const tirador = buscar((card) => lisa(card) && (card.range ?? 1) >= 2 && (card.attack ?? 0) >= 2)
const guardia = buscar((card) => card.keywords.length === 1 && card.keywords[0] === 'guard' && card.effects.length === 0)

const PRUEBAS: Record<string, () => void> = {
  'perforar-guardia': () => {
    const perfora = buscar((card) => card.keywords.length === 1 && card.keywords[0] === 'pierce' && card.effects.length === 0 && (card.attack ?? 0) >= 3)
    const antes = partida([pieza('mio', perfora, 'player', 3, 4), pieza('suyo', guardia, 'ai', 3, 3, { currentHealth: 1 })])
    const { state } = atacar(antes)
    expect(state.players.ai.nexusHealth).toBeLessThan(antes.players.ai.nexusHealth)
  },
  'alcance-cuerpo': () => {
    const antes = partida([pieza('mio', tirador, 'player', 3, 5), pieza('suyo', tirador, 'ai', 3, 3, { currentHealth: 20 })])
    const { ok, state } = atacar(antes)
    expect(ok).toBe(true)
    expect(vida(state, 'mio')).toBe(vida(antes, 'mio'))
  },
  'cobertura-alcance': () => {
    const board = [pieza('mio', tirador, 'player', 3, 5), pieza('suyo', cuerpo, 'ai', 3, 3, { currentHealth: 20 })]
    const cubierta: MatchState['terrain'] = [{ position: { x: 3, y: 3 }, kind: 'cover' }]
    expect(vida(atacar(partida(board, cubierta)).state, 'suyo')).toBe(vida(atacar(partida(board)).state, 'suyo')! + 1)
  },
  'silencio-guardia': () => {
    const mudo: StatusEffect = { kind: 'silenced', expiresOnTurn: 9 }
    const con = (statuses: StatusEffect[]) => partida([
      pieza('mio', cuerpo, 'player', 3, 4), pieza('suyo', cuerpo, 'ai', 2, 4), pieza('guarda', guardia, 'ai', 3, 3, { statuses })])
    expect(atacar(con([])).ok).toBe(false)
    expect(atacar(con([mudo])).ok).toBe(true)
  },
  'contagio-renacer': () => {
    const renace = buscar((card) => card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'revive-on-death'))
    const muere = (statuses: StatusEffect[]) => atacar(partida([
      pieza('mio', cuerpo, 'player', 3, 4, { attackModifier: 9, currentHealth: 30 }), pieza('suyo', renace, 'ai', 3, 3, { currentHealth: 1, statuses })])).state
    const manoAntes = partida([]).players.ai.hand.length
    expect(muere([]).players.ai.hand.length).toBe(manoAntes + 1)
    const infectada = muere([{ kind: 'infected', infectorId: 'player' }])
    expect(infectada.players.ai.hand.length).toBe(manoAntes + 1)
    expect(infectada.board.some((piece) => piece.owner === 'player' && piece.instanceId !== 'mio')).toBe(true)
  },
  'congelar-contragolpe': () => {
    const antes = partida([pieza('mio', cuerpo, 'player', 3, 4, { currentHealth: 30 }), pieza('suyo', cuerpo, 'ai', 3, 3, { currentHealth: 30, statuses: [{ kind: 'frozen', expiresOnTurn: 9 }] })])
    expect(vida(atacar(antes).state, 'mio')).toBeLessThan(30)
  },
}

describe('tabla de contrarios del glosario', () => {
  it('cada línea tiene su comprobación', () => {
    expect(Object.keys(PRUEBAS).sort()).toEqual(KEYWORD_MATCHUPS.map(({ id }) => id).sort())
    expect(CARD_BY_ID[guardia.id]).toBeDefined()
  })
  for (const { id, combo } of KEYWORD_MATCHUPS) it(combo, () => PRUEBAS[id]!())
})
