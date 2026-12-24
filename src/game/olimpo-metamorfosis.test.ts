import { describe, expect, it } from 'vitest';
import { endTurn, field, get, unit } from './cardTestKit';
import { healthOverPrinted } from './pieceText';

describe('Metamorfosis de Olimpo: lo que crece, crece de verdad', () => {
  it('Hidra de Lerna: el +2/+2 también sube su Vida máxima, y puede repetirse', () => {
    const hydra = unit('h', 'hidra-de-lerna', 'player', 3, 5, { currentHealth: 6 });
    const once = endTurn(field({ faction: 'olimpo', board: [hydra] }));
    expect(get(once, 'h')).toMatchObject({ currentHealth: 8, attackModifier: 2 });
    expect(healthOverPrinted(get(once, 'h'))).toBe(2);
    // Sigue herida (8 de 9): al final del próximo turno suyo vuelve a crecer.
    const twice = endTurn(endTurn(once));
    expect(get(twice, 'h')).toMatchObject({ currentHealth: 10, attackModifier: 4 });
    expect(healthOverPrinted(get(twice, 'h'))).toBe(4);
  });

  it('Hidra de Lerna: entera no crece', () => {
    const after = get(endTurn(field({ faction: 'olimpo', board: [unit('h', 'hidra-de-lerna', 'player', 3, 5)] })), 'h');
    expect(after.attackModifier).toBe(0);
    expect(healthOverPrinted(after)).toBe(0);
  });

  it.each([0, 3])('Pegaso de Corinto: la constelación es 5/5 aunque antes tuviera %i de más', (extra) => {
    const horse = unit('p', 'pegaso-de-corinto', 'player', 3, 5, { permanentHealthBonus: extra, currentHealth: 4 + extra });
    const after = get(endTurn(field({ faction: 'olimpo', board: [horse], player: { hybris: 8 } })), 'p');
    expect(after).toMatchObject({ currentHealth: 5, attackModifier: 2 });
    expect(healthOverPrinted(after)).toBe(1);
  });
});
