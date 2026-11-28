import { describe, expect, it, vi } from 'vitest';
import type * as CardsModule from './cards';
import type { BoardPiece, MatchState } from './types';

vi.mock('./cards', async (importOriginal) => {
  const original = await importOriginal<typeof CardsModule>();
  return { ...original, CARD_BY_ID: { ...original.CARD_BY_ID, 'corsario-prueba': {
    ...original.CARD_BY_ID['sabueso-brasa']!, id: 'corsario-prueba',
    effects: [{ kind: 'passive', id: 'corsair-loot-draw' }],
  }, 'corsario-escudo': {
    ...original.CARD_BY_ID['sabueso-brasa']!, id: 'corsario-escudo', effects: [{ kind: 'passive', id: 'corsair-loot-shield' }],
  }, 'corsario-navio': {
    ...original.CARD_BY_ID['forja-carmesi']!, id: 'corsario-navio', effects: [{ kind: 'passive', id: 'corsair-loot-nexus' }],
  } } };
});

import { applyAction, createMatch } from './engine';
import { STARTER_DECKS } from './decks';

const piece = (instanceId: string, cardId: string, owner: 'player' | 'ai', x: number, y: number): BoardPiece => ({
  instanceId, cardId, owner, position: { x, y }, currentHealth: 1, attackModifier: 0,
  movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [],
});

const initial = (): MatchState => ({ ...createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 72), terrain: [], board: [
  { ...piece('atacante1', 'gigante-de-la-escarcha', 'player', 2, 4), currentHealth: 8 },
  { ...piece('atacante2', 'gigante-de-la-escarcha', 'player', 4, 4), currentHealth: 8 },
  piece('victima1', 'sabueso-brasa', 'ai', 2, 3), piece('victima2', 'sabueso-brasa', 'ai', 4, 3),
  piece('corsario1', 'corsario-prueba', 'player', 0, 7), piece('corsario2', 'corsario-prueba', 'player', 1, 7),
] });

describe('Saqueo de robo: prototipo de Corsarios', () => {
  it('cada corsario roba una vez, aunque haya varias bajas enemigas en el mismo turno', () => {
    const state = initial();
    const first = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'atacante1', defenderId: 'victima1' });
    expect(first.ok).toBe(true);
    expect(first.state.players.player.hand).toHaveLength(state.players.player.hand.length + 2);
    expect(first.state.players.player.corsairLootActivatedTurn).toBe(state.turn);
    const second = applyAction(first.state, { type: 'attack-piece', playerId: 'player', attackerId: 'atacante2', defenderId: 'victima2' });
    expect(second.ok).toBe(true);
    expect(second.state.players.player.hand).toHaveLength(first.state.players.player.hand.length);
  });

  it('una copia silenciada no activa Saqueo', () => {
    const state = initial();
    const board = state.board.map((entry) => entry.instanceId === 'corsario1'
      ? { ...entry, statuses: [{ kind: 'silenced' as const, expiresOnTurn: state.turn + 1 }] } : entry);
    const result = applyAction({ ...state, board }, { type: 'attack-piece', playerId: 'player', attackerId: 'atacante1', defenderId: 'victima1' });
    expect(result.ok).toBe(true);
    expect(result.state.players.player.hand).toHaveLength(state.players.player.hand.length + 1);
  });

  it('un contraataque durante el turno rival no activa el Saqueo propio', () => {
    const state = { ...initial(), activePlayer: 'ai' as const, board: [
      piece('enemigo', 'sabueso-brasa', 'ai', 2, 3),
      { ...piece('defensor', 'gigante-de-la-escarcha', 'player', 2, 4), currentHealth: 8 },
      piece('corsario', 'corsario-prueba', 'player', 0, 7),
    ] };
    const result = applyAction(state, { type: 'attack-piece', playerId: 'ai', attackerId: 'enemigo', defenderId: 'defensor' });
    expect(result.ok).toBe(true);
    expect(result.state.board.some((entry) => entry.instanceId === 'enemigo')).toBe(false);
    expect(result.state.players.player.hand).toHaveLength(state.players.player.hand.length);
    expect(result.state.players.player.corsairLootActivatedTurn).toBeUndefined();
  });

  it('resuelve por separado el escudo de un guardián y el daño del navío', () => {
    const state = { ...initial(), board: [
      ...initial().board.map((entry) => entry.instanceId.startsWith('atacante') ? { ...entry, cardId: 'sabueso-brasa' } : entry),
      piece('guardian', 'corsario-escudo', 'player', 2, 7),
      piece('navio', 'corsario-navio', 'player', 3, 7),
    ] };
    const result = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'atacante1', defenderId: 'victima1' });
    expect(result.ok).toBe(true);
    expect(result.state.board.find((entry) => entry.instanceId === 'guardian')?.statuses).toContainEqual({ kind: 'shielded', amount: 1 });
    expect(result.state.players.ai.nexusHealth).toBe(state.players.ai.nexusHealth - 1);
    const second = applyAction(result.state, { type: 'attack-piece', playerId: 'player', attackerId: 'atacante2', defenderId: 'victima2' });
    expect(second.state.players.ai.nexusHealth).toBe(result.state.players.ai.nexusHealth);
  });

  it('un hechizo de área con varias víctimas activa cada copia solo una vez', () => {
    const base = initial();
    const state: MatchState = { ...base, players: { ...base.players, player: { ...base.players.player,
      hand: [{ instanceId: 'erupcion', cardId: 'erupcion-volcanica' }],
      resources: Array.from({ length: 3 }, (_, index) => ({ instanceId: `fuente-${index}`, cardId: 'fuente-fury', faction: 'fury' as const, exhausted: false })),
    } } };
    const result = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'erupcion' });
    expect(result.ok).toBe(true);
    expect(result.state.board.some((entry) => entry.instanceId === 'victima1' || entry.instanceId === 'victima2')).toBe(false);
    expect(result.state.players.player.hand).toHaveLength(2);
  });

  it('la misma copia puede volver a saquear en el turno propio siguiente', () => {
    const state = initial();
    const first = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'atacante1', defenderId: 'victima1' });
    const nextTurn = { ...first.state, turn: first.state.turn + 2 };
    const second = applyAction(nextTurn, { type: 'attack-piece', playerId: 'player', attackerId: 'atacante2', defenderId: 'victima2' });
    expect(second.ok).toBe(true);
    expect(second.state.players.player.hand).toHaveLength(first.state.players.player.hand.length + 2);
  });
});
