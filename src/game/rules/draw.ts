/** Robar, descartar y reponer la mano. */
import { balancedShuffle } from '../deckOrder';
import { hasRule } from '../optionalRules';
import { deriveSeed } from '../random';
import type { MatchState, PlayerId } from '../types';
import { enqueue, opponentOf, REFILL_EFFECT, withPlayer } from './base';

export const OPENING_HAND_SIZE = 10;
export const REFILL_HAND_SIZE = 5;
export const MAX_HAND_REFILLS = 2;

/**
 * La partida se gana una vez y la gana el primero que llega. Un comandante caído
 * sigue en la mesa con 0 de Vida y lo que aún quedaba de la jugada lo volvía a
 * golpear: cada golpe declaraba otra victoria y el Nexo se hundía tres veces.
 */
export const declareVictory = (state: MatchState, winner: PlayerId, effectId: string): MatchState => state.winner ? state : enqueue(
  { ...state, winner, phase: 'finished' },
  { type: 'victory', actorId: winner, targetId: `${opponentOf(winner)}-nexus`, effectId, durationMs: 900 },
);

/** Con la victoria se acaba lo que se enseña: cualquier suceso posterior cortaba la escena final y la hacía empezar de nuevo. */
export const endAtVictory = (state: MatchState): MatchState => {
  const end = state.winner ? state.animations.findIndex((event) => event.type === 'victory') : -1;
  return end < 0 || end === state.animations.length - 1 ? state : { ...state, animations: state.animations.slice(0, end + 1) };
};

export const drawInternal = (state: MatchState, playerId: PlayerId, refill = false): MatchState => {
  const current = state.players[playerId];
  if (current.deck.length === 0 && hasRule(state, 'fatigue')) {
    if (state.phase === 'finished') return state;
    const toll = (current.fatigue ?? 0) + 1;
    return applyNexusLoss(withPlayer(state, playerId, { ...current, fatigue: toll }), playerId, toll, 'fatigue');
  }
  // El cementerio conserva las instancias originales: reciclarlo no puede
  // duplicar unidades desplegadas ni fuentes que siguen pagando las jugadas.
  // nextId distingue cada robo y mantiene la baraja reproducible en replays/PvP.
  const player = current.deck.length === 0 && current.discard.length > 0
    ? {
      ...current,
      deck: balancedShuffle(current.discard, deriveSeed(state.seed, state.nextId * 2 + (playerId === 'ai' ? 1 : 0))),
      discard: [],
    }
    : current;
  const card = player.deck[0];
  // Sin cartas recuperables tampoco hay fatiga ni se inventan nuevas copias.
  if (!card) return state;
  const next = withPlayer(state, playerId, {
    ...player,
    deck: player.deck.slice(1),
    hand: [...player.hand, card],
  });
  return enqueue(next, {
    type: 'draw', actorId: playerId, targetId: card.instanceId,
    effectId: refill ? REFILL_EFFECT : 'draw-card', durationMs: refill ? 170 : 240,
  });
};

/** Saca del descarte la carta que vuelve a la mano: está en un sitio o en el otro, nunca en los dos. */
export const leaveDiscard = (state: MatchState, instanceId: string): MatchState => {
  let next = state;
  for (const id of ['player', 'ai'] as const) {
    const { discard } = next.players[id];
    if (discard.some((entry) => entry.instanceId === instanceId)) {
      next = withPlayer(next, id, { ...next.players[id], discard: discard.filter((entry) => entry.instanceId !== instanceId) });
    }
  }
  return next;
};

/** Esperar al cierre impide gastar la mano repuesta en el mismo turno. */
export const refillAtTurnEnd = (state: MatchState, owner: PlayerId): MatchState => {
  const player = state.players[owner];
  if (state.phase === 'finished' || player.hand.length || (player.handRefillsUsed ?? 0) >= MAX_HAND_REFILLS) return state;
  let next = state;
  for (let count = 0; count < REFILL_HAND_SIZE; count += 1) {
    const { deck, discard } = next.players[owner];
    // Con Fatiga no se cobra daño por las cartas que falten en una reposición.
    if (!deck.length && (!discard.length || hasRule(next, 'fatigue'))) break;
    next = drawInternal(next, owner, true);
  }
  if (!next.players[owner].hand.length) return next;
  return withPlayer(next, owner, { ...next.players[owner], handRefillsUsed: (player.handRefillsUsed ?? 0) + 1 });
};

/**
 * Pasiva de Síalu, Lengua de Hielo: la primera vez que su bando congela o
 * aturde a una unidad cada turno, roba 1 carta.
 *
 * Se comprueba sobre el estado YA modificado: un congelar que no llegó a
 * prender (el Paladín Glorioso protege a sus aliados) no cuenta como tal.
 */
export const applySialuDraw = (state: MatchState, playerId: PlayerId, pieceId: string): MatchState => {
  const player = state.players[playerId];
  if (player.commanderId !== 'sialu-lengua-de-hielo' || player.commanderControlDrawUsedThisTurn) return state;
  const piece = state.board.find((candidate) => candidate.instanceId === pieceId);
  const landed = piece?.statuses.some((status) => status.kind === 'frozen' || status.kind === 'stunned');
  if (!landed) return state;
  const next = withPlayer(state, playerId, { ...player, commanderControlDrawUsedThisTurn: true });
  return drawInternal(next, playerId);
};

export const resolveDrawAndDiscard = (
  state: MatchState,
  playerId: PlayerId,
  draw: number,
  discard: number,
): MatchState => {
  let next = state;
  for (let index = 0; index < draw; index += 1) next = drawInternal(next, playerId);
  if (discard <= 0) return next;
  const player = next.players[playerId];
  const discardCount = Math.min(discard, player.hand.length);
  const discarded = player.hand.slice(0, discardCount);
  return withPlayer(next, playerId, {
    ...player,
    hand: player.hand.slice(discardCount),
    discard: [...player.discard, ...discarded],
  });
};

/** Pérdida de Vida del Nexo sin fuente de daño detrás: no dispara pasivas de ataque ni cuenta como daño hecho. */
export const applyNexusLoss = (state: MatchState, loser: PlayerId, amount: number, effectId: string): MatchState => {
  const player = state.players[loser];
  const nexusHealth = Math.max(0, player.nexusHealth - amount);
  const next = enqueue(withPlayer(state, loser, { ...player, nexusHealth }), {
    type: 'nexus-damage', actorId: opponentOf(loser), targetId: `${loser}-nexus`, amount, effectId, durationMs: 320,
  });
  return nexusHealth <= 0 ? declareVictory(next, opponentOf(loser), `${effectId}-victory`) : next;
};
