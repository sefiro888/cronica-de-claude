import { describe, expect, it } from 'vitest';
import { ManaCostSchema } from './schemas';
import { FACTION_IDS } from './types';

describe('validación de costes de esencia', () => {
  it('acepta un coste de cada facción registrada y costes genéricos', () => {
    for (const faction of FACTION_IDS) {
      expect(ManaCostSchema.safeParse({ generic: 1, colored: { [faction]: 2 } }).success).toBe(true);
    }
    expect(ManaCostSchema.safeParse({ generic: 1, colored: {} }).success).toBe(true);
  });

  it('rechaza esencias desconocidas y cantidades imposibles', () => {
    expect(ManaCostSchema.safeParse({ generic: 0, colored: { inventada: 1 } }).success).toBe(false);
    expect(ManaCostSchema.safeParse({ generic: 0, colored: { fury: -1 } }).success).toBe(false);
    expect(ManaCostSchema.safeParse({ generic: 0, colored: { fury: 1.5 } }).success).toBe(false);
  });
});
