import { describe, expect, it } from 'vitest';
import { chooseNextAiAction } from './ai';
import { lethalAction, pressAdvantage, standoffNerve } from './aiStrategy';
import { CARD_BY_ID } from './cards';
import { STARTER_DECKS } from './decks';
import { applyAction, createMatch } from './engine';
import type { BoardPiece, MatchState, PlayerId, Position } from './types';

/**
 * Lo que se le escapaba a la IA hasta el 24 de diciembre de 2026: juntaba
 * veinte criaturas contra cuatro y no salía de su mitad, y no veía el golpe
 * final si antes había que dar un paso.
 */
const piece = (instanceId: string, cardId: string, owner: PlayerId, position: Position): BoardPiece => ({
  instanceId, cardId, owner, position, currentHealth: CARD_BY_ID[cardId]!.health ?? 1, attackModifier: 0,
  movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [],
});

const aiTurn = (board: readonly BoardPiece[], nexus = 30): MatchState => {
  const state = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7);
  return {
    ...state, terrain: [], activePlayer: 'ai', board,
    players: { ...state.players, ai: { ...state.players.ai, hand: [] }, player: { ...state.players.player, nexusHealth: nexus } },
  };
};

/** Juega el turno entero de la IA y devuelve cómo queda la mesa. */
const playTurn = (start: MatchState, level: 'normal' | 'hard'): MatchState => {
  let state = start;
  for (let step = 0; step < 40 && state.activePlayer === 'ai' && !state.winner; step += 1) {
    const result = applyAction(state, chooseNextAiAction(state, new Set(), level));
    if (!result.ok) break;
    state = result.state;
  }
  return state;
};

describe('la IA aprovecha su ventaja', () => {
  it('la prisa solo aparece con mucha más tropa que el rival', () => {
    const own = [2, 3, 4, 5].map((x) => piece(`propia-${x}`, 'sabueso-brasa', 'ai', { x, y: 1 }));
    const foes = [2, 3, 4, 5].map((x) => piece(`rival-${x}`, 'sabueso-brasa', 'player', { x, y: 6 }));
    expect(pressAdvantage(aiTurn([...own, ...foes]), 'ai')).toBe(1);
    expect(pressAdvantage(aiTurn([...own.slice(0, 1), ...foes]), 'ai')).toBe(1);
    const horde = Array.from({ length: 16 }, (_, index) => piece(`horda-${index}`, 'sabueso-brasa', 'ai', { x: index % 8, y: Math.floor(index / 8) }));
    expect(pressAdvantage(aiTurn([...horde, foes[0]!]), 'ai')).toBeGreaterThan(1.5);
  });

  it.each(['normal', 'hard'] as const)('en %s, con la mesa llena avanza en vez de quedarse en casa', (level) => {
    const horde = Array.from({ length: 8 }, (_, x) => piece(`horda-${x}`, 'sabueso-brasa', 'ai', { x, y: 2 }));
    const after = playTurn(aiTurn([...horde, piece('sola', 'golem-azur', 'player', { x: 0, y: 7 })]), level);
    const ahead = after.board.filter(({ owner, position }) => owner === 'ai' && position.y > 2).length;
    expect(ahead).toBeGreaterThanOrEqual(5);
  });

  it.each(['normal', 'hard'] as const)('en %s ve el remate que pide andar antes de golpear', (level) => {
    const start = aiTurn([piece('sabueso', 'sabueso-brasa', 'ai', { x: 3, y: 5 }), piece('cebo', 'golem-azur', 'player', { x: 6, y: 5 })], 1);
    expect(lethalAction(start, 'ai')).toBeDefined();
    expect(playTurn(start, level).winner).toBe('ai');
  });

  it('dos ejércitos parados se impacientan, pero solo cuando la partida ya es larga', () => {
    expect(standoffNerve(20)).toBe(1);
    expect(standoffNerve(45)).toBeGreaterThan(1.8);
    expect(standoffNerve(300)).toBe(3);
  });

  it('con Grillete rodea a la herida para que deserte, en vez de pegarle por pegar', () => {
    // Le queda Vida para aguantar los dos golpes: matarla no se puede, llevársela sí.
    const board = [piece('m1', 'mercenario-sin-bandera', 'ai', { x: 3, y: 3 }), piece('m2', 'mercenario-sin-bandera', 'ai', { x: 6, y: 4 }),
      { ...piece('herida', 'rodelero', 'player', { x: 3, y: 4 }), currentHealth: 9, permanentHealthBonus: 10 }];
    const start = createMatch(STARTER_DECKS[0]!, STARTER_DECKS.find((deck) => deck.faction === 'grillete')!, 7);
    const after = playTurn({ ...start, terrain: [], activePlayer: 'ai', board, players: { ...start.players, ai: { ...start.players.ai, hand: [] } } }, 'hard');
    expect(after.board.find(({ instanceId }) => instanceId === 'herida')?.owner).toBe('ai');
  });

  it('si no hay remate, no se lo inventa', () => {
    expect(lethalAction(aiTurn([piece('sabueso', 'sabueso-brasa', 'ai', { x: 3, y: 1 })], 30), 'ai')).toBeUndefined();
  });
});
