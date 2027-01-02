/** Lo que usan todas las demás piezas: apuntar sucesos, cambiar una ficha o un jugador y contestar a una jugada. */
import { isInsideBoard } from '../board';
import { pieceDefinition } from '../pieceRules';
import type { ActionResult, AnimationEvent, BoardPiece, FactionId, GameErrorCode, MatchState, PlayerId, PlayerState, Position, SpellTarget } from '../types';

/** Marca el reparto de fin de turno para su presentación y la crónica. */
export const REFILL_EFFECT = 'hand-refill';

type AnimationDraft = Omit<AnimationEvent, 'id'>;

export const opponentOf = (playerId: PlayerId): PlayerId => (playerId === 'player' ? 'ai' : 'player');
export const distance = (from: Position, to: Position): number =>
  Math.abs(from.x - to.x) + Math.abs(from.y - to.y);

export const withPlayer = (state: MatchState, playerId: PlayerId, player: PlayerState): MatchState => ({
  ...state,
  players: { ...state.players, [playerId]: player },
});

export const enqueue = (state: MatchState, ...drafts: readonly AnimationDraft[]): MatchState => {
  let nextId = state.nextId;
  const events = drafts.map((draft) => ({ ...draft, id: `event-${nextId++}` }));
  return { ...state, nextId, animations: [...state.animations, ...events] };
};

/** Anuncia únicamente desplazamientos provocados por empuje para la repetición visual y PvP. */
export const announcePushes = (before: MatchState, after: MatchState, sourceFaction: FactionId): MatchState => {
  if (sourceFaction !== 'marea') return after;
  const previous = new Map(before.board.map((piece) => [piece.instanceId, piece]));
  const routes: { from: Position; to: Position }[] = [];
  for (const piece of after.board) {
    const origin = previous.get(piece.instanceId);
    if (!origin || (origin.position.x === piece.position.x && origin.position.y === piece.position.y)) continue;
    routes.push({ from: origin.position, to: piece.position });
  }
  return routes.length ? enqueue(after, { type: 'move', from: routes[0]!.from, to: routes[0]!.to,
    pushedRoutes: routes, faction: sourceFaction, effectId: 'forced-push', durationMs: 440 }) : after;
};

export const fail = (state: MatchState, code: GameErrorCode, message: string): ActionResult => ({
  ok: false,
  state,
  error: { code, message },
});

/** Sustituye la Vida inicial del Nexo cuando la partida la fija por fuera. */
export const withNexusHealth = (player: PlayerState, health?: number): PlayerState =>
  health === undefined ? player : { ...player, nexusHealth: Math.max(1, Math.trunc(health)) };

/** Si la pieza lleva ese efecto pasivo, venga de la carta que venga: así una carta nueva puede compartirlo. */
export const hasPassive = (piece: BoardPiece, id: string): boolean =>
  pieceDefinition(piece)?.effects.some((effect) => effect.kind === 'passive' && effect.id === id) ?? false;
export const pieceAt = (state: MatchState, position: Position): BoardPiece | undefined =>
  state.board.find((piece) => piece.position.x === position.x && piece.position.y === position.y);

export const updatePiece = (
  state: MatchState,
  pieceId: string,
  transform: (piece: BoardPiece) => BoardPiece,
): MatchState => ({
  ...state,
  board: state.board.map((piece) => (piece.instanceId === pieceId ? transform(piece) : piece)),
});

export const requireTargetPiece = (
  state: MatchState,
  target: SpellTarget | undefined,
): BoardPiece | undefined =>
  target?.kind === 'piece'
    ? state.board.find((piece) => piece.instanceId === target.pieceId)
    : undefined;

/** Las 4 casillas ortogonales adyacentes a una posición, dentro del tablero. */
export const orthogonalNeighbors = (position: Position): readonly Position[] =>
  ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const)
    .map(([dx, dy]) => ({ x: position.x + dx, y: position.y + dy }))
    .filter(isInsideBoard);

export const isUnitPiece = (piece: BoardPiece): boolean => pieceDefinition(piece)?.type === 'unit';

export const validateTurn = (state: MatchState, playerId: PlayerId): ActionResult | undefined => {
  if (state.pendingSpark || state.pendingDecisions?.length) return fail(state, 'wrong-phase', 'Resuelve la elección pendiente antes de continuar.');
  if (state.phase === 'finished') return fail(state, 'game-finished', 'La partida ya ha terminado.');
  if (state.activePlayer !== playerId) return fail(state, 'wrong-turn', 'No es el turno de ese jugador.');
  if (state.phase !== 'main' && state.phase !== 'combat') {
    return fail(state, 'wrong-phase', 'La acción no está disponible en esta fase.');
  }
  return undefined;
};

/**
 * Arena de Desafíos: tus unidades adyacentes a la arena tienen +1/+1 mientras
 * atacan a unidades enemigas también adyacentes a ella. El +1 de Vida se
 * aplica restando 1 al contragolpe que reciben en ese ataque. «Adyacente» a
 * la arena incluye las diagonales: los ataques van en línea recta y, con
 * adyacencia ortogonal, la propia arena taparía siempre el tiro.
 */
export const ringDistance = (a: Position, b: Position): number => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

/** ¿Tiene el jugador alguna unidad propia que ofrecer para pagar un Sacrificio? */
export const hasSacrificeAvailable = (state: MatchState, playerId: PlayerId): boolean =>
  state.board.some((piece) => piece.owner === playerId && pieceDefinition(piece)?.type === 'unit');
