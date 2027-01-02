/** Hacer daño y curar, a una ficha o al Nexo, y todo lo que eso despierta. */
import { addInfamia, awardGesta, BOUNTY_INFAMIA_THRESHOLD, isAlbaChampion, isLegend, isProscritoPiece, oathProtectorFor, totalCardCost } from '../albaGrillete';
import { BATTLE_CARD_BY_ID as CARD_BY_ID } from '../battleCards';
import { isInsideBoard } from '../board';
import { herdHealthBonus } from '../colosos';
import { emptyNexus, hasCreatureSpace, isCommander, syncCommanderHealth } from '../commanderTrial';
import { COMMANDER_BY_ID } from '../decks';
import { consumeAdjacentSpoils, hordeThresholdCount, isHordeCommander, registerHordeUnitDeath } from '../horda';
import { gainRuno } from '../kalevala';
import { payMana } from '../mana';
import { myceliumNetwork } from '../mycelium';
import { createMist } from '../newFactionMechanics';
import { pieceDefinition } from '../pieceRules';
import { growForever, speaksAs, textActive } from '../pieceText';
import { frailestBare, leaderAfterDeath, leaderAfterHit, type LeaderTools, sparesOwnFromBlast } from '../secondCommanders';
import { continuousHealthBonus, formationActive, hasFormation, HEALTH_AURAS } from '../tercios';
import { isBlocked } from '../terrain';
import type { ActionResult, BoardPiece, CardDefinition, MatchState, PlayerId, PlayerState, Position } from '../types';
import { distance, enqueue, hasPassive, opponentOf, pieceAt, updatePiece, withPlayer } from './base';
import { declareVictory, leaveDiscard, resolveDrawAndDiscard } from './draw';
import {
  addInfection, addStatus, canBeHealed, grantShield, HERBIVORE_CARDS, HERD_CARDS, HORDE_SCALING_CARDS, LEANING_CARDS, maximumPieceHealth,
  NETWORK_HEALTH_CARDS, SHELTER_CARDS, shelterHealth, stunPiece,
} from './status';
import { queueDecision, queueScry } from './decisions';

export const success = (state: MatchState): ActionResult => {
  const stable = stabilizeFormation(state);
  return { ok: true, state: stable.phase === 'finished' ? { ...stable, pendingSpark: undefined, pendingDecisions: undefined } : stable };
};

/**
 * Curar o reparar una ficha. Todas las curas pasan por aquí: así ninguna sube
 * por encima del máximo y Espino las corta todas, vengan de donde vengan.
 */
export const healPiece = (state: MatchState, pieceId: string, amount: number): MatchState => {
  const piece = state.board.find((candidate) => candidate.instanceId === pieceId);
  if (!piece || amount <= 0 || !canBeHealed(state, piece)) return state;
  if (isCommander(piece)) return syncCommanderHealth(healNexus(state, piece.owner, amount));
  const healed = Math.min(maximumPieceHealth(piece), piece.currentHealth + amount);
  return healed > piece.currentHealth ? updatePiece(state, pieceId, (unit) => ({ ...unit, currentHealth: healed })) : state;
};

/** Silencio: la ficha pierde su texto. Por defecto dura hasta el final del próximo turno de su dueño. */
export const silencePiece = (state: MatchState, pieceId: string, turns = 2): MatchState => stabilizeFormation(updatePiece(state, pieceId, (piece) => ({ ...piece,
  statuses: [...piece.statuses.filter((status) => status.kind !== 'silenced'), { kind: 'silenced', expiresOnTurn: state.turn + turns }] })));

interface DamageOutcome {
  readonly state: MatchState;
  /** Daño que atravesó reducciones y escudos y llegó de verdad a la Vida de la ficha. */
  readonly dealt: number;
  /** Vida que le quedaba justo antes del golpe: `dealt - healthBefore` es el exceso. */
  readonly healthBefore: number;
  /** Lo recibió quien la protegía por Juramento, no ella. */
  readonly redirected?: true;
  /** Cayó una presa y su Saqueo está sin cobrar (`lootLater`). */
  readonly lootPending?: boolean;
}

/**
 * Variante de `damagePiece` que además informa de cuánto daño acabó llegando.
 *
 * Hace falta para Perforar y Vínculo vital, que dependen del daño real —el que
 * queda tras reducciones y escudos—, no del que se anunció.
 */
/** Esencia del Grillete que se pierde al acabar el turno (Tablón de Recompensas, Mercado Negro). */
export const giveTemporaryEssence = (state: MatchState, owner: PlayerId, amount: number): MatchState => {
  const player = state.players[owner];
  const resources = Array.from({ length: amount }, (_, index) => ({ instanceId: `temp-bounty-${state.nextId + index}`,
    cardId: 'fuente-grillete', faction: 'grillete' as const, exhausted: false, temporary: true }));
  return enqueue(withPlayer({ ...state, nextId: state.nextId + amount }, owner, { ...player, resources: [...player.resources, ...resources] }), {
    type: 'resource', actorId: owner, targetId: resources[0]?.instanceId, faction: 'grillete', effectId: 'grillete-esencia', amount, durationMs: 300,
  });
};

/**
 * Cambiar de bando: llega sin sus textos, como recién desplegada (no actúa
 * hasta tu próximo turno) y sin Juramentos. Si la que deserta vuelve con quien
 * la jugó, recupera su texto.
 */
export const desertTo = (state: MatchState, pieceId: string, owner: PlayerId): MatchState => {
  const piece = state.board.find((candidate) => candidate.instanceId === pieceId);
  if (!piece || isCommander(piece) || piece.owner === owner || !hasCreatureSpace(state, owner)) return state;
  const moved = updatePiece(state, pieceId, (unit) => ({ ...unit, owner, desertedFrom: unit.desertedFrom === owner ? undefined : unit.owner,
    enteredOnTurn: state.turn, oathTo: undefined, grantedKeywords: undefined, grantedGuard: undefined }));
  return stabilizeFormation(enqueue(moved, { type: 'spell', actorId: owner, targetId: pieceId, to: piece.position, cardId: piece.cardId,
    faction: 'grillete', effectId: 'grillete-desercion', durationMs: 420 }));
};

/** Habilidades de Saqueo: se activan una vez por turno y copia al destruir una unidad enemiga en tu turno. */
const CORSAIR_LOOT = ['corsair-loot-draw', 'corsair-loot-shield', 'corsair-loot-nexus', 'corsair-loot-ally-attack', 'corsair-loot-scry'];

export const grantChampionGesta = (state: MatchState, pieceId: string, ignoreTurnLimit = false): MatchState => {
  const target = state.board.find((piece) => piece.instanceId === pieceId);
  if (!target || target.desertedFrom !== undefined) return state;
  const result = awardGesta(target, state.turn, CARD_BY_ID, ignoreTurnLimit);
  if (!result.gained) return state;
  let next = updatePiece(state, pieceId, () => result.piece);
  // Aprendiz de Héroe adyacente crece +1/+1 hasta +2/+2 cuando un Campeón gana Gesta.
  const apprentices = next.board.filter((ally) =>
    ally.owner === target.owner && speaksAs(ally, 'aprendiz-de-heroe') && distance(ally.position, target.position) === 1
    // Cuenta propia: mirar su bono permanente la dejaba sin crecer en cuanto otra carta la hubiera mejorado.
    && (ally.apprenticeGrowth ?? 0) < 2);
  for (const app of apprentices) {
    next = updatePiece(next, app.instanceId, (piece) => ({ ...growForever(piece, 1), apprenticeGrowth: (piece.apprenticeGrowth ?? 0) + 1 }));
  }
  next = enqueue(next, { type: 'spell', actorId: pieceId, targetId: pieceId, to: target.position, cardId: target.cardId, faction: 'alba',
    effectId: result.becameLegend ? 'alba-leyenda' : 'alba-gesta', durationMs: result.becameLegend ? 420 : 260 });
  next = healPiece(next, pieceId, 1);
  const ysolde = next.players[target.owner].commanderId === 'ysolde-la-que-reune-pueblos';
  if (ysolde) next = LEADER_TOOLS.shield(next, pieceId, 2);
  if (result.becameLegend) {
    if (ysolde) next = resolveDrawAndDiscard(next, target.owner, 1, 0);
    const halls = next.board.filter((piece) => piece.owner === target.owner && speaksAs(piece, 'salon-de-las-gestas')).length;
    if (halls > 0) next = healNexus(next, target.owner, halls * 3);
  }
  return next;
};

/**
 * Saqueo: solo en el turno propio y por daño atribuible a una carta
 * controlada; cada copia activa su habilidad una vez por turno.
 *
 * Aparte de `damagePieceDetailed` porque en un choque se cobra después del
 * contragolpe: el escudo del botín paraba la respuesta de la propia presa.
 */
export const lootFor = (state: MatchState, sourceOwner: PlayerId): MatchState => {
  let next = state;
  const looters = next.board.filter((piece) => piece.owner === sourceOwner
    && piece.corsairLootUsedTurn !== next.turn
    && pieceDefinition(piece)?.effects.some((effect) => effect.kind === 'passive'
      && CORSAIR_LOOT.includes(effect.id)));
  if (looters.length) {
    next = withPlayer(next, sourceOwner, { ...next.players[sourceOwner], corsairLootActivatedTurn: next.turn });
    for (const looter of looters) {
      if (next.phase === 'finished') break;
      const ability = pieceDefinition(looter)?.effects.find((effect) => effect.kind === 'passive'
        && CORSAIR_LOOT.includes(effect.id));
      if (!ability || ability.kind !== 'passive') continue;
      next = updatePiece(next, looter.instanceId, (piece) => ({ ...piece, corsairLootUsedTurn: next.turn }));
      if (ability.id === 'corsair-loot-draw') next = resolveDrawAndDiscard(next, sourceOwner, 1, 0);
      if (ability.id === 'corsair-loot-shield') {
        const previousShield = next.board.find((piece) => piece.instanceId === looter.instanceId)?.statuses.find((status) => status.kind === 'shielded')?.amount ?? 0;
        next = updatePiece(next, looter.instanceId, (piece) => ({ ...piece, statuses: [
          ...piece.statuses.filter((status) => status.kind !== 'shielded'),
          { kind: 'shielded', amount: Math.max(1, piece.statuses.find((status) => status.kind === 'shielded')?.amount ?? 0) },
        ] }));
        if (previousShield < 1) next = enqueue(next, { type: 'shield', actorId: looter.instanceId, targetId: looter.instanceId, amount: 1, effectId: 'water-shield', durationMs: 260 });
      }
      if (ability.id === 'corsair-loot-ally-attack') next = queueDecision(next, sourceOwner, looter.cardId, { kind: 'ally', remaining: 1,
        optional: false, reason: 'ally-attack', amount: ability.value ?? 1, excludePieceId: looter.instanceId });
      if (ability.id === 'corsair-loot-scry') next = queueScry(next, sourceOwner, looter.cardId, ability.value ?? 1, looter.instanceId);
      if (ability.id === 'corsair-loot-nexus') {
        const looterCard = pieceDefinition(looter);
        if (looterCard) next = damageEnemyNexus(next, sourceOwner, 1, looterCard, looter.instanceId);
      }
    }
  }
  return next;
};

export const damagePieceDetailed = (
  state: MatchState,
  pieceId: string,
  amount: number,
  sourceOwner?: PlayerId,
  effectId = 'impact',
  /**
   * Casilla de la que vino el golpe, cuando la hay (combate cuerpo a cuerpo o
   * a distancia). Solo la usa la presentación: la ficha golpeada retrocede en
   * la dirección correcta en vez de hacia fuera del tablero.
   */
  origin?: Position,
  sourceCard?: CardDefinition,
  retaliation?: true,
  /** Pérdida de Vida, no golpe: no la paran Escudos, reducciones ni Juramentos. */
  loseHealthDirectly?: true,
  /** El golpe ya viene desviado por un Juramento: no se desvía otra vez, aunque dos Campeones se protejan entre sí. */
  byOath?: true,
  /** El golpe de un choque: el Saqueo espera a que responda la defensora. */
  lootLater?: true,
): DamageOutcome => {
  let lootPending = false;
  const target = state.board.find((piece) => piece.instanceId === pieceId);
  if (!target || amount <= 0 || state.winner) return { state, dealt: 0, healthBefore: target?.currentHealth ?? 0 };
  // Juramento (Campeones del Alba): si una unidad tiene un protector adyacente,
  // el daño se redirige al protector (y si sobrevive, gana 1 Gesta).
  const protector = !loseHealthDirectly && !byOath ? oathProtectorFor(target, state.board) : undefined;
  if (protector) {
    const aldricReduction = speaksAs(protector, 'ser-aldric-escudo-de-la-puerta') && isLegend(protector) ? 1 : 0;
    const outcome = damagePieceDetailed(state, protector.instanceId, amount - aldricReduction, sourceOwner, effectId, origin, sourceCard, retaliation, undefined, true, lootLater);
    let nextState = outcome.state;
    if (outcome.dealt > 0 && nextState.board.some((piece) => piece.instanceId === protector.instanceId)) {
      nextState = grantChampionGesta(nextState, protector.instanceId);
    }
    return { ...outcome, state: nextState, redirected: true };
  }
  if (sourceOwner && sourceCard?.type === 'instant' && sourceCard.subtype === 'Cataclismo') {
    amount += state.board.filter((piece) => piece.owner === sourceOwner && speaksAs(piece, 'maestranza-de-artilleria')).length;
  }
  const targetDefinition = pieceDefinition(target);
  const reduction = targetDefinition?.effects.find(
    (effect) => effect.kind === 'passive' && effect.id === 'first-damage-reduction',
  );
  let reducedBy = 0;
  if (!loseHealthDirectly && reduction?.kind === 'passive' && target.reductionUsedOnTurn !== state.turn) {
    reducedBy = Math.min(amount, reduction.value ?? 1);
  }
  const guardian = !loseHealthDirectly && amount > reducedBy && targetDefinition?.type === 'unit'
    ? state.board.find((piece) => piece.owner === target.owner && piece.instanceId !== target.instanceId
      && piece.colososTriggeredOnTurn !== state.turn && distance(piece.position, target.position) === 1
      && pieceDefinition(piece)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'colosos-guard-ally')) : undefined;
  if (guardian) reducedBy = Math.min(amount, reducedBy + 1);
  const shield = target.statuses.find((status) => status.kind === 'shielded');
  const absorbedByShield = !loseHealthDirectly && shield?.kind === 'shielded' ? Math.min(amount - reducedBy, shield.amount) : 0;
  let finalAmount = amount - reducedBy - absorbedByShield;
  const lastSquare = targetDefinition?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'last-square-indestructible')
    && state.board.filter((ally) => ally.owner === target.owner && ally.instanceId !== target.instanceId && pieceDefinition(ally)?.type === 'unit' && distance(ally.position, target.position) === 1).length >= 2;
  const protectedFormation = state.players[target.owner].formationInvulnerableTurn === state.turn && hasFormation(target) && formationActive(state, target);
  if (lastSquare || protectedFormation) finalAmount = Math.min(finalAmount, Math.max(0, target.currentHealth - 1));
  let next: MatchState =
    reducedBy > (guardian ? 1 : 0)
      ? updatePiece(state, pieceId, (piece) => ({ ...piece, reductionUsedOnTurn: state.turn }))
      : state;
  if (guardian) next = updatePiece(next, guardian.instanceId, (piece) => ({ ...piece, colososTriggeredOnTurn: state.turn }));
  if (reducedBy > 0) {
    next = enqueue(next, {
      type: 'shield', targetId: pieceId, to: target.position, amount: reducedBy, effectId: 'water-shield', durationMs: 260, retaliation,
    });
  }
  if (absorbedByShield > 0 && shield?.kind === 'shielded') {
    const remaining = shield.amount - absorbedByShield;
    next = updatePiece(next, pieceId, (piece) => ({
      ...piece,
      statuses: remaining > 0
        ? piece.statuses.map((status) => (status.kind === 'shielded' ? { kind: 'shielded', amount: remaining } : status))
        : piece.statuses.filter((status) => status.kind !== 'shielded'),
    }));
    next = enqueue(next, {
      type: 'shield', targetId: pieceId, to: target.position, amount: absorbedByShield, effectId: 'commander-order-shield', durationMs: 260, retaliation,
    });
  }
  if (finalAmount <= 0) return { state: next, dealt: 0, healthBefore: target.currentHealth };
  if (isCommander(target)) {
    const owner = next.players[target.owner];
    const nexusHealth = Math.max(0, owner.nexusHealth - finalAmount);
    next = withPlayer(next, target.owner, { ...owner, nexusHealth, nexusDamagedThisTurn: true, unitDiscountPending: owner.unitDiscountPending || kaelaTriggers(owner) });
    if (sourceOwner) {
      const source = next.players[sourceOwner];
      next = withPlayer(next, sourceOwner, { ...source, stats: { ...source.stats,
        damageDealt: source.stats.damageDealt + Math.min(finalAmount, owner.nexusHealth) } });
    }
    next = enqueue(syncCommanderHealth(next), { type: 'damage', targetId: pieceId, from: origin,
      to: target.position, amount: finalAmount, effectId, cardId: sourceCard?.id,
      targetCardId: target.cardId, faction: sourceCard?.faction, durationMs: 300, retaliation,
      pieceHealth: { before: owner.nexusHealth, after: nexusHealth } });
    if (nexusHealth <= 0) next = declareVictory(next, opponentOf(target.owner), `${effectId}-victory`);
    return { state: next, dealt: Math.min(finalAmount, owner.nexusHealth), healthBefore: owner.nexusHealth };
  }
  next = {
    ...next,
    board: next.board.map((piece) =>
      piece.instanceId === pieceId ? { ...piece, currentHealth: piece.currentHealth - finalAmount, damagedOnTurn: state.turn } : piece,
    ),
  };
  if (sourceOwner) {
    const source = next.players[sourceOwner];
    next = withPlayer(next, sourceOwner, {
      ...source,
      // Solo cuenta la Vida que de verdad se quita: el daño que sobra al
      // rematar no suma. Una partida de Colosos marcaba 1192 de daño.
      stats: { ...source.stats, damageDealt: source.stats.damageDealt + Math.min(finalAmount, Math.max(0, target.currentHealth)) },
    });
  }
  next = enqueue(next, {
    type: 'damage', targetId: pieceId, from: origin, to: target.position, amount: finalAmount, effectId,
    cardId: sourceCard?.id, faction: sourceCard?.faction, targetCardId: target.cardId, durationMs: 300,
    retaliation, pieceHealth: { before: target.currentHealth, after: Math.max(0, target.currentHealth - finalAmount) },
  });
  if (target.currentHealth - finalAmount <= 0) {
    // Una desertora que cae vuelve al descarte de quien la llevaba en su mazo.
    const graveOwner = target.desertedFrom ?? target.owner;
    const owner = next.players[graveOwner];
    const dyingDefinition = pieceDefinition(target);
    const structureResistanceDrain = dyingDefinition?.type === 'structure'
      ? next.board.filter(
          (candidate) =>
            candidate.instanceId !== pieceId &&
            candidate.owner !== target.owner &&
            pieceDefinition(candidate)?.effects.some(
              (effect) => effect.kind === 'passive' && effect.id === 'devour-structure-resistance',
            ),
        )
      : [];
    // Plaga — Contagio: una pieza Infectada que muere NO va al cementerio de
    // su dueño, se convierte en un Zombi Contagiado bajo quien la infectó, en
    // su misma casilla. Va aquí, no en un solo punto de infección, porque
    // cualquier vía de muerte cuenta (combate, hechizo, drenaje del propio
    // Contagio al final del turno).
    const infection = target.statuses.find((status) => status.kind === 'infected');
    if (infection?.kind === 'infected') {
      const zombieCard = CARD_BY_ID['zombi-contagiado'];
      next = withPlayer(
        { ...next, board: next.board.filter((piece) => piece.instanceId !== pieceId) },
        graveOwner,
        target.created ? owner : { ...owner, discard: [...owner.discard, { instanceId: target.instanceId, cardId: target.cardId }] },
      );
      if (zombieCard && hasCreatureSpace(next, infection.infectorId)) {
        const zombiePiece: BoardPiece = {
          // La carta original puede reciclarse y volver a contagiarse mientras
          // su zombi anterior sigue existiendo: cada conversión necesita id propio.
          instanceId: `${target.instanceId}-plaga-zombie-${next.nextId}`,
          cardId: 'zombi-contagiado',
          owner: infection.infectorId,
          position: target.position,
          currentHealth: zombieCard.health ?? 2,
          attackModifier: 0,
          movedThisTurn: false,
          attackedThisTurn: false,
          enteredOnTurn: next.turn,
          statuses: [],
          created: true,
        };
        next = { ...next, board: [...next.board, zombiePiece] };
        next = enqueue(next, {
          type: 'summon', actorId: infection.infectorId, targetId: zombiePiece.instanceId,
          to: target.position, effectId: zombieCard.vfx.summonEffect, faction: 'plaga', durationMs: 440,
        });
      }
      // Horda sin Fin: crece cada vez que una Infectada enemiga suya muere así.
      for (const grower of next.board.filter(
        (piece) => piece.owner === infection.infectorId
          && pieceDefinition(piece)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'grow-on-infected-enemy-death'),
      )) {
        next = updatePiece(next, grower.instanceId, (piece) => growForever(piece, 1));
      }
      next = withPlayer(next, infection.infectorId, {
        ...next.players[infection.infectorId], infectedEnemyDiedThisTurn: true,
      });
    } else {
      next = withPlayer(
        { ...next, board: next.board.filter((piece) => piece.instanceId !== pieceId) },
        graveOwner,
        target.created ? owner : {
          ...owner,
          discard: [
            ...owner.discard,
            { instanceId: target.instanceId, cardId: target.cardId, ...(target.renacerSpent ? { renacerSpent: true } : {}) },
          ],
        },
      );
    }
    // La Estrella que Cae: sin ella no hay cuenta atrás, y se nota en el momento.
    if (next.extinction?.sourceId === pieceId) next = { ...next, extinction: undefined };
    const destructionIndex = next.animations.length;
    next = enqueue(next, {
      type: 'destroy', targetId: pieceId, to: target.position, effectId: dyingDefinition?.vfx.deathEffect ?? 'card-destroy',
      cardId: target.cardId, targetCardId: target.cardId, faction: dyingDefinition?.faction, durationMs: 420,
    });
    // Esqueleto Guerrero (Sombra): «cuando muere, si te quedan 2 de Esencia de
    // Sombra sin usar, las gasta y resucita en su casilla con toda su Vida».
    // Una Infectada no resucita: ya se ha convertido en zombi del rival.
    const resurrection = dyingDefinition?.effects.find((effect) => effect.kind === 'passive' && effect.id === 'undead-resurrection');
    if (resurrection?.kind === 'passive' && infection?.kind !== 'infected' && dyingDefinition && !pieceAt(next, target.position)) {
      const payer = next.players[target.owner];
      const payment = payMana(payer.resources, { generic: 0, colored: { [dyingDefinition.faction]: resurrection.value ?? 2 } });
      if (payment.plan.payable && hasCreatureSpace(next, target.owner)) {
        next = withPlayer(next, target.owner, {
          ...payer,
          resources: payment.resources,
          discard: payer.discard.filter((entry) => entry.instanceId !== target.instanceId),
        });
        const risen: BoardPiece = {
          instanceId: target.instanceId, cardId: target.cardId, owner: target.owner, position: target.position,
          currentHealth: dyingDefinition.health ?? 1, attackModifier: 0,
          movedThisTurn: true, attackedThisTurn: true, enteredOnTurn: next.turn, statuses: [],
        };
        next = { ...next, board: [...next.board, risen] };
        next = enqueue(next, {
          type: 'mana-flow', actorId: target.owner, targetId: target.instanceId,
          amount: payment.plan.resourceIds.length, effectId: `${dyingDefinition.faction}-mana-flow`, durationMs: 280,
        });
        next = enqueue(next, {
          type: 'summon', actorId: target.owner, targetId: target.instanceId, to: target.position,
          effectId: dyingDefinition.vfx.summonEffect, faction: dyingDefinition.faction, durationMs: 440,
        });
      }
    }
    // Devorador Entrópico: drena la Resistencia de una estructura enemiga destruida como Vida propia.
    for (const devourer of structureResistanceDrain) {
      const maxHealth = maximumPieceHealth(devourer);
      next = updatePiece(next, devourer.instanceId, (piece) => ({
        ...piece, currentHealth: Math.min(maxHealth, piece.currentHealth + (dyingDefinition?.resistance ?? 0)),
      }));
    }
    // Salón de los Caídos de Fimbul: mira si ha muerto una unidad PROPIA este
    // turno, sin importar cómo. Va aquí porque este es el único sitio por el
    // que pasa toda muerte del juego, venga de combate, de un hechizo o de
    // un barrido — cualquier otro punto de enganche dejaría fuera algún caso.
    if (dyingDefinition?.type === 'unit') {
      const palisades = next.board.filter((piece) => distance(piece.position, target.position) === 1
        && pieceDefinition(piece)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'horde-palisade-growth'));
      for (const palisade of palisades) {
        next = updatePiece(next, palisade.instanceId, (piece) => ({ ...piece,
          currentHealth: piece.currentHealth + 1, permanentHealthBonus: (piece.permanentHealthBonus ?? 0) + 1 }));
      }
      const enemyOwner = opponentOf(target.owner);
      const firstEnemyDeath = next.players[enemyOwner].firstEnemyUnitDeathTurn !== next.turn;
      if (firstEnemyDeath) {
        next = withPlayer(next, enemyOwner, { ...next.players[enemyOwner], firstEnemyUnitDeathTurn: next.turn });
        const matriarchs = next.board.filter((piece) => piece.owner === enemyOwner && pieceDefinition(piece)?.effects.some(
          (effect) => effect.kind === 'passive' && effect.id === 'horde-first-enemy-death-draw',
        ));
        for (const matriarch of matriarchs) {
          if (next.phase === 'finished') break;
          next = resolveDrawAndDiscard(next, matriarch.owner, 1, 0);
        }
      }
      const hordePlayers = (['player', 'ai'] as const).filter(
        (id) => isHordeCommander(next.players[id].commanderId),
      );
      next = registerHordeUnitDeath(next, target, hordePlayers);
      if (next.spoils?.length) for (const scavenger of next.board.filter((piece) => pieceDefinition(piece)?.effects.some(
        (effect) => effect.kind === 'passive' && effect.id === 'horde-devour-adjacent',
      ))) next = consumeAdjacentSpoils(next, scavenger.instanceId);
      // Ghorza, Memoria de la Pila: la primera baja propia de cada turno cura a su Nexo.
      if (next.players[target.owner].commanderId === 'ghorza-memoria-de-la-pila' && !next.players[target.owner].unitDiedThisTurn) {
        next = healNexus(next, target.owner, 2);
      }
      next = withPlayer(next, target.owner, { ...next.players[target.owner], unitDiedThisTurn: true });
      // Pozo de Despojos: una vez por turno, cualquier muerte deja también Despojos junto al pozo.
      for (const pit of next.board.filter((piece) => piece.firstEntryUsedTurn !== next.turn
        && pieceDefinition(piece)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'horde-pit-spoils'))) {
        const spot = [{ x: pit.position.x + 1, y: pit.position.y }, { x: pit.position.x - 1, y: pit.position.y },
          { x: pit.position.x, y: pit.position.y + 1 }, { x: pit.position.x, y: pit.position.y - 1 }]
          .find((cell) => isInsideBoard(cell) && !pieceAt(next, cell) && !isBlocked(next, cell)
            && !(next.spoils ?? []).some((position) => position.x === cell.x && position.y === cell.y));
        if (!spot) continue;
        next = updatePiece(next, pit.instanceId, (piece) => ({ ...piece, firstEntryUsedTurn: next.turn }));
        next = { ...next, spoils: [...(next.spoils ?? []), spot] };
      }
      // Tumba de los Campeones: la primera unidad propia que muere cada turno cura al Nexo lo que diga la carta.
      for (const tomb of next.board.filter((piece) => piece.owner === target.owner && piece.firstEntryUsedTurn !== next.turn)) {
        const heal = pieceDefinition(tomb)?.effects.find((effect) => effect.kind === 'passive' && effect.id === 'first-ally-death-heal-nexus');
        if (heal?.kind !== 'passive') continue;
        next = updatePiece(next, tomb.instanceId, (piece) => ({ ...piece, firstEntryUsedTurn: next.turn }));
        next = healNexus(next, target.owner, heal.value ?? 1);
      }
      const extraTrophy = dyingDefinition.effects.find((effect) => effect.kind === 'passive' && effect.id === 'horde-extra-trophy-on-death');
      if (extraTrophy?.kind === 'passive') next = withPlayer(next, target.owner, {
        ...next.players[target.owner], trophies: (next.players[target.owner].trophies ?? 0) + (extraTrophy.value ?? 1),
      });
      // Proscritos del Grillete — Precio por su cabeza: con 6 Infamia o más (sin
      // Ciudad de los Desterrados), el rival roba 1 carta por la primera tuya que
      // muere cada turno. Cobrar todas le llenaba la mano justo cuando iba ganando.
      const ownerInfamia = next.players[target.owner].infamia ?? 0;
      const hasSanctuary = next.board.some((piece) => piece.owner === target.owner && speaksAs(piece, 'la-ciudad-de-los-desterrados'));
      if (ownerInfamia >= BOUNTY_INFAMIA_THRESHOLD && !hasSanctuary && next.players[target.owner].bountyTurn !== next.turn) {
        next = withPlayer(next, target.owner, { ...next.players[target.owner], bountyTurn: next.turn });
        next = resolveDrawAndDiscard(next, opponentOf(target.owner), 1, 0);
      }
      // Infamia al destruir una unidad enemiga que ya estaba dañada antes del golpe.
      if (sourceOwner && sourceOwner !== target.owner && target.currentHealth < maximumPieceHealth(target)) {
        const hasGrillete = COMMANDER_BY_ID[next.players[sourceOwner].commanderId]?.faction === 'grillete'
          || next.board.some((piece) => isProscritoPiece(piece, sourceOwner, CARD_BY_ID));
        if (hasGrillete) next = addInfamia(next, sourceOwner, 1);
        const bounties = next.board.filter((piece) => piece.owner === sourceOwner && speaksAs(piece, 'tablon-de-recompensas')).length;
        if (bounties > 0) {
          next = giveTemporaryEssence(next, sourceOwner, bounties);
        }
      }
    }
    // Maera, la del Farol: la primera presa de cada turno propio deja Niebla donde cayó.
    if (dyingDefinition?.type === 'unit' && sourceOwner && sourceOwner !== target.owner && sourceOwner === next.activePlayer
      && next.players[sourceOwner].commanderId === 'maera-la-del-farol' && next.players[sourceOwner].maeraPreyTurn !== next.turn) {
      next = withPlayer(next, sourceOwner, { ...next.players[sourceOwner], maeraPreyTurn: next.turn });
      next = healNexus({ ...next, mist: createMist(next.mist ?? [], target.position, sourceOwner) }, sourceOwner, 2);
    }
    if (dyingDefinition) next = leaderAfterDeath(next, target, dyingDefinition, LEADER_TOOLS);
    // Borrán, Yunque Vivo: la primera unidad que destruye cada turno, sea a golpes, respondiendo o con un hechizo.
    if (dyingDefinition?.type === 'unit' && sourceOwner && sourceOwner !== target.owner
      && next.players[sourceOwner].commanderId === 'borran-yunque-vivo' && !next.players[sourceOwner].commanderKillHealUsedThisTurn) {
      next = withPlayer(next, sourceOwner, { ...next.players[sourceOwner], commanderKillHealUsedThisTurn: true });
      next = healNexus(next, sourceOwner, 1);
    }
    if (dyingDefinition?.type === 'unit' && sourceOwner && sourceCard
      && sourceOwner !== target.owner && sourceOwner === next.activePlayer) {
      if (lootLater) lootPending = true;
      else next = lootFor(next, sourceOwner);
    }
    // Samsara: cuenta de muertes propias del turno (Asceta, Avatar, Karma) +
    // pasiva de Indrayani (la primera muerte propia de cada turno roba 1) +
    // Renacer (la copia vuelve a la mano con +N/+N, solo una vez cada una).
    if (dyingDefinition?.type === 'unit') {
      const owner = target.owner;
      next = withPlayer(next, owner, {
        ...next.players[owner],
        unitsDiedThisTurn: (next.players[owner].unitsDiedThisTurn ?? 0) + 1,
        unitsDiedThisTurnLog: [...(next.players[owner].unitsDiedThisTurnLog ?? []), target.instanceId],
      });
      if (!next.players[owner].firstUnitDeathDrawUsedThisTurn && next.players[owner].commanderId === 'indrayani-la-rueda') {
        next = withPlayer(next, owner, { ...next.players[owner], firstUnitDeathDrawUsedThisTurn: true });
        next = resolveDrawAndDiscard(next, owner, 1, 0);
      }
      const revive = dyingDefinition.effects.find((effect) => effect.kind === 'passive' && effect.id === 'revive-on-death');
      if (revive?.kind === 'passive' && !target.renacerSpent) {
        // Niño de la Flauta: +1/+1 adicional a toda revivificación de Renacer.
        const auraBonus = next.board.some(
          (ally) => ally.owner === owner && pieceDefinition(ally)?.effects.some(
            (effect) => effect.kind === 'passive' && effect.id === 'renacer-extra-buff',
          ),
        ) ? 1 : 0;
        // Pira del Ghat: la copia vuelve con el coste genérico 1 más barato.
        const costDiscount = next.board.some(
          (ally) => ally.owner === owner && pieceDefinition(ally)?.effects.some(
            (effect) => effect.kind === 'passive' && effect.id === 'renacer-cost-discount',
          ),
        ) ? 1 : 0;
        const bonus = (revive.value ?? 1) + auraBonus;
        next = leaveDiscard(next, target.instanceId);
        next = withPlayer(next, owner, {
          ...next.players[owner],
          hand: [...next.players[owner].hand, {
            instanceId: `${target.instanceId}-renacer-${next.nextId}`,
            cardId: target.cardId,
            bonusAttack: bonus,
            bonusHealth: bonus,
            renacerSpent: true,
            ...(costDiscount > 0 ? { costDiscount } : {}),
          }],
        });
        next = { ...next, animations: next.animations.map((event, index) =>
          index === destructionIndex ? { ...event, renacerBonus: bonus } : event) };
      }
    }
    // Nigromante Oscuro: roba una carta por cada unidad aliada propia que muere.
    if (dyingDefinition?.type === 'unit') {
      const necromancers = next.board.filter(
        (candidate) =>
          candidate.owner === target.owner &&
          pieceDefinition(candidate)?.effects.some(
            (effect) => effect.kind === 'passive' && effect.id === 'draw-on-ally-death',
          ),
      );
      for (let index = 0; index < necromancers.length; index += 1) {
        next = resolveDrawAndDiscard(next, target.owner, 1, 0);
      }
    }
    const deathRuno = dyingDefinition?.effects.find((effect) => effect.kind === 'passive' && effect.id === 'death-gain-runo');
    if (deathRuno?.kind === 'passive') next = gainRuno(next, target.owner, deathRuno.value ?? 1);
    const deathDraw = dyingDefinition?.effects.find((effect) => effect.kind === 'passive' && effect.id === 'death-draw');
    if (deathDraw?.kind === 'passive') next = resolveDrawAndDiscard(next, target.owner, deathDraw.value ?? 1, 0);
    for (const survivor of next.board.filter((piece) => piece.owner === target.owner && distance(piece.position, target.position) === 1 && pieceDefinition(piece)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'grow-on-adjacent-ally-death'))) {
      if (dyingDefinition?.type === 'unit') next = updatePiece(next, survivor.instanceId, (piece) => ({ ...piece,
        currentHealth: piece.currentHealth + 1, attackModifier: piece.attackModifier + 1,
        permanentAttackBonus: (piece.permanentAttackBonus ?? 0) + 1, permanentHealthBonus: (piece.permanentHealthBonus ?? 0) + 1,
      }));
    }
    // La pérdida de apoyo se resuelve antes de la explosión para que una
    // unidad sin cuadro no conserve Vida extra durante el daño en cadena.
    next = stabilizeFormation(next);
    // La pieza ya salió del tablero: una cadena de explosiones no puede
    // volver a destruirla ni disparar su Petardazo dos veces.
    const petardazo = dyingDefinition?.effects.find((effect) => effect.kind === 'passive' && effect.id === 'petardazo');
    if (petardazo?.kind === 'passive' || (target.grantedPetardazo && !target.statuses.some((status) => status.kind === 'silenced'))) {
      const splash = petardazo?.kind === 'passive' ? petardazo.value ?? 2 : 2;
      const neighbors = next.board.filter((piece) => distance(piece.position, target.position) === 1
        && pieceDefinition(piece)?.type === 'unit' && !(piece.owner === target.owner && sparesOwnFromBlast(next, target.owner)));
      for (const neighbor of neighbors) {
        next = damagePiece(next, neighbor.instanceId, splash, target.owner, 'goblin-petardazo', target.position, dyingDefinition);
      }
    }
    const nexusBlast = dyingDefinition?.effects.find((effect) => effect.kind === 'passive' && effect.id === 'death-damage-enemy-nexus');
    if (nexusBlast?.kind === 'passive' && dyingDefinition) next = damageEnemyNexus(next, target.owner, nexusBlast.value ?? 3, dyingDefinition, target.instanceId);
  }
  if (target.currentHealth - finalAmount > 0) next = growAfterSurvivingHit(next, pieceId);
  if (target.currentHealth - finalAmount > 0 && !loseHealthDirectly) next = leaderAfterHit(next, pieceId, LEADER_TOOLS);
  return { lootPending, state: target.currentHealth - finalAmount <= 0 ? stabilizeFormation(next) : next, dealt: finalAmount, healthBefore: target.currentHealth };
};

/** Heredero del Asta Rota: la primera vez cada turno que recibe daño y sobrevive, +1/+1 permanente. */
const growAfterSurvivingHit = (state: MatchState, pieceId: string): MatchState => {
  const piece = state.board.find((entry) => entry.instanceId === pieceId);
  if (!piece || piece.growUsedTurn === state.turn
    || !pieceDefinition(piece)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'grow-when-damaged')) return state;
  return updatePiece(state, pieceId, (unit) => ({ ...unit, growUsedTurn: state.turn,
    attackModifier: unit.attackModifier + 1, permanentAttackBonus: (unit.permanentAttackBonus ?? 0) + 1,
    currentHealth: unit.currentHealth + 1, permanentHealthBonus: (unit.permanentHealthBonus ?? 0) + 1 }));
};

/**
 * «Destruye»: no es un golpe, así que ni el Escudo lo para ni un Juramento lo
 * desvía. Antes se hacía con un daño enorme, y destruir a una unidad jurada (o
 * sacrificar a una propia) se llevaba por delante a su protector.
 */
export const destroyPiece = (state: MatchState, pieceId: string, sourceOwner?: PlayerId, effectId = 'impact', origin?: Position, sourceCard?: CardDefinition): MatchState => {
  const target = state.board.find((piece) => piece.instanceId === pieceId);
  return target && !isCommander(target) ? damagePieceDetailed(state, pieceId, target.currentHealth, sourceOwner, effectId, origin, sourceCard, undefined, true).state : state;
};

export const damagePiece = (
  state: MatchState,
  pieceId: string,
  amount: number,
  sourceOwner?: PlayerId,
  effectId = 'impact',
  /** Casilla de origen del golpe, si la hay: solo la usa la presentación. */
  origin?: Position,
  sourceCard?: CardDefinition,
): MatchState => damagePieceDetailed(state, pieceId, amount, sourceOwner, effectId, origin, sourceCard).state;

/** Lohuecosuco: la primera enemiga que termina su movimiento a su lado, cada turno, recibe 2 y queda Aturdida. */
export const springAmbush = (state: MatchState, pieceId: string): MatchState => {
  let next = state;
  for (const ambusher of state.board) {
    const intruder = next.board.find((piece) => piece.instanceId === pieceId);
    if (!intruder || pieceDefinition(intruder)?.type !== 'unit') return next;
    if (ambusher.owner === intruder.owner || distance(ambusher.position, intruder.position) !== 1 || ambusher.colososTriggeredOnTurn === next.turn
      || !hasPassive(ambusher, 'colosos-ambush')) continue;
    next = updatePiece(next, ambusher.instanceId, (piece) => ({ ...piece, colososTriggeredOnTurn: next.turn }));
    next = damagePiece(next, pieceId, 2, ambusher.owner, 'colosos-ambush', ambusher.position);
    next = stunPiece(next, pieceId);
  }
  return next;
};

/** Los bonos de Vida no pueden quedar grabados al perder apoyos. La caída por
 * pérdida de Vida máxima usa la ruta de muerte habitual para encadenar otras
 * Formaciones y los disparadores de las piezas destruidas. */
export const stabilizeFormation = (state: MatchState): MatchState => {
  const hasHerd = (piece: BoardPiece): boolean => HERD_CARDS.has(piece.cardId) && textActive(piece);
  const hasMyceliumHealth = (piece: BoardPiece): boolean => NETWORK_HEALTH_CARDS.has(piece.cardId) && textActive(piece);
  const hasHordeScaling = (piece: BoardPiece): boolean => HORDE_SCALING_CARDS.has(piece.cardId) && textActive(piece);
  if (!state.board.some((piece) => piece.currentHealth <= 0
    || (piece.formationHealthApplied ?? 0) !== 0 || (piece.herdHealthApplied ?? 0) !== 0
    || (piece.myceliumHealthApplied ?? 0) !== 0
    || (piece.hordeHealthApplied ?? 0) !== 0 || (piece.shelterHealthApplied ?? 0) !== 0
    || ((LEANING_CARDS.has(piece.cardId) || piece.grantedFormation) && (hasFormation(piece) || hasHerd(piece) || hasMyceliumHealth(piece)
      || hasHordeScaling(piece) || SHELTER_CARDS.has(piece.cardId) || HEALTH_AURAS.has(piece.cardId))))) return state;
  // La clasificación es intrínseca a la carta: el silencio quita habilidades,
  // pero no convierte un herbívoro en otra clase de criatura.
  const collapsing: string[] = [];
  const board = state.board.map((piece) => {
    const applied = piece.formationHealthApplied ?? 0;
    const wanted = continuousHealthBonus(state, piece);
    const herdApplied = piece.herdHealthApplied ?? 0;
    const herdWanted = hasHerd(piece) ? herdHealthBonus(piece, state.board, HERBIVORE_CARDS) : 0;
    const myceliumApplied = piece.myceliumHealthApplied ?? 0;
    const myceliumWanted = hasMyceliumHealth(piece) && myceliumNetwork(state, piece).length >= 2 ? 1 : 0;
    const hordeApplied = piece.hordeHealthApplied ?? 0;
    const hordeWanted = hasHordeScaling(piece) ? hordeThresholdCount(state, piece.owner) : 0;
    const shelterApplied = piece.shelterHealthApplied ?? 0;
    const shelterWanted = shelterHealth(state, piece);
    const health = piece.currentHealth + wanted - applied + herdWanted - herdApplied + myceliumWanted - myceliumApplied + hordeWanted - hordeApplied
      + shelterWanted - shelterApplied;
    if (applied === wanted && herdApplied === herdWanted && myceliumApplied === myceliumWanted && hordeApplied === hordeWanted
      && shelterApplied === shelterWanted && health > 0) return piece;
    if (health <= 0) collapsing.push(piece.instanceId);
    return { ...piece, currentHealth: Math.max(1, health), formationHealthApplied: wanted,
      ...(herdApplied || herdWanted ? { herdHealthApplied: herdWanted } : {}),
      ...(myceliumApplied || myceliumWanted ? { myceliumHealthApplied: myceliumWanted } : {}),
      ...(hordeApplied || hordeWanted ? { hordeHealthApplied: hordeWanted } : {}),
      ...(shelterApplied || shelterWanted ? { shelterHealthApplied: shelterWanted } : {}) };
  });
  let next: MatchState = { ...state, board };
  for (const id of collapsing) {
    const victim = next.board.find((piece) => piece.instanceId === id);
    if (!victim) continue;
    // Escudos y reducción de daño no evitan que el máximo de Vida disminuya.
    next = updatePiece(next, id, (piece) => ({ ...piece, reductionUsedOnTurn: next.turn,
      statuses: piece.statuses.filter((status) => status.kind !== 'shielded') }));
    next = damagePiece(next, id, 1, undefined, 'formation-collapse');
  }
  return next;
};

/** Kaela, Corazón de la Caldera: el primer daño que recibe su Nexo cada turno abarata su siguiente unidad. */
const kaelaTriggers = (hurt: PlayerState): boolean => hurt.commanderId === 'kaela-corazon-caldera' && !hurt.nexusDamagedThisTurn;

/** Golpe que se pierde contra un Nexo vacío: la presentación enseña «Nexo vacío: 0» en vez de callar. */
export const announceEmptyNexus = (state: MatchState, targetId: PlayerId, amount: number, actorId: string, card?: CardDefinition): MatchState => enqueue(state, {
  type: 'nexus-immune', actorId, targetId: `${targetId}-nexus`, amount, effectId: 'nexus-empty', cardId: card?.id, faction: card?.faction, durationMs: 700,
});

/**
 * Daño al Nexo de un bando, con su contabilidad completa: estadística de daño
 * del atacante, marca de «ya sangró este turno» (pasiva de Kaela) y evento de
 * impacto. No decide la victoria: devuelve `lethal` para que quien llama la
 * declare donde le corresponda en su propia secuencia.
 *
 * Lo comparten el ataque directo al Nexo y el exceso de Perforar, para que las
 * dos vías apliquen exactamente las mismas reglas.
 */
export const damageNexus = (
  state: MatchState,
  targetId: PlayerId,
  amount: number,
  sourceId: PlayerId,
  actorId: string,
  card: CardDefinition,
  piercing?: true,
): { readonly state: MatchState; readonly lethal: boolean } => {
  if (amount <= 0) return { state, lethal: false };
  // La regla no cambia: el Nexo vacío es inmune. Pero el golpe perdido se anuncia, en vez de desaparecer sin más.
  if (emptyNexus(state, targetId)) return { state: announceEmptyNexus(state, targetId, amount, actorId, card), lethal: false };
  const target = state.players[targetId];
  const source = state.players[sourceId];
  let next = withPlayer(state, targetId, {
    ...target,
    nexusHealth: Math.max(0, target.nexusHealth - amount),
    nexusDamagedThisTurn: true,
    unitDiscountPending: target.unitDiscountPending || kaelaTriggers(target),
  });
  next = withPlayer(next, sourceId, {
    ...source,
    stats: { ...source.stats, damageDealt: source.stats.damageDealt + Math.min(amount, Math.max(0, target.nexusHealth)) },
  });
  next = enqueue(next, {
    type: 'nexus-damage', actorId, targetId: `${targetId}-nexus`, amount, piercing,
    cardId: card.id, faction: card.faction,
    effectId: card.vfx.impactEffect ?? `${card.faction}-nexus-impact`, durationMs: 440,
  });
  // Gesta por dañar al Nexo rival / Infamia por dañar al Nexo rival (1 por turno).
  const actorPiece = next.board.find((piece) => piece.instanceId === actorId);
  if (actorPiece && actorPiece.owner === sourceId) {
    if (isAlbaChampion(CARD_BY_ID[actorPiece.cardId])) {
      next = grantChampionGesta(next, actorPiece.instanceId);
    }
    if (isProscritoPiece(actorPiece, sourceId, CARD_BY_ID) && next.players[sourceId].grilleteNexusDamageTurn !== next.turn) {
      next = withPlayer(next, sourceId, { ...next.players[sourceId], grilleteNexusDamageTurn: next.turn });
      next = addInfamia(next, sourceId, 1);
    }
  }
  return { state: next, lethal: target.nexusHealth - amount <= 0 };
};

export const damageEnemyNexus = (state: MatchState, owner: PlayerId, amount: number, card: CardDefinition, actorId: string): MatchState => {
  if (state.phase === 'finished') return state;
  const enemy = opponentOf(owner);
  const hit = damageNexus(state, enemy, amount, owner, actorId, card);
  if (!hit.lethal) return hit.state;
  return declareVictory(hit.state, owner, `${card.faction}-victory`);
};

/** Cuántas veces por turno puede cobrarse el peaje de Orén. */
const OREN_TOLL_CAP = 2;

/**
 * Pasiva de Orén, el Tercer Luto: cada cura de tu Nexo le cuesta 1 de Vida al
 * enemigo y arropa a la más débil de las tuyas, hasta dos veces por turno.
 *
 * Resta directamente en lugar de pasar por `applyNexusDrain` a propósito: ese
 * helper CURA al atacante por lo drenado, y curar dentro de la propia cura
 * sería una recursión infinita.
 */
const applyOrenToll = (state: MatchState, playerId: PlayerId): MatchState => {
  const player = state.players[playerId];
  if (player.commanderId !== 'oren-el-tercer-luto') return state;
  if ((player.commanderDrainCountThisTurn ?? 0) >= OREN_TOLL_CAP) return state;
  const enemyId = opponentOf(playerId);
  const enemy = state.players[enemyId];
  if (enemy.nexusHealth <= 0 || emptyNexus(state, enemyId)) return state;
  let next = withPlayer(state, playerId, {
    ...player,
    commanderDrainCountThisTurn: (player.commanderDrainCountThisTurn ?? 0) + 1,
  });
  // Es una pérdida, no un daño: no gasta «la primera vez que tu Nexo reciba daño» de Kaela.
  next = withPlayer(next, enemyId, { ...enemy, nexusHealth: enemy.nexusHealth - 1 });
  next = enqueue(next, {
    type: 'nexus-damage', actorId: playerId, targetId: `${enemyId}-nexus`,
    amount: 1, effectId: 'commander-shadow-drain', durationMs: 320,
  });
  const mourner = frailestBare(next, playerId);
  if (mourner) next = LEADER_TOOLS.shield(next, mourner.instanceId, 1);
  if (next.players[enemyId].nexusHealth <= 0) {
    next = declareVictory(next, playerId, 'shadow-victory');
  }
  return next;
};

/** Cura el Nexo propio sin superar el máximo del comandante. */
export const healNexus = (state: MatchState, playerId: PlayerId, amount: number, lifelink?: { card: CardDefinition; from: Position }): MatchState => {
  if (amount <= 0) return state;
  const player = state.players[playerId];
  const maximum = COMMANDER_BY_ID[player.commanderId]?.nexusHealth ?? 35;
  // «Campo propio» puede empezar por encima del máximo: curar nunca debe bajarlo.
  const healed = Math.max(player.nexusHealth, Math.min(maximum, player.nexusHealth + amount));
  const next = withPlayer(state, playerId, { ...player, nexusHealth: healed });
  // Con el Nexo ya al máximo no hay cura de verdad, así que Orén no cobra.
  if (healed <= player.nexusHealth) return next;
  return applyOrenToll(enqueue(next, {
    type: 'spell', actorId: playerId, targetId: `${playerId}-nexus`, amount: healed - player.nexusHealth,
    effectId: lifelink ? 'vinculo-vital' : 'nexo-curacion', cardId: lifelink?.card.id,
    faction: lifelink?.card.faction, from: lifelink?.from, durationMs: lifelink ? 450 : 180,
  }), playerId);
};

/**
 * Drena Vida del Nexo enemigo al propio (Malachar, Murciélago Sombra): resta
 * al rival, suma al propio Nexo y comprueba si eso decide la partida.
 */
export const applyNexusDrain = (state: MatchState, attackerOwner: PlayerId, amount: number, effectId: string, source?: { readonly actorId: string; readonly card: CardDefinition }): MatchState => {
  if (amount <= 0) return state;
  const enemyId = opponentOf(attackerOwner);
  const enemy = state.players[enemyId];
  if (enemy.nexusHealth <= 0) return state;
  // La pasiva de Malachar no lo anuncia: salta en cada ataque y taparía la mesa.
  if (emptyNexus(state, enemyId)) return source ? announceEmptyNexus(state, enemyId, amount, source.actorId, source.card) : state;
  const drained = Math.min(amount, enemy.nexusHealth);
  let next = withPlayer(state, enemyId, { ...enemy, nexusHealth: enemy.nexusHealth - drained, nexusDamagedThisTurn: true,
    unitDiscountPending: enemy.unitDiscountPending || kaelaTriggers(enemy) });
  next = healNexus(next, attackerOwner, drained);
  next = enqueue(next, {
    type: 'nexus-damage', actorId: attackerOwner, targetId: `${enemyId}-nexus`,
    amount: drained, effectId, durationMs: 320,
  });
  if (next.players[enemyId].nexusHealth <= 0) {
    next = declareVictory(next, attackerOwner, 'shadow-victory');
  }
  return next;
};

/** Pasiva de Malachar: cada ataque de sus unidades roba 1 Vida al Nexo enemigo. */
export const applyMalacharDrain = (state: MatchState, attackerOwner: PlayerId): MatchState => {
  if (state.players[attackerOwner].commanderId !== 'malachar-reidor-sombra') return state;
  return applyNexusDrain(state, attackerOwner, 1, 'commander-shadow-drain');
};

/** Placerias: la Cría elegida gana +0/+2 permanente. */
export const feedHatchling = (state: MatchState, pieceId: string): MatchState => updatePiece(state, pieceId, (ally) => ({ ...ally,
  currentHealth: ally.currentHealth + 2, permanentHealthBonus: (ally.permanentHealthBonus ?? 0) + 2 }));

/** Vida de más con la que entran las unidades de un bando por sus cartas en juego. */
export const entryHealthAura = (state: MatchState, owner: PlayerId): number => state.board.reduce((sum, ally) => {
  if (ally.owner !== owner) return sum;
  const aura = pieceDefinition(ally)?.effects.find((effect) => effect.kind === 'passive'
    && (effect.id === 'buff-allied-units-health' || effect.id === 'entry-allied-units-gain-health'));
  return aura?.kind === 'passive' ? sum + (aura.value ?? 1) : sum;
}, 0);

/** La Ley del Más Grande: el Superdepredador se come a la aliada elegida y crece según lo que costaba. */
export const feedPredator = (state: MatchState, predatorId: string, prey: BoardPiece): MatchState => {
  const predator = state.board.find((piece) => piece.instanceId === predatorId);
  if (!predator) return state;
  const next = destroyPiece(state, prey.instanceId, predator.owner, 'colosos-cannibal', predator.position, CARD_BY_ID['la-ley-del-mas-grande']);
  // Lo que no se puede destruir no alimenta.
  if (next.board.some((piece) => piece.instanceId === prey.instanceId)) return next;
  return updatePiece(next, predatorId, (piece) => growForever(piece, Math.min(3, totalCardCost(CARD_BY_ID[prey.cardId]!))));
};

/** Huevos con los que un Nido empieza cada tanda: su Eclosión, menos uno si el Nidal de Coll de Nargo lo acompaña. */
export const nestCycle = (state: MatchState, owner: PlayerId, card: CardDefinition): number | undefined => {
  const nest = card.effects.find((effect) => effect.kind === 'passive' && effect.id === 'colosos-nest');
  if (nest?.kind !== 'passive') return undefined;
  const nursery = state.board.some((piece) => piece.owner === owner && hasPassive(piece, 'colosos-nest-acceleration'));
  return Math.max(1, (nest.value ?? 2) - (nursery ? 1 : 0));
};

export const hatchNest = (state: MatchState, nestId: string, force = false): MatchState => {
  const nest = state.board.find((piece) => piece.instanceId === nestId);
  if (!nest) return state;
  const card = pieceDefinition(nest);
  const cycle = card && nestCycle(state, nest.owner, card);
  if (!card || cycle === undefined) return state;
  // Si el Nidal llega después, el Nido que ya estaba también se ajusta a su nueva Eclosión.
  const remaining = force ? 0 : Math.max(0, Math.min(nest.nestEggs ?? cycle, cycle) - 1);
  if (remaining > 0) return updatePiece(state, nestId, (piece) => ({ ...piece, nestEggs: remaining }));
  const adjacent = [{ x: nest.position.x + 1, y: nest.position.y }, { x: nest.position.x - 1, y: nest.position.y },
    { x: nest.position.x, y: nest.position.y + 1 }, { x: nest.position.x, y: nest.position.y - 1 }];
  const position = adjacent.find((candidate) => isInsideBoard(candidate) && !pieceAt(state, candidate) && !isBlocked(state, candidate));
  if (!position || !hasCreatureSpace(state, nest.owner)) return updatePiece(state, nestId, (piece) => ({ ...piece, nestEggs: 0 }));
  const hatchlingId = card.id === 'nido-de-raptores' ? 'cria-de-cazador' : 'cria-de-herbivoro';
  const hatchling = CARD_BY_ID[hatchlingId];
  if (!hatchling) return state;
  const turia = state.players[nest.owner].commanderId === 'turia-la-madre-de-la-manada' && hatchlingId === 'cria-de-herbivoro';
  // Una Cría también entra en juego: le alcanzan las auras de «tus unidades entran con más Vida».
  const born = (turia ? 1 : 0) + entryHealthAura(state, nest.owner);
  const child: BoardPiece = { instanceId: `colosos-cria-${state.nextId}`, cardId: hatchlingId, owner: nest.owner, position,
    currentHealth: (hatchling.health ?? 1) + born, attackModifier: turia ? 1 : 0,
    ...(born ? { permanentHealthBonus: born } : {}), ...(turia ? { permanentAttackBonus: 1 } : {}), movedThisTurn: false, attackedThisTurn: false,
    enteredOnTurn: state.turn, statuses: [], created: true };
  let next = stabilizeFormation({ ...state, nextId: state.nextId + 1,
    board: [...state.board.map((piece) => piece.instanceId === nestId ? { ...piece, nestEggs: cycle } : piece), child] });
  next = enqueue(next, { type: 'summon', actorId: nestId, targetId: child.instanceId, cardId: hatchlingId,
    faction: 'colosos', from: nest.position, to: position, effectId: 'colosos-hatch', durationMs: 420 });
  return next;
};

/** Lo que las reglas de los segundos comandantes necesitan del motor. */
export const LEADER_TOOLS: LeaderTools = {
  shield: (state, pieceId, amount) => {
    const piece = state.board.find((candidate) => candidate.instanceId === pieceId);
    return piece ? enqueue(grantShield(state, pieceId, amount), { type: 'shield', actorId: pieceId, targetId: pieceId, to: piece.position, amount, effectId: 'commander-order-shield', durationMs: 260 }) : state;
  },
  heal: healPiece,
  healNexus,
  draw: (state, owner, amount) => resolveDrawAndDiscard(state, owner, amount, 0),
  scry: (state, owner, amount) => queueScry(state, owner, state.players[owner].commanderId, amount),
  damage: (state, pieceId, amount, owner) => damagePiece(state, pieceId, amount, owner, COMMANDER_BY_ID[state.players[owner].commanderId]?.vfx.impactEffect),
  freeze: (state, pieceId) => addStatus(state, pieceId, 1),
  infect: addInfection,
  gesta: (state, pieceId) => grantChampionGesta(state, pieceId, true),
  hatch: (state, nestId) => hatchNest(state, nestId, true),
  ask: (state, owner, question) => queueDecision(state, owner, state.players[owner].commanderId, question),
  place: (state, pieceId, to) => {
    const piece = state.board.find((candidate) => candidate.instanceId === pieceId);
    return piece ? enqueue(updatePiece(state, pieceId, (unit) => ({ ...unit, position: to })), { type: 'move', actorId: pieceId, from: piece.position, to, effectId: 'card-slide', durationMs: 360 }) : state;
  },
};
