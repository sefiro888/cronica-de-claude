import { expect, it, vi } from 'vitest';
import { applyAction, getValidAttacks } from './engine';
import type * as Cards from './cards';
import { CARDS } from './cards';
import { choose, endTurn, field, options, pending, unit } from './cardTestKit';
import type { BoardPiece, CardDefinition, GameAction, MatchState, PlayerId } from './types';

/** Copias mudas: la misma ficha, con su Ataque, su Vida y su tipo, pero sin una línea de texto. */
vi.mock('./cards', async (importOriginal) => {
  const real = await importOriginal<typeof Cards>();
  const blanks = real.CARDS.filter((card) => card.type === 'unit' || card.type === 'structure')
    .map((card): readonly [string, CardDefinition] => [`muda-${card.id}`, { ...card, id: `muda-${card.id}`, effects: [], keywords: [], rules: '' }]);
  return { ...real, CARD_BY_ID: { ...real.CARD_BY_ID, ...Object.fromEntries(blanks) } };
});

const plain = (id: string, owner: PlayerId, x: number, y: number, currentHealth: number): BoardPiece => unit(id, 'lancero-voluntario', owner, x, y, { currentHealth, permanentHealthBonus: 12 });
const silenced = { statuses: [{ kind: 'silenced' as const, expiresOnTurn: 99 }] };
const settle = (state: MatchState): MatchState => {
  const decision = pending(state);
  if (!decision) return state;
  return settle(decision.optional ? choose(state, { skip: true }) : choose(state, { pieceId: options(state)[0] }));
};
const attempt = (state: MatchState, action: GameAction): MatchState => {
  const result = applyAction(state, action);
  return result.ok ? settle(result.state) : state;
};

/** Ataca, acaba el turno, recibe un golpe y vuelve a empezar: ahí saltan auras, umbrales, golpes y muertes. */
const story = (card: CardDefinition, cardId: string, health?: number): string => {
  let state = field({ faction: card.faction, rival: card.faction === 'order' ? 'fury' : 'order', hand: ['oso-forestal'], player: { nexusHealth: 20 }, ai: { nexusHealth: 20 }, board: [
    unit('x', cardId, 'player', 3, 4, { ...silenced, ...(health ? { currentHealth: health } : {}) }), plain('a', 'player', 2, 4, 5), plain('b', 'player', 3, 5, 7), plain('r', 'ai', 3, 3, 12), plain('s', 'ai', 4, 4, 9)] });
  if (getValidAttacks(state, 'x').pieceIds.includes('r')) state = attempt(state, { type: 'attack-piece', playerId: 'player', attackerId: 'x', defenderId: 'r' });
  state = settle(endTurn(state));
  state = attempt(state, { type: 'attack-piece', playerId: 'ai', attackerId: 's', defenderId: 'x' });
  state = settle(endTurn(state));
  return JSON.stringify([state.board.map(({ instanceId, position, currentHealth, attackModifier, statuses }) => [instanceId, position.x, position.y, currentHealth, attackModifier, statuses.map(({ kind }) => kind)]),
    (['player', 'ai'] as const).map((id) => [state.players[id].nexusHealth, state.players[id].hand.length, state.players[id].discard.length])]);
};

it('Silencio: ninguna carta callada hace nada que no haría una ficha sin texto con sus mismas cifras', () => {
  const wrong: string[] = [];
  for (const card of CARDS) {
    if ((card.type !== 'unit' && card.type !== 'structure') || (card.effects.length === 0 && card.keywords.length === 0)) continue;
    // Entera y a punto de caer: también lo que ocurre al morir tiene que callarse.
    for (const health of [undefined, 1]) {
      const [quiet, blank] = [story(card, card.id, health), story(card, `muda-${card.id}`, health)];
      if (quiet !== blank) { wrong.push(`${card.id} · ${card.rules}\n   callada ${quiet}\n   muda    ${blank}`); break; }
    }
  }
  expect(wrong).toEqual([]);
}, 60_000);
