import { describe, expect, it } from 'vitest';
import { act, field, options, refusal, unit } from './cardTestKit';
import { chooseNextAiAction } from './ai';
import { STARTER_DECKS } from './decks';
import { applyAction, createMatch, getValidDeploymentPositions } from './engine';
import type { MatchState, PlayerId } from './types';

// Los aliados asentados permiten reforzar el avance sin encadenar recién llegados.
const cells = (state: MatchState, owner: PlayerId = 'player') => getValidDeploymentPositions(state, owner);
const beyondHome = (state: MatchState, owner: PlayerId = 'player') => cells(state, owner)
  .filter((cell) => cell.y !== (owner === 'player' ? 7 : 0)).map((cell) => `${cell.x},${cell.y}`).sort();
const withScout = (x: number, y: number, owner: PlayerId = 'player', state: Partial<MatchState> = {}) =>
  field({ faction: 'nature', hand: ['oso-otso', 'oso-forestal'], board: [unit('a', 'oso-otso', owner, x, y)], state });

describe('despliegue avanzado junto a aliados asentados', () => {
  it('abre las ocho vecinas al cruzar el medio campo, para ambos jugadores', () => {
    expect(beyondHome(withScout(3, 3))).toEqual(['2,2', '2,3', '2,4', '3,2', '3,4', '4,2', '4,3', '4,4']);
    expect(beyondHome(withScout(3, 4, 'ai'), 'ai')).toEqual(['2,3', '2,4', '2,5', '3,3', '3,5', '4,3', '4,4', '4,5']);
  });

  it('protege las dos filas del fondo rival, pero permite la anterior', () => {
    for (const owner of ['player', 'ai'] as const) {
      const y = owner === 'player' ? 2 : 5;
      const state = withScout(3, y, owner, { activePlayer: owner });
      const side = state.players.player;
      const ready = owner === 'player' ? state : { ...state, players: { ...state.players, ai: { ...side, id: 'ai' as const } } };
      for (const blocked of owner === 'player' ? [0, 1] : [6, 7]) {
        expect(cells(ready, owner).some(p => p.y === blocked)).toBe(false);
        expect(applyAction(ready, { type: 'play-card', playerId: owner, cardInstanceId: 'mano-1', position: { x: 2, y: blocked } }).ok).toBe(false);
      }
      expect(applyAction(ready, { type: 'play-card', playerId: owner, cardInstanceId: 'mano-1', position: { x: 2, y } }).ok).toBe(true);
    }
  });

  it('rechaza desplegar lejos de aliados y respeta ocupadas y ruinas', () => {
    const state = withScout(3, 2, 'player', { terrain: [{ kind: 'rubble', position: { x: 2, y: 1 } }] });
    expect(cells(state)).not.toContainEqual({ x: 2, y: 1 });
    expect(cells(state)).not.toContainEqual({ x: 3, y: 2 });
    expect(refusal(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'mano-0', position: { x: 7, y: 0 } })).toBeDefined();
  });

  it('una figura recién llegada no abre más despliegues ese turno', () => {
    const state = withScout(3, 2);
    const fresh = { ...state, board: state.board.map(piece => ({ ...piece, enteredOnTurn: state.turn, movedThisTurn: false, attackedThisTurn: false })) };
    expect(cells(fresh).every(cell => cell.y === 7)).toBe(true);
  });

  it('las cartas que lo dicen en su texto siguen pudiendo: Emboscada salta junto a un enemigo', () => {
    const ambush = field({ faction: 'grillete', hand: ['oso-otso'], board: [unit('v', 'oso-forestal', 'ai', 3, 1)],
      state: { pendingDecisions: [{ id: 'e', owner: 'player', sourceCardId: 'oso-otso', kind: 'deploy', remaining: 1, optional: true, reason: 'ambush', candidateIds: ['mano-0'], chosenIds: [] }] } });
    expect(options(ambush)).toEqual(['mano-0']);
    expect(act(ambush, { type: 'resolve-choice', playerId: 'player', decisionId: 'e', pieceId: 'mano-0', to: { x: 3, y: 2 } }).board).toHaveLength(2);
  });

  it('en una partida entera ambos bandos usan casillas legales', () => {
    for (const [index, seed] of [[0, 7], [22, 9]] as const) {
      let state = createMatch(STARTER_DECKS[index]!, STARTER_DECKS[index + 3]!, seed);
      let deployed = 0;
      for (let step = 0; step < 260 && !state.winner; step += 1) {
        const action = chooseNextAiAction(state, new Set(), 'normal', state.pendingDecisions?.[0]?.owner ?? state.activePlayer);
        if (action.type === 'play-card' && action.position) {
          deployed += 1;
          expect(cells(state, action.playerId)).toContainEqual(action.position);
        }
        const result = applyAction(state, action);
        expect(result.ok, JSON.stringify(action)).toBe(true);
        state = { ...result.state, animations: [] };
      }
      expect(deployed).toBeGreaterThan(8);
    }
  });
});
