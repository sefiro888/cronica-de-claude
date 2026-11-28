import { describe, expect, it } from 'vitest';
import { STARTER_DECKS } from './decks';
import { applyAction, createMatch, previewAttackPiece } from './engine';
import { CARD_BY_ID } from './cards';
import { applyEntryMist } from './newFactionMechanics';
import type { BoardPiece, MatchState, PlayerId, Position } from './types';

const piece = (instanceId: string, cardId: string, owner: PlayerId, position: Position): BoardPiece => ({
  instanceId, cardId, owner, position, currentHealth: 7, attackModifier: 0,
  movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [],
});

const battle = (distance: number, targetCard = 'gigante-de-la-escarcha'): MatchState => ({
  ...createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 42), terrain: [],
  board: [piece('attacker', 'fenix-pavesa', 'player', { x: 3, y: 5 }),
    piece('target', targetCard, 'ai', { x: 3, y: 5 - distance })],
  mist: [{ creator: 'player', position: { x: 3, y: 5 - distance } }],
});

describe('niebla en el motor de batalla', () => {
  it('una unidad con la habilidad deja niebla en su casilla al entrar, sin duplicar marcas', () => {
    const initial = { ...battle(2), mist: [] };
    const deployed = initial.board[0]!;
    const card = { ...CARD_BY_ID['fenix-pavesa']!, effects: [{ kind: 'passive' as const, id: 'entry-mist-self' }] };
    const next = applyEntryMist(initial, deployed, card);
    expect(next.mist).toEqual([{ creator: 'player', position: deployed.position }]);
    expect(applyEntryMist(next, deployed, card).mist).toHaveLength(1);
    expect(applyEntryMist(initial, deployed, CARD_BY_ID['fenix-pavesa']!)).toBe(initial);
    expect(applyEntryMist({ ...initial, board: [] }, deployed, card).mist).toEqual([]);
  });
  it('reduce el ataque lejano a una unidad y la previsión coincide con el combate real', () => {
    const initial = battle(2);
    const withoutMist = { ...initial, mist: [] };
    const normal = previewAttackPiece(withoutMist, 'attacker', 'target');
    const preview = previewAttackPiece(initial, 'attacker', 'target');
    expect(normal?.damageToDefender).toBe(2);
    expect(preview?.damageToDefender).toBe(1);
    const result = applyAction(initial, { type: 'attack-piece', playerId: 'player', attackerId: 'attacker', defenderId: 'target' });
    expect(result.ok).toBe(true);
    expect(result.state.board.find((unit) => unit.instanceId === 'target')?.currentHealth).toBe(preview?.defenderHealthAfter);
  });

  it('no reduce un ataque adyacente ni la protección de una estructura', () => {
    expect(previewAttackPiece(battle(1), 'attacker', 'target')?.damageToDefender).toBe(2);
    expect(previewAttackPiece(battle(2, 'forja-carmesi'), 'attacker', 'target')?.damageToDefender).toBe(2);
  });

  it('mantiene la niebla hasta el comienzo del siguiente turno de su creador', () => {
    const initial = { ...battle(2), mist: [
      { creator: 'player' as const, position: { x: 1, y: 1 } },
      { creator: 'ai' as const, position: { x: 2, y: 2 } },
    ] };
    const next = applyAction(initial, { type: 'end-turn', playerId: 'player' });
    expect(next.ok).toBe(true);
    expect(next.state.mist).toEqual([{ creator: 'player', position: { x: 1, y: 1 } }]);
    const back = applyAction(next.state, { type: 'end-turn', playerId: 'ai' });
    expect(back.ok).toBe(true);
    expect(back.state.mist).toEqual([]);
  });
});
