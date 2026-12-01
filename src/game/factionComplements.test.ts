import { describe, expect, it } from 'vitest';
import complements from './factionComplements.json' with { type: 'json' };
import { CARD_BY_ID } from './cards';
import { STARTER_DECKS } from './decks';
import { applyAction, createMatch } from './engine';
import type { FactionId } from './types';

const factions = ['orcos', 'corsarios', 'hongos', 'enanos', 'centauros', 'minotauros'] as const;

describe('ampliación de las seis facciones', () => {
  it.each(factions)('%s puede desplegar una unidad y una estructura nuevas', (faction) => {
    const deck = STARTER_DECKS.find((entry) => entry.faction === faction)!;
    const opponent = STARTER_DECKS.find((entry) => entry.faction === 'fury')!;
    const source = deck.cards.find((entry) => CARD_BY_ID[entry.cardId]?.type === 'mana')!.cardId;
    const newCards = complements.filter((entry) => entry.faction === faction);
    const unit = newCards.find((entry) => entry.type === 'unit')!;
    const structure = newCards.find((entry) => entry.type === 'structure')!;
    const match = createMatch(deck, opponent, 81);
    const funded = { ...match, board: [], players: { ...match.players, player: {
      ...match.players.player,
      hand: [{ instanceId: 'new-unit', cardId: unit.id }, { instanceId: 'new-structure', cardId: structure.id }],
      resources: Array.from({ length: 12 }, (_, index) => ({
        instanceId: `source-${index}`, cardId: source, faction: faction as FactionId, exhausted: false,
      })),
    } } };
    const first = applyAction(funded, { type: 'play-card', playerId: 'player', cardInstanceId: 'new-unit', position: { x: 0, y: 7 } });
    expect(first.ok, `${unit.id}: ${first.error}`).toBe(true);
    expect(first.state.board.some((piece) => piece.cardId === unit.id)).toBe(true);
    // Test the structure from a fresh board: a dwarven unit first asks the
    // player where to place its gate, so another action must wait for that choice.
    const second = applyAction(funded, { type: 'play-card', playerId: 'player', cardInstanceId: 'new-structure', position: { x: 6, y: 7 } });
    expect(second.ok, `${structure.id}: ${JSON.stringify(second.error)}`).toBe(true);
    expect(second.state.board.some((piece) => piece.cardId === structure.id)).toBe(true);
  });
});
