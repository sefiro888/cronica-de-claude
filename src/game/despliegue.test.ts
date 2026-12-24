import { describe, expect, it } from 'vitest';
import { act, deploy, field, find, options, refusal, unit } from './cardTestKit';
import { chooseNextAiAction } from './ai';
import { frontRow } from './board';
import { STARTER_DECKS } from './decks';
import { applyAction, createMatch, getValidDeploymentPositions } from './engine';
import type { MatchState, PlayerId, Position } from './types';

/**
 * Decisión del propietario (24 de diciembre de 2026): las cartas de la mano
 * aparecen, como mucho, en la última fila del campo propio. Colar una unidad
 * ya no sirve para amontonar refuerzos delante del Nexo rival.
 */
const cells = (state: MatchState, owner: PlayerId = 'player') => getValidDeploymentPositions(state, owner);
const beyondHome = (state: MatchState, owner: PlayerId = 'player') => cells(state, owner)
  .filter((cell) => cell.y !== (owner === 'player' ? 7 : 0)).map((cell) => `${cell.x},${cell.y}`).sort();
const withScout = (x: number, y: number, owner: PlayerId = 'player', state: Partial<MatchState> = {}) =>
  field({ faction: 'nature', hand: ['oso-otso', 'oso-forestal'], board: [unit('a', 'oso-otso', owner, x, y)], state });

describe('desplegar sin pasar de la mitad del tablero', () => {
  it('la línea es la última fila de cada campo', () => {
    expect([frontRow('player'), frontRow('ai')]).toEqual([4, 3]);
  });

  it('dentro del campo propio, junto a la unidad como siempre', () => {
    expect(beyondHome(withScout(3, 5))).toEqual(['2,4', '2,5', '2,6', '3,4', '3,6', '4,4', '4,5', '4,6']);
  });

  it('en la última fila propia no abre las del rival', () => {
    expect(beyondHome(withScout(3, 4))).toEqual(['2,4', '2,5', '3,5', '4,4', '4,5']);
  });

  it('si ya ha cruzado, abre la última fila propia a su altura y nada más', () => {
    for (const y of [3, 2, 0]) expect([y, beyondHome(withScout(3, y))]).toEqual([y, ['2,4', '3,4', '4,4']]);
    expect(beyondHome(withScout(3, 7, 'ai'), 'ai')).toEqual(['2,3', '3,3', '4,3']);
  });

  it('las ocupadas y las que tapa un obstáculo siguen sin valer', () => {
    const state = withScout(3, 1, 'player', { terrain: [{ kind: 'rubble', position: { x: 2, y: 4 } }] });
    const crowded = { ...state, board: [...state.board, unit('b', 'oso-forestal', 'ai', 4, 4)] };
    expect(beyondHome(crowded)).toEqual(['3,4']);
  });

  it('el motor rechaza la casilla y explica por qué; la de la línea la admite', () => {
    const state = withScout(3, 2);
    const at = (position: Position) => refusal(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'mano-0', position });
    expect(at({ x: 3, y: 1 })).toContain('sin pasar de la mitad del tablero');
    expect(at({ x: 2, y: 3 })).toContain('sin pasar de la mitad del tablero');
    expect(find(deploy(state, 'oso-forestal', 3, 4), 'a')).toBeDefined();
  });

  it('las cartas que lo dicen en su texto siguen pudiendo: Emboscada salta junto a un enemigo', () => {
    const ambush = field({ faction: 'grillete', hand: ['oso-otso'], board: [unit('v', 'oso-forestal', 'ai', 3, 1)],
      state: { pendingDecisions: [{ id: 'e', owner: 'player', sourceCardId: 'oso-otso', kind: 'deploy', remaining: 1, optional: true, reason: 'ambush', candidateIds: ['mano-0'], chosenIds: [] }] } });
    expect(options(ambush)).toEqual(['mano-0']);
    expect(act(ambush, { type: 'resolve-choice', playerId: 'player', decisionId: 'e', pieceId: 'mano-0', to: { x: 3, y: 2 } }).board).toHaveLength(2);
  });

  it('en una partida entera de la IA nadie despliega pasada la línea', () => {
    for (const [index, seed] of [[0, 7], [22, 9]] as const) {
      let state = createMatch(STARTER_DECKS[index]!, STARTER_DECKS[index + 3]!, seed);
      let deployed = 0;
      for (let step = 0; step < 260 && !state.winner; step += 1) {
        const action = chooseNextAiAction(state, new Set(), 'normal', state.pendingDecisions?.[0]?.owner ?? state.activePlayer);
        if (action.type === 'play-card' && action.position) {
          deployed += 1;
          const front = frontRow(action.playerId);
          expect(action.playerId === 'player' ? action.position.y >= front : action.position.y <= front).toBe(true);
        }
        const result = applyAction(state, action);
        expect(result.ok, JSON.stringify(action)).toBe(true);
        state = { ...result.state, animations: [] };
      }
      expect(deployed).toBeGreaterThan(8);
    }
  });
});
