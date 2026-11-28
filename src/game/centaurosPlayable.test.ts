import { describe, expect, it } from 'vitest';
import { activateCommanderPower, applyAction, createMatch, previewAttackPiece } from './engine';
import { CARD_BY_ID } from './cards';
import { STARTER_DECKS } from './decks';
import type { BoardPiece } from './types';

const centauros = STARTER_DECKS.find((deck) => deck.faction === 'centauros')!;
const unit = (instanceId: string, cardId: string, owner: 'player' | 'ai', x: number, y: number): BoardPiece => ({
  instanceId, cardId, owner, position: { x, y }, currentHealth: CARD_BY_ID[cardId]?.health ?? 3,
  attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [],
});

describe('Centauros jugables', () => {
  it('la baraja contiene 50 cartas propias y el Arquero mejora al ponerse en marcha', () => {
    expect(centauros.cards.reduce((sum, entry) => sum + entry.count, 0)).toBe(50);
    for (const entry of centauros.cards) expect(CARD_BY_ID[entry.cardId]?.faction).toBe('centauros');
    const base = createMatch(centauros, STARTER_DECKS[0]!, 85);
    const state = { ...base, terrain: [], board: [
      unit('arquero', 'centauros-arquero-de-la-colina', 'player', 3, 6),
      unit('rival', 'sabueso-brasa', 'ai', 3, 3),
    ] };
    const before = previewAttackPiece(state, 'arquero', 'rival');
    const moved = applyAction(state, { type: 'move', playerId: 'player', pieceId: 'arquero', to: { x: 3, y: 5 } });
    expect(moved.ok).toBe(true);
    const after = previewAttackPiece(moved.state, 'arquero', 'rival');
    expect(after?.damageToDefender).toBeGreaterThan(before?.damageToDefender ?? 0);
  });

  it('el poder de Sairon concede Ataque, Movimiento y una carta', () => {
    const base = createMatch(centauros, STARTER_DECKS[0]!, 86);
    const resource = (index: number) => ({ instanceId: `h${index}`, cardId: 'centauros-fuente-del-horizonte', faction: 'centauros' as const, exhausted: false });
    const state = { ...base, terrain: [], board: [unit('arquero', 'centauros-arquero-de-la-colina', 'player', 3, 6)],
      players: { ...base.players, player: { ...base.players.player, resources: [resource(1), resource(2), resource(3)] } } };
    const used = activateCommanderPower(state, 'player');
    expect(used.ok).toBe(true);
    expect(used.state.board[0]).toMatchObject({ attackModifier: 1, movementModifier: -1 });
    expect(used.state.players.player.hand.length).toBe(state.players.player.hand.length + 1);
  });
});
