import { describe, expect, it } from 'vitest';
import { consumeAdjacentSpoils, consumeSpoils, registerHordeUnitDeath, spendTrophies, spoilsMoveValue, trophyThresholds } from './horda';
import { createMatch, applyAction } from './engine';
import { STARTER_DECKS } from './decks';
import type { BoardPiece, MatchState, PlayerState } from './types';

const player = (commanderId: string): PlayerState => ({ commanderId } as PlayerState);
const piece = (owner: 'player' | 'ai', x: number, y: number): BoardPiece => ({
  instanceId: 'orc', cardId: 'orc', owner, position: { x, y }, currentHealth: 2,
  attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 1, statuses: [],
});
const state = (): MatchState => ({
  turn: 4,
  players: { player: player('ghorak-el-que-cuenta-cascos'), ai: player('ghorak-el-que-cuenta-cascos') },
  board: [piece('player', 2, 3)],
} as unknown as MatchState);

describe('cimientos de La Horda de Ceniza', () => {
  it('cuenta las bajas de ambos bandos y el primer enemigo de Ghorak una vez por turno', () => {
    const one = registerHordeUnitDeath(state(), piece('ai', 2, 3), ['player', 'ai']);
    expect(one.players.player.trophies).toBe(2);
    expect(one.players.ai.trophies).toBe(1);
    const two = registerHordeUnitDeath(one, piece('ai', 2, 3), ['player', 'ai']);
    expect(two.players.player.trophies).toBe(3);
    expect(two.players.ai.trophies).toBe(2);
    expect(two.spoils).toEqual([{ x: 2, y: 3 }]);
    const nextTurn = registerHordeUnitDeath({ ...two, turn: 5 }, piece('ai', 1, 1), ['player', 'ai']);
    expect(nextTurn.players.player.trophies).toBe(5);
  });

  it('no altera una partida sin la Horda', () => {
    const original = state();
    expect(registerHordeUnitDeath(original, piece('ai', 0, 0), [])).toBe(original);
  });

  it('distingue los umbrales efectivos de la reserva real', () => {
    expect(trophyThresholds(1, 2)).toBe(1);
    expect(trophyThresholds(6)).toBe(2);
    expect(trophyThresholds(10)).toBe(3);
    expect(trophyThresholds(0, -3)).toBe(0);
  });

  it('solo permite gastar trofeos reales, sin aceptar costes negativos o fraccionarios', () => {
    const initial = { ...state(), players: { ...state().players, player: { ...state().players.player, trophies: 4 } } };
    expect(spendTrophies(initial, 'player', 5)).toBeUndefined();
    expect(spendTrophies(initial, 'player', -1)).toBeUndefined();
    expect(spendTrophies(initial, 'player', 1.5)).toBeUndefined();
    const result = spendTrophies(initial, 'player', 3);
    expect(result?.players.player.trophies).toBe(1);
    expect(initial.players.player.trophies).toBe(4);
  });

  it('registra una muerte de combate real para ambos bandos orcos', () => {
    const deck = STARTER_DECKS[0]!;
    const original = createMatch(deck, deck, 7);
    const attacker = { ...piece('player', 3, 4), cardId: 'gigante-de-la-escarcha', currentHealth: 7, instanceId: 'attacker', enteredOnTurn: 0 };
    const defender = { ...piece('ai', 3, 3), cardId: 'sabueso-brasa', currentHealth: 1, instanceId: 'defender', enteredOnTurn: 0 };
    const match: MatchState = { ...original, terrain: [], board: [attacker, defender], players: {
      player: { ...original.players.player, commanderId: 'ghorak-el-que-cuenta-cascos' },
      ai: { ...original.players.ai, commanderId: 'ghorak-el-que-cuenta-cascos' },
    } };
    const result = applyAction(match, { type: 'attack-piece', playerId: 'player', attackerId: 'attacker', defenderId: 'defender' });
    expect(result.ok).toBe(true);
    expect(result.state.players.player.trophies).toBe(2);
    expect(result.state.players.ai.trophies).toBe(1);
    expect(result.state.spoils).toContainEqual({ x: 3, y: 3 });
  });

  it('consume la marca una sola vez y mantiene ambos bonos permanentes', () => {
    const initial = { ...state(), spoils: [{ x: 2, y: 3 }] };
    const result = consumeSpoils(initial, 'orc', 2);
    expect(result.spoils).toEqual([]);
    expect(result.board[0]).toMatchObject({ currentHealth: 4, attackModifier: 2, permanentAttackBonus: 2, permanentHealthBonus: 2 });
    expect(consumeSpoils(result, 'orc')).toBe(result);
    expect(initial.board[0]?.currentHealth).toBe(2);
  });

  it('la IA distingue restos aprovechables por orcos de otras casillas y unidades', () => {
    const initial = { ...state(), spoils: [{ x: 2, y: 3 }] };
    const orc = { id: 'guerrero-orco', type: 'unit' as const, subtype: 'Orco' };
    expect(spoilsMoveValue(initial, orc, { x: 2, y: 3 })).toBe(1);
    expect(spoilsMoveValue(initial, { ...orc, id: 'cachorro-de-la-horda' }, { x: 2, y: 3 })).toBe(2);
    expect(spoilsMoveValue(initial, orc, { x: 2, y: 4 })).toBe(0);
    expect(spoilsMoveValue(initial, { ...orc, subtype: 'Humano' }, { x: 2, y: 3 })).toBe(0);
    expect(spoilsMoveValue(initial, { ...orc, type: 'structure' }, { x: 2, y: 3 })).toBe(0);
    expect(spoilsMoveValue(initial, undefined, { x: 2, y: 3 })).toBe(0);
  });

  it('recoge cada marca ortogonal adyacente una vez, sin recoger diagonales', () => {
    const initial = { ...state(), spoils: [{ x: 1, y: 3 }, { x: 3, y: 3 }, { x: 1, y: 2 }] };
    const result = consumeAdjacentSpoils(initial, 'orc');
    expect(result.board[0]).toMatchObject({ currentHealth: 4, attackModifier: 2, permanentHealthBonus: 2 });
    expect(result.spoils).toEqual([{ x: 1, y: 2 }]);
    expect(initial.spoils).toHaveLength(3);
  });
});
