import { describe, expect, it } from 'vitest';
import { settleHandChoices } from './aiChoices';
import { BOARD_MAX, BOARD_SIZE } from './board';
import { field, unit, type FieldOptions } from './cardTestKit';
import { CARDS } from './cards';
import { applyAction, decisionOptions, getValidDeploymentPositions, spellNeedsPiece, validSpellTargets } from './engine';
import { isBlocked } from './terrain';
import type { BoardPiece, CardDefinition, GameAction, MatchState, PlayerId, Position } from './types';

/**
 * Todas las cartas con habilidad, una a una, en las situaciones que una prueba
 * de texto no suele mirar: sin nadie más en la mesa, con el tablero lleno y en
 * manos del rival. El silencio está en `card-silence.test.ts`.
 */
const PLAYABLE = CARDS.filter((card) => card.type !== 'mana' && (card.effects.length > 0 || card.keywords.length > 0));

const plain = (id: string, owner: PlayerId, x: number, y: number, extra: Partial<BoardPiece> = {}) => unit(id, 'lancero-voluntario', owner, x, y, { currentHealth: 12, permanentHealthBonus: 12, ...extra });

/** Lo que nunca puede pasar en una mesa, sea cual sea la carta. */
const broken = (state: MatchState): string[] => {
  const seen = new Set<string>();
  return state.board.flatMap((piece) => {
    const { x, y } = piece.position, cell = `${x},${y}`, wrong: string[] = [];
    if (seen.has(cell)) wrong.push(`dos fichas en ${cell}`);
    seen.add(cell);
    if (x < 0 || y < 0 || x > BOARD_MAX || y > BOARD_MAX) wrong.push(`${piece.cardId} fuera del tablero`);
    if (isBlocked(state, piece.position)) wrong.push(`${piece.cardId} encima de un obstáculo`);
    if (!(piece.currentHealth > 0) || !Number.isFinite(piece.attackModifier)) wrong.push(`${piece.cardId} con Vida ${piece.currentHealth}`);
    return wrong;
  }).concat((['player', 'ai'] as const).filter((id) => !Number.isFinite(state.players[id].nexusHealth)).map((id) => `Nexo de ${id} sin cifra`));
};

type Seat = (position: Position) => Position;
/**
 * Contesta a todo con la misma opción se mire desde el asiento que se mire.
 * Devuelve el fallo si queda una pregunta obligatoria sin respuesta posible.
 */
const settle = (start: MatchState, seat: Seat = (position) => position): { readonly state: MatchState; readonly stuck?: string } => {
  let state = start;
  for (let guard = 0; guard < 40; guard += 1) {
    if (state.pendingSpark) {
      const { owner, faces } = state.pendingSpark;
      const tries = [undefined, ...state.board.map(({ instanceId }) => ({ kind: 'piece' as const, pieceId: instanceId }))]
        .map((target) => applyAction(state, { type: 'choose-spark', playerId: owner, face: faces[0]!, ...(target ? { target } : {}) }));
      const thrown = tries.find((result) => result.ok);
      if (!thrown) return { state, stuck: `Chispa sin salida: ${tries[0]?.error?.message}` };
      state = thrown.state;
      continue;
    }
    const decision = state.pendingDecisions?.[0];
    if (!decision) return { state };
    if (decision.kind === 'scry' || decision.kind === 'discard') {
      const next = settleHandChoices(state);
      if (next === state) return { state, stuck: `${decision.kind} sin salida` };
      state = next;
      continue;
    }
    const key = ({ pieceId, to }: { readonly pieceId?: string; readonly to?: Position }): string => `${pieceId ?? ''}|${to ? Object.values(seat(to)).join() : ''}`;
    const option = [...decisionOptions(state, decision)].sort((first, second) => key(first).localeCompare(key(second)))[0];
    if (!option && !decision.optional) return { state, stuck: `pregunta «${decision.reason ?? decision.kind}» obligatoria y sin opciones` };
    const answer = applyAction(state, { type: 'resolve-choice', playerId: decision.owner, decisionId: decision.id, ...(option ?? { skip: true }) });
    if (!answer.ok) return { state, stuck: `pregunta «${decision.reason ?? decision.kind}»: ${answer.error?.message}` };
    state = answer.state;
  }
  return { state, stuck: 'preguntas sin fin' };
};
const endTurn = (state: MatchState, seat?: Seat): ReturnType<typeof settle> => {
  if (state.winner) return { state };
  const ended = applyAction(state, { type: 'end-turn', playerId: state.activePlayer });
  return ended.ok ? settle(ended.state, seat) : { state, stuck: `no acaba el turno: ${ended.error?.message}` };
};

const playsOf = (state: MatchState, card: CardDefinition): readonly GameAction[] => {
  const base = { type: 'play-card', playerId: 'player', cardInstanceId: 'mano-0' } as const;
  if (card.type !== 'instant') return getValidDeploymentPositions(state, 'player').slice(0, 1).map((position) => ({ ...base, position }));
  if (!spellNeedsPiece(card)) return [{ ...base, target: { kind: 'none' as const } }];
  return validSpellTargets(state, 'player', card).slice(0, 1).map((target) => ({ ...base, target: { kind: 'piece' as const, pieceId: target.instanceId } }));
};

/** Juega la carta en esa mesa, contesta lo que pregunte y deja pasar una ronda entera. */
const problemsAt = (board: readonly BoardPiece[], extra: Omit<FieldOptions, 'faction' | 'board' | 'hand'> = {}): string[] => PLAYABLE.flatMap((card) => {
  const start = field({ faction: card.faction, rival: card.faction === 'order' ? 'fury' : 'order', board, hand: [card.id, 'oso-forestal'], ...extra });
  return playsOf(start, card).flatMap((action) => {
    const played = applyAction(start, action);
    if (!played.ok) return [];
    const wrong: string[] = [];
    let step = settle(played.state);
    for (let turn = 0; turn < 3; turn += 1) {
      if (step.stuck) wrong.push(step.stuck);
      wrong.push(...broken(step.state));
      if (wrong.length) break;
      step = endTurn(step.state);
    }
    return wrong.map((text) => `${card.id}: ${text}`);
  });
});

describe('Todas las cartas · situaciones límite', () => {
  it('sin nadie más en la mesa: ninguna pide elegir entre nada ni deja la partida colgada', () => {
    expect(problemsAt([])).toEqual([]);
  }, 60_000);

  it('con el tablero lleno: lo que invoca, mueve o empuja no pisa a nadie', () => {
    const board: BoardPiece[] = [];
    for (let y = 0; y < BOARD_SIZE; y += 1) for (let x = 0; x < BOARD_SIZE; x += 1) {
      // Queda un solo hueco: la casilla donde se despliega.
      if (x !== 3 || y !== 7) board.push(plain(`p${x}${y}`, y >= 4 ? 'player' : 'ai', x, y));
    }
    expect(problemsAt(board)).toEqual([]);
  }, 60_000);
});

describe('Todas las cartas · en manos del rival', () => {
  const other = (id: PlayerId): PlayerId => (id === 'player' ? 'ai' : 'player');
  const turned = ({ x, y }: Position): Position => ({ x, y: BOARD_MAX - y });
  /** La misma mesa vista desde el otro asiento. */
  const mirror = (state: MatchState): MatchState => ({ ...state, activePlayer: other(state.activePlayer), winner: state.winner && other(state.winner), mandate: state.mandate && other(state.mandate),
    board: state.board.map((piece) => ({ ...piece, owner: other(piece.owner), position: turned(piece.position) })),
    players: { player: { ...state.players.ai, id: 'player' }, ai: { ...state.players.player, id: 'ai' } } });
  const mirrorAction = (action: GameAction): GameAction => ({ ...action, playerId: other(action.playerId ?? 'player'), ...('position' in action && action.position ? { position: turned(action.position) } : {}), ...('to' in action && action.to ? { to: turned(action.to) } : {}) }) as GameAction;
  const seen = (state: MatchState): string => JSON.stringify([state.board.map(({ instanceId, owner, position, currentHealth, attackModifier, statuses }) => [instanceId, owner, position.x, position.y, currentHealth, attackModifier, statuses.map(({ kind }) => kind)]).sort((a, b) => String(a[0]).localeCompare(String(b[0]))),
    (['player', 'ai'] as const).map((id) => [state.players[id].nexusHealth, state.players[id].hand.length, state.players[id].discard.length])]);

  it('hacen exactamente lo mismo que en las tuyas', () => {
    const wrong: string[] = [];
    for (const card of PLAYABLE) {
      const start = field({ faction: card.faction, rival: card.faction, hand: [card.id, 'oso-forestal'], player: { nexusHealth: 20 }, ai: { nexusHealth: 20 }, board: [
        plain('a', 'player', 3, 6, { currentHealth: 5 }), plain('r', 'ai', 3, 3, { currentHealth: 9 }), plain('s', 'ai', 5, 2, { currentHealth: 6 })] });
      const action = playsOf(start, card)[0];
      if (!action) continue;
      let [mine, theirs] = [applyAction(start, action), applyAction(mirror(start), mirrorAction(action))].map((result) => result.state) as [MatchState, MatchState];
      for (let turn = 0; turn < 3; turn += 1) {
        mine = settle(mine).state;
        theirs = settle(theirs, turned).state;
        if (seen(mirror(mine)) !== seen(theirs)) { wrong.push(`${card.id} · ${card.rules}\n   tuya  ${seen(mirror(mine))}\n   suya  ${seen(theirs)}`); break; }
        [mine, theirs] = [endTurn(mine).state, endTurn(theirs, turned).state];
      }
    }
    expect(wrong).toEqual([]);
  }, 60_000);
});
