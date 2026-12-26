import { describe, expect, it } from 'vitest';
import { chooseNextAiAction } from './ai';
import { CARD_BY_ID } from './cards';
import { STARTER_DECKS } from './decks';
import { applyAction, createMatch, handCardCost } from './engine';
import { costTotal } from './mana';
import type { MatchState, PlayerId } from './types';

/**
 * El propietario vio al rival sacar una carta de 2 con una sola fuente. La
 * pagaba con la Esencia de más de quien juega segundo, pero la duda era justa:
 * aquí la IA juega batallas enteras y se comprueba, carta a carta, que lo que
 * sale de su reserva es lo que dice la mano. Una Chispa se cobra al elegir la
 * cara, no al lanzarla.
 */
const spent = (before: MatchState, after: MatchState, who: PlayerId): number => {
  const now = new Map(after.players[who].resources.map(({ instanceId, exhausted }) => [instanceId, exhausted]));
  return before.players[who].resources.filter(({ instanceId, exhausted }) => !exhausted && now.get(instanceId) !== false).length;
};

/** Cartas que se han llevado una Esencia distinta de la que tocaba. */
const miscounted = (first: number, second: number): { readonly plays: number; readonly wrong: readonly string[] } => {
  let state = createMatch(STARTER_DECKS[first]!, STARTER_DECKS[second]!, 4100 + first);
  let plays = 0;
  let owed: { readonly name: string; readonly due: number } | undefined;
  const wrong: string[] = [];
  while (!state.winner && state.turn <= 14) {
    const who = state.activePlayer;
    const action = chooseNextAiAction(state, new Set(), 'normal', who, { maxSimulations: 12 });
    const result = applyAction(state, action);
    if (!result.ok) break;
    if (action.type === 'play-card') {
      const instance = state.players[who].hand.find(({ instanceId }) => instanceId === action.cardInstanceId)!;
      const card = CARD_BY_ID[instance.cardId]!;
      owed = { name: card.name, due: costTotal(handCardCost(state, who, card, instance)) };
      plays += 1;
    }
    if (owed && !result.state.pendingSpark) {
      const paid = spent(state, result.state, who);
      if (paid !== owed.due) wrong.push(`${owed.name}: tocaban ${owed.due} y ha pagado ${paid}`);
      owed = undefined;
    }
    state = { ...result.state, animations: [] };
  }
  return { plays, wrong };
};

describe('nadie juega una carta sin pagarla', () => {
  const half = STARTER_DECKS.length / 2;
  it.each(STARTER_DECKS.slice(0, half).map((deck, index) => [deck.faction, STARTER_DECKS[index + half]!.faction, index] as const))('%s contra %s', (_, __, index) => {
    const { plays, wrong } = miscounted(index, index + half);
    expect(wrong).toEqual([]);
    expect(plays).toBeGreaterThan(8);
  });
});
