import { describe, expect, it, vi } from 'vitest';
import type * as CardsModule from './cards';
import type { BoardPiece, MatchState } from './types';

vi.mock('./cards', async (importOriginal) => {
  const original = await importOriginal<typeof CardsModule>();
  return { ...original, CARD_BY_ID: { ...original.CARD_BY_ID, 'abordador-prueba': {
    ...original.CARD_BY_ID['sabueso-brasa']!, id: 'abordador-prueba',
    effects: [{ kind: 'passive', id: 'corsair-mist-attack', value: 1 }],
  } } };
});

import { applyAction, createMatch, previewAttackPiece } from './engine';
import { STARTER_DECKS } from './decks';

const piece = (id: string, cardId: string, owner: 'player' | 'ai', y: number): BoardPiece => ({
  instanceId: id, cardId, owner, position: { x: 3, y }, currentHealth: 8, attackModifier: 0,
  movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [],
});
const battle = (): MatchState => ({ ...createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 63), terrain: [],
  board: [piece('atacante', 'abordador-prueba', 'player', 4), piece('objetivo', 'gigante-de-la-escarcha', 'ai', 3)],
  mist: [{ creator: 'ai', position: { x: 3, y: 4 } }],
});

describe('ataque desde Niebla de Corsarios', () => {
  it('añade Ataque solo durante el golpe y la previsión coincide con el resultado', () => {
    const state = battle();
    expect(previewAttackPiece({ ...state, mist: [] }, 'atacante', 'objetivo')?.damageToDefender).toBe(2);
    const preview = previewAttackPiece(state, 'atacante', 'objetivo');
    expect(preview?.damageToDefender).toBe(3);
    const result = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'atacante', defenderId: 'objetivo' });
    expect(result.ok).toBe(true);
    expect(result.state.board.find((item) => item.instanceId === 'objetivo')?.currentHealth).toBe(preview?.defenderHealthAfter);
    expect(result.state.board.find((item) => item.instanceId === 'atacante')?.attackModifier).toBe(0);
  });

  it('silenciar al atacante impide el bono aunque permanezca en Niebla', () => {
    const state = battle();
    const board = state.board.map((item) => item.instanceId === 'atacante'
      ? { ...item, statuses: [{ kind: 'silenced' as const, expiresOnTurn: state.turn + 1 }] } : item);
    expect(previewAttackPiece({ ...state, board }, 'atacante', 'objetivo')?.damageToDefender).toBe(2);
  });
});
