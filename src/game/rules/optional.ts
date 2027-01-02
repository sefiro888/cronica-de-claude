/** Las reglas opcionales de la escaramuza: reacciones, obras de campo y ascensos. */
import { BATTLE_CARD_BY_ID as CARD_BY_ID } from '../battleCards';
import { BOARD_SIZE } from '../board';
import { payMana, planManaPayment } from '../mana';
import { type AscensionId, ASCENSIONS, canAscend, CENTER_CELLS, hasRule, isHighGround, WORKS_COST, WORKS_PER_MATCH } from '../optionalRules';
import { terrainAt } from '../terrain';
import type { ActionResult, CardDefinition, CardInstance, GameAction, MatchState, PlayerId, Position, SpellTarget } from '../types';
import { enqueue, fail, opponentOf, updatePiece, validateTurn, withPlayer } from './base';
import { getValidDeploymentPositions, recordAttack } from './reach';
import { healNexus, success } from './damage';
import { cardTargetIsValid, spellNeedsPiece } from './targets';
import { handCardPayment } from './costs';
import { resolveSpell } from './spells';

// ── Acciones de las reglas opcionales ────────────────────────────────────

/** Efectos que se entienden lanzados en turno ajeno: nada que pida elegir, sortear o pagar de más. */
const REACTION_EFFECTS: ReadonlySet<string> = new Set(['damage', 'freeze', 'stun', 'silence-unit', 'push-target', 'scorch', 'draw', 'heal-nexus', 'gain-runo', 'always']);
const REACTION_PASSIVES: ReadonlySet<string> = new Set(['curse-drain-health', 'infect-target', 'slow-target']);

export const isReactionCard = (card: CardDefinition | undefined): boolean => Boolean(card && card.type === 'instant' && spellNeedsPiece(card)
  && !card.effects.some((effect) => effect.kind === 'damage' && effect.amount <= 0)
  && card.effects.every((effect) => effect.kind === 'passive' ? REACTION_PASSIVES.has(effect.id) : REACTION_EFFECTS.has(effect.kind)));

/** Por qué no se puede dejar preparada esta carta, o nada si se puede. */
export const reactionBlockReason = (state: MatchState, playerId: PlayerId, instance: CardInstance): string | undefined => {
  if (!hasRule(state, 'reaction')) return 'La regla de reacciones no está activa.';
  if (state.players[playerId].preparedReaction) return 'Ya tienes una reacción preparada.';
  const card = CARD_BY_ID[instance.cardId];
  if (!card || !isReactionCard(card)) return 'Solo se preparan hechizos dirigidos a una unidad enemiga.';
  return planManaPayment(state.players[playerId].resources, handCardPayment(state, playerId, card, instance).cost).payable
    ? undefined : 'No hay Esencia disponible suficiente.';
};

export const prepareReaction = (state: MatchState, playerId: PlayerId, cardInstanceId: string): ActionResult => {
  const turnError = validateTurn(state, playerId);
  if (turnError) return turnError;
  const player = state.players[playerId];
  const instance = player.hand.find((candidate) => candidate.instanceId === cardInstanceId);
  if (!instance) return fail(state, 'card-not-found', 'La carta no está en la mano.');
  const blocked = reactionBlockReason(state, playerId, instance);
  if (blocked) return fail(state, 'cannot-attack', blocked);
  const card = CARD_BY_ID[instance.cardId]!;
  const { cost, xiwangmuFavour } = handCardPayment(state, playerId, card, instance);
  const next = withPlayer(state, playerId, {
    ...player, resources: payMana(player.resources, cost).resources,
    hand: player.hand.filter((candidate) => candidate.instanceId !== cardInstanceId), preparedReaction: instance,
    firstCardDiscountUsedThisTurn: player.firstCardDiscountUsedThisTurn || xiwangmuFavour,
    stats: { ...player.stats, cardsPlayed: player.stats.cardsPlayed + 1 },
  });
  return success(enqueue(next, { type: 'spell', actorId: playerId, effectId: 'reaction-set', durationMs: 360 }));
};

/**
 * Suelta la reacción de quien defiende contra la unidad que acaba de atacar.
 * Si esa unidad no puede recibirla (es inmune, no es unidad…), se guarda para
 * la siguiente: gastarla en nada sería un castigo que nadie podría prever.
 */
const triggerReaction = (state: MatchState, attackerId: string, owner: PlayerId): MatchState | undefined => {
  const player = state.players[owner];
  const instance = player.preparedReaction;
  const card = instance && CARD_BY_ID[instance.cardId];
  const target: SpellTarget = { kind: 'piece', pieceId: attackerId };
  const attacker = state.board.find((piece) => piece.instanceId === attackerId);
  if (!instance || !card || !attacker || !cardTargetIsValid(state, owner, card, target)) return undefined;
  const next = enqueue(withPlayer(state, owner, { ...player, preparedReaction: undefined, discard: [...player.discard, instance] }), {
    type: 'spell', actorId: owner, targetId: attackerId, to: attacker.position, cardId: card.id, faction: card.faction, targetCardId: attacker.cardId,
    cast: { kind: 'spell', sourceId: card.id }, effectId: card.vfx.impactEffect ?? card.vfx.persistentEffect, durationMs: 420,
  });
  return resolveSpell(next, owner, card, target);
};

/** Un ataque con reacción de por medio: primero responde quien defiende y luego sigue, si aún puede. */
export const withReaction = (state: MatchState, attackerId: string, attack: (state: MatchState) => ActionResult): ActionResult => {
  const attacker = state.board.find((piece) => piece.instanceId === attackerId);
  if (!attacker || !state.players[opponentOf(attacker.owner)].preparedReaction) return attack(state);
  // Primero se comprueba que el ataque era legal: un clic imposible no gasta la reacción.
  const planned = attack(state);
  if (!planned.ok) return planned;
  const reacted = triggerReaction(state, attackerId, opponentOf(attacker.owner));
  if (!reacted) return planned;
  if (reacted.phase === 'finished') return success(reacted);
  const resumed = attack(reacted);
  if (resumed.ok) return resumed;
  // Cayó, quedó inmóvil o la apartaron: el ataque se pierde igualmente.
  return success(updatePiece(reacted, attackerId, (piece) => recordAttack(piece, reacted.turn)));
};

/** Casillas donde caben obras: las mismas del despliegue, sin tapar las filas de entrada ni las alturas. */
export const getWorksPositions = (state: MatchState, playerId: PlayerId): readonly Position[] => {
  const player = state.players[playerId];
  if (!hasRule(state, 'terrain-works') || (player.worksBuilt ?? 0) >= WORKS_PER_MATCH || player.worksTurn === state.turn) return [];
  return getValidDeploymentPositions(state, playerId).filter((cell) => cell.y > 0 && cell.y < BOARD_SIZE - 1
    && !terrainAt(state, cell) && !isHighGround(state, cell)
    && !(hasRule(state, 'center') && CENTER_CELLS.some((other) => other.x === cell.x && other.y === cell.y)));
};

export const buildTerrain = (state: MatchState, action: Extract<GameAction, { type: 'build-terrain' }>): ActionResult => {
  const turnError = validateTurn(state, action.playerId);
  if (turnError) return turnError;
  const { playerId, position, kind } = action;
  if (!getWorksPositions(state, playerId).some((cell) => cell.x === position.x && cell.y === position.y)) return fail(state, 'out-of-bounds', 'Ahí no se pueden levantar obras.');
  const player = state.players[playerId];
  const payment = payMana(player.resources, { generic: WORKS_COST, colored: {} });
  if (!payment.plan.payable) return fail(state, 'insufficient-mana', 'No hay Esencia disponible suficiente.');
  const next = withPlayer({ ...state, terrain: [...state.terrain, { kind, position }] }, playerId, {
    ...player, resources: payment.resources, worksBuilt: (player.worksBuilt ?? 0) + 1, worksTurn: state.turn,
  });
  return success(enqueue(next, { type: 'spell', actorId: playerId, to: position, effectId: 'terrain-works', durationMs: 360 }));
};

export const ascend = (state: MatchState, playerId: PlayerId, ascension: AscensionId): ActionResult => {
  const turnError = validateTurn(state, playerId);
  if (turnError) return turnError;
  if (!canAscend(state, playerId) || !ASCENSIONS.some(({ id }) => id === ascension)) return fail(state, 'wrong-phase', 'Tu comandante no puede ascender ahora.');
  const player = state.players[playerId];
  const next = enqueue(withPlayer(state, playerId, {
    ...player, ascension, ...(ascension === 'command' ? { commanderPowerUsed: false } : {}),
  }), { type: 'spell', actorId: playerId, targetId: `${playerId}-nexus`, effectId: 'commander-ascension', durationMs: 420 });
  return success(ascension === 'bulwark' ? healNexus(next, playerId, 6) : next);
};
