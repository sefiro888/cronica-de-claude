import { describe, expect, it, vi } from 'vitest';
import type * as CardsModule from './cards';
import type { BoardPiece, MatchState } from './types';

vi.mock('./cards', async (importOriginal) => {
  const original = await importOriginal<typeof CardsModule>();
  return { ...original, CARD_BY_ID: { ...original.CARD_BY_ID, 'minotauro-prueba': {
    ...original.CARD_BY_ID['sabueso-brasa']!, id: 'minotauro-prueba',
    effects: [{ kind: 'passive', id: 'minotaur-charge-attack', value: 2 }],
  }, 'arena-prueba': {
    ...original.CARD_BY_ID['forja-carmesi']!, id: 'arena-prueba', effects: [{ kind: 'passive', id: 'minotaur-first-charge-buff' }],
  }, 'honor-prueba': {
    ...original.CARD_BY_ID['lluvia-ceniza']!, id: 'honor-prueba', cost: { generic: 0, colored: {} },
    effects: [{ kind: 'damage', amount: 3, target: 'enemy-piece' }, { kind: 'passive', id: 'minotaur-spell-charge-bonus', value: 1 }],
  } } };
});

import { applyAction, createMatch, previewAttackPiece } from './engine';
import { pushOne } from './marea';
import { STARTER_DECKS } from './decks';

const unit = (id: string, cardId: string, owner: 'player' | 'ai', x: number, y: number): BoardPiece => ({
  instanceId: id, cardId, owner, position: { x, y }, currentHealth: 8, attackModifier: 0,
  movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [],
});
const battle = (): MatchState => ({ ...createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 91), terrain: [],
  board: [unit('minotauro', 'minotauro-prueba', 'player', 3, 6), unit('rival', 'gigante-de-la-escarcha', 'ai', 3, 3)] });

describe('Carga de los Minotauros', () => {
  it('una carrera propia recta de dos casillas potencia solo el primer ataque', () => {
    const state = battle();
    const moved = applyAction(state, { type: 'move', playerId: 'player', pieceId: 'minotauro', to: { x: 3, y: 4 } });
    expect(moved.ok).toBe(true);
    expect(previewAttackPiece(moved.state, 'minotauro', 'rival')?.damageToDefender).toBe(4);
    const hit = applyAction(moved.state, { type: 'attack-piece', playerId: 'player', attackerId: 'minotauro', defenderId: 'rival' });
    expect(hit.ok).toBe(true);
    expect(hit.state.board.find((entry) => entry.instanceId === 'rival')?.currentHealth).toBe(4);
    expect(hit.state.board.find((entry) => entry.instanceId === 'minotauro')?.chargeUsedOnTurn).toBe(state.turn);
    expect(hit.state.board.find((entry) => entry.instanceId === 'minotauro')?.attackedOnTurn).toBe(state.turn);
    const refreshed = { ...hit.state, board: hit.state.board.map((entry) => entry.instanceId === 'minotauro' ? { ...entry, attackedThisTurn: false } : entry) };
    expect(previewAttackPiece(refreshed, 'minotauro', 'rival')?.damageToDefender).toBe(2);
  });

  it('una casilla sola o un empuje no activan Carga', () => {
    const state = battle();
    const step = applyAction(state, { type: 'move', playerId: 'player', pieceId: 'minotauro', to: { x: 3, y: 5 } });
    expect(step.state.board[0]?.chargeOnTurn).toBeUndefined();
    const pushed = pushOne(state, 'ai', 'minotauro', 2, 'pusher');
    expect(pushed.board[0]?.chargeOnTurn).toBeUndefined();
    expect(previewAttackPiece(pushed, 'minotauro', 'rival')?.damageToDefender).toBe(2);
  });

  it('un obstáculo o una unidad en el recorrido impiden completar la carga', () => {
    const state = { ...battle(), terrain: [{ kind: 'rubble' as const, position: { x: 3, y: 5 } }] };
    const move = applyAction(state, { type: 'move', playerId: 'player', pieceId: 'minotauro', to: { x: 3, y: 4 } });
    expect(move.ok).toBe(false);
  });

  it('Dhorak y la arena premian la primera carga propia, no la segunda', () => {
    const base = battle();
    const state = { ...base, players: { ...base.players, player: { ...base.players.player, commanderId: 'dhorak-rey-del-umbral-de-arena' } },
      board: [...base.board, unit('segundo', 'minotauro-prueba', 'player', 5, 6), unit('arena', 'arena-prueba', 'player', 0, 7)] };
    const first = applyAction(state, { type: 'move', playerId: 'player', pieceId: 'minotauro', to: { x: 3, y: 4 } });
    expect(first.state.board[0]?.attackModifier).toBe(1);
    expect(first.state.board[0]?.statuses).toContainEqual({ kind: 'shielded', amount: 1 });
    const second = applyAction(first.state, { type: 'move', playerId: 'player', pieceId: 'segundo', to: { x: 5, y: 4 } });
    expect(second.ok).toBe(true);
    expect(second.state.board.find((entry) => entry.instanceId === 'segundo')?.attackModifier).toBe(0);
    expect(second.state.board.find((entry) => entry.instanceId === 'segundo')?.statuses).toEqual([]);
  });

  it('un hechizo detecta que una unidad ha cargado aunque ya gastara el ataque', () => {
    const base = battle();
    const state = { ...base, players: { ...base.players, player: { ...base.players.player, hand: [{ instanceId: 'honor', cardId: 'honor-prueba' }] } } };
    const charge = applyAction(state, { type: 'move', playerId: 'player', pieceId: 'minotauro', to: { x: 3, y: 4 } });
    const before = charge.state.board.find((entry) => entry.instanceId === 'rival')!.currentHealth;
    const afterAttack = { ...charge.state, board: charge.state.board.map((entry) => entry.instanceId === 'minotauro' ? { ...entry, chargeUsedOnTurn: state.turn } : entry) };
    const cast = applyAction(afterAttack, { type: 'play-card', playerId: 'player', cardInstanceId: 'honor', target: { kind: 'piece', pieceId: 'rival' } });
    expect(cast.ok).toBe(true);
    expect(cast.state.board.find((entry) => entry.instanceId === 'rival')?.currentHealth).toBe(before - 4);
  });
});
