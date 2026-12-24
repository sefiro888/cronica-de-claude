import { describe, expect, it } from 'vitest';
import { settleHandChoices } from './aiChoices';
import { STARTER_DECKS } from './decks';
import { HEAD_START_TURNS, applyAction, createMatch } from './engine';
import type { MatchState, PlayerId } from './types';

const pass = (state: MatchState): MatchState => {
  const ready = settleHandChoices(state);
  const result = applyAction(ready, { type: 'end-turn', playerId: ready.activePlayer });
  if (!result.ok) throw new Error(result.error?.message);
  return settleHandChoices(result.state);
};
/** Esencia pasajera que recibe cada bando en cada uno de sus turnos. */
const gifts = (state: MatchState, rounds: number): Record<PlayerId, number[]> => {
  const seen: Record<PlayerId, number[]> = { player: [], ai: [] };
  let current = state;
  for (let step = 0; step < rounds * 2; step += 1) {
    const { activePlayer } = current;
    seen[activePlayer].push(current.players[activePlayer].resources.filter(({ instanceId }) => instanceId.startsWith('ventaja-')).length);
    current = pass(current);
  }
  return seen;
};

describe('compensación por jugar segundo', () => {
  const [mine, theirs] = STARTER_DECKS;

  it('quien no abre tiene una Esencia más en cada uno de sus primeros turnos, y solo en esos', () => {
    const { player, ai } = gifts(createMatch(mine!, theirs!, 77), HEAD_START_TURNS + 2);
    expect(player.every((count) => count === 0)).toBe(true);
    expect(ai).toEqual([...Array.from({ length: HEAD_START_TURNS }, () => 1), 0, 0]);
  });

  it('en las lecciones no se da: ahí el guion ya está medido', () => {
    const { ai } = gifts(createMatch(mine!, theirs!, 77, { noHeadStart: true }), 3);
    expect(ai).toEqual([0, 0, 0]);
  });
});
