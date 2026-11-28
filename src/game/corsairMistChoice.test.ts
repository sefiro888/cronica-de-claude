import { describe, expect, it, vi } from 'vitest';
import type * as Cards from './cards';
vi.mock('./cards', async (original) => {
  const cards = await original<typeof Cards>();
  return { ...cards, CARD_BY_ID: { ...cards.CARD_BY_ID, 'manto-prueba': {
    ...cards.CARD_BY_ID['lluvia-ceniza']!, id: 'manto-prueba', cost: { generic: 0, colored: {} },
    effects: [{ kind: 'passive', id: 'corsair-choose-mist', value: 2 }],
  } } };
});
import { applyAction, createMatch, decisionOptions } from './engine';
import { STARTER_DECKS } from './decks';

describe('elección de casillas de Niebla', () => {
  it('permite elegir dos casillas distintas y resolver sin atascar la partida', () => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 43);
    const state = { ...base, terrain: [], players: { ...base.players, player: { ...base.players.player,
      hand: [{ instanceId: 'manto', cardId: 'manto-prueba' }] } } };
    const cast = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'manto' });
    expect(cast.ok).toBe(true);
    const choice = cast.state.pendingDecisions![0]!;
    const first = applyAction(cast.state, { type: 'resolve-choice', playerId: 'player', decisionId: choice.id, to: { x: 2, y: 3 } });
    expect(first.ok).toBe(true);
    expect(first.state.mist).toContainEqual({ position: { x: 2, y: 3 }, creator: 'player' });
    expect(decisionOptions(first.state, first.state.pendingDecisions![0]!)).not.toContainEqual({ to: { x: 2, y: 3 } });
    const second = applyAction(first.state, { type: 'resolve-choice', playerId: 'player', decisionId: choice.id, to: { x: 3, y: 3 } });
    expect(second.ok).toBe(true);
    expect(second.state.pendingDecisions).toHaveLength(0);
    expect(second.state.mist).toHaveLength(2);
  });
  it('permite renunciar a las casillas opcionales', () => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 43);
    const state = { ...base, players: { ...base.players, player: { ...base.players.player,
      hand: [{ instanceId: 'manto', cardId: 'manto-prueba' }] } } };
    const cast = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'manto' });
    const skipped = applyAction(cast.state, { type: 'resolve-choice', playerId: 'player', decisionId: cast.state.pendingDecisions![0]!.id, skip: true });
    expect(skipped.ok).toBe(true);
    expect(skipped.state.pendingDecisions).toHaveLength(0);
  });
});
