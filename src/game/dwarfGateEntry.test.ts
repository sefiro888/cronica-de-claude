import { describe, expect, it, vi } from 'vitest';
import type * as CardsModule from './cards';
import type { MatchState } from './types';

vi.mock('./cards', async (importOriginal) => {
  const original = await importOriginal<typeof CardsModule>();
  return { ...original, CARD_BY_ID: { ...original.CARD_BY_ID, 'cantero-prueba': {
    ...original.CARD_BY_ID['sabueso-brasa']!, id: 'cantero-prueba', cost: { generic: 0, colored: {} },
    effects: [{ kind: 'passive', id: 'dwarf-entry-gate', value: 1 }],
  }, 'vigia-puerta': {
    ...original.CARD_BY_ID['sabueso-brasa']!, id: 'vigia-puerta', effects: [{ kind: 'passive', id: 'dwarf-adjacent-gate-attack', value: 1 }],
  }, 'bastion-puerta': {
    ...original.CARD_BY_ID['forja-carmesi']!, id: 'bastion-puerta', effects: [{ kind: 'passive', id: 'dwarf-start-heal-closed-gates', value: 2 }],
  }, 'maestro-llaves': {
    ...original.CARD_BY_ID['sabueso-brasa']!, id: 'maestro-llaves', effects: [{ kind: 'passive', id: 'dwarf-extra-gate-toggle' }],
  }, 'sellar-prueba': {
    ...original.CARD_BY_ID['lluvia-ceniza']!, id: 'sellar-prueba', cost: { generic: 0, colored: {} },
    effects: [{ kind: 'passive', id: 'dwarf-spell-gate', value: 1 }],
  }, 'pasadizo-prueba': {
    ...original.CARD_BY_ID['forja-carmesi']!, id: 'pasadizo-prueba', effects: [{ kind: 'passive', id: 'dwarf-first-move-shield' }],
  } } };
});

import { applyAction, createMatch, decisionOptions, handCardBlockReason, previewAttackPiece } from './engine';
import { CARD_BY_ID } from './cards';
import { STARTER_DECKS } from './decks';

const battle = (): MatchState => {
  const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 22);
  return { ...base, terrain: [], board: [], players: { ...base.players, player: { ...base.players.player,
    commanderId: 'brottor-guardian-del-umbral', nexusHealth: 30,
    hand: [{ instanceId: 'cantero1', cardId: 'cantero-prueba' }, { instanceId: 'cantero2', cardId: 'cantero-prueba' }],
  } } };
};

describe('crear una puerta al desplegar una carta', () => {
  it('elige una casilla adyacente válida y Brottor cura solo en la primera puerta del turno', () => {
    const state = battle();
    const played = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'cantero1', position: { x: 3, y: 7 } });
    expect(played.ok).toBe(true);
    const decision = played.state.pendingDecisions![0]!;
    const options = decisionOptions(played.state, decision);
    expect(options.map((option) => option.to)).toContainEqual({ x: 3, y: 6 });
    expect(options.map((option) => option.to)).not.toContainEqual({ x: 0, y: 0 });
    const chosen = applyAction(played.state, { type: 'resolve-choice', playerId: 'player', decisionId: decision.id, to: { x: 3, y: 6 } });
    expect(chosen.ok).toBe(true);
    expect(chosen.state.gates?.[0]).toMatchObject({ owner: 'player', position: { x: 3, y: 6 }, open: false });
    expect(chosen.state.players.player.nexusHealth).toBe(31);
    const again = applyAction(chosen.state, { type: 'play-card', playerId: 'player', cardInstanceId: 'cantero2', position: { x: 5, y: 7 } });
    const second = again.state.pendingDecisions![0]!;
    const placed = applyAction(again.state, { type: 'resolve-choice', playerId: 'player', decisionId: second.id, to: { x: 5, y: 6 } });
    expect(placed.ok).toBe(true);
    expect(placed.state.gates).toHaveLength(2);
    expect(placed.state.players.player.nexusHealth).toBe(31);
  });

  it('no abre una elección imposible si el propietario ya tiene tres puertas', () => {
    const state = { ...battle(), gates: [
      { id: 'a', owner: 'player' as const, position: { x: 0, y: 6 }, open: false },
      { id: 'b', owner: 'player' as const, position: { x: 1, y: 6 }, open: false },
      { id: 'c', owner: 'player' as const, position: { x: 2, y: 6 }, open: false },
    ] };
    const played = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'cantero1', position: { x: 3, y: 7 } });
    expect(played.ok).toBe(true);
    expect(played.state.pendingDecisions ?? []).toHaveLength(0);
  });

  it('una puerta cerrada propia adyacente da el bono en previsión y combate', () => {
    const base = battle();
    const piece = (id: string, cardId: string, owner: 'player' | 'ai', x: number, y: number) => ({ instanceId: id, cardId, owner,
      position: { x, y }, currentHealth: 8, attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [] });
    const state = { ...base, board: [piece('vigia', 'vigia-puerta', 'player', 3, 4), piece('rival', 'gigante-de-la-escarcha', 'ai', 3, 3)],
      gates: [{ id: 'g', owner: 'player' as const, position: { x: 2, y: 4 }, open: false }] };
    expect(previewAttackPiece(state, 'vigia', 'rival')?.damageToDefender).toBe(3);
    const hit = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'vigia', defenderId: 'rival' });
    expect(hit.state.board.find((unit) => unit.instanceId === 'rival')?.currentHealth).toBe(5);
    const open = { ...state, gates: [{ ...state.gates[0]!, open: true }] };
    expect(previewAttackPiece(open, 'vigia', 'rival')?.damageToDefender).toBe(2);
  });

  it('el bastión cura por puertas propias cerradas hasta el máximo indicado', () => {
    const base = battle();
    const bastion = { instanceId: 'bastion', cardId: 'bastion-puerta', owner: 'player' as const, position: { x: 0, y: 7 },
      currentHealth: 5, attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [] };
    const state = { ...base, activePlayer: 'ai' as const, board: [bastion], gates: [
      { id: 'a', owner: 'player' as const, position: { x: 0, y: 6 }, open: false },
      { id: 'b', owner: 'player' as const, position: { x: 1, y: 6 }, open: false },
      { id: 'c', owner: 'player' as const, position: { x: 2, y: 6 }, open: false },
      { id: 'rival', owner: 'ai' as const, position: { x: 7, y: 6 }, open: false },
    ] };
    const end = applyAction(state, { type: 'end-turn', playerId: 'ai' });
    expect(end.ok).toBe(true);
    expect(end.state.players.player.nexusHealth).toBe(32);
  });

  it('el Maestro concede un cambio adicional y no permite una tercera operación', () => {
    const base = battle();
    const master = { instanceId: 'maestro', cardId: 'maestro-llaves', owner: 'player' as const, position: { x: 0, y: 7 },
      currentHealth: 2, attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [] };
    const state = { ...base, board: [master], gates: [{ id: 'puerta', owner: 'player' as const, position: { x: 3, y: 6 }, open: false }] };
    const first = applyAction(state, { type: 'toggle-gate', playerId: 'player', gateId: 'puerta' });
    const second = applyAction(first.state, { type: 'toggle-gate', playerId: 'player', gateId: 'puerta' });
    expect(second.ok).toBe(true);
    expect(second.state.gates?.[0]?.open).toBe(false);
    expect(second.state.board[0]?.dwarfExtraGateUsedTurn).toBe(state.turn);
    expect(applyAction(second.state, { type: 'toggle-gate', playerId: 'player', gateId: 'puerta' }).ok).toBe(false);
    const muted = { ...first.state, board: [{ ...master, statuses: [{ kind: 'silenced' as const, expiresOnTurn: state.turn + 1 }] }] };
    expect(applyAction(muted, { type: 'toggle-gate', playerId: 'player', gateId: 'puerta' }).ok).toBe(false);
  });

  it('un hechizo crea una puerta en una casilla elegida sin exigir unidad objetivo', () => {
    const base = battle();
    const spell = { instanceId: 'sellar', cardId: 'sellar-prueba' };
    const state = { ...base, players: { ...base.players, player: { ...base.players.player, hand: [spell] } } };
    expect(handCardBlockReason(state, 'player', CARD_BY_ID[spell.cardId]!, spell)).toBeUndefined();
    const cast = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: spell.instanceId });
    expect(cast.ok).toBe(true);
    const decision = cast.state.pendingDecisions![0]!;
    const selected = applyAction(cast.state, { type: 'resolve-choice', playerId: 'player', decisionId: decision.id, to: { x: 4, y: 3 } });
    expect(selected.ok).toBe(true);
    expect(selected.state.gates?.[0]).toMatchObject({ position: { x: 4, y: 3 }, owner: 'player', open: false });
  });

  it('no permite gastar el hechizo obligatorio si ya hay tres puertas propias', () => {
    const base = battle();
    const spell = { instanceId: 'sellar', cardId: 'sellar-prueba' };
    const state = { ...base, players: { ...base.players, player: { ...base.players.player, hand: [spell] } }, gates: [
      { id: 'a', owner: 'player' as const, position: { x: 0, y: 0 }, open: false },
      { id: 'b', owner: 'player' as const, position: { x: 1, y: 0 }, open: false },
      { id: 'c', owner: 'player' as const, position: { x: 2, y: 0 }, open: false },
    ] };
    expect(handCardBlockReason(state, 'player', CARD_BY_ID[spell.cardId]!, spell)).toBe('No hay espacio para otra puerta.');
    const cast = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: spell.instanceId });
    expect(cast.ok).toBe(false);
    expect(cast.state.players.player.hand).toEqual([spell]);
  });

  it('el Pasadizo protege solo a la primera unidad que se mueve ese turno', () => {
    const base = battle();
    const unit = (id: string, cardId: string, x: number, y: number) => ({ instanceId: id, cardId, owner: 'player' as const,
      position: { x, y }, currentHealth: 3, attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [] });
    const state = { ...base, board: [unit('primero', 'sabueso-brasa', 2, 6), unit('segundo', 'sabueso-brasa', 5, 6), unit('pasadizo', 'pasadizo-prueba', 0, 7)] };
    const first = applyAction(state, { type: 'move', playerId: 'player', pieceId: 'primero', to: { x: 2, y: 5 } });
    expect(first.ok).toBe(true);
    expect(first.state.board.find((piece) => piece.instanceId === 'primero')?.statuses).toContainEqual({ kind: 'shielded', amount: 1 });
    const second = applyAction(first.state, { type: 'move', playerId: 'player', pieceId: 'segundo', to: { x: 5, y: 5 } });
    expect(second.ok).toBe(true);
    expect(second.state.board.find((piece) => piece.instanceId === 'segundo')?.statuses).toEqual([]);
  });
});
