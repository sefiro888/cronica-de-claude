import { describe, expect, it } from 'vitest';
import { extinctionVictimIds, herdHealthBonus, packAttackBonus } from './colosos';
import type { BoardPiece, PlayerId } from './types';

const piece = (instanceId: string, cardId: string, owner: PlayerId, x: number, y: number, currentHealth = 3): BoardPiece => ({
  instanceId, cardId, owner, position: { x, y }, currentHealth, attackModifier: 0,
  movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [],
});

describe('prototipos de La Era de los Colosos', () => {
  it('Rebaño cuenta solo otros herbívoros aliados ortogonales y se limita a dos', () => {
    const subject = piece('h', 'herb', 'player', 3, 3);
    const board = [subject, piece('a', 'herb', 'player', 3, 2), piece('b', 'herb', 'player', 2, 3),
      piece('c', 'herb', 'player', 4, 3), piece('enemy', 'herb', 'ai', 3, 4), piece('diagonal', 'herb', 'player', 4, 4)];
    expect(herdHealthBonus(subject, board, new Set(['herb']))).toBe(2);
    expect(herdHealthBonus(subject, [subject, board[4]!, board[5]!], new Set(['herb']))).toBe(0);
  });

  it('Manada necesita otro cazador aliado junto al objetivo y solo suma uno', () => {
    const attacker = piece('a', 'hunter', 'player', 0, 0);
    const target = piece('t', 'prey', 'ai', 2, 2);
    const support = piece('b', 'hunter', 'player', 1, 2);
    const more = piece('c', 'hunter', 'player', 2, 1);
    expect(packAttackBonus(attacker, target, [attacker, target, support, more], new Set(['hunter']))).toBe(1);
    expect(packAttackBonus(attacker, target, [attacker, target], new Set(['hunter']))).toBe(0);
    expect(packAttackBonus(attacker, target, [attacker, target, { ...support, owner: 'ai' }], new Set(['hunter']))).toBe(0);
  });

  it('la Extinción selecciona unidades de ambos bandos según su Vida actual, sin estructuras', () => {
    const board = [piece('a', 'unit', 'player', 0, 0, 5), piece('b', 'unit', 'ai', 1, 0, 7),
      piece('wounded', 'unit', 'ai', 2, 0, 4), piece('building', 'structure', 'ai', 3, 0, 7)];
    expect(extinctionVictimIds(board, new Set(['unit']))).toEqual(['a', 'b']);
    expect(board[0]?.currentHealth).toBe(5);
  });
});
