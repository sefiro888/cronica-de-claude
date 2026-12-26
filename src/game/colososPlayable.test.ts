import { describe, expect, it } from 'vitest';
import { CARD_BY_ID } from './cards';
import { STARTER_DECKS } from './decks';
import { runAiTurn } from './ai';
import { applyAction, createMatch, endTurn, previewAttackPiece } from './engine';
import type { BoardPiece, MatchState } from './types';

const colosos = STARTER_DECKS.find((deck) => deck.faction === 'colosos')!;
const opponent = STARTER_DECKS.find((deck) => deck.faction === 'fury')!;
const piece = (cardId: string, owner: 'player' | 'ai', x: number, y: number, id = cardId): BoardPiece => ({
  instanceId: id, cardId, owner, position: { x, y }, currentHealth: CARD_BY_ID[cardId]?.health ?? CARD_BY_ID[cardId]?.resistance ?? 1,
  attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [],
});

describe('Colosos jugables', () => {
  it('registra el mazo inicial con 20 fuentes y 30 cartas de juego', () => {
    expect(colosos.cards.reduce((sum, entry) => sum + entry.count, 0)).toBe(50);
    expect(colosos.cards.find((entry) => entry.cardId === 'fuente-colosos')?.count).toBe(20);
    expect(colosos.cards.some((entry) => entry.cardId === 'tiranosaurio-rex-el-ultimo-rey')).toBe(true);
    expect(colosos.cards.some((entry) => entry.cardId === 'megalodon-sombra-del-abismo')).toBe(true);
  });

  it('eclosiona un nido cuando se agota su último huevo y crea una Cría real', () => {
    const base = createMatch(colosos, opponent, 17);
    const nest = { ...piece('nido-de-raptores', 'player', 3, 6), nestEggs: 1 };
    const state: MatchState = { ...base, terrain: [], board: [nest] };
    const first = endTurn(state, 'player');
    expect(first.ok).toBe(true);
    const second = endTurn(first.state, 'ai');
    expect(second.ok).toBe(true);
    expect(second.state.board.some((entry) => entry.cardId === 'cria-de-cazador')).toBe(true);
    expect(second.state.board.find((entry) => entry.instanceId === nest.instanceId)?.nestEggs).toBe(2);
  });

  it('la Extinción elimina a los grandes de ambos bandos y respeta las crías', () => {
    const base = createMatch(colosos, opponent, 19);
    const state: MatchState = { ...base, terrain: [],
      board: [{ ...piece('tiranosaurio-rex-el-ultimo-rey', 'player', 2, 5), currentHealth: 6 },
        { ...piece('gigante-magma', 'ai', 5, 2), currentHealth: 5 },
        piece('cria-de-cazador', 'player', 3, 5)],
      extinction: { owner: 'player', remaining: 1 } };
    const result = endTurn(state, 'player');
    expect(result.ok).toBe(true);
    expect(result.state.board.map((entry) => entry.cardId)).toEqual(['cria-de-cazador']);
    expect(result.state.extinction).toBeUndefined();
  });

  it('el T. rex obtiene el bono contra presas débiles y el megalodón golpea a la pieza vecina', () => {
    const base = createMatch(colosos, opponent, 21);
    const trex = piece('tiranosaurio-rex-el-ultimo-rey', 'player', 3, 5);
    const prey = { ...piece('gigante-magma', 'ai', 3, 4), currentHealth: 5 };
    const scene: MatchState = { ...base, terrain: [], board: [trex, prey] };
    expect(previewAttackPiece(scene, trex.instanceId, prey.instanceId)?.damageToDefender).toBeGreaterThanOrEqual(7);
    const mega = piece('megalodon-sombra-del-abismo', 'player', 3, 5);
    const adjacent = piece('sabueso-brasa', 'ai', 4, 4);
    const combat = applyAction({ ...base, terrain: [], board: [mega, prey, adjacent] },
      { type: 'attack-piece', playerId: 'player', attackerId: mega.instanceId, defenderId: prey.instanceId });
    expect(combat.ok).toBe(true);
    expect(combat.state.board.some((entry) => entry.instanceId === adjacent.instanceId)).toBe(false);
  });

  it('la IA completa turnos de una partida con Colosos', () => {
    let state = createMatch(colosos, opponent, 31);
    // Con esta IA, la de los partidos simulados de la Liga, una partida dura entre 35 y 142 turnos: el tope solo caza la que no acaba nunca.
    for (let i = 0; i < 200 && !state.winner; i += 1) {
      const next = runAiTurn(state, state.activePlayer);
      expect(next.turn > state.turn || Boolean(next.winner), `turno ${state.turn}; fase ${next.phase}; pendientes ${JSON.stringify(next.pendingDecisions)}`).toBe(true);
      state = next;
    }
    expect(state.winner).toBeDefined();
  });
});
