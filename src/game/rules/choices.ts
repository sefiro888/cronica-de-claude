/** Resolver lo que se ha contestado a una pregunta. */
import { BATTLE_CARD_BY_ID as CARD_BY_ID } from '../battleCards';
import { createGate } from '../gates';
import { consumeSpoilsOnArrival } from '../horda';
import { sinkUnit } from '../kalevala';
import { myceliumNetwork } from '../mycelium';
import { createMist } from '../newFactionMechanics';
import { pieceDefinition } from '../pieceRules';
import { resolveLeaderChoice } from '../secondCommanders';
import type { ActionResult, BoardDecision, CardInstance, GameAction, MatchState } from '../types';
import { distance, enqueue, fail, pieceAt, updatePiece, withPlayer } from './base';
import { resolveDrawAndDiscard } from './draw';
import { ailmentsOf, grantShield } from './status';
import { applyMistArrival, decisionOptions, offerLeaveMist } from './decisions';
import { damagePiece, feedHatchling, feedPredator, healNexus, healPiece, LEADER_TOOLS, springAmbush, stabilizeFormation, success } from './damage';
import { swapGuards, swearOath, swearSolemnOath } from './oaths';
import { putIntoPlay, resolveEnemyChoice } from './entry';
import { recordOwnMovement } from './moves';
import { closeTurn } from './turn';

const sinkChosenUnits = (state: MatchState, decision: BoardDecision): MatchState => {
  let next = state;
  for (const id of decision.chosenIds) {
    const unit = next.board.find((piece) => piece.instanceId === id);
    if (!unit) continue;
    next = sinkUnit(next, unit);
    next = enqueue(next, { type: 'spell', actorId: decision.owner, targetId: id, to: unit.position, cardId: decision.sourceCardId, effectId: 'kalevala-canto', durationMs: 400 });
  }
  return stabilizeFormation(next);
};

type ChoiceAction = Extract<GameAction, { type: 'resolve-choice' }>;

/** Lo escrutado se reparte entero entre lo alto, en el orden elegido, y el fondo del mazo; después se roba lo que diga la carta. */
const resolveScry = (state: MatchState, decision: BoardDecision, action: ChoiceAction): ActionResult => {
  const player = state.players[decision.owner];
  const seen = player.deck.slice(0, decision.amount ?? 1);
  const settled: MatchState = { ...state, pendingDecisions: state.pendingDecisions!.slice(1) };
  const place = (ids: readonly string[]) => ids.map((id) => seen.find((card) => card.instanceId === id)).filter((card): card is CardInstance => Boolean(card));
  const chosen = [...(action.order ?? []), ...(action.bottom ?? [])];
  if (!action.skip && (chosen.length !== seen.length || new Set(chosen).size !== seen.length || place(chosen).length !== seen.length)) {
    return fail(state, 'card-not-found', 'El orden elegido no coincide con las cartas observadas.');
  }
  const next = action.skip ? settled : withPlayer(settled, decision.owner, {
    ...player, deck: [...place(action.order ?? []), ...player.deck.slice(seen.length), ...place(action.bottom ?? [])],
  });
  return success(resolveDrawAndDiscard(next, decision.owner, decision.thenDraw ?? 0, 0));
};

/** Quien terminaba el turno ya ha contestado a todo: ahora sí, pasa. */
export const passTurnIfEnding = (result: ActionResult): ActionResult => {
  if (!result.ok || !result.state.endingTurn || result.state.phase === 'finished' || result.state.pendingDecisions?.length) return result;
  return closeTurn({ ...result.state, endingTurn: undefined }, result.state.activePlayer);
};

export const resolveBoardChoice = (state: MatchState, action: ChoiceAction): ActionResult => {
  const decision = state.pendingDecisions?.[0];
  if (state.phase === 'finished' || !decision || decision.id !== action.decisionId || decision.owner !== action.playerId) return fail(state, 'wrong-phase', 'La elección ya no está disponible.');
  if (decision.kind === 'scry') return resolveScry(state, decision, action);
  const rest = state.pendingDecisions!.slice(1);
  const options = decisionOptions(state, decision);
  if (action.skip) {
    if (!decision.optional && options.length) return fail(state, 'target-required', 'Debes completar esta elección.');
    const skipped = { ...state, pendingDecisions: rest };
    return success(decision.kind === 'sink' ? sinkChosenUnits(skipped, decision) : skipped);
  }
  const option = options.find((candidate) => candidate.pieceId === action.pieceId && candidate.axis === action.axis && candidate.index === action.index
    && (candidate.to ? candidate.to.x === action.to?.x && candidate.to.y === action.to?.y : action.to === undefined));
  if (!option) return fail(state, 'target-required', 'La opción elegida no es válida.');
  let next: MatchState = { ...state, pendingDecisions: rest };
  const piece = action.pieceId ? state.board.find((candidate) => candidate.instanceId === action.pieceId) : undefined;
  const source = CARD_BY_ID[decision.sourceCardId];
  if (decision.kind === 'sink' && piece) {
    const updated = { ...decision, remaining: decision.remaining - 1, chosenIds: [...decision.chosenIds, piece.instanceId], anchor: decision.anchor ?? piece.position };
    if (updated.remaining > 0 && decisionOptions(state, updated).length) return success({ ...state, pendingDecisions: [updated, ...rest] });
    return success(sinkChosenUnits(next, updated));
  }
  if (decision.kind === 'discard') {
    const player = next.players[decision.owner];
    next = withPlayer(next, decision.owner, { ...player, hand: player.hand.filter((card) => card.instanceId !== action.pieceId),
      discard: [...player.discard, ...player.hand.filter((card) => card.instanceId === action.pieceId)] });
  } else if (decision.kind === 'mist' && action.to) {
    next = { ...next, mist: createMist(next.mist ?? [], action.to, decision.owner) };
    if (decision.reason === 'corsair-leave-mist' && decision.onlyPieceId) next = updatePiece(next, decision.onlyPieceId, (unit) => ({ ...unit, leaveMistUsedTurn: next.turn }));
  } else if (decision.kind === 'ally' && piece) {
    const amount = decision.amount ?? 1;
    // Hasta el final del turno: el Ataque vuelve a su bono permanente al cerrar el turno.
    if (decision.reason === 'ally-attack') next = updatePiece(next, piece.instanceId, (unit) => ({ ...unit, attackModifier: unit.attackModifier + amount }));
    if (decision.reason === 'ally-heal') next = healPiece(next, piece.instanceId, amount);
    if (decision.reason === 'ally-mist') next = { ...next, mist: createMist(next.mist ?? [], piece.position, decision.owner) };
    if (decision.reason === 'ally-shield') next = grantShield(next, piece.instanceId, amount);
    if (decision.reason === 'ally-petardazo') next = updatePiece(next, piece.instanceId, (unit) => ({ ...unit, grantedPetardazo: 'permanent' }));
    if (decision.reason === 'ally-cleanse') {
      const worst = ailmentsOf(next, piece)[0];
      next = updatePiece(next, piece.instanceId, (unit) => ({ ...unit, statuses: unit.statuses.filter((status) => status !== worst) }));
    }
    if (decision.reason === 'oath' && decision.actorPieceId) {
      next = swearOath(next, decision.actorPieceId, piece.instanceId);
      // Ilyan, el que Cierra Portales: quien queda a su cargo recibe Escudo.
      if (decision.sourceCardId === 'ilyan-el-que-cierra-portales') next = grantShield(next, piece.instanceId, 2);
    }
    if (decision.reason === 'solemn-oath' && decision.actorPieceId) next = swearSolemnOath(next, decision.actorPieceId, piece.instanceId);
    if (decision.reason === 'guard-swap' && decision.actorPieceId) next = swapGuards(next, decision.actorPieceId, piece.instanceId);
    // Movimiento extra hasta el final del turno (el modificador se resta del Movimiento y se borra al cerrar el turno).
    if (decision.reason === 'ally-buff' || decision.reason === 'orc-buff') next = updatePiece(next, piece.instanceId, (unit) => ({ ...unit,
      attackModifier: unit.attackModifier + amount, permanentAttackBonus: (unit.permanentAttackBonus ?? 0) + amount,
      currentHealth: unit.currentHealth + amount, permanentHealthBonus: (unit.permanentHealthBonus ?? 0) + amount }));
    if (decision.reason === 'ally-move') next = updatePiece(next, piece.instanceId, (unit) => ({ ...unit, movementModifier: (unit.movementModifier ?? 0) - amount }));
    if (decision.reason === 'hatchling-health') next = feedHatchling(next, piece.instanceId);
    if (decision.reason === 'law-prey' && decision.actorPieceId) next = feedPredator(next, decision.actorPieceId, piece);
    next = resolveLeaderChoice(next, decision, piece, LEADER_TOOLS);
  } else if (decision.kind === 'spoils' && action.to) {
    const burnt = action.to;
    next = { ...next, spoils: (next.spoils ?? []).filter((position) => position.x !== burnt.x || position.y !== burnt.y) };
    next = healNexus(next, decision.owner, decision.amount ?? 2);
  } else if (decision.kind === 'deploy' && action.pieceId && action.to) {
    next = putIntoPlay(next, decision.owner, action.pieceId, action.to, decision.reason === 'ambush' ? { grantedKeywords: ['impulse'] }
      : decision.reason === 'open-cell' ? { grantedKeywords: ['impulse', 'swift-strike'] }
        : decision.reason === 'pile-return' || decision.reason === 'beast-call' ? {} : { gestaCount: 1, gestaTurn: next.turn });
  } else if (decision.kind === 'enemy' && piece) {
    next = resolveEnemyChoice(next, decision.owner, source, decision.reason, piece, decision.amount);
  } else if (decision.kind === 'gate' && action.to) {
    const created = createGate(next, decision.owner, action.to);
    if (!created) return fail(state, 'target-required', 'Esa casilla ya no admite una puerta.');
    next = created;
    if (next.players[decision.owner].commanderId === 'brottor-guardian-del-umbral' && next.players[decision.owner].brottorGateTurn !== next.turn) {
      next = withPlayer(next, decision.owner, { ...next.players[decision.owner], brottorGateTurn: next.turn });
      const threshold = action.to;
      for (const guard of next.board.filter((unit) => unit.owner === decision.owner && distance(unit.position, threshold) === 1 && pieceDefinition(unit)?.type === 'unit')) {
        next = LEADER_TOOLS.shield(next, guard.instanceId, 1);
      }
      next = healNexus(next, decision.owner, 1);
    }
  } else if (decision.kind === 'mycelium' && piece) {
    const amount = decision.amount ?? 1;
    if (decision.reason === 'mycelium-heal' || decision.reason === 'mycelium-repair') next = healPiece(next, piece.instanceId, amount);
    // Hasta el final del turno: el Ataque vuelve a su bono permanente y el Movimiento a cero al cerrar el turno.
    if (decision.reason === 'mycelium-attack') next = updatePiece(next, piece.instanceId, (unit) => ({ ...unit, attackModifier: unit.attackModifier + amount }));
    if (decision.reason === 'mycelium-move') next = updatePiece(next, piece.instanceId, (unit) => ({ ...unit, movementModifier: (unit.movementModifier ?? 0) - amount }));
    if (decision.reason === 'mycelium-buff') next = updatePiece(next, piece.instanceId, (unit) => ({ ...unit,
      attackModifier: unit.attackModifier + amount, permanentAttackBonus: (unit.permanentAttackBonus ?? 0) + amount,
      currentHealth: unit.currentHealth + amount, permanentHealthBonus: (unit.permanentHealthBonus ?? 0) + amount }));
  } else if (decision.kind === 'mycelium-power' && piece) {
    // Quien no es de Hongos no tiene red: la Gran Conexión le llega solo a ella.
    const network = myceliumNetwork(next, piece);
    for (const ally of network.length ? network.filter((unit) => pieceDefinition(unit)?.type === 'unit') : [piece]) {
      const amount = decision.amount ?? 1;
      next = updatePiece(next, ally.instanceId, (unit) => ({ ...unit,
        attackModifier: unit.attackModifier + amount, permanentAttackBonus: (unit.permanentAttackBonus ?? 0) + amount,
        currentHealth: unit.currentHealth + amount, permanentHealthBonus: (unit.permanentHealthBonus ?? 0) + amount }));
    }
  } else if (decision.kind === 'formation' && piece) next = updatePiece(next, piece.instanceId, (unit) => ({ ...unit, grantedFormation: true }));
  else if (decision.kind === 'move' && piece && action.to) {
    const collision = decision.reason === 'colosos-stampede' ? pieceAt(next, action.to) : undefined;
    if (collision && collision.owner !== decision.owner) next = damagePiece(next, collision.instanceId, 2, decision.owner, 'colosos-stampede', piece.position, source);
    const destination = collision && next.board.some((unit) => unit.instanceId === collision.instanceId)
      ? { x: action.to.x - Math.sign(action.to.x - piece.position.x), y: action.to.y - Math.sign(action.to.y - piece.position.y) }
      : action.to;
    const to = pieceAt(next, destination) || destination.x === piece.position.x && destination.y === piece.position.y ? piece.position : destination;
    next = updatePiece(next, piece.instanceId, (unit) => ({ ...unit, position: to,
      ...(decision.reason === 'centaur-retreat' ? { centaurRetreatUsedTurn: state.turn } : {}) }));
    if (piece.owner === decision.owner) next = recordOwnMovement(next, piece.instanceId, piece.position);
    if (decision.reason === 'mycelium-link') {
      const moved = next.board.find((unit) => unit.instanceId === piece.instanceId);
      if (moved && myceliumNetwork(next, moved).length >= 2) next = updatePiece(next, piece.instanceId, (unit) => ({ ...unit,
        attackModifier: unit.attackModifier + 1, permanentAttackBonus: (unit.permanentAttackBonus ?? 0) + 1,
        currentHealth: unit.currentHealth + 1, permanentHealthBonus: (unit.permanentHealthBonus ?? 0) + 1 }));
    }
    next = consumeSpoilsOnArrival(next, piece.instanceId, pieceDefinition(piece));
    if (piece.owner === decision.owner && (to.x !== piece.position.x || to.y !== piece.position.y)) next = offerLeaveMist(next, piece);
    next = applyMistArrival(next, piece.instanceId);
    if (decision.reason === 'escorted-move' || decision.reason === 'gate-exit') next = LEADER_TOOLS.shield(next, piece.instanceId, decision.amount ?? 1);
    // Escape entre Arrecifes: Niebla en la casilla final.
    if (decision.reason === 'corsair-escape') next = { ...next, mist: createMist(next.mist ?? [], to, decision.owner) };
    next = enqueue(next, { type: 'move', actorId: piece.instanceId, from: piece.position, to, effectId: 'card-slide', durationMs: 360 });
    if (piece.owner === decision.owner) next = springAmbush(next, piece.instanceId);
  } else if (decision.kind === 'line' && source) {
    const victims = next.board.filter((unit) => (action.axis === 'row' ? unit.position.y : unit.position.x) === action.index
      && (!decision.enemiesOnly || unit.owner !== decision.owner) && (!decision.unitsOnly || pieceDefinition(unit)?.type === 'unit'));
    for (const victim of victims) {
      next = damagePiece(next, victim.instanceId, decision.amount ?? 0, decision.owner, source.vfx.impactEffect, undefined, source);
      if (next.phase === 'finished') break;
    }
  }
  next = stabilizeFormation(next);
  if (decision.remaining > 1) {
    const updated: BoardDecision = { ...decision, remaining: decision.remaining - 1, chosenIds: [...decision.chosenIds, ...(piece ? [piece.instanceId] : []), ...(decision.kind === 'mist' && action.to ? [`${action.to.x},${action.to.y}`] : [])], anchor: decision.anchor ?? piece?.position };
    // Lo que se haya abierto entre medias (escrutar, dejar Niebla) espera detrás, no se pierde.
    if (decisionOptions(next, updated).length) next = { ...next, pendingDecisions: [updated, ...(next.pendingDecisions ?? [])] };
  }
  return success(next);
};

/**
 * Entre que se pide una elección y le toca responderse puede quedarse sin
 * opciones: dos Tabernas del Sin Puerto y un solo herido, que ya curó la
 * primera. Preguntar por nada dejaba la partida esperando una respuesta que no
 * existe, y si era del rival, en pleno turno ajeno.
 */
export const dropSpentDecisions = (result: ActionResult): ActionResult => {
  let current = result;
  for (let decision = current.ok ? current.state.pendingDecisions?.[0] : undefined; decision && current.ok; decision = current.state.pendingDecisions?.[0]) {
    if (current.state.phase === 'finished' || decisionOptions(current.state, decision).length) return current;
    const next = passTurnIfEnding(resolveBoardChoice(current.state, { type: 'resolve-choice', playerId: decision.owner, decisionId: decision.id, skip: true }));
    if (!next.ok) return current;
    current = next;
  }
  return current;
};
