import { describe, expect, it } from 'vitest';
import { STARTER_DECKS } from './decks';
import { createMatch } from './engine';
import { runAiTurn } from './ai';

/**
 * Mejora 34 · banco de regresión de la IA por facción. Cada mazo inicial
 * juega una partida fija (misma semilla, mismo rival) de IA contra IA y se
 * guarda su desenlace en una instantánea. Si un cambio en la IA o en las
 * cartas altera cómo juega una facción, esta prueba lo señala: revisa la
 * diferencia y, si el cambio es buscado, actualiza con `npx vitest run -u
 * src/game/ai-regression.test.ts`. No es un objetivo de equilibrio.
 */
const play = (index: number) => {
  const deck = STARTER_DECKS[index]!;
  const rival = STARTER_DECKS[(index + 7) % STARTER_DECKS.length]!;
  let state = createMatch(deck, rival, 900 + index);
  let turns = 0;
  for (; turns < 80 && state.phase !== 'finished'; turns += 1) state = runAiTurn(state, state.activePlayer);
  return {
    rival: rival.faction,
    winner: state.winner ?? 'sin terminar',
    turn: state.turn,
    nexus: { [deck.faction]: state.players.player.nexusHealth, [rival.faction]: state.players.ai.nexusHealth },
  };
};

describe('banco de regresión de la IA por facción', () => {
  for (const [index, deck] of STARTER_DECKS.entries()) {
    it(deck.faction, () => {
      expect(play(index)).toMatchSnapshot();
    });
  }
});
