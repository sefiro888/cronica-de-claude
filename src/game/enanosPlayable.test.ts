import { describe, expect, it } from 'vitest';
import { activateCommanderPower, applyAction, createMatch, decisionOptions } from './engine';
import { CARD_BY_ID } from './cards';
import { STARTER_DECKS } from './decks';

const enanos = STARTER_DECKS.find((deck) => deck.faction === 'enanos')!;
const resource = (index: number) => ({ instanceId: `u${index}`, cardId: 'enanos-fuente-del-umbral', faction: 'enanos' as const, exhausted: false });

describe('Enanos jugables', () => {
  it('el mazo registra 50 cartas propias y el Cantero crea una puerta adyacente', () => {
    expect(enanos.cards.reduce((sum, entry) => sum + entry.count, 0)).toBe(50);
    for (const entry of enanos.cards) expect(CARD_BY_ID[entry.cardId]?.faction).toBe('enanos');
    const base = createMatch(enanos, STARTER_DECKS[0]!, 83);
    const state = { ...base, terrain: [], board: [], players: { ...base.players, player: { ...base.players.player,
      nexusHealth: 30, resources: [resource(1)], hand: [{ instanceId: 'cantero', cardId: 'enanos-cantero-del-porton' }],
    } } };
    const played = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'cantero', position: { x: 3, y: 7 } });
    expect(played.ok, played.error?.message).toBe(true);
    const decision = played.state.pendingDecisions?.[0];
    expect(decision?.kind).toBe('gate');
    expect(decisionOptions(played.state, decision!).some((option) => option.to?.x === 3 && option.to.y === 6)).toBe(true);
    const built = applyAction(played.state, { type: 'resolve-choice', playerId: 'player', decisionId: decision!.id, to: { x: 3, y: 6 } });
    expect(built.ok).toBe(true);
    expect(built.state.gates).toEqual([expect.objectContaining({ owner: 'player', position: { x: 3, y: 6 }, open: false })]);
    expect(built.state.players.player.nexusHealth).toBe(31);
  });

  it('el poder de Brottor protege a sus unidades y ofrece dos puertas', () => {
    const base = createMatch(enanos, STARTER_DECKS[0]!, 84);
    const state = { ...base, terrain: [], board: [{ instanceId: 'escudero', cardId: 'enanos-escudero-de-la-puerta', owner: 'player' as const,
      position: { x: 3, y: 6 }, currentHealth: 2, attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [] }],
      players: { ...base.players, player: { ...base.players.player, resources: [resource(1), resource(2), resource(3)] } } };
    const used = activateCommanderPower(state, 'player');
    expect(used.ok).toBe(true);
    expect(used.state.board[0]?.statuses).toContainEqual({ kind: 'shielded', amount: 1 });
    expect(used.state.pendingDecisions?.[0]).toMatchObject({ kind: 'gate', remaining: 2, optional: true });
  });
});
