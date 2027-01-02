/** Por dónde puede ir una ficha. */
import { BOARD_SIZE, isInsideBoard } from '../board';
import { isCommander } from '../commanderTrial';
import { hordeDrummerImpulse } from '../horda';
import { tidePhase } from '../marea';
import { hasRule } from '../optionalRules';
import { hasGuard, hasKeyword, pieceDefinition } from '../pieceRules';
import { speaksAs, textActive } from '../pieceText';
import { leaderMovement, takesShortcut } from '../secondCommanders';
import { isBlocked, terrainAt } from '../terrain';
import type { BoardPiece, MatchState, PlayerId, Position } from '../types';
import { distance, pieceAt } from './base';
import { besideWounded, hasImpulse, isFrozen } from './status';

export const pathIsClear = (
  state: MatchState,
  from: Position,
  to: Position,
  ignoredPieceId?: string,
  passAllyOwner?: PlayerId,
  allowWater = false,
): boolean => {
  if (from.x !== to.x && from.y !== to.y) return false;
  const dx = Math.sign(to.x - from.x);
  const dy = Math.sign(to.y - from.y);
  let x = from.x + dx;
  let y = from.y + dy;
  while (x !== to.x || y !== to.y) {
    if (state.board.some((piece) => piece.instanceId !== ignoredPieceId && piece.position.x === x && piece.position.y === y && piece.owner !== passAllyOwner)) {
      return false;
    }
    // Las ruinas son parte del mapa: tapan el paso y cortan la línea de tiro
    // igual que lo haría una unidad plantada en medio.
    if (isBlocked(state, { x, y }) && (!allowWater || terrainAt(state, { x, y }) !== 'water')) return false;
    x += dx;
    y += dy;
  }
  return true;
};

/**
 * Guardia: mientras una unidad enemiga esté adyacente a un Guardia, solo puede
 * atacar a ese Guardia (protege al resto de piezas y al Nexo). Devuelve el
 * conjunto de ids de Guardias enemigos adyacentes al atacante, si los hay.
 */
export const adjacentEnemyGuards = (state: MatchState, attacker: BoardPiece): Set<string> => {
  const guards = new Set<string>();
  for (const piece of state.board) {
    if (piece.owner === attacker.owner) continue;
    if (distance(piece.position, attacker.position) === 1
      && hasGuard(state, piece)) {
      guards.add(piece.instanceId);
    }
  }
  return guards;
};

/** Guardián Escarchado: las unidades enemigas adyacentes a él no pueden atacar. */
export const isPacified = (state: MatchState, attacker: BoardPiece): boolean =>
  state.board.some(
    (piece) =>
      piece.owner !== attacker.owner &&
      distance(piece.position, attacker.position) === 1 &&
      pieceDefinition(piece)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'pacify-adjacent-enemies'),
  );

/** Titán Encadenado (Olimpo): no puede atacar hasta que la Hybris de su dueño llegue al mínimo que pide su carta. */
export const blockedByLowHybris = (state: MatchState, attacker: BoardPiece): boolean => {
  const requirement = pieceDefinition(attacker)?.effects.find(
    (effect) => effect.kind === 'passive' && effect.id === 'hybris-attack-requirement',
  );
  if (requirement?.kind !== 'passive') return false;
  return (state.players[attacker.owner].hybris ?? 0) < (requirement.value ?? 0);
};

/**
 * ¿Pasa el movimiento en línea recta por encima de una estructura enemiga que
 * cierra el paso (Altar de Combustión)? Solo importa a los voladores: a pie,
 * cualquier ficha del camino ya corta el paso. En un movimiento que no es
 * recto siempre hay un rodeo que no la pisa.
 */
const crossesEnemyBarrier = (state: MatchState, piece: BoardPiece, to: Position): boolean => {
  const from = piece.position;
  if (from.x !== to.x && from.y !== to.y) return false;
  return state.board.some((other) => other.owner !== piece.owner
    && pieceDefinition(other)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'blocking-structure')
    && (from.x === to.x
      ? other.position.x === from.x && other.position.y > Math.min(from.y, to.y) && other.position.y < Math.max(from.y, to.y)
      : other.position.y === from.y && other.position.x > Math.min(from.x, to.x) && other.position.x < Math.max(from.x, to.x)));
};

/**
 * Cuántos pasos da la unidad ahora mismo; 0 si no puede moverse. `extraNear` es
 * el paso de más que solo vale para acercarse a un enemigo herido. Se calcula
 * una vez por unidad: hacerlo por casilla multiplicaba por 64 cada consulta de
 * la IA, y una partida simulada tardaba cinco veces más.
 */
const movementReach = (state: MatchState, piece: BoardPiece): { readonly steps: number; readonly near: number; readonly flies: boolean } => {
  const none = { steps: 0, near: 0, flies: false };
  const definition = pieceDefinition(piece);
  if (!definition || definition.type !== 'unit' || piece.owner !== state.activePlayer) return none;
  if (piece.movedThisTurn || isFrozen(state, piece)) return none;
  if (isCommander(piece)) return state.players[piece.owner].commanderMovedOnTurn === state.turn ? none : { steps: 1, near: 1, flies: false };
  if (definition.effects.some((effect) => effect.kind === 'passive' && effect.id === 'cannot-move')) return none;
  if (state.board.some((other) => other.owner !== piece.owner && distance(other.position, piece.position) === 1
    && speaksAs(other, 'carcelero-comprado'))) return none;
  // Marea — el Ahogado Rencoroso vuelve con la marea baja: en Bajamar entra
  // con Impulso, así que puede atacar el mismo turno en que se despliega.
  const tideImpulse = tidePhase(state) === 'low'
    && definition.effects.some((effect) => effect.kind === 'passive' && effect.id === 'entry-impulse-if-low-tide');
  if (piece.enteredOnTurn === state.turn && !hasImpulse(state, piece) && !tideImpulse && !piece.formationMarch && !hordeDrummerImpulse(state, piece)) return none;
  // Horror Abisal: ralentiza a los enemigos que atacó, sin bajar de 0.
  const movementAura = state.board.filter((ally) => ally.owner === piece.owner && textActive(ally) &&
    (ally.cardId === 'tobogan-de-tubos' || ally.cardId === 'camino-espanol' ||
      (ally.cardId === 'tambor-del-tercio' && distance(ally.position, piece.position) === 1))).length;
  const tracks = piece.tracksOnTurn === state.turn ? 1 : 0;
  const huntsWounded = definition.effects.some((effect) => effect.kind === 'passive' && effect.id === 'colosos-wounded-move');
  const swamp = state.board.some((enemy) => enemy.owner !== piece.owner && speaksAs(enemy, 'cienaga-de-cicadas')
    && distance(enemy.position, piece.position) === 1) ? 1 : 0;
  const gale = state.ambient === 'gale' ? 1 : 0;
  const budget = (definition.movement ?? 1) - (piece.movementModifier ?? 0) + movementAura + tracks + gale + leaderMovement(state, piece);
  const flies = hasKeyword(piece, 'flying') || takesShortcut(state, piece.owner);
  const held = !flies && hasRule(state, 'guard-zones') && adjacentEnemyGuards(state, piece).size > 0;
  const limited = (base: number): number => held ? Math.min(1, base) : piece.colososAfterAttackMove ? 1 : piece.formationMarch ? 1
    : swamp ? Math.max(Math.min(1, base), base - 1) : base;
  const steps = limited(Math.max(0, budget));
  return { steps, near: huntsWounded ? limited(Math.max(0, budget + 1)) : steps, flies };
};

const canReach = (state: MatchState, piece: BoardPiece, to: Position, { steps, near, flies }: ReturnType<typeof movementReach>): boolean => {
  const travel = distance(piece.position, to);
  if (travel <= 0 || travel > Math.max(steps, near) || !isInsideBoard(to) || pieceAt(state, to)) return false;
  // Ni siquiera los voladores aterrizan sobre escombros.
  if (isBlocked(state, to)) return false;
  if (near !== steps && travel > (besideWounded(state, piece.owner, to) ? near : steps)) return false;
  // Volador: ignora las piezas del camino (pero no puede aterrizar en casilla
  // ocupada). Lo único que no sobrevuela es un Altar de Combustión enemigo:
  // «las unidades enemigas no pueden atravesar esta casilla».
  if (flies) return !crossesEnemyBarrier(state, piece, to);
  const bridge = state.board.some((ally) => ally.owner === piece.owner && speaksAs(ally, 'puente-sobre-el-escalda'));
  return pathIsClear(state, piece.position, to, piece.instanceId, bridge ? piece.owner : undefined);
};

export const canMovePiece = (state: MatchState, piece: BoardPiece, to: Position): boolean => canReach(state, piece, to, movementReach(state, piece));

export const getValidMoves = (state: MatchState, pieceId: string): readonly Position[] => {
  const piece = state.board.find((candidate) => candidate.instanceId === pieceId);
  if (!piece || state.phase === 'finished') return [];
  const reach = movementReach(state, piece);
  if (Math.max(reach.steps, reach.near) <= 0) return [];
  const positions: Position[] = [];
  for (let y = 0; y < BOARD_SIZE; y += 1) {
    for (let x = 0; x < BOARD_SIZE; x += 1) {
      const to = { x, y };
      if (canReach(state, piece, to, reach)) positions.push(to);
    }
  }
  return positions;
};

/** Movimiento extra hasta el final del turno para todas tus unidades (salvo `except`). */
export const addAlliesMovement = (state: MatchState, owner: PlayerId, amount: number, except?: string): MatchState => ({
  ...state, board: state.board.map((piece) => piece.owner === owner && piece.instanceId !== except && pieceDefinition(piece)?.type === 'unit'
    ? { ...piece, movementModifier: (piece.movementModifier ?? 0) - amount } : piece),
});
