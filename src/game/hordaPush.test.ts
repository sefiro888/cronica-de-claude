import { describe, expect, it, vi } from 'vitest';
import type { BoardPiece, MatchState } from './types';
import type * as CardsModule from './cards';

// La carta sintética solo vive en la prueba: la facción aún no está registrada.
vi.mock('./cards', async (importOriginal) => {
  const original = await importOriginal<typeof CardsModule>();
  return { ...original, CARD_BY_ID: { ...original.CARD_BY_ID, 'orco-prueba': {
    ...original.CARD_BY_ID['sabueso-brasa']!, id: 'orco-prueba', subtype: 'Orco',
  } } };
});

import { pushAll, pushOne } from './marea';

const piece = (id: string, cardId: string, x: number): BoardPiece => ({
  instanceId: id, cardId, owner: 'ai', position: { x, y: 3 }, currentHealth: 2,
  attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 1, statuses: [],
});
const initial = (): MatchState => ({
  terrain: [],
  board: [piece('orc', 'orco-prueba', 2), piece('other', 'sabueso-brasa', 4)],
  spoils: [{ x: 2, y: 2 }, { x: 4, y: 2 }],
} as unknown as MatchState);

describe('Despojos al desplazar unidades', () => {
  it('un empuje a una casilla con Despojos beneficia al orco y conserva el estado anterior', () => {
    const state = initial();
    const result = pushOne(state, 'player', 'orc', 1);
    expect(result.board[0]).toMatchObject({ position: { x: 2, y: 2 }, currentHealth: 3, attackModifier: 1 });
    expect(result.spoils).toEqual([{ x: 4, y: 2 }]);
    expect(state.board[0]?.currentHealth).toBe(2);
    expect(state.spoils).toHaveLength(2);
  });

  it('en un empuje colectivo solo el orco consume la marca de llegada', () => {
    const result = pushAll(initial(), 'player', 1, 'away').state;
    expect(result.board[0]).toMatchObject({ position: { x: 2, y: 2 }, currentHealth: 3, attackModifier: 1 });
    expect(result.board[1]).toMatchObject({ position: { x: 4, y: 2 }, currentHealth: 2, attackModifier: 0 });
    expect(result.spoils).toEqual([{ x: 4, y: 2 }]);
  });

  it('si el empuje está bloqueado no consume Despojos', () => {
    const state = { ...initial(), board: [...initial().board, { ...piece('block', 'sabueso-brasa', 2), position: { x: 2, y: 2 } }] };
    expect(pushOne(state, 'player', 'orc', 1)).toBe(state);
  });

  it('consume cada marca atravesada en un empuje largo, también si queda interrumpido', () => {
    const state = { ...initial(), spoils: [{ x: 2, y: 2 }, { x: 2, y: 1 }, { x: 2, y: 0 }],
      board: [...initial().board, { ...piece('block', 'sabueso-brasa', 2), position: { x: 2, y: 0 } }] };
    const result = pushOne(state, 'player', 'orc', 3);
    expect(result.board[0]).toMatchObject({ position: { x: 2, y: 1 }, currentHealth: 4, attackModifier: 2 });
    expect(result.spoils).toEqual([{ x: 2, y: 0 }]);
  });
});
