import { describe, expect, it } from 'vitest';
import { applyAction, createMatch } from './engine';
import { STARTER_DECKS } from './decks';
import { CARD_BY_ID } from './cards';
import { effectiveAttack } from './fimbul';
import { applyMarekMistArrival, corsairContinuousAttackBonus } from './corsarios';

describe('Marek y el mazo real de Corsarios', () => {
  it('el Vigía activa la pasiva al entrar y una segunda unidad espera al turno siguiente', () => {
    const deck = STARTER_DECKS.find((entry) => entry.faction === 'corsarios')!;
    const base = createMatch(deck, STARTER_DECKS[0]!, 42);
    const state = { ...base, terrain: [], players: { ...base.players, player: { ...base.players.player,
      hand: [{ instanceId: 'vigia', cardId: 'corsarios-vigia-de-la-niebla' }],
      resources: [{ instanceId: 'bruma', cardId: 'corsarios-fuente-de-bruma', faction: 'corsarios' as const, exhausted: false }],
    } } };
    const played = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'vigia', position: { x: 0, y: 7 } });
    expect(played.ok).toBe(true);
    const unit = played.state.board[0]!;
    expect(effectiveAttack(unit, CARD_BY_ID[unit.cardId]!, played.state)).toBe(2);
    const second = { ...unit, instanceId: 'otro', marekAttackTurn: undefined, position: { x: 1, y: 7 } };
    const both = { ...played.state, board: [unit, second], mist: [...played.state.mist!, { creator: 'player' as const, position: second.position }] };
    expect(applyMarekMistArrival(both, 'otro')).toBe(both);
    const later = { ...both, turn: both.turn + 1 };
    const renewed = applyMarekMistArrival(later, 'otro');
    expect(corsairContinuousAttackBonus(renewed, renewed.board[1]!)).toBe(1);
    expect(corsairContinuousAttackBonus(renewed, renewed.board[0]!)).toBe(0);
  });
});
