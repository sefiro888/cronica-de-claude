import { describe, expect, it, vi } from 'vitest';
import type * as CardsModule from './cards';
import type { BoardPiece, MatchState } from './types';

vi.mock('./cards', async (importOriginal) => {
  const original = await importOriginal<typeof CardsModule>();
  return { ...original, CARD_BY_ID: { ...original.CARD_BY_ID, 'centauro-prueba': {
    ...original.CARD_BY_ID['sabueso-brasa']!, id: 'centauro-prueba',
    effects: [{ kind: 'passive', id: 'centaur-marching-attack', value: 1 }],
  }, 'centauro-escudo': {
    ...original.CARD_BY_ID['sabueso-brasa']!, id: 'centauro-escudo',
    effects: [{ kind: 'passive', id: 'centaur-move-shield' }],
  }, 'centauro-bandera': {
    ...original.CARD_BY_ID['forja-carmesi']!, id: 'centauro-bandera',
    effects: [{ kind: 'passive', id: 'centaur-first-move-buff' }],
  }, 'centauro-senor': {
    ...original.CARD_BY_ID['sabueso-brasa']!, id: 'centauro-senor',
    effects: [{ kind: 'passive', id: 'centaur-marching-aura' }],
  }, 'centauro-retirada': {
    ...original.CARD_BY_ID['fenix-pavesa']!, id: 'centauro-retirada',
    effects: [{ kind: 'passive', id: 'centaur-retreat' }],
  }, 'centauro-retirada-cerca': {
    ...original.CARD_BY_ID['sabueso-brasa']!, id: 'centauro-retirada-cerca',
    effects: [{ kind: 'passive', id: 'centaur-retreat' }],
  } } };
});

import { applyAction, createMatch, decisionOptions, previewAttackPiece } from './engine';
import { pushOne } from './marea';
import { STARTER_DECKS } from './decks';

const unit = (id: string, cardId: string, owner: 'player' | 'ai', x: number, y: number): BoardPiece => ({
  instanceId: id, cardId, owner, position: { x, y }, currentHealth: 8, attackModifier: 0,
  movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [],
});
const battle = (cardId = 'centauro-prueba'): MatchState => ({ ...createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 50), terrain: [],
  board: [unit('centauro', cardId, 'player', 3, 5), unit('rival', 'gigante-de-la-escarcha', 'ai', 3, 3)] });

describe('En marcha de los Centauros', () => {
  it('el movimiento propio activa el bono en previsión y combate, sin convertirlo en permanente', () => {
    const state = battle();
    const moved = applyAction(state, { type: 'move', playerId: 'player', pieceId: 'centauro', to: { x: 3, y: 4 } });
    expect(moved.ok).toBe(true);
    expect(moved.state.board[0]?.ownMoveOnTurn).toBe(state.turn);
    const preview = previewAttackPiece(moved.state, 'centauro', 'rival');
    expect(preview?.damageToDefender).toBe(3);
    const hit = applyAction(moved.state, { type: 'attack-piece', playerId: 'player', attackerId: 'centauro', defenderId: 'rival' });
    expect(hit.state.board.find((entry) => entry.instanceId === 'rival')?.currentHealth).toBe(preview?.defenderHealthAfter);
    expect(previewAttackPiece({ ...moved.state, turn: state.turn + 2 }, 'centauro', 'rival')?.damageToDefender).toBe(2);
  });

  it('un empuje rival no cuenta como movimiento propio', () => {
    const state = battle();
    const pushed = pushOne(state, 'ai', 'centauro', 1, 'pusher');
    expect(pushed.board[0]?.position.y).toBe(4);
    expect(pushed.board[0]?.ownMoveOnTurn).toBeUndefined();
    expect(previewAttackPiece(pushed, 'centauro', 'rival')?.damageToDefender).toBe(2);
  });

  it('el defensor obtiene escudo al moverse, salvo si está silenciado', () => {
    const state = battle('centauro-escudo');
    const moved = applyAction(state, { type: 'move', playerId: 'player', pieceId: 'centauro', to: { x: 3, y: 4 } });
    expect(moved.state.board[0]?.statuses).toContainEqual({ kind: 'shielded', amount: 1 });
    const muted = { ...state, board: state.board.map((item) => item.instanceId === 'centauro'
      ? { ...item, statuses: [{ kind: 'silenced' as const, expiresOnTurn: state.turn + 1 }] } : item) };
    const silentMove = applyAction(muted, { type: 'move', playerId: 'player', pieceId: 'centauro', to: { x: 3, y: 4 } });
    expect(silentMove.state.board[0]?.statuses.some((status) => status.kind === 'shielded')).toBe(false);
  });

  it('Sairon y cada estandarte potencian solo la primera unidad movida de su turno', () => {
    const base = battle();
    const state = { ...base, players: { ...base.players, player: { ...base.players.player, commanderId: 'sairon-explorador-del-horizonte' } },
      board: [...base.board, unit('segundo', 'sabueso-brasa', 'player', 5, 6), unit('bandera', 'centauro-bandera', 'player', 0, 7)] };
    const first = applyAction(state, { type: 'move', playerId: 'player', pieceId: 'centauro', to: { x: 3, y: 4 } });
    expect(first.state.board.find((entry) => entry.instanceId === 'centauro')?.attackModifier).toBe(2);
    const second = applyAction(first.state, { type: 'move', playerId: 'player', pieceId: 'segundo', to: { x: 5, y: 5 } });
    expect(second.ok).toBe(true);
    expect(second.state.board.find((entry) => entry.instanceId === 'segundo')?.attackModifier).toBe(0);
    const end = applyAction(second.state, { type: 'end-turn', playerId: 'player' });
    expect(end.state.board.find((entry) => entry.instanceId === 'centauro')?.attackModifier).toBe(0);
  });

  it('el aura beneficia a otra unidad en marcha y desaparece al silenciar a su fuente', () => {
    const base = battle();
    const state = { ...base, board: [...base.board, unit('senor', 'centauro-senor', 'player', 0, 7)] };
    const moved = applyAction(state, { type: 'move', playerId: 'player', pieceId: 'centauro', to: { x: 3, y: 4 } });
    expect(previewAttackPiece(moved.state, 'centauro', 'rival')?.damageToDefender).toBe(4);
    const board = moved.state.board.map((entry) => entry.instanceId === 'senor'
      ? { ...entry, statuses: [{ kind: 'silenced' as const, expiresOnTurn: state.turn + 1 }] } : entry);
    expect(previewAttackPiece({ ...moved.state, board }, 'centauro', 'rival')?.damageToDefender).toBe(3);
  });

  it('ofrece retirarse solo a la atacante superviviente, sin devolverle el ataque', () => {
    const state = battle('centauro-retirada');
    const result = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'centauro', defenderId: 'rival' });
    const decision = result.state.pendingDecisions?.[0];
    expect(decision).toMatchObject({ reason: 'centaur-retreat', onlyPieceId: 'centauro', optional: true });
    const options = decisionOptions(result.state, decision!);
    expect(options.length).toBeGreaterThan(0);
    expect(options.every((option) => option.pieceId === 'centauro')).toBe(true);
    const chosen = applyAction(result.state, { type: 'resolve-choice', playerId: 'player', decisionId: decision!.id, ...options[0]! });
    expect(chosen.ok).toBe(true);
    expect(chosen.state.board.find((entry) => entry.instanceId === 'centauro')).toMatchObject({ attackedThisTurn: true, centaurRetreatUsedTurn: state.turn });
    expect(chosen.state.pendingDecisions).toHaveLength(0);
  });

  it('permite renunciar a la retirada', () => {
    const result = applyAction(battle('centauro-retirada'), { type: 'attack-piece', playerId: 'player', attackerId: 'centauro', defenderId: 'rival' });
    const decision = result.state.pendingDecisions![0]!;
    const skipped = applyAction(result.state, { type: 'resolve-choice', playerId: 'player', decisionId: decision.id, skip: true });
    expect(skipped.ok).toBe(true);
    expect(skipped.state.board.find((entry) => entry.instanceId === 'centauro')?.position).toEqual({ x: 3, y: 5 });
  });

  it('no ofrece retirada a una unidad que cae por el contraataque', () => {
    const base = battle('centauro-retirada-cerca');
    const state = { ...base, board: [
      { ...base.board[0]!, currentHealth: 1, position: { x: 3, y: 4 } }, base.board[1]!,
    ] };
    const result = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'centauro', defenderId: 'rival' });
    expect(result.ok).toBe(true);
    expect(result.state.board.some((entry) => entry.instanceId === 'centauro')).toBe(false);
    expect(result.state.pendingDecisions ?? []).toHaveLength(0);
  });
});
