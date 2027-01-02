/** Jugar una carta de la mano. */
import { BATTLE_CARD_BY_ID as CARD_BY_ID } from '../battleCards';
import { isInsideBoard, nexusRow } from '../board';
import { emptyNexus, hasCreatureSpace } from '../commanderTrial';
import { COMMANDER_BY_ID } from '../decks';
import { canPayOffering, isUnderJudgement, offeringCost, offeringOf } from '../duna';
import { hasGateSpace } from '../gates';
import { spendsWish, wishesRemaining } from '../geniosLicantropos';
import { sparkEffects, type SparkFace, startSpark } from '../goblins';
import { runoFromSpell } from '../kalevala';
import { payMana } from '../mana';
import { tidePhase } from '../marea';
import { GIFT_AFTER, giftOf, hasRule } from '../optionalRules';
import { pieceDefinition } from '../pieceRules';
import { frailestBare, leaderAfterSpell } from '../secondCommanders';
import type { ActionResult, FactionId, MatchState, PlayerId, PlayerState, Position, SpellTarget } from '../types';
import { enqueue, fail, hasPassive, hasSacrificeAvailable, opponentOf, pieceAt, requireTargetPiece, updatePiece, validateTurn, withPlayer } from './base';
import { applyNexusLoss, drawInternal, resolveDrawAndDiscard } from './draw';
import { grantShield, maximumPieceHealth } from './status';
import { getValidDeploymentPositions } from './reach';
import { queueDiscard } from './decisions';
import { announceEmptyNexus, healNexus, LEADER_TOOLS, success } from './damage';
import { summonBlockReason } from './oaths';
import { cardTargetRejectionReason, validSpellTargets } from './targets';
import { handCardPayment, needsSacrifice, sacrificeCandidates } from './costs';
import { performSacrifice, resolveSpell } from './spells';
import { deployPiece } from './entry';

export const playResource = (
  state: MatchState,
  playerId: PlayerId,
  cardInstanceId: string,
): ActionResult => {
  const turnError = validateTurn(state, playerId);
  if (turnError) return turnError;
  const player = state.players[playerId];
  if (player.resourcePlayedThisTurn) {
    return fail(state, 'resource-already-played', 'Solo se puede jugar una fuente por turno.');
  }
  const instance = player.hand.find((card) => card.instanceId === cardInstanceId);
  if (!instance) return fail(state, 'card-not-found', 'La carta no está en la mano.');
  const card = CARD_BY_ID[instance.cardId];
  if (!card || card.type !== 'mana') return fail(state, 'invalid-card-type', 'La carta no es una fuente de Esencia.');
  let next = withPlayer(state, playerId, {
    ...player,
    hand: player.hand.filter((candidate) => candidate.instanceId !== cardInstanceId),
    resources: [
      ...player.resources,
      { instanceId: instance.instanceId, cardId: card.id, faction: card.faction, exhausted: false },
    ],
    resourcePlayedThisTurn: true,
    stats: { ...player.stats, cardsPlayed: player.stats.cardsPlayed + 1 },
  });
  next = enqueue(next, {
    type: 'resource', actorId: playerId, targetId: instance.instanceId,
    effectId: card.vfx.persistentEffect, durationMs: 320,
  });
  if (hasRule(state, 'source-gifts') && player.resources.filter((resource) => !resource.temporary).length >= GIFT_AFTER) next = giveSourceGift(next, playerId, card.faction);
  return success(next);
};

/** Regla opcional «Fuentes con don»: el detalle que cada facción saca de una fuente tardía. */
const giveSourceGift = (state: MatchState, playerId: PlayerId, faction: FactionId): MatchState => {
  const gift = giftOf(faction);
  if (gift === 'heal') return healNexus(state, playerId, 1);
  if (gift === 'wither') return emptyNexus(state, opponentOf(playerId)) ? announceEmptyNexus(state, opponentOf(playerId), 1, playerId) : applyNexusLoss(state, opponentOf(playerId), 1, 'source-gift');
  const units = state.board.filter((piece) => piece.owner === playerId && pieceDefinition(piece)?.type === 'unit');
  const goal = nexusRow(opponentOf(playerId));
  const chosen = [...units].sort((a, b) => (gift === 'edge'
    ? Math.abs(a.position.y - goal) - Math.abs(b.position.y - goal)
    : (a.currentHealth - maximumPieceHealth(a)) - (b.currentHealth - maximumPieceHealth(b))) || a.instanceId.localeCompare(b.instanceId))[0];
  if (!chosen) return state;
  if (gift === 'ward') {
    return enqueue(grantShield(state, chosen.instanceId, 1), {
      type: 'shield', targetId: chosen.instanceId, to: chosen.position, amount: 1, effectId: 'source-gift', durationMs: 260,
    });
  }
  return enqueue(updatePiece(state, chosen.instanceId, (piece) => ({ ...piece, attackModifier: piece.attackModifier + 1 })), {
    type: 'spell', actorId: playerId, targetId: chosen.instanceId, to: chosen.position, effectId: 'source-gift', durationMs: 260,
  });
};

export const playCard = (
  state: MatchState,
  playerId: PlayerId,
  cardInstanceId: string,
  position?: Position,
  target?: SpellTarget,
  offering = false,
  sparkFace?: SparkFace,
  sacrificeId?: string,
): ActionResult => {
  const turnError = validateTurn(state, playerId);
  if (turnError) return turnError;
  const player = state.players[playerId];
  const instance = player.hand.find((card) => card.instanceId === cardInstanceId);
  if (!instance) return fail(state, 'card-not-found', 'La carta no está en la mano.');
  const originalCard = CARD_BY_ID[instance.cardId];
  if (originalCard?.type === 'unit' && !hasCreatureSpace(state, playerId) && !needsSacrifice(originalCard)) return fail(state, 'cannot-attack', 'Ya tienes seis criaturas. El comandante tiene su propia plaza.');
  const card = originalCard && sparkFace ? { ...originalCard, effects: sparkEffects(originalCard.effects, sparkFace) } : originalCard;
  if (!card) return fail(state, 'card-not-found', 'La definición de la carta no existe.');
  if (spendsWish(card) && wishesRemaining(player) === 0) return fail(state, 'target-required', 'Has gastado tus tres Deseos. Recupera uno antes de lanzar otro.');
  if (card.type === 'mana') return fail(state, 'invalid-card-type', 'Usa la acción de jugar fuente.');
  const trophyCost = card.effects.find((effect) => effect.kind === 'passive' && effect.id === 'horde-spend-refresh-attacks');
  if (trophyCost?.kind === 'passive' && (player.trophies ?? 0) < (trophyCost.value ?? 5)) return fail(state, 'target-required', 'No tienes suficientes Trofeos.');
  if (card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'dwarf-spell-gate') && !hasGateSpace(state, playerId)) {
    return fail(state, 'target-required', 'No hay espacio para otra puerta.');
  }
  const blockedSummon = summonBlockReason(state, playerId, card.effects);
  if (blockedSummon) return fail(state, 'target-required', blockedSummon);

  const isPiece = card.type === 'unit' || card.type === 'structure';
  if (isPiece) {
    if (!position) return fail(state, 'position-required', 'Debes elegir una casilla de despliegue.');
    if (!isInsideBoard(position)) return fail(state, 'out-of-bounds', 'La casilla está fuera del tablero.');
    if (pieceAt(state, position)) return fail(state, 'occupied', 'La casilla ya está ocupada.');
    const isValidDeployment = getValidDeploymentPositions(state, playerId).some(
      (candidate) => candidate.x === position.x && candidate.y === position.y,
    );
    if (!isValidDeployment) {
      return fail(state, 'out-of-bounds', 'Las cartas aparecen en tu fila inicial o junto a una unidad tuya que ya haya actuado, salvo las dos últimas filas del campo rival.');
    }
  } else {
    const rejection = cardTargetRejectionReason(state, playerId, card, target);
    if (rejection && !(sparkFace && !target && validSpellTargets(state, playerId, card).length === 0)) return fail(state, 'target-required', rejection);
  }

  // Quinto Sol — Sacrificio: coste OBLIGATORIO, a diferencia de la Ofrenda de
  // Duna (que es opcional). Sin una unidad propia que ofrecer, ni siquiera se
  // llega a pagar la Esencia.
  const requiresSacrifice = needsSacrifice(card);
  if (requiresSacrifice && !hasSacrificeAvailable(state, playerId)) {
    return fail(state, 'target-required', 'Necesitas una unidad propia que sacrificar para jugar esta carta.');
  }
  if (requiresSacrifice && sacrificeId !== undefined && !sacrificeCandidates(state, playerId).some((piece) => piece.instanceId === sacrificeId)) {
    return fail(state, 'target-required', 'Solo puedes sacrificar una unidad tuya que esté en el tablero.');
  }

  const { cost, xiwangmuFavour } = handCardPayment(state, playerId, card, instance);
  const payment = payMana(player.resources, cost);
  if (!payment.plan.payable) return fail(state, 'insufficient-mana', 'No hay Esencia disponible suficiente.');
  if (card.effects.some((effect) => effect.kind === 'spark') && sparkFace === undefined) {
    const rolled = startSpark(state, playerId);
    return success(enqueue({ ...rolled.state, pendingSpark: { owner: playerId, cardInstanceId, position, offering, faces: rolled.roll.faces } },
      { type: 'spell', actorId: playerId, cardId: card.id, effectId: 'goblins-spark-roll', durationMs: 360 }));
  }
  const receivesForgeBuff =
    card.type === 'unit' && card.faction === 'fury' &&
    !player.forgeBuffUsedThisTurn &&
    state.board.some((piece) => piece.owner === playerId && hasPassive(piece, 'first-fury-unit-attack'));
  const usedUnitDiscount =
    card.type === 'unit' && player.unitDiscountPending && card.cost.generic > 0;
  // Duna — Ofrenda: se cobra AQUÍ, con la carta ya pagada en Esencia y antes
  // de que se resuelva nada. Si el jugador no puede permitírsela (le dejaría
  // el Nexo a 0 o menos), la carta se juega sin ella en vez de rechazarse:
  // rechazarla convertiría un extra opcional en un requisito.
  const offeringBase = offeringOf(card);
  const paysOffering =
    offering && offeringBase !== undefined && canPayOffering(state, playerId, offeringBase);
  const offeringToll = paysOffering ? offeringCost(state, playerId, offeringBase!) : 0;
  let nextPlayer: PlayerState = {
    ...player,
    hand: player.hand.filter((candidate) => candidate.instanceId !== cardInstanceId),
    resources: payment.resources,
    nexusHealth: player.nexusHealth - offeringToll,
    offeringsPaidThisTurn: (player.offeringsPaidThisTurn ?? 0) + (paysOffering ? 1 : 0),
    spellsCastThisTurn: card.type === 'instant' ? player.spellsCastThisTurn + 1 : player.spellsCastThisTurn,
    ...(card.type === 'instant' && player.runo !== undefined ? {
      runo: player.runo + runoFromSpell(player.spellsCastThisTurn, player.commanderId === 'vainamoinen-el-cantor-eterno'),
    } : {}),
    forgeBuffUsedThisTurn: player.forgeBuffUsedThisTurn || receivesForgeBuff,
    unitDiscountPending: player.unitDiscountPending && !usedUnitDiscount,
    firstCardDiscountUsedThisTurn: player.firstCardDiscountUsedThisTurn || xiwangmuFavour,
    stats: { ...player.stats, cardsPlayed: player.stats.cardsPlayed + 1 },
  };
  let next = withPlayer(state, playerId, nextPlayer);
  if (paysOffering) {
    next = enqueue(next, {
      type: 'nexus-damage', actorId: playerId, targetId: `${playerId}-nexus`,
      amount: offeringToll, effectId: 'duna-offering', durationMs: 320,
    });
    // Pasiva de Khaeris: la primera Ofrenda de cada turno le devuelve una carta y arropa a la más débil.
    if (player.commanderId === 'khaeris-la-balanza' && (player.offeringsPaidThisTurn ?? 0) === 0) {
      next = drawInternal(next, playerId);
      const weighed = frailestBare(next, playerId);
      if (weighed) next = LEADER_TOOLS.shield(next, weighed.instanceId, 1);
    }
  }
  if (payment.plan.resourceIds.length > 0) {
    next = enqueue(next, {
      type: 'mana-flow', actorId: playerId, targetId: cardInstanceId,
      amount: payment.plan.resourceIds.length, effectId: `${card.faction}-mana-flow`, durationMs: 280,
    });
  }
  if (requiresSacrifice) {
    next = performSacrifice(next, playerId, sacrificeId);
    if (next.phase === 'finished') return success(next);
  }

  if (isPiece && position) {
    const deployed = deployPiece(state, next, playerId, card, instance, position, { receivesForgeBuff, paysOffering, sparkFace });
    if (!deployed) return fail(state, 'invalid-card-type', 'La carta no tiene resistencia válida.');
    next = deployed;
  } else {
    nextPlayer = next.players[playerId];
    next = withPlayer(next, playerId, {
      ...nextPlayer,
      discard: [...nextPlayer.discard, instance],
    });
    const spellTargetPiece = requireTargetPiece(next, target);
    next = enqueue(next, {
      type: 'spell', actorId: playerId, targetId: target?.kind === 'piece' ? target.pieceId : target?.kind === 'nexus' ? `${target.playerId}-nexus` : undefined,
      to: spellTargetPiece?.position,
      cardId: card.id, faction: card.faction, targetCardId: spellTargetPiece?.cardId,
      cast: { kind: 'spell', sourceId: card.id },
      ...(paysOffering ? { spellPayment: { offering: offeringToll, judged: isUnderJudgement(next, playerId) } } : {}),
      ...(sparkFace ? { sparkFace } : {}),
      ...(card.faction === 'marea' ? { spellTide: tidePhase(next) } : {}),
      effectId: card.vfx.impactEffect ?? card.vfx.persistentEffect, durationMs: 420,
    });
    next = leaderAfterSpell(resolveSpell(next, playerId, card, target, paysOffering), playerId, LEADER_TOOLS);
    const afterSpell = next.players[playerId];
    const tower = next.board.find(
      (piece) => piece.owner === playerId && hasPassive(piece, 'loot-after-spell'),
    );
    if (tower && !afterSpell.towerLootUsedThisTurn) {
      next = withPlayer(next, playerId, { ...afterSpell, towerLootUsedThisTurn: true });
      next = queueDiscard(resolveDrawAndDiscard(next, playerId, 1, 0), playerId, tower.cardId, 1);
      next = enqueue(next, {
        type: 'spell', actorId: playerId, effectId: 'horizon-loot', durationMs: 300,
      });
    }
    const commander = COMMANDER_BY_ID[next.players[playerId].commanderId];
    if (commander?.id === 'oriel-custodio-septima-runa' && next.players[playerId].spellsCastThisTurn === 2) {
      next = resolveDrawAndDiscard(next, playerId, 1, 0);
    }
  }
  return success(next);
};
