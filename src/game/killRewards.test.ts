import { describe, expect, it } from 'vitest';
import { applyAction, previewAttackPiece } from './engine';
import { createMatch } from './engine';
import { CARD_BY_ID } from './cards';
import { STARTER_DECKS } from './decks';
import type { BoardPiece, MatchState, PlayerId } from './types';

const piece = (instanceId: string, cardId: string, owner: PlayerId, y: number, currentHealth: number): BoardPiece => ({
  instanceId, cardId, owner, position: { x: 3, y }, currentHealth, attackModifier: 0,
  movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [],
});
const table = (...board: BoardPiece[]): MatchState => ({ ...createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7), terrain: [], turn: 5, board });
const strike = (state: MatchState): MatchState => {
  const result = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'a', defenderId: 'd' });
  expect(result.ok).toBe(true);
  return result.state;
};
const attacker = (state: MatchState) => state.board.find((entry) => entry.instanceId === 'a');
/** La presa responde con lo que diga su carta: la atacante se queda justo con esa Vida o con una más. */
const PREY = 'sabueso-brasa';
const answer = CARD_BY_ID[PREY]!.attack!;

describe('El premio por matar se cobra después del contragolpe', () => {
  it('la Gesta ya no salva al Campeón que cae con su presa', () => {
    const champion = 'garran-domador-sin-latigo';
    expect(attacker(strike(table(piece('a', champion, 'player', 4, answer), piece('d', PREY, 'ai', 3, 1))))).toBeUndefined();
    const alive = attacker(strike(table(piece('a', champion, 'player', 4, answer + 1), piece('d', PREY, 'ai', 3, 1))));
    // Queda con 1 y la Gesta le cura otro.
    expect(alive).toMatchObject({ currentHealth: 2, gestaCount: 1 });
  });

  it('el escudo del Saqueo llega entero, sin gastarse en la respuesta', () => {
    const after = attacker(strike(table(piece('a', 'corsarios-guardian-del-botin', 'player', 4, 5), piece('d', PREY, 'ai', 3, 1))));
    expect(after?.currentHealth).toBe(5 - answer);
    expect(after?.statuses.find((status) => status.kind === 'shielded')?.amount).toBe(1);
  });
});

describe('La vista previa ensaya el choque de verdad', () => {
  it('acierta quién cae y con cuánta Vida queda cada una, carta contra carta', () => {
    const units = Object.values(CARD_BY_ID).filter((card) => card.type === 'unit' && card.attack !== undefined);
    const wrong: string[] = [];
    units.forEach((card, index) => {
      // Rival distinto para cada carta y poca Vida: así hay muertes de los dos lados.
      const rival = units[(index * 37 + 11) % units.length]!;
      const state = table(piece('a', card.id, 'player', 4, 1 + (index % 4)), piece('d', rival.id, 'ai', 3, 1 + (index % 5)));
      const preview = previewAttackPiece(state, 'a', 'd');
      const result = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'a', defenderId: 'd' });
      if (!result.ok || !preview || preview.sinksDefender) return;
      const health = (id: string) => {
        const destroyed = result.state.animations.some((event) => event.type === 'destroy' && event.targetId === id);
        return destroyed ? 0 : result.state.board.find((entry) => entry.instanceId === id)?.currentHealth ?? 0;
      };
      // Quien hiere a una aliada al azar al matar puede tocarse a sí misma: eso no se adelanta.
      if ([card, rival].some((one) => one.effects.some((effect) => effect.kind === 'passive' && effect.id === 'kill-random-ally-damage'))) return;
      if (health('a') !== preview.attackerHealthAfter || health('d') !== preview.defenderHealthAfter) wrong.push(`${card.id} contra ${rival.id}`);
    });
    expect(wrong).toEqual([]);
  });

  it('no adelanta a quién le tocará un daño al azar', () => {
    const random = Object.values(CARD_BY_ID).find((card) => card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'kill-random-ally-damage'))!;
    const state = table(piece('a', random.id, 'player', 2, 2), piece('d', PREY, 'ai', 3, 1));
    // Sola en la mesa, el azar solo puede darle a ella; la previsión se calla.
    expect(previewAttackPiece(state, 'a', 'd')?.attackerDies).toBe(false);
  });
});
