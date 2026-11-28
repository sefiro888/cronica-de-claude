import { describe, expect, it, vi } from 'vitest';
import type * as CardsModule from './cards';
import type { BoardPiece, MatchState } from './types';

vi.mock('./cards', async (importOriginal) => {
  const original = await importOriginal<typeof CardsModule>();
  return { ...original, CARD_BY_ID: { ...original.CARD_BY_ID, 'hongo-prueba': {
    ...original.CARD_BY_ID['sabueso-brasa']!, id: 'hongo-prueba',
    effects: [{ kind: 'passive', id: 'mycelium-node' }, { kind: 'passive', id: 'mycelium-large-network-attack', value: 2 }],
  }, 'puente-hongo': {
    ...original.CARD_BY_ID['forja-carmesi']!, id: 'puente-hongo', effects: [{ kind: 'passive', id: 'mycelium-node' }],
  }, 'vigia-hongo': {
    ...original.CARD_BY_ID['fenix-pavesa']!, id: 'vigia-hongo',
    effects: [{ kind: 'passive', id: 'mycelium-node' }, { kind: 'passive', id: 'mycelium-network-range', value: 1 }],
  }, 'guardian-hongo': {
    ...original.CARD_BY_ID['sabueso-brasa']!, id: 'guardian-hongo', health: 3,
    effects: [{ kind: 'passive', id: 'mycelium-node' }, { kind: 'passive', id: 'mycelium-network-health' }],
  }, 'observatorio-hongo': {
    ...original.CARD_BY_ID['forja-carmesi']!, id: 'observatorio-hongo',
    effects: [{ kind: 'passive', id: 'mycelium-node' }, { kind: 'passive', id: 'mycelium-start-draw-connected', value: 1 }],
  }, 'sanador-hongo': {
    ...original.CARD_BY_ID['sabueso-brasa']!, id: 'sanador-hongo',
    effects: [{ kind: 'passive', id: 'mycelium-node' }, { kind: 'passive', id: 'mycelium-start-heal-network', value: 1 }],
  }, 'hongo-entrada': {
    ...original.CARD_BY_ID['sabueso-brasa']!, id: 'hongo-entrada', cost: { generic: 0, colored: {} },
    effects: [{ kind: 'passive', id: 'mycelium-node' }],
  }, 'nido-hongo': {
    ...original.CARD_BY_ID['forja-carmesi']!, id: 'nido-hongo',
    effects: [{ kind: 'passive', id: 'mycelium-node' }, { kind: 'passive', id: 'mycelium-entry-health' }],
  }, 'santuario-hongo': {
    ...original.CARD_BY_ID['forja-carmesi']!, id: 'santuario-hongo',
    effects: [{ kind: 'passive', id: 'mycelium-node' }, { kind: 'passive', id: 'mycelium-entry-shield' }],
  }, 'tejedor-hongo': {
    ...original.CARD_BY_ID['sabueso-brasa']!, id: 'tejedor-hongo', cost: { generic: 0, colored: {} },
    effects: [{ kind: 'passive', id: 'mycelium-node' }, { kind: 'passive', id: 'mycelium-entry-buff', value: 1 }],
  }, 'sanador-entrada-hongo': {
    ...original.CARD_BY_ID['sabueso-brasa']!, id: 'sanador-entrada-hongo', cost: { generic: 0, colored: {} },
    effects: [{ kind: 'passive', id: 'mycelium-node' }, { kind: 'passive', id: 'mycelium-entry-heal', value: 2 }],
  } } };
});

import { applyAction, createMatch, decisionOptions, getValidAttacks, previewAttackPiece } from './engine';
import { myceliumLinks, myceliumNetwork } from './mycelium';
import { STARTER_DECKS } from './decks';

const unit = (id: string, cardId: string, owner: 'player' | 'ai', x: number, y: number): BoardPiece => ({
  instanceId: id, cardId, owner, position: { x, y }, currentHealth: 8, attackModifier: 0,
  movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [],
});
const battle = (): MatchState => ({ ...createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 31), terrain: [],
  board: [unit('hongo', 'hongo-prueba', 'player', 3, 4), unit('rival', 'gigante-de-la-escarcha', 'ai', 3, 3),
    unit('puente', 'puente-hongo', 'player', 2, 4), unit('otro', 'hongo-prueba', 'player', 1, 4)] });

describe('Red de Micelio', () => {
  it('conecta unidades y estructuras propias de forma transitiva', () => {
    const state = battle();
    expect(myceliumNetwork(state, state.board[0]!).map((piece) => piece.instanceId)).toEqual(['hongo', 'puente', 'otro']);
    expect(myceliumLinks(state.board).map(({ from, to }) => [from.instanceId, to.instanceId])).toEqual([['hongo', 'puente'], ['puente', 'otro']]);
    expect(previewAttackPiece(state, 'hongo', 'rival')?.damageToDefender).toBe(4);
    const hit = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'hongo', defenderId: 'rival' });
    expect(hit.state.board.find((piece) => piece.instanceId === 'rival')?.currentHealth).toBe(4);
  });

  it('recalcula la red al perder el puente y no conecta enemigos ni diagonales', () => {
    const state = battle();
    const disconnected = { ...state, board: state.board.map((piece) => piece.instanceId === 'puente'
      ? { ...piece, owner: 'ai' as const } : piece) };
    expect(myceliumNetwork(disconnected, disconnected.board[0]!)).toHaveLength(1);
    expect(myceliumLinks(disconnected.board)).toEqual([]);
    expect(previewAttackPiece(disconnected, 'hongo', 'rival')?.damageToDefender).toBe(2);
  });

  it('el silencio no cambia la pertenencia a la red, pero sí anula la habilidad de quien ataca', () => {
    const state = battle();
    const mutedBridge = { ...state, board: state.board.map((piece) => piece.instanceId === 'puente'
      ? { ...piece, statuses: [{ kind: 'silenced' as const, expiresOnTurn: state.turn + 1 }] } : piece) };
    expect(myceliumNetwork(mutedBridge, mutedBridge.board[0]!)).toHaveLength(3);
    const mutedAttacker = { ...mutedBridge, board: mutedBridge.board.map((piece) => piece.instanceId === 'hongo'
      ? { ...piece, statuses: [{ kind: 'silenced' as const, expiresOnTurn: state.turn + 1 }] } : piece) };
    expect(previewAttackPiece(mutedAttacker, 'hongo', 'rival')?.damageToDefender).toBe(2);
  });

  it('una red amplía el alcance y la opción desaparece al perder la conexión', () => {
    const base = battle();
    const state = { ...base, board: [unit('vigia', 'vigia-hongo', 'player', 3, 5),
      unit('rival', 'gigante-de-la-escarcha', 'ai', 3, 2), unit('puente', 'puente-hongo', 'player', 2, 5)] };
    expect(getValidAttacks(state, 'vigia').pieceIds).toContain('rival');
    const result = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'vigia', defenderId: 'rival' });
    expect(result.ok).toBe(true);
    const disconnected = { ...state, board: state.board.filter((piece) => piece.instanceId !== 'puente') };
    expect(getValidAttacks(disconnected, 'vigia').pieceIds).not.toContain('rival');
  });

  it('conectar y separar una red ajusta la Vida máxima de su guardián', () => {
    const base = battle();
    const state = { ...base, board: [
      { ...unit('guardian', 'guardian-hongo', 'player', 2, 5), currentHealth: 3 },
      unit('compañero', 'hongo-prueba', 'player', 3, 4),
    ] };
    const joined = applyAction(state, { type: 'move', playerId: 'player', pieceId: 'compañero', to: { x: 3, y: 5 } });
    expect(joined.ok).toBe(true);
    expect(joined.state.board[0]).toMatchObject({ currentHealth: 4, myceliumHealthApplied: 1 });
    const again = { ...joined.state, board: joined.state.board.map((piece) => piece.instanceId === 'compañero' ? { ...piece, movedThisTurn: false } : piece) };
    const separated = applyAction(again, { type: 'move', playerId: 'player', pieceId: 'compañero', to: { x: 3, y: 4 } });
    expect(separated.state.board[0]).toMatchObject({ currentHealth: 3, myceliumHealthApplied: 0 });
  });

  it('si pierde su último punto de apoyo, el guardián cae aunque tenga escudo', () => {
    const base = battle();
    const state = { ...base, board: [
      { ...unit('guardian', 'guardian-hongo', 'player', 2, 5), currentHealth: 1, myceliumHealthApplied: 1, statuses: [{ kind: 'shielded' as const, amount: 3 }] },
      unit('compañero', 'hongo-prueba', 'player', 3, 5),
    ] };
    const result = applyAction(state, { type: 'move', playerId: 'player', pieceId: 'compañero', to: { x: 3, y: 4 } });
    expect(result.ok).toBe(true);
    expect(result.state.board.some((piece) => piece.instanceId === 'guardian')).toBe(false);
    expect(result.state.players.player.discard.some((card) => card.instanceId === 'guardian')).toBe(true);
  });

  it('al comenzar el turno el observatorio conectado roba una carta adicional', () => {
    const base = battle();
    const state = { ...base, activePlayer: 'ai' as const, board: [
      unit('observatorio', 'observatorio-hongo', 'player', 2, 5), unit('otro', 'hongo-prueba', 'player', 3, 5),
    ] };
    const result = applyAction(state, { type: 'end-turn', playerId: 'ai' });
    expect(result.ok).toBe(true);
    expect(result.state.players.player.hand).toHaveLength(state.players.player.hand.length + 2);
    const alone = { ...state, board: [state.board[0]!] };
    const noNetwork = applyAction(alone, { type: 'end-turn', playerId: 'ai' });
    expect(noNetwork.state.players.player.hand).toHaveLength(state.players.player.hand.length + 1);
  });

  it('al comenzar el turno cura a otra unidad dañada de su propia red', () => {
    const base = battle();
    const state = { ...base, activePlayer: 'ai' as const, board: [
      { ...unit('sanador', 'sanador-hongo', 'player', 2, 5), currentHealth: 1 },
      { ...unit('herido', 'guardian-hongo', 'player', 3, 5), currentHealth: 2, myceliumHealthApplied: 1 },
      { ...unit('aislado', 'guardian-hongo', 'player', 7, 7), currentHealth: 1 },
    ] };
    const result = applyAction(state, { type: 'end-turn', playerId: 'ai' });
    expect(result.ok).toBe(true);
    expect(result.state.board.find((piece) => piece.instanceId === 'herido')?.currentHealth).toBe(3);
    expect(result.state.board.find((piece) => piece.instanceId === 'sanador')?.currentHealth).toBe(1);
    expect(result.state.board.find((piece) => piece.instanceId === 'aislado')?.currentHealth).toBe(1);
  });

  it('la primera entrada conectada activa a Lumino, Nido y Santuario una sola vez', () => {
    const base = battle();
    const state = { ...base, players: { ...base.players, player: { ...base.players.player, commanderId: 'lumino-voz-de-la-red', nexusHealth: 30,
      hand: [{ instanceId: 'primero', cardId: 'hongo-entrada' }, { instanceId: 'segundo', cardId: 'hongo-entrada' }] } },
      board: [unit('nido', 'nido-hongo', 'player', 1, 7), unit('santuario', 'santuario-hongo', 'player', 2, 7)] };
    const first = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'primero', position: { x: 3, y: 7 } });
    expect(first.ok).toBe(true);
    expect(first.state.players.player.nexusHealth).toBe(31);
    expect(first.state.board.find((piece) => piece.instanceId === 'primero')).toMatchObject({ currentHealth: 2, permanentHealthBonus: 1, statuses: [{ kind: 'shielded', amount: 1 }] });
    const second = applyAction(first.state, { type: 'play-card', playerId: 'player', cardInstanceId: 'segundo', position: { x: 4, y: 7 } });
    expect(second.ok).toBe(true);
    expect(second.state.players.player.nexusHealth).toBe(31);
    expect(second.state.board.find((piece) => piece.instanceId === 'segundo')).toMatchObject({ currentHealth: 1, statuses: [] });
  });

  it('el Tejedor elige a otra unidad conectada y concede un bono permanente', () => {
    const base = battle();
    const state = { ...base, board: [unit('aliado', 'hongo-prueba', 'player', 2, 7), unit('aislado', 'hongo-prueba', 'player', 7, 7)],
      players: { ...base.players, player: { ...base.players.player, hand: [{ instanceId: 'tejedor', cardId: 'tejedor-hongo' }] } } };
    const entry = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'tejedor', position: { x: 3, y: 7 } });
    expect(entry.ok).toBe(true);
    const decision = entry.state.pendingDecisions![0]!;
    expect(decisionOptions(entry.state, decision)).toEqual([{ pieceId: 'aliado' }]);
    const selected = applyAction(entry.state, { type: 'resolve-choice', playerId: 'player', decisionId: decision.id, pieceId: 'aliado' });
    expect(selected.ok).toBe(true);
    expect(selected.state.board.find((piece) => piece.instanceId === 'aliado')).toMatchObject({ attackModifier: 1, permanentAttackBonus: 1, permanentHealthBonus: 1 });
  });

  it('el Sanador solo ofrece otras unidades dañadas de su red', () => {
    const base = battle();
    const state = { ...base, board: [{ ...unit('herido', 'guardian-hongo', 'player', 2, 7), currentHealth: 1 },
      { ...unit('aislado', 'guardian-hongo', 'player', 7, 7), currentHealth: 1 }],
      players: { ...base.players, player: { ...base.players.player, hand: [{ instanceId: 'sanador', cardId: 'sanador-entrada-hongo' }] } } };
    const entry = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'sanador', position: { x: 3, y: 7 } });
    const decision = entry.state.pendingDecisions![0]!;
    expect(decisionOptions(entry.state, decision)).toEqual([{ pieceId: 'herido' }]);
    const selected = applyAction(entry.state, { type: 'resolve-choice', playerId: 'player', decisionId: decision.id, pieceId: 'herido' });
    expect(selected.ok).toBe(true);
    expect(selected.state.board.find((piece) => piece.instanceId === 'herido')?.currentHealth).toBe(4);
  });
});
