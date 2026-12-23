import { describe, expect, it, vi } from 'vitest';
import type * as CardCatalog from './cards';

// Esta carta de prueba aún no forma parte de ningún mazo ni del catálogo real.
vi.mock('./cards', async (importOriginal) => {
  const original = await importOriginal<typeof CardCatalog>();
  const template = original.CARD_BY_ID['sabueso-brasa']!;
  return { ...original, CARD_BY_ID: { ...original.CARD_BY_ID, 'test-entrada-niebla': {
    ...template, id: 'test-entrada-niebla', cost: { generic: 0, colored: {} },
    effects: [{ kind: 'passive', id: 'entry-mist-self' }],
  } } };
});

import { STARTER_DECKS } from './decks';
import { applyAction, createMatch } from './engine';

describe('despliegue con Niebla', () => {
  it('crea una marca en la casilla solo después de jugar una unidad válida', () => {
    const match = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 42);
    const state = { ...match, terrain: [], board: [], players: { ...match.players,
      player: { ...match.players.player, hand: [{ instanceId: 'fog-card', cardId: 'test-entrada-niebla' }] },
    } };
    const invalid = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'fog-card', position: { x: 0, y: 0 } });
    expect(invalid.ok).toBe(false);
    expect(invalid.state.mist).toBeUndefined();
    const played = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'fog-card', position: { x: 0, y: 7 } });
    expect(played.ok).toBe(true);
    expect(played.state.mist).toEqual([{ creator: 'player', position: { x: 0, y: 7 } }]);
    expect(played.state.players.player.hand.some((card) => card.instanceId === 'fog-card')).toBe(false);
  });
});
