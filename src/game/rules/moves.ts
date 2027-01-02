/** Mover una ficha y lo que despierta al llegar. */
import { BATTLE_CARD_BY_ID as CARD_BY_ID } from '../battleCards';
import { isCommander } from '../commanderTrial';
import { extraGateSource } from '../gates';
import { consumeSpoilsOnArrival } from '../horda';
import { cardsWithPassive } from '../passiveCards';
import { hasKeyword, pieceDefinition } from '../pieceRules';
import { leaderAfterMove, takesShortcut } from '../secondCommanders';
import type { ActionResult, CardDefinition, GameAction, MatchState, PlayerId, Position } from '../types';
import { distance, enqueue, fail, pieceAt, updatePiece, validateTurn, withPlayer } from './base';
import { maximumPieceHealth } from './status';
import { adjacentEnemyGuards, canMovePiece, pathIsClear } from './movement';
import { canSpendAttack, ignoresGuards, recordAttack } from './reach';
import { applyMistArrival, offerLeaveMist } from './decisions';
import { damageEnemyNexus, damagePieceDetailed, LEADER_TOOLS, springAmbush, success } from './damage';
import { welcomeToNetwork } from './entry';

const FIRST_CHARGE_CARDS = cardsWithPassive('minotaur-first-charge-buff');
const FIRST_MOVE_BUFF_CARDS = cardsWithPassive('centaur-first-move-buff');
const FIRST_MOVE_SHIELD_CARDS = cardsWithPassive('dwarf-first-move-shield');

/** Lo que deja apuntado un movimiento propio de este turno: Carga, En marcha y la bienvenida de la red a la que llega. */
export const recordOwnMovement = (state: MatchState, pieceId: string, origin: Position): MatchState => {
  const moved = state.board.find((piece) => piece.instanceId === pieceId);
  if (!moved || moved.owner !== state.activePlayer || pieceDefinition(moved)?.type !== 'unit') return state;
  const straight = (origin.x === moved.position.x || origin.y === moved.position.y)
    && distance(origin, moved.position) >= 2 && (takesShortcut(state, moved.owner) || pathIsClear(state, origin, moved.position, pieceId));
  let next = updatePiece(state, pieceId, (piece) => ({ ...piece, ownMoveOnTurn: state.turn,
    chargeOnTurn: straight ? state.turn : undefined, chargeUsedOnTurn: undefined,
    ...(straight ? { chargedOnTurn: state.turn } : {}) }));
  if (straight) {
    const arenaSources = state.board.filter((piece) => FIRST_CHARGE_CARDS.has(piece.cardId) && piece.owner === moved.owner
      && piece.minotaurArenaUsedTurn !== state.turn
      && pieceDefinition(piece)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'minotaur-first-charge-buff'));
    for (const arena of arenaSources) {
      next = updatePiece(next, arena.instanceId, (piece) => ({ ...piece, minotaurArenaUsedTurn: state.turn }));
      next = updatePiece(next, pieceId, (piece) => ({ ...piece, attackModifier: piece.attackModifier + 1 }));
    }
    if (state.players[moved.owner].commanderId === 'dhorak-rey-del-umbral-de-arena'
      && state.players[moved.owner].dhorakChargeTurn !== state.turn) {
      next = withPlayer(next, moved.owner, { ...next.players[moved.owner], dhorakChargeTurn: state.turn });
      const current = moved.statuses.find((status) => status.kind === 'shielded')?.amount ?? 0;
      if (current < 1) {
        next = updatePiece(next, pieceId, (piece) => ({ ...piece, statuses: [...piece.statuses.filter((status) => status.kind !== 'shielded'), { kind: 'shielded', amount: 1 }] }));
        next = enqueue(next, { type: 'shield', actorId: pieceId, targetId: pieceId, amount: 1, effectId: 'commander-order-shield', durationMs: 260 });
      }
    }
  }
  let moveBuff = 0;
  if (state.players[moved.owner].commanderId === 'sairon-explorador-del-horizonte'
    && state.players[moved.owner].saironMoveTurn !== state.turn) {
    moveBuff += 1;
    next = withPlayer(next, moved.owner, { ...next.players[moved.owner], saironMoveTurn: state.turn });
  }
  // Saira, Flecha del Ocaso: la primera en moverse cada turno podrá retirarse tras atacar.
  if (state.players[moved.owner].commanderId === 'saira-flecha-del-ocaso' && state.players[moved.owner].sairaMoveTurn !== state.turn) {
    next = withPlayer(next, moved.owner, { ...next.players[moved.owner], sairaMoveTurn: state.turn });
    next = LEADER_TOOLS.shield(updatePiece(next, pieceId, (piece) => ({ ...piece, grantedRetreatTurn: state.turn })), pieceId, 1);
  }
  const banners = state.board.filter((piece) => FIRST_MOVE_BUFF_CARDS.has(piece.cardId) && piece.owner === moved.owner
    && piece.centaurBannerUsedTurn !== state.turn
    && pieceDefinition(piece)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'centaur-first-move-buff'));
  for (const banner of banners) {
    moveBuff += 1;
    next = updatePiece(next, banner.instanceId, (piece) => ({ ...piece, centaurBannerUsedTurn: state.turn }));
  }
  if (moveBuff) next = updatePiece(next, pieceId, (piece) => ({ ...piece, attackModifier: piece.attackModifier + moveBuff }));
  const dwarfPaths = state.board.filter((piece) => FIRST_MOVE_SHIELD_CARDS.has(piece.cardId) && piece.owner === moved.owner
    && piece.dwarfMoveShieldUsedTurn !== state.turn
    && pieceDefinition(piece)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'dwarf-first-move-shield'));
  for (const path of dwarfPaths) next = updatePiece(next, path.instanceId, (piece) => ({ ...piece, dwarfMoveShieldUsedTurn: state.turn }));
  if (dwarfPaths.length || pieceDefinition(moved)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'centaur-move-shield')) {
    const current = next.board.find((piece) => piece.instanceId === pieceId)?.statuses.find((status) => status.kind === 'shielded')?.amount ?? 0;
    if (current < 1) {
      next = updatePiece(next, pieceId, (piece) => ({ ...piece, statuses: [...piece.statuses.filter((status) => status.kind !== 'shielded'), { kind: 'shielded', amount: 1 }] }));
      next = enqueue(next, { type: 'shield', actorId: pieceId, targetId: pieceId, amount: 1, effectId: 'commander-order-shield', durationMs: 260 });
    }
  }
  return leaderAfterMove(welcomeToNetwork(next, pieceId, origin), pieceId, LEADER_TOOLS);
};

/** Corsario de las Mil Tormentas: atacar desde Niebla daña también al Nexo enemigo. */
export const applyMistRaid = (state: MatchState, playerId: PlayerId, attackerId: string, card: CardDefinition, fromMist: boolean): MatchState => {
  const raid = card.effects.find((effect) => effect.kind === 'passive' && effect.id === 'corsair-mist-nexus-damage');
  return fromMist && raid?.kind === 'passive' ? damageEnemyNexus(state, playerId, raid.value ?? 2, card, attackerId) : state;
};

export const movePiece = (
  state: MatchState,
  playerId: PlayerId,
  pieceId: string,
  to: Position,
): ActionResult => {
  const turnError = validateTurn(state, playerId);
  if (turnError) return turnError;
  const piece = state.board.find((candidate) => candidate.instanceId === pieceId);
  if (!piece) return fail(state, 'piece-not-found', 'La unidad no existe.');
  if (piece.owner !== playerId) return fail(state, 'not-owner', 'No controlas esa unidad.');
  if (!canMovePiece(state, piece, to)) return fail(state, 'cannot-move', 'La unidad no puede moverse a esa casilla.');
  let next = updatePiece(state, pieceId, (candidate) => ({ ...candidate, position: to, movedThisTurn: true, colososAfterAttackMove: false }));
  if (isCommander(piece)) next = withPlayer(next, playerId, { ...next.players[playerId], commanderMovedOnTurn: state.turn });
  next = recordOwnMovement(next, pieceId, piece.position);
  next = consumeSpoilsOnArrival(next, pieceId, pieceDefinition(piece));
  next = offerLeaveMist(next, piece);
  next = applyMistArrival(next, pieceId);
  next = enqueue(next, {
    type: 'move', actorId: pieceId, from: piece.position, to, effectId: 'card-slide', durationMs: 360,
  });
  return success(springAmbush(next, pieceId));
};

export const getBreakableObstacles = (state: MatchState, pieceId: string): readonly Position[] => {
  const attacker = state.board.find((piece) => piece.instanceId === pieceId);
  if (!attacker || state.phase !== 'main' || state.pendingSpark || state.pendingDecisions?.length
    || !canSpendAttack(state, attacker) || hasKeyword(attacker, 'flying')) return [];
  const card = pieceDefinition(attacker)!;
  if (card.attack === undefined || (adjacentEnemyGuards(state, attacker).size > 0 && !ignoresGuards(card))) return [];
  return [...state.terrain.filter((tile) => tile.kind === 'rubble').map((tile) => tile.position),
    ...(state.gates ?? []).filter((gate) => !gate.open).map((gate) => gate.position)]
    .filter((position) => distance(attacker.position, position) === 1);
};

export const toggleGate = (state: MatchState, playerId: PlayerId, gateId: string): ActionResult => {
  const error = validateTurn(state, playerId);
  if (error) return error;
  const gate = state.gates?.find((item) => item.id === gateId);
  const extra = gate?.toggledOnTurn === state.turn ? extraGateSource(state, playerId) : undefined;
  if (!gate || gate.owner !== playerId || (gate.toggledOnTurn === state.turn && !extra)
    || (gate.open && pieceAt(state, gate.position))) return fail(state, 'cannot-move', 'No puedes cambiar esa puerta ahora.');
  const next = extra ? updatePiece(state, extra, (piece) => ({ ...piece, dwarfExtraGateUsedTurn: state.turn })) : state;
  return success({ ...next, gates: next.gates!.map((item) => item.id === gateId ? { ...item, open: !item.open, toggledOnTurn: state.turn } : item) });
};

export const breakObstacle = (state: MatchState, action: Extract<GameAction, { type: 'break-obstacle' }>): ActionResult => {
  const error = validateTurn(state, action.playerId);
  if (error) return error;
  const { position, attackerId } = action;
  const attacker = state.board.find((piece) => piece.instanceId === attackerId);
  if (!attacker || attacker.owner !== action.playerId || !getBreakableObstacles(state, attackerId).some((cell) => distance(cell, position) === 0)) {
    return fail(state, 'cannot-attack', 'Elige una ruina adyacente con una unidad terrestre que pueda atacar.');
  }
  const next = updatePiece(state, attackerId, (piece) => recordAttack(piece, state.turn, false));
  return success(enqueue({
    ...next, terrain: next.terrain.filter((tile) => tile.kind !== 'rubble' || distance(tile.position, position) !== 0),
    gates: next.gates?.filter((gate) => gate.open || distance(gate.position, position) !== 0),
  }, {
    type: 'obstacle-break', actorId: attackerId, cardId: attacker.cardId, faction: pieceDefinition(attacker)?.faction,
    from: attacker.position, to: position, durationMs: 1100,
  }));
};

/** Alimentarse gasta el ataque pero no se considera un ataque ni activa Depredar. */
export const devourAlly = (state: MatchState, action: Extract<GameAction, { type: 'devour-ally' }>): ActionResult => {
  const error = validateTurn(state, action.playerId);
  if (error) return error;
  const attacker = state.board.find((piece) => piece.instanceId === action.attackerId);
  const target = state.board.find((piece) => piece.instanceId === action.targetId);
  const attackerCard = attacker ? pieceDefinition(attacker) : undefined;
  const targetCard = target ? CARD_BY_ID[target.cardId] : undefined;
  if (!attacker || attacker.owner !== action.playerId || !canSpendAttack(state, attacker)
    || attacker.predatorAteOnTurn === state.turn
    || !attackerCard?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'colosos-predation')
    || !target || target.instanceId === attacker.instanceId || target.owner !== attacker.owner
    || targetCard?.type !== 'unit' || distance(attacker.position, target.position) !== 1
    || !targetCard.effects.some((effect) => effect.kind === 'passive'
      && (effect.id === 'colosos-herbivore' || effect.id === 'colosos-hatchling'))) {
    return fail(state, 'cannot-attack', 'Elige una Cría o Herbívoro aliado adyacente para alimentarte.');
  }
  const spent = updatePiece(state, attacker.instanceId, (piece) => ({
    ...piece, attackedThisTurn: true, predatorAteOnTurn: state.turn,
  }));
  const after = damagePieceDetailed(spent, target.instanceId, target.currentHealth, undefined,
    'colosos-devour', attacker.position, undefined, undefined, true).state;
  if (after.board.some((piece) => piece.instanceId === target.instanceId)) {
    return fail(state, 'cannot-attack', 'Esa unidad no puede ser destruida.');
  }
  const healed = updatePiece(after, attacker.instanceId, (piece) => ({ ...piece, currentHealth: maximumPieceHealth(piece) }));
  return success(healed);
};

/** Consulta las mismas validaciones que la acción, incluidas inmunidades a la destrucción. */
export const getValidDevourTargets = (state: MatchState, attackerId: string): readonly string[] => {
  const attacker = state.board.find((piece) => piece.instanceId === attackerId);
  if (!attacker || attacker.owner !== state.activePlayer || !canSpendAttack(state, attacker)
    || attacker.predatorAteOnTurn === state.turn
    || !pieceDefinition(attacker)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'colosos-predation')) return [];
  return state.board.filter((target) => target.owner === attacker.owner && target.instanceId !== attackerId
    && distance(attacker.position, target.position) === 1
    && devourAlly(state, { type: 'devour-ally', playerId: attacker.owner, attackerId, targetId: target.instanceId }).ok)
    .map((target) => target.instanceId);
};
