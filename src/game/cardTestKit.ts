import { settleHandChoices } from './aiChoices';
import { CARD_BY_ID } from './cards';
import { STARTER_DECKS } from './decks';
import { applyAction, createMatch, decisionOptions } from './engine';
import type { BoardPiece, CardInstance, FactionId, GameAction, MatchState, PlayerId, PlayerState, Position } from './types';

/**
 * Mesa de pruebas para comprobar cartas a partir de lo que dice su texto:
 * tablero vacío, turno del jugador, Esencia de sobra de su facción y nada más.
 * Solo la usan las pruebas.
 */
export const unit = (instanceId: string, cardId: string, owner: PlayerId, x: number, y: number, extra: Partial<BoardPiece> = {}): BoardPiece => {
  const card = CARD_BY_ID[cardId];
  if (!card) throw new Error(`No existe la carta ${cardId}`);
  return { instanceId, cardId, owner, position: { x, y }, currentHealth: card.health ?? card.resistance ?? 1, attackModifier: 0,
    movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [], ...extra };
};

export interface FieldOptions {
  readonly faction: FactionId;
  readonly rival?: FactionId;
  readonly board?: readonly BoardPiece[];
  readonly hand?: readonly string[];
  readonly deck?: readonly string[];
  readonly player?: Partial<PlayerState>;
  readonly ai?: Partial<PlayerState>;
  readonly state?: Partial<MatchState>;
}

const instances = (prefix: string, ids: readonly string[]): CardInstance[] => ids.map((cardId, index) => ({ instanceId: `${prefix}-${index}`, cardId }));
const deckOf = (faction: FactionId) => STARTER_DECKS.find((deck) => deck.faction === faction)!;
/** Los costes se revisan en los datos de cada carta; la prueba comprueba que el motor cobre ese valor. */
export const printedCost = (cardId: string): number => {
  const cost = CARD_BY_ID[cardId]!.cost;
  return cost.generic + Object.values(cost.colored).reduce((sum, amount) => sum + (amount ?? 0), 0);
};
/** Relleno del mazo: unidades corrientes, para que robar no toque nada de lo que se prueba. */
const FILLER = Array.from({ length: 12 }, () => 'oso-forestal');

export const field = ({ faction, rival = 'order', board = [], hand = [], deck = FILLER, player = {}, ai = {}, state = {} }: FieldOptions): MatchState => {
  const base = createMatch(deckOf(faction), deckOf(rival), 11);
  const source = Object.values(CARD_BY_ID).find((card) => card.type === 'mana' && card.faction === faction)!;
  const essence = Array.from({ length: 12 }, (_, index) => ({ instanceId: `fuente-${index}`, cardId: source.id, faction, exhausted: false }));
  return { ...base, phase: 'main', activePlayer: 'player', turn: 5, terrain: [], gates: [], animations: [], board: [...board],
    players: {
      player: { ...base.players.player, mulliganTaken: true, resources: essence, hand: instances('mano', hand), deck: instances('mazo', deck), discard: [], ...player },
      ai: { ...base.players.ai, mulliganTaken: true, resources: [], hand: instances('rival', ['oso-forestal', 'oso-forestal']), deck: instances('mazo-rival', FILLER), discard: [], ...ai },
    }, ...state };
};

/** Aplica la acción y falla con el motivo del motor si no se admite. */
export const act = (state: MatchState, action: GameAction): MatchState => {
  const result = applyAction(state, action);
  if (!result.ok) throw new Error(result.error?.message ?? 'acción rechazada');
  return result.state;
};

const inHand = (state: MatchState, cardId: string, owner: PlayerId) => state.players[owner].hand.find((entry) => entry.cardId === cardId)?.instanceId ?? cardId;
export const deploy = (state: MatchState, cardId: string, x: number, y = 7, owner: PlayerId = 'player'): MatchState =>
  act(state, { type: 'play-card', playerId: owner, cardInstanceId: inHand(state, cardId, owner), position: { x, y } });
export const castAction = (state: MatchState, cardId: string, pieceId?: string, owner: PlayerId = 'player'): GameAction =>
  ({ type: 'play-card', playerId: owner, cardInstanceId: inHand(state, cardId, owner), ...(pieceId ? { target: { kind: 'piece' as const, pieceId } } : {}) });
export const cast = (state: MatchState, cardId: string, pieceId?: string, owner: PlayerId = 'player'): MatchState => act(state, castAction(state, cardId, pieceId, owner));
/** Motivo por el que el motor rechaza la acción, o undefined si la admite. */
export const refusal = (state: MatchState, action: GameAction): string | undefined => {
  const result = applyAction(state, action);
  return result.ok ? undefined : result.error?.message ?? 'rechazada';
};

export const pending = (state: MatchState) => state.pendingDecisions?.[0];
export const options = (state: MatchState): readonly string[] => {
  const decision = pending(state);
  return decision ? [...new Set(decisionOptions(state, decision).map((option) => option.pieceId ?? `${option.to?.x},${option.to?.y}`))] : [];
};
export const choose = (state: MatchState, choice: { readonly pieceId?: string; readonly to?: Position; readonly skip?: boolean }): MatchState => {
  const decision = pending(state);
  if (!decision) throw new Error('No hay ninguna elección pendiente');
  return act(state, { type: 'resolve-choice', playerId: decision.owner, decisionId: decision.id, ...choice });
};
/** Pasa de todas las elecciones opcionales que queden. */
export const skipAll = (state: MatchState): MatchState => pending(state)?.optional ? skipAll(choose(state, { skip: true })) : state;
/** Acaba el turno. Lo que quede por escrutar o descartar se contesta sin más: quien lo pruebe, que use `act`. */
export const endTurn = (state: MatchState): MatchState => settleHandChoices(act(settleHandChoices(state), { type: 'end-turn', playerId: state.activePlayer }));
/** Turno del jugador, turno del rival, y otra vez al jugador. */
export const fullRound = (state: MatchState): MatchState => endTurn(endTurn(state));
export const hit = (state: MatchState, attackerId: string, defenderId: string): MatchState =>
  act(state, { type: 'attack-piece', playerId: state.activePlayer, attackerId, defenderId });
export const step = (state: MatchState, pieceId: string, x: number, y: number): MatchState =>
  act(state, { type: 'move', playerId: state.activePlayer, pieceId, to: { x, y } });

export const find = (state: MatchState, id: string): BoardPiece | undefined => state.board.find((piece) => piece.instanceId === id);
export const get = (state: MatchState, id: string): BoardPiece => {
  const piece = find(state, id);
  if (!piece) throw new Error(`${id} ya no está en el tablero`);
  return piece;
};
export const byCard = (state: MatchState, cardId: string): BoardPiece => {
  const piece = state.board.find((entry) => entry.cardId === cardId);
  if (!piece) throw new Error(`No hay ninguna ${cardId} en el tablero`);
  return piece;
};
export const status = (state: MatchState, id: string, kind: BoardPiece['statuses'][number]['kind']) => get(state, id).statuses.find((entry) => entry.kind === kind);
export const shieldOf = (state: MatchState, id: string): number => {
  const shield = status(state, id, 'shielded');
  return shield?.kind === 'shielded' ? shield.amount : 0;
};
export const handIds = (state: MatchState, owner: PlayerId = 'player') => state.players[owner].hand.map((entry) => entry.cardId);
