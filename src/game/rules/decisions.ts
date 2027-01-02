/** Las preguntas que el juego le hace a quien juega y qué puede contestar. */
import { BATTLE_CARD_BY_ID as CARD_BY_ID } from '../battleCards';
import { BOARD_SIZE, isInsideBoard } from '../board';
import { hasCreatureSpace } from '../commanderTrial';
import { applyMarekMistArrival } from '../corsarios';
import { createGate } from '../gates';
import { myceliumNetwork } from '../mycelium';
import { hasKeyword, pieceDefinition } from '../pieceRules';
import { speaksAs } from '../pieceText';
import { leaderDecisionCells } from '../secondCommanders';
import { hasFormation } from '../tercios';
import { isBlocked } from '../terrain';
import type { BoardDecision, BoardPiece, MatchState, PlayerId, Position } from '../types';
import { distance, enqueue, hasPassive, pieceAt, updatePiece } from './base';
import { resolveDrawAndDiscard } from './draw';
import { grantShield, inMist, isFrozen, maximumPieceHealth, spellImmune } from './status';
import { pathIsClear } from './movement';
import { ambushCells, homeCells } from './reach';

export interface DecisionOption {
  readonly pieceId?: string;
  readonly to?: Position;
  readonly axis?: 'row' | 'column';
  readonly index?: number;
}

/** Entrar en Niebla: favor de Marek y escudo de los astilleros. Todos responden a la misma primera unidad del turno. */
export const applyMistArrival = (state: MatchState, pieceId: string): MatchState => {
  let next = applyMarekMistArrival(state, pieceId);
  const piece = next.board.find((entry) => entry.instanceId === pieceId);
  if (!piece || pieceDefinition(piece)?.type !== 'unit' || !inMist(next, piece.position)) return next;
  for (const shipyard of next.board.filter((entry) => entry.owner === piece.owner && entry.firstEntryUsedTurn !== next.turn)) {
    const shield = pieceDefinition(shipyard)?.effects.find((effect) => effect.kind === 'passive' && effect.id === 'corsair-mist-entry-shield');
    if (shield?.kind !== 'passive') continue;
    next = updatePiece(next, shipyard.instanceId, (entry) => ({ ...entry, firstEntryUsedTurn: next.turn }));
    next = grantShield(next, pieceId, shield.value ?? 1);
  }
  return next;
};

export const decisionOptions = (state: MatchState, decision: BoardDecision): readonly DecisionOption[] => {
  // Escrutar enseña lo alto del mazo TAL COMO ESTÁ al responder: entre medias puede haberse robado.
  if (decision.kind === 'scry') return state.players[decision.owner].deck.slice(0, decision.amount ?? 1).map(({ instanceId }) => ({ pieceId: instanceId }));
  if (decision.kind === 'discard') return state.players[decision.owner].hand.map(({ instanceId }) => ({ pieceId: instanceId }));
  if (decision.kind === 'mist') {
    const options: DecisionOption[] = [];
    for (let y = 0; y < BOARD_SIZE; y += 1) for (let x = 0; x < BOARD_SIZE; x += 1) {
      const to = { x, y };
      // Navegante del Faro Roto: solo la casilla que acaba de abandonar.
      if (decision.reason === 'corsair-leave-mist' && (decision.anchor?.x !== x || decision.anchor?.y !== y)) continue;
      if (!isBlocked(state, to) && !decision.chosenIds.includes(`${x},${y}`)) options.push({ to });
    }
    return options;
  }
  if (decision.kind === 'ally') {
    // Elección de una pieza aliada (Corsarios): +Ataque, curar o cubrir su casilla de Niebla.
    return state.board.filter((piece) => piece.owner === decision.owner && piece.instanceId !== decision.excludePieceId
      && !decision.chosenIds.includes(piece.instanceId)
      && (!decision.candidateIds || decision.candidateIds.includes(piece.instanceId))
      && (decision.reason === 'ally-mist' || pieceDefinition(piece)?.type === 'unit')
      && (!decision.adjacent || !decision.anchor || distance(piece.position, decision.anchor) === 1)
      && (decision.reason !== 'ally-heal' || piece.currentHealth < maximumPieceHealth(piece))
      && (decision.reason !== 'orc-buff' || pieceDefinition(piece)?.subtype === 'Orco'))
      .map((piece) => ({ pieceId: piece.instanceId }));
  }
  // Sacar una carta de la mano, del mazo o del descarte a una casilla concreta.
  if (decision.kind === 'deploy') {
    if (!hasCreatureSpace(state, decision.owner)) return [];
    const cells = decision.reason === 'pile-return' ? (state.spoils ?? []).filter((position) => !pieceAt(state, position) && !isBlocked(state, position))
      : leaderDecisionCells(state, decision) ?? (decision.reason === 'ambush' ? ambushCells(state, decision.owner) : homeCells(state, decision.owner));
    const { hand, deck, discard } = state.players[decision.owner];
    const stock = decision.reason === 'pile-return' ? discard : [...hand, ...deck];
    return (decision.candidateIds ?? []).filter((id) => stock.some((entry) => entry.instanceId === id))
      .flatMap((pieceId) => cells.map((to) => ({ pieceId, to })));
  }
  // Despojos que se pueden quemar (Chamana de la Ceniza).
  if (decision.kind === 'spoils') return (state.spoils ?? []).map((to) => ({ to }));
  // Pieza enemiga entre las candidatas que fijó el efecto (Atalaya de Piedra: empate en cercanía).
  if (decision.kind === 'enemy') return state.board.filter((piece) => piece.owner !== decision.owner
    && (decision.candidateIds ?? []).includes(piece.instanceId)).map((piece) => ({ pieceId: piece.instanceId }));

  if (decision.kind === 'mycelium') {
    const source = state.board.find((piece) => piece.instanceId === decision.networkSourceId && piece.owner === decision.owner);
    if (!source) return [];
    // Reparar elige una estructura dañada de la red; el resto, otra unidad.
    const repair = decision.reason === 'mycelium-repair';
    return myceliumNetwork(state, source).filter((piece) => piece.instanceId !== source.instanceId
      && pieceDefinition(piece)?.type === (repair ? 'structure' : 'unit')
      && (decision.reason !== 'mycelium-heal' && !repair || piece.currentHealth < maximumPieceHealth(piece)))
      .map((piece) => ({ pieceId: piece.instanceId }));
  }
  if (decision.kind === 'mycelium-power') return state.board.filter((piece) => piece.owner === decision.owner
    && pieceDefinition(piece)?.type === 'unit').map((piece) => ({ pieceId: piece.instanceId }));
  if (decision.kind === 'gate') {
    const options: DecisionOption[] = [];
    for (let y = 0; y < BOARD_SIZE; y += 1) for (let x = 0; x < BOARD_SIZE; x += 1) {
      const to = { x, y };
      if (decision.adjacent && decision.anchor && distance(decision.anchor, to) !== 1) continue;
      if (createGate(state, decision.owner, to)) options.push({ to });
    }
    return options;
  }
  if (decision.kind === 'line') {
    return (decision.rowsOnly ? ['row'] as const : ['row', 'column'] as const).flatMap((axis) =>
      Array.from({ length: BOARD_SIZE }, (_, index) => ({ axis, index })));
  }
  if (decision.kind === 'move' && decision.reason === 'gate-exit') {
    const exits = leaderDecisionCells(state, decision) ?? [];
    return state.board.filter((piece) => piece.owner === decision.owner && pieceDefinition(piece)?.type === 'unit')
      .flatMap(({ instanceId: pieceId }) => exits.map((to) => ({ pieceId, to })));
  }
  const units = state.board.filter((piece) => pieceDefinition(piece)?.type === 'unit' && !decision.chosenIds.includes(piece.instanceId)
    && (!decision.onlyPieceId || piece.instanceId === decision.onlyPieceId)
    && piece.instanceId !== decision.excludePieceId
    && (decision.reason !== 'colosos-stampede' || pieceDefinition(piece)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'colosos-herbivore'))
    && (decision.kind === 'sink' ? piece.owner !== decision.owner : piece.owner === decision.owner));
  const options: DecisionOption[] = [];
  for (const piece of units) {
    const card = pieceDefinition(piece)!;
    if (decision.kind === 'sink') {
      // «No puede ser objetivo de hechizos» no la libra del Canto de Louhi, que es una unidad.
      if (CARD_BY_ID[decision.sourceCardId]?.type === 'instant' && spellImmune(piece)) continue;
      if (decision.adjacent && decision.anchor && distance(piece.position, decision.anchor) !== 1) continue;
      options.push({ pieceId: piece.instanceId });
    } else if (decision.kind === 'formation') {
      // Quien ya forma no gana nada: ofrecerla sería regalar la elección.
      if (!hasFormation(piece)) options.push({ pieceId: piece.instanceId });
    }
    else if (!card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'cannot-move')
      // Quien está congelada o en ámbar no aprovecha las marchas de todo el ejército ni la Retirada.
      && (decision.onlyPieceId !== undefined && decision.reason !== 'centaur-retreat' || !isFrozen(state, piece))) {
      if (decision.adjacent && decision.anchor && distance(piece.position, decision.anchor) !== 1) continue;
      const bridge = state.board.some((ally) => ally.owner === piece.owner && speaksAs(ally, 'puente-sobre-el-escalda'));
      for (let y = 0; y < BOARD_SIZE; y += 1) for (let x = 0; x < BOARD_SIZE; x += 1) {
        const to = { x, y };
        const travel = distance(piece.position, to);
        const occupant = pieceAt(state, to);
        if (travel <= 0 || travel > (decision.distance ?? 1) || isBlocked(state, to)) continue;
        // La Estampida solo embiste a unidades: una estructura la frena, no la hiere.
        if (occupant && !(decision.reason === 'colosos-stampede' && occupant.owner !== piece.owner && pieceDefinition(occupant)?.type === 'unit')) continue;
        if (decision.reason === 'colosos-stampede' && piece.position.x !== to.x && piece.position.y !== to.y) continue;
        if (hasKeyword(piece, 'flying') || pathIsClear(state, piece.position, to, piece.instanceId, bridge ? piece.owner : undefined)) options.push({ pieceId: piece.instanceId, to });
      }
    }
  }
  return options;
};

export const queueDecision = (state: MatchState, owner: PlayerId, sourceCardId: string, decision: Omit<BoardDecision, 'id' | 'owner' | 'sourceCardId' | 'chosenIds'>): MatchState => {
  const queued: BoardDecision = { ...decision, id: `decision-${state.nextId}`, owner, sourceCardId, chosenIds: [] };
  if (!decisionOptions(state, queued).length) return state;
  return { ...state, nextId: state.nextId + 1, pendingDecisions: [...(state.pendingDecisions ?? []), queued] };
};

/** Escrutar es una elección: cada carta se queda arriba, en el orden que quieras, o se va al fondo del mazo. */
export const queueScry = (state: MatchState, owner: PlayerId, sourceCardId: string, amount: number, targetId?: string): MatchState => queueDecision(
  enqueue(state, { type: 'spell', actorId: owner, targetId, amount, effectId: 'scry-top-cards', durationMs: 300 }),
  owner, sourceCardId, { kind: 'scry', remaining: 1, optional: true, amount });

/** «Escruta 2 y roba 1»: se roba después de ordenar. Sin nada que escrutar, se roba ya. */
export const drawAfterScry = (state: MatchState, owner: PlayerId, sourceCardId: string, amount: number): MatchState => {
  const decisions = state.pendingDecisions ?? [];
  const own = decisions.filter((decision) => decision.kind === 'scry' && decision.owner === owner && decision.sourceCardId === sourceCardId).at(-1);
  if (!own) return resolveDrawAndDiscard(state, owner, amount, 0);
  return { ...state, pendingDecisions: decisions.map((decision) => decision === own ? { ...decision, thenDraw: (decision.thenDraw ?? 0) + amount } : decision) };
};

/** Descartar de la mano propia: elige su dueño. Si no le quedan más cartas que las que debe, se van todas. */
export const queueDiscard = (state: MatchState, owner: PlayerId, sourceCardId: string, amount: number): MatchState =>
  amount <= 0 || state.players[owner].hand.length <= amount ? resolveDrawAndDiscard(state, owner, 0, amount)
    : queueDecision(state, owner, sourceCardId, { kind: 'discard', remaining: amount, optional: false });

export const queueCentaurRetreat = (state: MatchState, pieceId: string): MatchState => {
  const piece = state.board.find((candidate) => candidate.instanceId === pieceId);
  if (!piece || state.phase === 'finished' || piece.centaurRetreatUsedTurn === state.turn
    || (piece.grantedRetreatTurn !== state.turn
      && !pieceDefinition(piece)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'centaur-retreat'))) return state;
  return queueDecision(state, piece.owner, piece.cardId, { kind: 'move', remaining: 1, optional: true,
    distance: 1, onlyPieceId: pieceId, reason: 'centaur-retreat' });
};

/** Navegante del Faro Roto: una vez por turno, al moverse (también si lo mueve un hechizo suyo), puede dejar Niebla en la casilla que abandona. */
export const offerLeaveMist = (state: MatchState, before: BoardPiece): MatchState =>
  before.leaveMistUsedTurn !== state.turn && pieceDefinition(before)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'corsair-leave-mist')
    ? queueDecision(state, before.owner, before.cardId, { kind: 'mist', remaining: 1, optional: true, anchor: before.position, onlyPieceId: before.instanceId, reason: 'corsair-leave-mist' })
    : state;

/** Casilla a la que salta quien esquiva el primer golpe del turno, si le queda alguna libre al lado. */
export const evasionCell = (state: MatchState, defender: BoardPiece): Position | undefined => {
  if (!hasPassive(defender, 'colosos-evade') || defender.colososTriggeredOnTurn === state.turn || isFrozen(state, defender)) return undefined;
  const { x, y } = defender.position;
  return [{ x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 }]
    .find((position) => isInsideBoard(position) && !pieceAt(state, position) && !isBlocked(state, position));
};
