import { describe, expect, it } from 'vitest';
import { STARTER_DECKS } from './decks';
import { createMatch } from './engine';
import { runAiTurn } from './ai';

/**
 * Cada turno de la IA debe avanzar la partida. Una elección abierta tras un
 * ataque (Saqueo del Contramaestre) dejaba el turno bloqueado: la IA no la
 * resolvía, no podía terminar turno y la partida se quedaba parada.
 */
describe('la IA nunca deja la partida parada', () => {
  for (const [index, deck] of STARTER_DECKS.entries()) {
    it(`${deck.faction} contra ${STARTER_DECKS[(index + 1) % STARTER_DECKS.length]!.faction}`, () => {
      let state = createMatch(deck, STARTER_DECKS[(index + 1) % STARTER_DECKS.length]!, 300 + index);
      for (let step = 0; step < 90 && state.phase !== 'finished'; step += 1) {
        const before = state.turn;
        state = runAiTurn(state, state.activePlayer);
        expect(state.phase === 'finished' || state.turn > before,
          `turno ${before} sin avanzar; elección pendiente: ${JSON.stringify(state.pendingDecisions?.[0])}`).toBe(true);
      }
    });
  }
});
