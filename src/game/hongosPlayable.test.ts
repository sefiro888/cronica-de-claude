import { describe, expect, it } from 'vitest';
import { activateCommanderPower, applyAction, createMatch, decisionOptions } from './engine';
import { STARTER_DECKS } from './decks';
import { CARD_BY_ID } from './cards';
import type { BoardPiece } from './types';

const piece = (instanceId: string, cardId: string, x: number, y: number): BoardPiece => ({
  instanceId, cardId, owner: 'player', position: { x, y }, currentHealth: CARD_BY_ID[cardId]!.health ?? 3,
  attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [],
});

describe('Hongos jugables', () => {
  it('el mazo usa 50 cartas reales y Lumino fortalece solo la red elegida', () => {
    const hongos = STARTER_DECKS.find((deck) => deck.faction === 'hongos')!;
    expect(hongos.cards.reduce((sum, entry) => sum + entry.count, 0)).toBe(50);
    for (const entry of hongos.cards) expect(CARD_BY_ID[entry.cardId]?.faction).toBe('hongos');
    const base = createMatch(hongos, STARTER_DECKS[0]!, 81);
    const state = { ...base, board: [
      piece('a', 'hongos-jardinero-de-esporas', 2, 5),
      piece('b', 'hongos-guardian-del-micelio', 3, 5),
      piece('c', 'hongos-corredor-del-estanque', 7, 5),
    ], players: { ...base.players, player: { ...base.players.player, resources: [
      { instanceId: 'm1', cardId: 'hongos-fuente-de-micelio', faction: 'hongos' as const, exhausted: false },
      { instanceId: 'm2', cardId: 'hongos-fuente-de-micelio', faction: 'hongos' as const, exhausted: false },
      { instanceId: 'm3', cardId: 'hongos-fuente-de-micelio', faction: 'hongos' as const, exhausted: false },
    ] } } };
    const used = activateCommanderPower(state, 'player');
    expect(used.ok).toBe(true);
    const decision = used.state.pendingDecisions?.[0];
    expect(decision?.kind).toBe('mycelium-power');
    expect(decisionOptions(used.state, decision!).map((option) => option.pieceId)).toEqual(['a', 'b', 'c']);
    const chosen = applyAction(used.state, { type: 'resolve-choice', playerId: 'player', decisionId: decision!.id, pieceId: 'a' });
    expect(chosen.ok).toBe(true);
    expect(chosen.state.board.map((unit) => unit.permanentAttackBonus ?? 0)).toEqual([1, 1, 0]);
  });
});
