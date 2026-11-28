import { describe, expect, it } from 'vitest';
import { activateCommanderPower, applyAction, createMatch, previewAttackPiece } from './engine';
import { CARD_BY_ID } from './cards';
import { STARTER_DECKS } from './decks';
import type { BoardPiece } from './types';

const minotauros = STARTER_DECKS.find((deck) => deck.faction === 'minotauros')!;
const unit = (instanceId: string, cardId: string, owner: 'player' | 'ai', x: number, y: number): BoardPiece => ({
  instanceId, cardId, owner, position: { x, y }, currentHealth: CARD_BY_ID[cardId]?.health ?? 3,
  attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [],
});

describe('Minotauros jugables', () => {
  it('el mazo contiene 50 cartas propias y una carga recta mejora el ataque real', () => {
    expect(minotauros.cards.reduce((sum, entry) => sum + entry.count, 0)).toBe(50);
    for (const entry of minotauros.cards) expect(CARD_BY_ID[entry.cardId]?.faction).toBe('minotauros');
    const base = createMatch(minotauros, STARTER_DECKS[0]!, 87);
    const state = { ...base, terrain: [], board: [
      unit('guerrero', 'minotauros-guerrero-del-umbral', 'player', 3, 6),
      unit('rival', 'gigante-de-la-escarcha', 'ai', 3, 3),
    ] };
    const before = previewAttackPiece(state, 'guerrero', 'rival');
    const moved = applyAction(state, { type: 'move', playerId: 'player', pieceId: 'guerrero', to: { x: 3, y: 4 } });
    expect(moved.ok).toBe(true);
    expect(previewAttackPiece(moved.state, 'guerrero', 'rival')?.damageToDefender).toBe((before?.damageToDefender ?? 0) + 1);
    expect(moved.state.board.find((piece) => piece.instanceId === 'guerrero')?.statuses).toContainEqual({ kind: 'shielded', amount: 1 });
  });

  it('el poder de Dhorak refuerza a sus unidades y cura 2 al Nexo', () => {
    const base = createMatch(minotauros, STARTER_DECKS[0]!, 88);
    const resource = (index: number) => ({ instanceId: `m${index}`, cardId: 'minotauros-fuente-del-laberinto', faction: 'minotauros' as const, exhausted: false });
    const state = { ...base, terrain: [], board: [unit('guerrero', 'minotauros-guerrero-del-umbral', 'player', 3, 6)],
      players: { ...base.players, player: { ...base.players.player, nexusHealth: 30, resources: [resource(1), resource(2), resource(3)] } } };
    const used = activateCommanderPower(state, 'player');
    expect(used.ok).toBe(true);
    expect(used.state.board[0]).toMatchObject({ attackModifier: 1, movementModifier: -1 });
    expect(used.state.players.player.nexusHealth).toBe(32);
  });
});
