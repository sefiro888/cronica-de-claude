import { describe, expect, it } from 'vitest';
import { sacrificeOrder } from './aiChoices';
import { field, find, unit } from './cardTestKit';
import { applyAction, sacrificeCandidates } from './engine';
import { guestIntentSchema } from '../multiplayer/guestIntent';
import type { BoardPiece, MatchState } from './types';

/**
 * Quinto Sol: la carta de Sacrificio la paga la unidad que elija el jugador.
 * Antes caía siempre la de menos Vida, y podía ser justo la que querías
 * conservar.
 */
const mine = (id: string, cardId: string, x: number, extra: Partial<BoardPiece> = {}) => unit(id, cardId, 'player', x, 6, extra);
const table = (): MatchState => field({ faction: 'sol', hand: ['corazon-ofrecido', 'guerrero-jaguar'],
  board: [mine('herida', 'monolito-viviente', 1, { currentHealth: 1 }), mine('tributo', 'cargador-de-tributo', 3), mine('sana', 'guerrero-jaguar', 5),
    unit('rival', 'oso-otso', 'ai', 3, 2)] });
const offer = (state: MatchState, sacrificeId?: string) => applyAction(state, { type: 'play-card', playerId: 'player',
  cardInstanceId: state.players.player.hand[0]!.instanceId, target: { kind: 'none' }, ...(sacrificeId ? { sacrificeId } : {}) });

describe('a quién se sacrifica', () => {
  it('cae la elegida y las demás siguen en pie', () => {
    const { ok, state } = offer(table(), 'sana');
    expect(ok).toBe(true);
    expect([find(state, 'sana'), find(state, 'herida')?.instanceId, find(state, 'tributo')?.instanceId]).toEqual([undefined, 'herida', 'tributo']);
    expect(state.players.player.sunCount).toBe(1);
  });

  it('sin elegir, la de menos Vida', () => {
    expect(sacrificeCandidates(table(), 'player').map((piece) => piece.instanceId)).toEqual(['herida', 'tributo', 'sana']);
    expect(find(offer(table()).state, 'herida')).toBeUndefined();
  });

  it('no se puede entregar a una enemiga ni a quien ya no está, y no se gasta nada', () => {
    for (const id of ['rival', 'nadie']) {
      const before = table();
      const result = offer(before, id);
      expect([result.ok, result.state]).toEqual([false, before]);
    }
  });

  it('el rival entrega antes a la que da algo al caer que a la malherida que aún pega fuerte', () => {
    expect(sacrificeOrder(table(), 'player')[0]!.instanceId).toBe('tributo');
  });

  it('en línea, la elección viaja con la jugada', () => {
    const play = { type: 'play-card', playerId: 'ai', cardInstanceId: 'c1', target: { kind: 'none' }, sacrificeId: 'sana' };
    expect(guestIntentSchema.parse({ kind: 'action', action: play })).toEqual({ kind: 'action', action: play });
  });
});
