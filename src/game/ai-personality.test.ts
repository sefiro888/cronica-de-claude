import { describe, expect, it } from 'vitest';
import { aiPersonality, chooseBaselineAiAction } from './ai';
import { CARD_BY_ID } from './cards';
import { COMMANDER_BY_ID } from './index';
import { STARTER_DECKS } from './decks';
import { createMatch } from './engine';
import type { BoardPiece, FactionId, MatchState, PlayerId } from './types';

const piece = (instanceId: string, cardId: string, owner: PlayerId, x: number, y: number): BoardPiece => ({
  instanceId, cardId, owner, position: { x, y },
  currentHealth: CARD_BY_ID[cardId]!.health ?? 1,
  attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [],
});

const commanderOf = (faction: FactionId) => Object.values(COMMANDER_BY_ID).find((commander) => commander.faction === faction)!.id;

/** La IA (fila de Nexo 0) con una ficha propia y un intruso en su mitad. */
const scenario = (faction: FactionId): MatchState => {
  const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 42);
  return {
    ...base, activePlayer: 'ai', turn: 4, terrain: [], animations: [],
    board: [piece('mia', 'oso-forestal', 'ai', 1, 1), piece('intruso', 'oso-forestal', 'player', 6, 1)],
    players: {
      ...base.players,
      ai: { ...base.players.ai, commanderId: commanderOf(faction), commanderPowerUsed: true, hand: [], deck: [], resourcePlayedThisTurn: true },
    },
  };
};

// El carácter en estado puro se ve en la IA de base (la de Fácil y la de la Liga): Normal,
// Difícil y Maestro lo llevan en los pesos del planificador, mezclado con lo que pasa en la mesa.
describe('IA con personalidad', () => {
  it('asigna un carácter a cada facción', () => {
    expect(aiPersonality('fury')).toBe('aggressive');
    expect(aiPersonality('order')).toBe('guarded');
    expect(aiPersonality('shadow')).toBe('opportunist');
    expect(aiPersonality(undefined)).toBe('aggressive');
  });

  it('la guardiana sale al paso del intruso; la agresiva avanza hacia el Nexo rival', () => {
    const guarded = chooseBaselineAiAction(scenario('order'), new Set(), 'normal');
    const aggressive = chooseBaselineAiAction(scenario('fury'), new Set(), 'normal');
    expect(guarded.type).toBe('move');
    expect(aggressive.type).toBe('move');
    if (guarded.type !== 'move' || aggressive.type !== 'move') return;
    // La guardiana acorta la distancia al intruso (x = 6, y = 1).
    const gap = (cell: { x: number; y: number }) => Math.abs(cell.x - 6) + Math.abs(cell.y - 1);
    expect(gap(guarded.to)).toBeLessThan(gap({ x: 1, y: 1 }));
    // La agresiva gana más filas hacia el Nexo rival (fila 7) que la guardiana.
    expect(aggressive.to.y).toBeGreaterThan(guarded.to.y);
  });
});

describe('carácter elegido en «Jugar» (mejora 24)', () => {
  it('el carácter elegido manda sobre el de la facción', () => {
    const chosen = chooseBaselineAiAction({ ...scenario('fury'), aiPersonality: 'guarded' }, new Set(), 'normal');
    const own = chooseBaselineAiAction(scenario('order'), new Set(), 'normal');
    expect(chosen).toEqual(own);
  });
});

describe('plan de asedio (Enanos y Centauros)', () => {
  /** La IA (Nexo en la fila 0) con una unidad en el borde de su mitad y, si se pide, una escolta. */
  const siege = (faction: FactionId, escort: boolean): MatchState => {
    const base = scenario(faction);
    return {
      ...base,
      board: [piece('mia', 'oso-forestal', 'ai', 3, 3), ...(escort ? [piece('z-escolta', 'oso-forestal', 'ai', 2, 3)] : [])],
    };
  };

  it('no cruza el centro en solitario ni da pasos de lado', () => {
    const action = chooseBaselineAiAction(siege('centauros', false), new Set(), 'normal');
    expect(action.type === 'move' && action.pieceId === 'mia').toBe(false);
  });

  it('cruza el centro cuando lleva escolta', () => {
    const action = chooseBaselineAiAction(siege('centauros', true), new Set(), 'normal');
    expect(action).toMatchObject({ type: 'move', pieceId: 'mia', to: { x: 3, y: 4 } });
  });

  it('las demás facciones siguen avanzando solas', () => {
    const action = chooseBaselineAiAction(siege('fury', false), new Set(), 'normal');
    expect(action).toMatchObject({ type: 'move', pieceId: 'mia' });
  });
});
