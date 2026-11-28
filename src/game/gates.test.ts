import { describe, expect, it } from 'vitest';
import { applyAction, createMatch, getBreakableObstacles, getValidMoves } from './engine';
import { STARTER_DECKS } from './decks';
import { createGate } from './gates';
import { pushOne } from './marea';
import { chooseBaselineAiAction } from './ai';
import type { BoardPiece, MatchState } from './types';

const unit = (owner: 'player' | 'ai', x: number, y: number): BoardPiece => ({
  instanceId: 'unidad', cardId: 'sabueso-brasa', owner, position: { x, y }, currentHealth: 3,
  attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [],
});
const battle = (): MatchState => ({ ...createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 17), terrain: [], board: [unit('player', 3, 5)] });

describe('Puertas de los Enanos: motor provisional', () => {
  it('solo crea puertas en casillas libres y limita cada propietario a tres', () => {
    const state = battle();
    expect(createGate(state, 'player', { x: 3, y: 5 })).toBeUndefined();
    expect(createGate(state, 'player', { x: -1, y: 1 })).toBeUndefined();
    const first = createGate(state, 'player', { x: 2, y: 5 })!;
    const second = createGate(first, 'player', { x: 1, y: 5 })!;
    const third = createGate(second, 'player', { x: 0, y: 5 })!;
    expect(createGate(third, 'player', { x: 0, y: 4 })).toBeUndefined();
    expect(createGate(third, 'ai', { x: 0, y: 4 })?.gates).toHaveLength(4);
    expect(state.gates).toBeUndefined();
  });

  it('una puerta cerrada bloquea y el dueño puede abrirla una vez por turno', () => {
    const state = createGate(battle(), 'player', { x: 3, y: 4 })!;
    const id = state.gates![0]!.id;
    expect(getValidMoves(state, 'unidad')).not.toContainEqual({ x: 3, y: 4 });
    const opened = applyAction(state, { type: 'toggle-gate', playerId: 'player', gateId: id });
    expect(opened.ok).toBe(true);
    expect(getValidMoves(opened.state, 'unidad')).toContainEqual({ x: 3, y: 4 });
    expect(applyAction(opened.state, { type: 'toggle-gate', playerId: 'player', gateId: id }).ok).toBe(false);
    expect(applyAction(state, { type: 'toggle-gate', playerId: 'ai', gateId: id }).ok).toBe(false);
  });

  it('una puerta abierta ocupada no puede cerrarse', () => {
    const base = createGate(battle(), 'player', { x: 3, y: 4 })!;
    const id = base.gates![0]!.id;
    const opened = applyAction(base, { type: 'toggle-gate', playerId: 'player', gateId: id }).state;
    const occupied = { ...opened, turn: opened.turn + 2, board: [unit('player', 3, 4)] };
    expect(applyAction(occupied, { type: 'toggle-gate', playerId: 'player', gateId: id }).ok).toBe(false);
  });

  it('se destruye de un golpe y no cuenta como muerte de unidad', () => {
    const state = createGate(battle(), 'ai', { x: 3, y: 4 })!;
    expect(getBreakableObstacles(state, 'unidad')).toContainEqual({ x: 3, y: 4 });
    const result = applyAction(state, { type: 'break-obstacle', playerId: 'player', attackerId: 'unidad', position: { x: 3, y: 4 } });
    expect(result.ok).toBe(true);
    expect(result.state.gates).toEqual([]);
    expect(result.state.board[0]?.attackedThisTurn).toBe(true);
    expect(result.state.board[0]?.attackedOnTurn).toBeUndefined();
    expect(result.state.players.ai.discard).toEqual(state.players.ai.discard);
  });

  it('un empuje no atraviesa una puerta cerrada ni escombros', () => {
    const state = createGate(battle(), 'ai', { x: 3, y: 4 })!;
    expect(pushOne(state, 'ai', 'unidad', 1, 'pusher')).toBe(state);
    const rubble = { ...battle(), terrain: [{ kind: 'rubble' as const, position: { x: 3, y: 4 } }] };
    expect(pushOne(rubble, 'ai', 'unidad', 1, 'pusher')).toBe(rubble);
  });

  it('la IA abre su puerta cuando es la única forma de avanzar', () => {
    const base = battle();
    const state = { ...base, activePlayer: 'ai' as const, board: [unit('ai', 0, 1)],
      players: { ...base.players, ai: { ...base.players.ai, hand: [], commanderPowerUsed: true } } };
    const gated = createGate(state, 'ai', { x: 0, y: 2 })!;
    const action = chooseBaselineAiAction(gated, new Set(), 'normal', 'ai');
    expect(action).toEqual({ type: 'toggle-gate', playerId: 'ai', gateId: gated.gates![0]!.id });
    expect(applyAction(gated, action).ok).toBe(true);
  });

  it('no abre solo para avanzar si un enemigo está junto a la puerta', () => {
    const base = battle();
    const enemy = { ...unit('player', 1, 2), instanceId: 'enemigo', attackedThisTurn: true };
    const state = { ...base, activePlayer: 'ai' as const, board: [unit('ai', 0, 1), enemy],
      players: { ...base.players, ai: { ...base.players.ai, hand: [], commanderPowerUsed: true } } };
    const gated = createGate(state, 'ai', { x: 0, y: 2 })!;
    expect(chooseBaselineAiAction(gated, new Set(), 'normal', 'ai').type).not.toBe('toggle-gate');
  });
});
