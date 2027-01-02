/** A quién puede atacar cada ficha y dónde se puede desplegar. */
import { totalCardCost } from '../albaGrillete';
import { BATTLE_CARD_BY_ID as CARD_BY_ID } from '../battleCards';
import { BOARD_SIZE, deploymentRow, isInsideBoard, nexusRow } from '../board';
import { emptyNexus, isCommander } from '../commanderTrial';
import { myceliumNetwork } from '../mycelium';
import { hasKeyword, pieceDefinition } from '../pieceRules';
import { dischargeLine, hasDischarge } from '../tercios';
import { isBlocked } from '../terrain';
import type { BoardPiece, CardDefinition, MatchState, PlayerId, Position } from '../types';
import { distance, opponentOf, orthogonalNeighbors, pieceAt } from './base';
import { isFrozen, isStunned, isVeteranAlly } from './status';
import { adjacentEnemyGuards, blockedByLowHybris, isPacified, pathIsClear } from './movement';

/** Dos filas reservadas para que el asedio final requiera avanzar andando. */
export const PROTECTED_DEPLOYMENT_ROWS = 2;

export interface ValidAttacks {
  readonly pieceIds: readonly string[];
  readonly canAttackNexus: boolean;
}

/** Espectro Siniestro: incorpóreo, ningún Guardia enemigo puede obligarlo a atacarlo a él. */
export const ignoresGuards = (definition: CardDefinition): boolean =>
  definition.effects.some((effect) => effect.kind === 'passive' && effect.id === 'unblockable-ghost');

export const canSpendAttack = (state: MatchState, attacker: BoardPiece): boolean => {
  if (state.players[attacker.owner].attacksForbiddenThisTurn) return false;
  const definition = pieceDefinition(attacker);
  if (!definition || definition.type !== 'unit' || attacker.owner !== state.activePlayer) return false;
  if (isCommander(attacker) && state.players[attacker.owner].commanderAttackedOnTurn === state.turn) return false;
  if (attacker.attackedThisTurn || isFrozen(state, attacker)) return false;
  if (isStunned(state, attacker)) return false;
  if (attacker.enteredOnTurn === state.turn && !hasKeyword(attacker, 'swift-strike') && !attacker.formationMarch) return false;
  if (isPacified(state, attacker)) return false;
  return !blockedByLowHybris(state, attacker);
};

export const recordAttack = (piece: BoardPiece, turn: number, countsAsAttack = true): BoardPiece => ({
  ...piece, attackedThisTurn: true,
  ...(countsAsAttack ? { attackedOnTurn: turn } : {}),
  ...(piece.chargeOnTurn === turn ? { chargeUsedOnTurn: turn } : {}),
  ...(CARD_BY_ID[piece.cardId]?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'colosos-hunger')
    ? { predatorAttackedOnTurn: turn } : {}),
});

export const effectiveAttackRange = (state: MatchState, attacker: BoardPiece, card: CardDefinition): number => {
  const rangeBonus = card.effects.find((effect) => effect.kind === 'passive' && effect.id === 'mycelium-network-range');
  return (card.range ?? 1) + (rangeBonus?.kind === 'passive' && myceliumNetwork(state, attacker).length >= 2 ? rangeBonus.value ?? 1 : 0);
};

/** Lo del atacante que no depende del blanco. Sin ataque que gastar no hay nada que mirar. */
interface AttackStance { readonly guards: ReadonlySet<string>; readonly range: number }
const attackStance = (state: MatchState, attacker: BoardPiece): AttackStance | undefined =>
  canSpendAttack(state, attacker)
    ? { guards: adjacentEnemyGuards(state, attacker), range: effectiveAttackRange(state, attacker, pieceDefinition(attacker)!) }
    : undefined;

export const canAttackPiece = (state: MatchState, attacker: BoardPiece, defender: BoardPiece, stance = attackStance(state, attacker)): boolean => {
  if (attacker.owner === defender.owner || !stance) return false;
  const { guards, range } = stance;
  if (defender.statuses.some((status) => (status.kind === 'hidden' || status.kind === 'ambered') && status.expiresOnTurn > state.turn)) return false;
  const definition = pieceDefinition(attacker)!;
  if (pieceDefinition(defender)?.type === 'unit' && state.board.some((ally) => ally.owner === defender.owner && distance(ally.position, defender.position) === 1
    && pieceDefinition(ally)?.effects.some((effect) => effect.kind === 'passive'
      && ((effect.id === 'colosos-shelter' && totalCardCost(definition) <= 2)
        || (effect.id === 'colosos-ferns' && range >= 2))))) return false;
  // Guardia: si hay Guardias enemigos adyacentes, el objetivo debe ser uno de ellos (salvo incorpóreos).
  if (guards.size > 0 && !guards.has(defender.instanceId) && !ignoresGuards(definition)) return false;
  const targetDistance = distance(attacker.position, defender.position);
  // Forja — la Artillera de Riel no dispara a bocajarro: tiene alcance MÍNIMO
  // además de máximo, que es lo que la obliga a mantener las distancias.
  const minRange = definition.effects.find(
    (effect) => effect.kind === 'passive' && effect.id === 'min-range',
  );
  if (minRange?.kind === 'passive' && targetDistance < (minRange.value ?? 2)) return false;
  // Descarga añade una línea de tiro (por encima de los suyos), no quita la normal: sin esto, ganarla impedía disparar sobre el agua.
  return targetDistance > 0 && targetDistance <= range && (pathIsClear(state, attacker.position, defender.position, attacker.instanceId, undefined, true)
    || (hasDischarge(state, attacker) && dischargeLine(state, attacker, defender.position).clear));
};

export const canAttackEnemyNexus = (state: MatchState, attacker: BoardPiece, stance = attackStance(state, attacker)): boolean => {
  if (!stance) return false;
  const definition = pieceDefinition(attacker)!;
  // Guardia: no se puede golpear el Nexo mientras un Guardia enemigo esté adyacente (salvo incorpóreos).
  if (stance.guards.size > 0 && !ignoresGuards(definition)) return false;
  const enemy = opponentOf(attacker.owner);
  if (emptyNexus(state, enemy)) return false;
  const target = { x: attacker.position.x, y: nexusRow(enemy) };
  return distance(attacker.position, target) <= stance.range && (pathIsClear(state, attacker.position, target, attacker.instanceId, undefined, true)
    || (hasDischarge(state, attacker) && dischargeLine(state, attacker, target).clear));
};

export const getValidAttacks = (state: MatchState, pieceId: string): ValidAttacks => {
  const attacker = state.board.find((piece) => piece.instanceId === pieceId);
  const stance = attacker && state.phase !== 'finished' ? attackStance(state, attacker) : undefined;
  if (!attacker || !stance) return { pieceIds: [], canAttackNexus: false };
  return {
    pieceIds: state.board
      .filter((defender) => canAttackPiece(state, attacker, defender, stance))
      .map((defender) => defender.instanceId),
    canAttackNexus: canAttackEnemyNexus(state, attacker, stance),
  };
};

/** ¿Puede esta unidad golpear el Nexo rival desde donde está? Sin calcular el resto de sus blancos. */
export const canStrikeNexus = (state: MatchState, pieceId: string): boolean => {
  const attacker = state.board.find((piece) => piece.instanceId === pieceId);
  return Boolean(attacker) && state.phase !== 'finished' && canAttackEnemyNexus(state, attacker!);
};

/** Si desde la fila `y` el Nexo rival quedaría siempre fuera de alcance, ahorra simular el movimiento. */
export const nexusOutOfReach = (piece: BoardPiece, y: number): boolean => {
  const card = CARD_BY_ID[piece.cardId];
  const network = card?.effects.find((effect) => effect.kind === 'passive' && effect.id === 'mycelium-network-range');
  const range = (card?.range ?? 1) + (network?.kind === 'passive' ? network.value ?? 1 : 0);
  return Math.abs(y - nexusRow(opponentOf(piece.owner))) > range;
};

export const getValidDeploymentPositions = (
  state: MatchState,
  playerId: PlayerId,
): readonly Position[] => {
  const row = deploymentRow(playerId);
  const positions = new Map<string, Position>();
  const add = (position: Position): void => {
    if (!isInsideBoard(position) || pieceAt(state, position)) return;
    if (playerId === 'player' ? position.y < PROTECTED_DEPLOYMENT_ROWS : position.y >= BOARD_SIZE - PROTECTED_DEPLOYMENT_ROWS) return;
    // Sobre escombros no se despliega, igual que no se puede caminar por ellos.
    if (isBlocked(state, position)) return;
    positions.set(`${position.x},${position.y}`, position);
  };
  for (let x = 0; x < BOARD_SIZE; x += 1) add({ x, y: row });
  for (const piece of state.board) {
    if (piece.owner !== playerId || !isVeteranAlly(state, piece)) continue;
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dy = -1; dy <= 1; dy += 1) {
        if (dx === 0 && dy === 0) continue;
        const y = piece.position.y + dy;
        add({ x: piece.position.x + dx, y });
      }
    }
  }
  return [...positions.values()];
};

/** Casillas libres pegadas a una unidad enemiga: donde salta una Emboscada. */
export const ambushCells = (state: MatchState, owner: PlayerId): readonly Position[] => {
  const cells = new Map<string, Position>();
  for (const foe of state.board.filter((piece) => piece.owner !== owner && pieceDefinition(piece)?.type === 'unit')) {
    for (const cell of orthogonalNeighbors(foe.position)) if (!pieceAt(state, cell) && !isBlocked(state, cell)) cells.set(`${cell.x},${cell.y}`, cell);
  }
  return [...cells.values()];
};
export const ambushers = (state: MatchState, owner: PlayerId): readonly string[] => ambushCells(state, owner).length
  ? state.players[owner].hand.filter((entry) => CARD_BY_ID[entry.cardId]?.subtype === 'Secuaz').map((entry) => entry.instanceId) : [];
export const homeCells = (state: MatchState, owner: PlayerId): readonly Position[] => Array.from({ length: BOARD_SIZE }, (_, x) => ({ x, y: deploymentRow(owner) }))
  .filter((cell) => !pieceAt(state, cell) && !isBlocked(state, cell));

export const commanderForbiddenTarget = (card: CardDefinition): boolean => card.effects.some(effect =>
  /destroy|execute|sacrifice|return.*hand|bounce|control|steal|bribe|tempt|transform|metamorph|copy|clone|sink|devour|swap.*card/.test(effect.kind)
  || (effect.kind === 'damage' && effect.amount >= 99)
  || (effect.kind === 'passive' && /sacrifice|clone|copy|transform|steal/.test(effect.id)));
