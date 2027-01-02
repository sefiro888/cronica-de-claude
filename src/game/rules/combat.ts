/** El combate: cuánto pega cada una, quién golpea antes, el contragolpe y el premio. */
import { isAlbaChampion, isLegend, isProscritoPiece, totalCardCost } from '../albaGrillete';
import { currentAttack, isChallenge, standingAttack } from '../attack';
import { BATTLE_CARD_BY_ID as CARD_BY_ID } from '../battleCards';
import { nexusRow } from '../board';
import { grantPredation, packAttackBonus } from '../colosos';
import { bannerAttackBonus, emptyNexus, isCommander, leaderDuelBonus } from '../commanderTrial';
import { isInFront } from '../facing';
import { consumeSpoilsOnArrival } from '../horda';
import { attackSinksDefender, sinkUnit } from '../kalevala';
import { pushOne, tidePhase } from '../marea';
import { myceliumNetwork } from '../mycelium';
import { mistRangedReduction } from '../newFactionMechanics';
import { hasRule, isHighGround } from '../optionalRules';
import { pieceDefinition } from '../pieceRules';
import { growForever, speaksAs } from '../pieceText';
import { deriveSeed, nextRandom } from '../random';
import { dischargeLine, hasDischarge } from '../tercios';
import { COVER_REDUCTION, givesCover } from '../terrain';
import type { ActionResult, BoardPiece, CardDefinition, MatchState, PlayerId, Position } from '../types';
import { announcePushes, distance, enqueue, fail, hasPassive, opponentOf, pieceAt, ringDistance, updatePiece, validateTurn, withPlayer } from './base';
import { declareVictory, resolveDrawAndDiscard } from './draw';
import { addInfection, addStatus, alliesBeside, grantShield, hasLifelink, hasPierce, inMist, isHatchling, maximumPieceHealth, stunPiece } from './status';
import { canAttackEnemyNexus, canAttackPiece, effectiveAttackRange, recordAttack } from './reach';
import { applyMistArrival, evasionCell, queueCentaurRetreat } from './decisions';
import {
  applyMalacharDrain, applyNexusDrain, damageNexus, damagePiece, damagePieceDetailed, destroyPiece, grantChampionGesta, healNexus, healPiece, LEADER_TOOLS,
  lootFor, stabilizeFormation, success,
} from './damage';
import { applyHybrisGain } from './oaths';
import { applyMistRaid } from './moves';

const arenaOfChallenges = (state: MatchState, attacker: BoardPiece, defender: BoardPiece): number =>
  pieceDefinition(defender)?.type === 'unit' && state.board.some((arena) => arena.owner === attacker.owner
    && ringDistance(arena.position, attacker.position) === 1 && ringDistance(arena.position, defender.position) === 1
    && pieceDefinition(arena)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'horde-arena')) ? 1 : 0;

/** «Cuando destruye una unidad…»: lo que cobra quien la derriba en combate, ataque o se defienda. */
const rewardKill = (state: MatchState, killer: BoardPiece, card: CardDefinition, rehearsal = false): MatchState => {
  let next = state;
  for (const effect of card.effects) {
    if (next.phase === 'finished') return next;
    if (effect.kind !== 'passive') continue;
    const standing = next.board.find((piece) => piece.instanceId === killer.instanceId);
    // Cazador de Recompensas: solo la primera de cada turno.
    if (effect.id === 'corsair-kill-draw' && standing && standing.killDrawUsedTurn !== next.turn) {
      next = updatePiece(next, killer.instanceId, (piece) => ({ ...piece, killDrawUsedTurn: next.turn }));
      next = resolveDrawAndDiscard(next, killer.owner, 1, 0);
    } else if (effect.id === 'kill-random-ally-damage') {
      if (rehearsal) continue;
      const allies = next.board.filter((piece) => piece.owner === killer.owner && pieceDefinition(piece)?.type === 'unit').sort((a, b) => a.instanceId.localeCompare(b.instanceId));
      if (!allies.length) continue;
      const random = nextRandom(next.combatRandomState ?? deriveSeed(next.seed, 733));
      const victim = allies[Math.floor(random.value * allies.length)]!;
      next = damagePiece({ ...next, combatRandomState: random.state }, victim.instanceId, 2, killer.owner, card.vfx.impactEffect, killer.position, card);
    } else if (effect.id === 'on-kill-self-attack-buff') next = updatePiece(next, killer.instanceId, (piece) => growForever(piece, effect.value ?? 1, 0));
    else if (effect.id === 'on-kill-heal-nexus') next = healNexus(next, killer.owner, effect.value ?? 1);
  }
  return next;
};

const rangedBonus = (card: CardDefinition): number => {
  const bonus = card.effects.find((effect) => effect.kind === 'passive' && effect.id === 'ranged-attack-bonus');
  return bonus?.kind === 'passive' ? bonus.value ?? 1 : 0;
};

/**
 * Bono de daño adicional al atacar, según los pasivos propios del atacante
 * (daño a distancia, contra estructuras, contra objetivos solitarios...) y
 * las penalizaciones de pasivos enemigos adyacentes (Grifo de Orden).
 * `defender` se omite al atacar el Nexo: los bonos que dependen del objetivo
 * (estructura, aislamiento) no aplican ahí.
 */
const attackBonus = (state: MatchState, attacker: BoardPiece, card: CardDefinition, defender?: BoardPiece): number => {
  let bonus = 0;
  const flatDamage = card.effects.find((effect) => effect.kind === 'damage' && effect.trigger === 'attack');
  if (flatDamage?.kind === 'damage' && defender && pieceDefinition(defender)?.type === 'unit') bonus += flatDamage.amount;
  if (defender) {
    if (card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'colosos-weak-prey')
      && pieceDefinition(defender)?.type === 'unit' && defender.currentHealth < currentAttack(state, attacker)) bonus += 1;
    if (card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'colosos-wounded-prey')
      && pieceDefinition(defender)?.type === 'unit' && defender.damagedOnTurn === state.turn) bonus += 2;
    if (card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'colosos-double-vs-nest')
      && (pieceDefinition(defender)?.type === 'structure'
        || pieceDefinition(defender)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'colosos-hatchling'))) bonus += currentAttack(state, attacker);
    const woundedBonus = card.effects.find((effect) => effect.kind === 'passive' && effect.id === 'horde-wounded-bonus');
    if (woundedBonus?.kind === 'passive' && pieceDefinition(defender)?.type === 'unit'
      && defender.currentHealth < maximumPieceHealth(defender)) bonus += woundedBonus.value ?? 2;
    if (pieceDefinition(defender)?.type === 'unit'
      && card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'colosos-pack')) {
      const hunters = new Set(state.board.filter((entry) => CARD_BY_ID[entry.cardId]?.effects.some(
        (effect) => effect.kind === 'passive' && effect.id === 'colosos-hunter',
      )).map((entry) => entry.cardId));
      bonus += packAttackBonus(attacker, defender, state.board, hunters);
    }
    if (pieceDefinition(defender)?.type === 'structure') {
      const structureBonus = card.effects.find((effect) => effect.kind === 'passive' && effect.id === 'structure-bonus-damage');
      if (structureBonus?.kind === 'passive') bonus += structureBonus.value ?? 0;
      if (speaksAs(attacker, 'torvi-la-que-abrio-la-montana')) bonus += 2;
    }
    const isolatedBonus = card.effects.find((effect) => effect.kind === 'passive' && effect.id === 'bonus-damage-isolated-target');
    if (isolatedBonus?.kind === 'passive') {
      const hasNeighbor = state.board.some(
        (piece) =>
          piece.instanceId !== defender.instanceId &&
          piece.instanceId !== attacker.instanceId &&
          distance(piece.position, defender.position) === 1,
      );
      if (!hasNeighbor) bonus += isolatedBonus.value ?? 1;
    }
    if (distance(attacker.position, defender.position) > 1) {
      bonus += rangedBonus(card);
      // Obelisco, Piedra Rúnica, Torre del Tambor…: la estructura se lo presta a todas tus unidades.
      if (card.type === 'unit') for (const piece of state.board) {
        const tower = piece.owner === attacker.owner ? pieceDefinition(piece) : undefined;
        if (tower?.type === 'structure') bonus += rangedBonus(tower);
      }
    }
  }
  return bonus;
};

/** Efectos secundarios que se disparan al atacar (drenar, congelar, ralentizar, descartar…). */
const applyOnAttackExtras = (
  state: MatchState,
  playerId: PlayerId,
  attackerId: string,
  card: CardDefinition,
  dealt: number,
  defenderId?: string,
  defenderPosition?: Position,
): MatchState => {
  let next = state;
  const sourcePiece = state.board.find((piece) => piece.instanceId === attackerId);
  for (const effect of card.effects) {
    if (effect.kind !== 'passive' || !sourcePiece) continue;
    if (effect.id === 'spark-ally-backfire') {
      const ally = next.board.filter((piece) => piece.owner === playerId && piece.instanceId !== attackerId && pieceDefinition(piece)?.type === 'unit' && distance(piece.position, sourcePiece.position) === 1)
        .sort((a, b) => b.currentHealth - a.currentHealth || a.instanceId.localeCompare(b.instanceId))[0];
      if (ally) next = damagePiece(next, ally.instanceId, effect.value ?? 1, playerId, 'goblins-backfire', sourcePiece.position, card);
    } else if (effect.id === 'spark-target-splash' || effect.id === 'spark-self-splash') {
      const center = effect.id === 'spark-self-splash' ? sourcePiece.position : defenderPosition;
      if (center) {
        const victims = next.board.filter((piece) => pieceDefinition(piece)?.type === 'unit' && distance(piece.position, center) === 1);
        for (const victim of victims) next = damagePiece(next, victim.instanceId, effect.value ?? 1, playerId, 'goblins-bomb', center, card);
      }
    }
  }
  const defender = defenderId ? next.board.find((piece) => piece.instanceId === defenderId) : undefined;
  const defenderIsUnit = defender ? pieceDefinition(defender)?.type === 'unit' : false;

  // Desafío de Fimbul: solo se activa si el defensor iguala o supera el
  // Ataque del atacante. Se comprueba con la pieza tal como estaba ANTES del
  // golpe (el propio `attacker` capturado más arriba en `attackPiece`, pero
  // aquí solo llega su id, así que se relee del tablero: el atacante no
  // cambia de Ataque por el hecho de golpear).
  const attackerPiece = next.board.find((piece) => piece.instanceId === attackerId);
  const challenged = Boolean(
    attackerPiece && defender && defenderIsUnit
    && isChallenge(next, attackerPiece, defender),
  );
  if (challenged) {
    // El Skald mira si ALGUNA unidad propia ganó un Desafío este turno, no
    // solo la que lo lleva escrito en su propia carta: la marca se pone
    // siempre que se cumple la condición, tenga o no la carta un efecto de
    // Desafío propio.
    const alreadyChallengedThisTurn = next.players[playerId].challengedThisTurn === true;
    next = withPlayer(next, playerId, { ...next.players[playerId], challengedThisTurn: true });
    // Hildr: solo la PRIMERA vez cada turno, no cada Desafío que se gane.
    if (!alreadyChallengedThisTurn && next.players[playerId].commanderId === 'hildr-la-que-elige') {
      next = resolveDrawAndDiscard(LEADER_TOOLS.shield(next, attackerId, 1), playerId, 1, 0);
    }
    const shieldOnAttack = card.effects.find((effect) => effect.kind === 'passive' && effect.id === 'challenge-shield-on-attack');
    if (shieldOnAttack?.kind === 'passive') {
      next = grantShield(next, attackerId, shieldOnAttack.value ?? 1);
    }
    const healOnAttack = card.effects.find((effect) => effect.kind === 'passive' && effect.id === 'challenge-heal-on-attack');
    if (healOnAttack?.kind === 'passive') {
      next = healNexus(next, playerId, healOnAttack.value ?? 1);
    }
    // Lobo de Fenrir: si la defensora sobrevive al intercambio, la remata de
    // todos modos. Se relee su Vida actual porque ya ha pasado el golpe (y el
    // posible contragolpe cuerpo a cuerpo) para cuando esto se evalúa.
    const destroySurvivor = card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'challenge-destroy-survivor');
    if (destroySurvivor) {
      const survivor = defenderId ? next.board.find((piece) => piece.instanceId === defenderId) : undefined;
      if (survivor) {
        next = destroyPiece(next, survivor.instanceId, playerId, card.vfx.impactEffect, undefined, card);
      }
    }
  }

  if (dealt > 0 && defenderIsUnit && card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'freeze-on-damage')) {
    next = addStatus(next, defenderId!, 1);
  }
  const rawFreeze = card.effects.find((effect) => effect.kind === 'freeze' && effect.trigger === 'attack');
  if (defenderIsUnit && rawFreeze?.kind === 'freeze') {
    next = addStatus(next, defenderId!, rawFreeze.duration);
  }
  // Draco de Magma: al atacar, daña también las casillas adyacentes al objetivo.
  const attackAdjacent = card.effects.find((effect) => effect.kind === 'adjacent-damage' && effect.trigger === 'attack');
  const splashOrigin = defender?.position ?? defenderPosition;
  if (attackAdjacent?.kind === 'adjacent-damage' && splashOrigin) {
    const splashTargets = next.board.filter(
      (piece) =>
        piece.instanceId !== defenderId &&
        piece.instanceId !== attackerId &&
        distance(piece.position, splashOrigin) === 1 &&
        (attackAdjacent.includeAllies || piece.owner !== playerId),
    );
    for (const splashed of splashTargets) {
      next = damagePiece(next, splashed.instanceId, attackAdjacent.amount, playerId, card.vfx.impactEffect, undefined, card);
    }
  }
  // Devorador de Ecos: cada golpe le arranca al rival una carta de la mano.
  const attackDiscard = card.effects.find(
    (effect) => effect.kind === 'passive' && effect.id === 'attack-enemy-discard',
  );
  if (attackDiscard?.kind === 'passive') {
    next = resolveDrawAndDiscard(next, opponentOf(playerId), 0, attackDiscard.value ?? 1);
  }
  // Marea — el Lanzarredes aparta a quien golpea en vez de rematarlo.
  const netPush = card.effects.find((effect) => effect.kind === 'passive' && effect.id === 'push-on-attack');
  if (netPush?.kind === 'passive' && defenderId) {
    next = announcePushes(next, stabilizeFormation(pushOne(next, playerId, defenderId, netPush.value ?? 1)), card.faction);
  }
  // Marea — la Mensajera de Espuma solo trae noticias con el agua baja.
  const foamDraw = card.effects.find(
    (effect) => effect.kind === 'passive' && effect.id === 'draw-on-attack-if-low-tide',
  );
  if (foamDraw?.kind === 'passive' && tidePhase(next) === 'low') {
    next = resolveDrawAndDiscard(next, playerId, foamDraw.value ?? 1, 0);
  }
  const drainLife = card.effects.find((effect) => effect.kind === 'passive' && effect.id === 'drain-life-on-attack');
  if (drainLife?.kind === 'passive') {
    next = applyNexusDrain(next, playerId, drainLife.value ?? 1, `${card.faction}-lifedrain`, { actorId: attackerId, card });
  }
  const slow = card.effects.find((effect) => effect.kind === 'passive' && effect.id === 'slow-enemies-on-attack');
  if (slow?.kind === 'passive') {
    const enemyId = opponentOf(playerId);
    next = {
      ...next,
      board: next.board.map((piece) =>
        piece.owner === enemyId ? { ...piece, movementModifier: (piece.movementModifier ?? 0) + (slow.value ?? 1) } : piece,
      ),
    };
  }
  const knockback = card.effects.find((effect) => effect.kind === 'passive' && effect.id === 'push-adjacent-enemies-on-attack');
  if (knockback?.kind === 'passive' && splashOrigin) {
    const attackerPiece = next.board.find((piece) => piece.instanceId === attackerId);
    if (attackerPiece) {
      // «Hacia atrás» es siempre hacia su propio lado, como en el resto de empujones; en diagonal acababan donde nadie esperaba.
      const before = next;
      for (const target of before.board.filter((piece) => piece.owner !== playerId && distance(piece.position, splashOrigin) === 1)) {
        const pushed = pushOne(next, playerId, target.instanceId, 1);
        if (pushed === next) continue;
        next = applyMistArrival(consumeSpoilsOnArrival(pushed, target.instanceId, pieceDefinition(target)), target.instanceId);
      }
      if (next !== before) next = announcePushes(before, stabilizeFormation(next), card.faction);
    }
  }
  const discardEnemy = card.effects.find((effect) => effect.kind === 'passive' && effect.id === 'discard-enemy-on-damage');
  if (dealt > 0 && discardEnemy?.kind === 'passive') {
    next = resolveDrawAndDiscard(next, opponentOf(playerId), 0, discardEnemy.value ?? 1);
  }
  const nearbyAllyBuff = card.effects.find((effect) => effect.kind === 'passive' && effect.id === 'attack-buff-nearby-allies');
  if (nearbyAllyBuff?.kind === 'passive') {
    const attackerPiece = next.board.find((piece) => piece.instanceId === attackerId);
    if (attackerPiece) {
      next = {
        ...next,
        board: next.board.map((piece) =>
          piece.owner === playerId && piece.instanceId !== attackerId && pieceDefinition(piece)?.type === 'unit' && distance(piece.position, attackerPiece.position) === 1
            ? { ...piece, attackModifier: piece.attackModifier + (nearbyAllyBuff.value ?? 1) }
            : piece,
        ),
      };
    }
  }
  const firstAttackHeal = card.effects.find((effect) => effect.kind === 'passive' && effect.id === 'first-attack-heal');
  if (firstAttackHeal?.kind === 'passive') {
    const attackerPiece = next.board.find((piece) => piece.instanceId === attackerId);
    if (attackerPiece && !attackerPiece.firstAttackHealUsed) {
      const maxHealth = maximumPieceHealth(attackerPiece);
      next = updatePiece(next, attackerId, (piece) => ({
        ...piece, firstAttackHealUsed: true, currentHealth: Math.min(maxHealth, piece.currentHealth + (firstAttackHeal.value ?? 1)),
      }));
    }
  }
  return next;
};

/**
 * Ataque con el que responde quien defiende. En un intercambio simultáneo es
 * el que tenía ANTES del golpe; si el atacante pega primero (Golpe veloz), la
 * que sigue en pie responde tal como ha quedado: una fimbul malherida, con su
 * Furor.
 */
const retaliationAttack = (before: MatchState, current: MatchState, defender: BoardPiece, initiative: number): number => {
  const standing = initiative > 0 ? current.board.find((piece) => piece.instanceId === defender.instanceId) : undefined;
  return standing ? currentAttack(current, standing) : currentAttack(before, defender);
};

/**
 * Daño base que haría `attacker` golpeando (opcionalmente) a `defender`: su
 * Ataque de ahora (`standingAttack`, el que se ve en la ficha) y lo que solo
 * vale en este golpe (`buff-self-on-attack`, Carga, Descarga, estructuras,
 * aislamiento, alcance...).
 *
 * Única fuente de este cálculo: antes vivía duplicado, idéntico, dentro de
 * `attackPiece` y `attackNexus`. Ahora también lo usan `previewAttackPiece` y
 * `previewAttackNexus` para la vista previa de daño — así la cifra que ve el
 * jugador antes de confirmar un ataque es, por construcción, la misma que
 * aplicará el motor al resolverlo, nunca una aproximación que pueda
 * desincronizarse.
 */
const computeAttackAmount = (
  state: MatchState,
  attacker: BoardPiece,
  card: CardDefinition,
  defender?: BoardPiece,
): number => {
  const attackBuff = card.effects.find((effect) => effect.kind === 'buff-self-on-attack');
  // Cobertura: quien dispara desde lejos pierde fuerza contra quien está
  // parapetado. El cuerpo a cuerpo (alcance 1) la ignora: ahí ya estás encima.
  const shielded = defender
    && effectiveAttackRange(state, attacker, card) > 1
    && givesCover(state, defender.position)
    ? COVER_REDUCTION
    : 0;
  // Jarl de la Costa: da Desafío a cualquier otra unidad propia (+1 en ese
  // combate) mientras esté en el tablero. Es una aura, así que se comprueba
  // aparte de las cartas que llevan su propio Desafío escrito.
  const defenderCardForJarl = defender ? pieceDefinition(defender) : undefined;
  const jarlBonus =
    defender
    && defenderCardForJarl
    && isChallenge(state, attacker, defender)
    && state.board.some((piece) => piece.owner === attacker.owner && piece.instanceId !== attacker.instanceId && speaksAs(piece, 'jarl-de-la-costa'))
      ? 1
      : 0;
  // Danzante del Fuego Nuevo (Quinto Sol): +1 de Ataque por cada punto de
  // Cuenta del Sol por encima de 5.
  const danzanteBuff = card.effects.find((effect) => effect.kind === 'passive' && effect.id === 'danzante-sun-bonus');
  const danzanteBonus = danzanteBuff?.kind === 'passive'
    ? Math.max(0, (state.players[attacker.owner].sunCount ?? 0) - 5)
    : 0;
  // Corredor del Estanque: solo «al atacar», así que no está en su Ataque de siempre.
  const myceliumAttack = card.effects.find((effect) => effect.kind === 'passive' && effect.id === 'mycelium-network-attack');
  const myceliumBonus = myceliumAttack?.kind === 'passive' && myceliumNetwork(state, attacker).length >= 2 ? myceliumAttack.value ?? 1 : 0;
  const arenaBonus = defender ? arenaOfChallenges(state, attacker, defender) : 0;
  const dischargeTarget = defender?.position ?? { x: attacker.position.x, y: nexusRow(opponentOf(attacker.owner)) };
  const dischargeBonus = hasDischarge(state, attacker) && dischargeLine(state, attacker, dischargeTarget).throughAlly
    ? 2 + (card.id === 'mosquetero-veterano' ? 1 : 0) : 0;
  const dischargeSpellBonus = hasDischarge(state, attacker) ? state.players[attacker.owner].dischargeDamageBonusThisTurn ?? 0 : 0;
  const mistReduction = defender && pieceDefinition(defender)?.type === 'unit'
    ? mistRangedReduction(attacker.position, defender.position, (state.mist ?? []).map((marker) => marker.position))
    : 0;
  const mistAttack = card.effects.find((effect) => effect.kind === 'passive' && effect.id === 'corsair-mist-attack');
  const mistAttackBonus = mistAttack?.kind === 'passive' && state.mist?.some((marker) => distance(marker.position, attacker.position) === 0)
    ? mistAttack.value ?? 1 : 0;
  const march = card.effects.find((effect) => effect.kind === 'passive' && effect.id === 'centaur-marching-attack');
  const marchBonus = march?.kind === 'passive' && attacker.ownMoveOnTurn === state.turn ? march.value ?? 1 : 0;
  const charge = card.effects.find((effect) => effect.kind === 'passive' && effect.id === 'minotaur-charge-attack');
  const chargeBonus = charge?.kind === 'passive' && attacker.chargeOnTurn === state.turn && attacker.chargeUsedOnTurn !== state.turn
    ? charge.value ?? 1 : 0;
  const marchAura = attacker.ownMoveOnTurn === state.turn ? state.board.filter((ally) =>
    ally.owner === attacker.owner && ally.instanceId !== attacker.instanceId
    && pieceDefinition(ally)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'centaur-marching-aura')).length : 0;
  const total = Math.max(0, standingAttack(state, attacker) + bannerAttackBonus(state, attacker) + leaderDuelBonus(attacker, defender) +
    (attackBuff?.kind === 'buff-self-on-attack' ? attackBuff.attack : 0) +
    attackBonus(state, attacker, card, defender) + jarlBonus + danzanteBonus + mistAttackBonus + marchBonus + marchAura + chargeBonus + myceliumBonus + arenaBonus
      // Marca de la Presa: tus unidades le pegan 1 más mientras dura el turno.
      + (defender?.huntedOnTurn === state.turn ? 1 : 0) + dischargeBonus + dischargeSpellBonus - shielded - mistReduction);
  const dealt = defender && pieceDefinition(defender)?.type === 'structure' && card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'double-structure-damage') ? total * 2 : total;
  return state.rules?.length ? withOptionalAttack(state, attacker, dealt, defender) : dealt;
};

/** Lo que flanqueo, alturas y clima suman o restan a un ataque ya calculado. */
const withOptionalAttack = (state: MatchState, attacker: BoardPiece, amount: number, defender?: BoardPiece): number => {
  if (amount <= 0) return amount;
  let bonus = state.ambient === 'hot-blood' && attacker.currentHealth < maximumPieceHealth(attacker) ? 1 : 0;
  let relief = 0;
  const target = defender?.position ?? { x: attacker.position.x, y: nexusRow(opponentOf(attacker.owner)) };
  if (state.ambient === 'night' && distance(attacker.position, target) >= 2) relief += 1;
  if (defender) {
    if (flanks(state, attacker, defender)) bonus += 1;
    if (isHighGround(state, attacker.position) && !isHighGround(state, defender.position)) bonus += 1;
    if (state.ambient === 'old-stone' && pieceDefinition(defender)?.type === 'structure') relief += 1;
  }
  return Math.max(1, amount + bonus - relief);
};

const flanks = (state: MatchState, attacker: BoardPiece, defender: BoardPiece): boolean => {
  if (!hasRule(state, 'flanking') || distance(attacker.position, defender.position) !== 1) return false;
  const beyond = { x: defender.position.x * 2 - attacker.position.x, y: defender.position.y * 2 - attacker.position.y };
  const ally = pieceAt(state, beyond);
  return ally?.owner === attacker.owner && pieceDefinition(ally)?.type === 'unit';
};

/**
 * Quién golpea antes cuerpo a cuerpo con la regla de iniciativa: 1 la que
 * ataca, -1 la que defiende y 0 a la vez, que es lo de siempre.
 */
const initiativeOf = (state: MatchState, attacker: BoardPiece, defender: BoardPiece): -1 | 0 | 1 => {
  if (!hasRule(state, 'initiative')) return 0;
  const speed = (piece: BoardPiece) => Math.max(0, (pieceDefinition(piece)?.movement ?? 0) - (piece.movementModifier ?? 0));
  return Math.sign(speed(attacker) - speed(defender)) as -1 | 0 | 1;
};

/** Lo que hiere a la atacante antes de que su golpe llegue: las placas del Estegosaurio y la Proa de Teruel. */
const strikeFirst = (state: MatchState, attacker: BoardPiece, defender: BoardPiece, melee: boolean): MatchState => {
  let next = state;
  if (melee && hasPassive(defender, 'colosos-spikes') && defender.colososTriggeredOnTurn !== state.turn) {
    next = updatePiece(next, defender.instanceId, (piece) => ({ ...piece, colososTriggeredOnTurn: state.turn }));
    next = damagePiece(next, attacker.instanceId, 1, defender.owner, 'colosos-spikes', defender.position);
  }
  if (!hasPassive(defender, 'colosos-herbivore')) return next;
  for (const protector of alliesBeside(state, defender).filter((piece) => hasPassive(piece, 'colosos-protect-herbivore'))) {
    next = damagePiece(next, attacker.instanceId, 1, defender.owner, 'colosos-herd-defense', protector.position);
  }
  return next;
};

/** «Después de atacar»: vale para cualquier ataque, también si el objetivo se escapa o es el Nexo. */
const afterAttacking = (state: MatchState, attackerId: string): MatchState => {
  const attacker = state.board.find((piece) => piece.instanceId === attackerId);
  if (!attacker || state.phase === 'finished' || attacker.owner !== state.activePlayer) return state;
  const next = queueCentaurRetreat(state, attackerId);
  return hasPassive(attacker, 'colosos-after-attack-move')
    ? updatePiece(next, attackerId, (piece) => ({ ...piece, movedThisTurn: false, colososAfterAttackMove: true })) : next;
};

export const attackPiece = (state: MatchState, playerId: PlayerId, attackerId: string, defenderId: string): ActionResult => {
  const result = resolveAttackOnPiece(state, playerId, attackerId, defenderId);
  return result.ok ? success(afterAttacking(result.state, attackerId)) : result;
};

/** Lo que pasó en un choque, para contarlo en la vista previa sin rehacer las cuentas. */
interface ClashReport {
  evades: boolean;
  sinks: boolean;
  /** Daño que llegó a la Vida de la defensora, sumando lo que hiere antes del golpe. */
  toDefender: number;
  /** Daño que devolvieron la defensora y quienes la guardan. */
  toAttacker: number;
  overkill: number;
  /** Exceso de Perforar que no llega a nadie porque el Nexo rival está vacío. */
  lostOverkill: number;
}

const resolveAttackOnPiece = (
  state: MatchState,
  playerId: PlayerId,
  attackerId: string,
  defenderId: string,
): ActionResult => {
  const turnError = validateTurn(state, playerId);
  if (turnError) return turnError;
  const attacker = state.board.find((piece) => piece.instanceId === attackerId);
  const defender = state.board.find((piece) => piece.instanceId === defenderId);
  if (!attacker || !defender) return fail(state, 'piece-not-found', 'El atacante o el objetivo no existe.');
  if (attacker.owner !== playerId) return fail(state, 'not-owner', 'No controlas al atacante.');
  if (!canAttackPiece(state, attacker, defender)) return fail(state, 'cannot-attack', 'El objetivo no está al alcance.');
  return clash(state, attacker, defender);
};

/**
 * El choque en sí, ya validado. Lo usan el ataque real y su vista previa:
 * mientras la previsión rehacía las cuentas por su lado, cada carta que hería
 * o curaba a mitad del golpe le hacía anunciar mal quién moría.
 *
 * Con `report` es un ensayo: no se resuelve nada al azar, para que apuntar
 * con el ratón no chive lo que saldrá.
 */
const clash = (state: MatchState, attacker: BoardPiece, defender: BoardPiece, report?: ClashReport): ActionResult => {
  const playerId = attacker.owner;
  const attackerId = attacker.instanceId;
  const defenderId = defender.instanceId;
  const card = pieceDefinition(attacker);
  if (!card || card.attack === undefined) return fail(state, 'cannot-attack', 'La carta no puede atacar.');
  const amount = computeAttackAmount(state, attacker, card, defender);
  let next = updatePiece(state, attackerId, (piece) => recordAttack(piece, state.turn));
  if (bannerAttackBonus(state, attacker)) next = withPlayer(next, playerId, { ...next.players[playerId], bannerUsedOnTurn: state.turn });
  if (isCommander(attacker)) next = withPlayer(next, playerId, { ...next.players[playerId], commanderAttackedOnTurn: state.turn });
  next = enqueue(next, {
    type: 'attack', actorId: attackerId, targetId: defenderId,
    cardId: card.id, faction: card.faction, targetCardId: defender.cardId,
    openingHealth: { attacker: attacker.currentHealth, defender: defender.currentHealth },
    openingAttack: { attacker: currentAttack(state, attacker), defender: currentAttack(state, defender) },
    attackAbility: card.faction === 'fimbul' && card.effects.some((effect) =>
      effect.kind === 'passive' && effect.id.startsWith('challenge-'))
      && isChallenge(state, attacker, defender) ? 'desafio' : undefined,
    from: attacker.position, to: defender.position, effectId: card.vfx.attackEffect, durationMs: 380,
  });
  const fromMist = inMist(state, attacker.position);
  next = applyMistRaid(next, playerId, attackerId, card, fromMist);
  if (next.phase === 'finished') return success(next);
  const melee = effectiveAttackRange(state, attacker, card) === 1;
  next = strikeFirst(next, attacker, defender, melee);
  if (report) report.toAttacker += attacker.currentHealth - (next.board.find((piece) => piece.instanceId === attackerId)?.currentHealth ?? 0);
  if (!next.board.some((piece) => piece.instanceId === attackerId)) return success(next);
  const escape = evasionCell(next, defender);
  if (escape) {
    if (report) report.evades = true;
    next = updatePiece(next, defenderId, (piece) => ({ ...piece, position: escape, colososTriggeredOnTurn: state.turn }));
    return success(enqueue(next, { type: 'move', actorId: defenderId, from: defender.position, to: escape,
      effectId: 'colosos-evade', durationMs: 320 }));
  }
  // Artillero de la Bruma: desde Niebla, 1 de daño antes del daño de combate.
  const mistVolley = card.effects.find((effect) => effect.kind === 'passive' && effect.id === 'corsair-mist-precombat-damage');
  if (fromMist && mistVolley?.kind === 'passive') {
    const volley = damagePieceDetailed(next, defenderId, mistVolley.value ?? 1, playerId, card.vfx.impactEffect, attacker.position, card);
    next = volley.state;
    if (report && !volley.redirected) report.toDefender += volley.dealt;
    if (next.phase === 'finished' || !next.board.some((piece) => piece.instanceId === defenderId)) return success(next);
  }
  const defenderPosition = defender.position;
  const defenderCard = pieceDefinition(defender);
  if (attackSinksDefender(state, attacker, defender)) {
    if (report) report.sinks = true;
    return success(enqueue(stabilizeFormation(sinkUnit(next, defender)), { type: 'spell', actorId: attackerId, targetId: defenderId, to: defender.position, cardId: card.id, effectId: 'kalevala-canto', durationMs: 400 }));
  }
  // La que defiende solo responde cuerpo a cuerpo y si tiene Ataque (las
  // estructuras no). Sin iniciativa los golpes son simultáneos: responde
  // aunque el ataque la mate, como un intercambio real.
  const answers = effectiveAttackRange(state, attacker, card) === 1 && defenderCard?.attack !== undefined && isInFront(defender, attacker.position);
  const initiative = answers ? initiativeOf(state, attacker, defender) : 0;
  const strikeBack = (current: MatchState): MatchState => {
    if (!answers || defenderCard?.attack === undefined) return current;
    const base = retaliationAttack(state, current, defender, initiative);
    // Un comandante aturdido o sin Ataque no responde tampoco en el duelo.
    const retaliation = base > 0 ? base + leaderDuelBonus(defender, attacker) : base;
    const reply = damagePieceDetailed(current, attackerId, Math.max(0, retaliation - arenaOfChallenges(state, attacker, defender)), defender.owner, defenderCard.vfx.impactEffect, defenderPosition, defenderCard, true);
    const answered = reply.state;
    if (report && !reply.redirected) report.toAttacker += reply.dealt;
    // «Cuando destruye una unidad» vale también para quien la destruye al defenderse y sigue en pie.
    return answered.phase !== 'finished' && !answered.board.some((piece) => piece.instanceId === attackerId)
      && answered.board.some((piece) => piece.instanceId === defenderId) ? rewardKill(answered, defender, defenderCard, Boolean(report)) : answered;
  };
  if (initiative < 0) {
    next = strikeBack(next);
    if (next.phase === 'finished' || !next.board.some((piece) => piece.instanceId === attackerId && piece.owner === playerId)) return success(next);
  }
  const hit = damagePieceDetailed(next, defenderId, amount, playerId, card.vfx.impactEffect, attacker.position, card, undefined, undefined, undefined, true);
  next = hit.state;
  if (report && !hit.redirected) report.toDefender += hit.dealt;
  if (next.phase === 'finished') return success(next);
  // Vínculo vital: el Nexo propio se cura por el daño que llegó de verdad, no
  // por el anunciado — escudos y reducciones lo recortan antes.
  if (hit.dealt > 0 && hasLifelink(next, attacker, playerId)) {
    next = healNexus(next, playerId, hit.dealt, { card, from: defenderPosition });
  }
  // Plaga — Contagio: si la defensora sobrevive al golpe, queda Infectada
  // (propio o por el aura de la Médica de la Peste). Si el golpe la mata,
  // muere sin más — no hay a quién infectar.
  const hasContagio = card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'infect-on-damage')
    || next.board.some(
      (piece) => piece.owner === playerId && piece.instanceId !== attackerId && pieceDefinition(piece)?.effects.some(
        (effect) => effect.kind === 'passive' && effect.id === 'grant-contagio-aura',
      ),
    );
  if (hasContagio && hit.dealt > 0) {
    const survivor = next.board.find((piece) => piece.instanceId === defenderId);
    if (survivor) next = addInfection(next, defenderId, playerId);
  }
  // Perforar: si el golpe destruye a la defensora, lo que sobra pasa al Nexo
  // enemigo. Solo cuenta el exceso real sobre la Vida que le quedaba.
  const overkill = hit.dealt - hit.healthBefore;
  if (overkill > 0 && hasPierce(state, attacker)) {
    const enemyId = opponentOf(playerId);
    // Con el Nexo vacío el exceso no llega a nadie: el aviso prometía «+3 al Nexo» y no bajaba nada.
    if (report) report[emptyNexus(state, enemyId) ? 'lostOverkill' : 'overkill'] = overkill;
    const pierced = damageNexus(next, enemyId, overkill, playerId, attackerId, card, true);
    next = pierced.state;
    if (card.faction === 'olimpo') next = applyHybrisGain(next, playerId, attackerId);
    if (pierced.lethal) {
      next = declareVictory(next, playerId, `${card.faction}-victory`);
      return success(next);
    }
  }
  const defensoraCayo = !next.board.some((piece) => piece.instanceId === defenderId);
  // Aturdir: la superviviente no podrá atacar en su próximo turno (sí moverse).
  if (
    hit.dealt > 0
    && card.keywords.includes('stun')
    && next.board.some((piece) => piece.instanceId === defenderId)
  ) next = stunPiece(next, defenderId, playerId);
  // Combate cuerpo a cuerpo: la defensora devuelve daño igual a su propio
  // Ataque. Con iniciativa a favor de la atacante solo si sigue en pie.
  if (initiative === 0 || (initiative > 0 && next.board.some((piece) => piece.instanceId === defenderId))) next = strikeBack(next);
  if (next.phase === 'finished') return success(next);
  // Los premios por matar se cobran DESPUÉS del intercambio y solo si la que
  // mató sigue en pie (decisión del propietario, 31 dic. 2026). Antes cada
  // pueblo iba por su lado: la Gesta y la presa del depredador llegaban antes
  // de la respuesta y salvaban a la atacante; la cura de Colosos, después.
  if (hit.lootPending) next = lootFor(next, playerId);
  if (defensoraCayo && defenderCard?.type === 'unit' && next.board.some((piece) => piece.instanceId === attackerId)) {
    if (isAlbaChampion(card)) {
      next = grantChampionGesta(next, attackerId);
      const updated = next.board.find((p) => p.instanceId === attackerId);
      if (updated && speaksAs(updated, 'vesna-la-que-apaga-velas') && isLegend(updated)) {
        next = updatePiece(next, attackerId, (p) => ({ ...p, movedThisTurn: false }));
      }
    }
    if (speaksAs(attacker, 'ghul-mak-el-desertor-de-la-horda') && hit.healthBefore < maximumPieceHealth(defender)) {
      for (const ally of next.board.filter((p) => isProscritoPiece(p, playerId, CARD_BY_ID) && distance(p.position, attacker.position) === 1)) {
        next = healPiece(next, ally.instanceId, 2);
      }
    }
    if (hit.dealt >= hit.healthBefore && card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'colosos-predation')) {
      next = updatePiece(next, attackerId, grantPredation);
    }
    next = rewardKill(next, attacker, card, Boolean(report));
    if (next.phase === 'finished') return success(next);
    if (card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'colosos-heal-on-kill')) next = healPiece(next, attackerId, 2);
    if (card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'colosos-small-prey')
      && (isHatchling(defender) || totalCardCost(CARD_BY_ID[defender.cardId]!) <= 1)) {
      next = updatePiece(next, attackerId, (piece) => growForever({ ...piece, currentHealth: maximumPieceHealth(piece) }, 1));
    }
  }
  // «Cuando daña» mira el daño que llega de verdad: un escudo entero lo deja en nada.
  next = applyOnAttackExtras(next, playerId, attackerId, card, hit.dealt, defenderId, defenderPosition);
  next = applyMalacharDrain(next, playerId);
  const executioner = next.board.find((piece) => piece.instanceId === attackerId);
  if (defensoraCayo && defenderCard?.type === 'unit' && hit.dealt >= hit.healthBefore && executioner
    && executioner.hordeExecutionUsedTurn !== state.turn
    && pieceDefinition(executioner)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'horde-execution-refresh')) {
    next = updatePiece(next, attackerId, (piece) => ({ ...piece, attackedThisTurn: false, hordeExecutionUsedTurn: state.turn }));
  }
  return success(next);
};


/** Lo que se ve de una partida, sin la Esencia pagada ni las marcas de uso: si no cambia, la jugada no ha servido de nada. */
export const battleSignature = (state: MatchState): string => JSON.stringify({
  players: Object.values(state.players).map((player) => Object.fromEntries(
    Object.entries(player).filter(([key]) => !['resources', 'commanderPowerUsed', 'stats'].includes(key)),
  )),
  board: state.board, gates: state.gates, mist: state.mist,
  tileEffects: state.tileEffects, pendingDecisions: state.pendingDecisions,
  mandate: state.mandate, sunkenUnits: state.sunkenUnits, extinction: state.extinction, tideShift: state.tideShift,
});

export const attackNexus = (
  state: MatchState,
  playerId: PlayerId,
  attackerId: string,
): ActionResult => {
  const turnError = validateTurn(state, playerId);
  if (turnError) return turnError;
  const attacker = state.board.find((piece) => piece.instanceId === attackerId);
  if (!attacker) return fail(state, 'piece-not-found', 'El atacante no existe.');
  if (attacker.owner !== playerId) return fail(state, 'not-owner', 'No controlas al atacante.');
  if (!canAttackEnemyNexus(state, attacker)) return fail(state, 'out-of-range', 'El Nexo no está al alcance.');
  const card = pieceDefinition(attacker);
  if (!card || card.attack === undefined) return fail(state, 'cannot-attack', 'La carta no puede atacar.');
  const amount = computeAttackAmount(state, attacker, card);
  const enemyId = opponentOf(playerId);
  let next = updatePiece(state, attackerId, (piece) => recordAttack(piece, state.turn));
  if (bannerAttackBonus(state, attacker)) next = withPlayer(next, playerId, { ...next.players[playerId], bannerUsedOnTurn: state.turn });
  if (isCommander(attacker)) next = withPlayer(next, playerId, { ...next.players[playerId], commanderAttackedOnTurn: state.turn });
  next = enqueue(next, {
    type: 'attack', actorId: attackerId, targetId: `${enemyId}-nexus`,
    from: attacker.position, cardId: card.id, faction: card.faction,
    openingHealth: { attacker: attacker.currentHealth, defender: state.players[enemyId].nexusHealth },
    openingAttack: { attacker: currentAttack(state, attacker) },
    effectId: card.vfx.attackEffect, durationMs: 380,
  });
  next = applyMistRaid(next, playerId, attackerId, card, inMist(state, attacker.position));
  if (next.phase === 'finished') return success(next);
  const struck = damageNexus(next, enemyId, amount, playerId, attackerId, card);
  next = struck.state;
  if (amount > 0 && card.faction === 'olimpo') next = applyHybrisGain(next, playerId, attackerId);
  // Vínculo vital: golpear el Nexo enemigo también cura el propio.
  if (amount > 0 && hasLifelink(next, attacker, playerId)) {
    next = healNexus(next, playerId, amount, { card, from: attacker.position });
  }
  next = applyOnAttackExtras(next, playerId, attackerId, card, amount);
  if (struck.lethal) {
    next = declareVictory(next, playerId, `${card.faction}-victory`);
    return success(next);
  }
  next = applyMalacharDrain(next, playerId);
  return success(afterAttacking(next, attackerId));
};

export interface AttackPiecePreview {
  readonly sinksDefender?: boolean;
  /** La defensora saltará a otra casilla y el golpe se perderá. */
  readonly evades?: boolean;
  readonly damageToDefender: number;
  readonly defenderHealthAfter: number;
  readonly defenderDies: boolean;
  /** Daño de vuelta que recibe la atacante, solo en combate cuerpo a cuerpo. */
  readonly retaliationToAttacker: number;
  readonly exposedSide?: boolean;
  readonly attackerHealthAfter: number;
  readonly attackerDies: boolean;
  /** Con Perforar, cuánto de ese golpe pasaría de largo hacia el Nexo enemigo. */
  readonly pierceOverkill: number;
  /** Con Perforar y el Nexo rival vacío, lo que sobra se pierde. */
  readonly pierceLost?: number;
}

/**
 * Cuánto dañaría (de verdad, tras escudos y reducciones) un ataque entre dos
 * fichas concretas, sin aplicar nada. Pensado para la vista previa al pasar
 * el cursor sobre un objetivo, antes de confirmar el ataque.
 *
 * Ensaya el choque con `clash`, el mismo que resuelve el ataque de verdad, y
 * lee cómo queda la mesa: la cifra que ve el jugador no puede desviarse de lo
 * que ocurrirá al confirmar.
 */
export const previewAttackPiece = (
  state: MatchState,
  attackerId: string,
  defenderId: string,
): AttackPiecePreview | undefined => {
  const attacker = state.board.find((piece) => piece.instanceId === attackerId);
  const defender = state.board.find((piece) => piece.instanceId === defenderId);
  if (!attacker || !defender) return undefined;
  const report: ClashReport = { evades: false, sinks: false, toDefender: 0, toAttacker: 0, overkill: 0, lostOverkill: 0 };
  const result = clash(state, attacker, defender, report);
  if (!result.ok) return undefined;
  // Quien cae y resucita en su casilla sigue en el tablero, pero ha caído.
  const fell = (id: string): boolean => result.state.animations.slice(state.animations.length).some((event) => event.type === 'destroy' && event.targetId === id);
  const healthAfter = (piece: BoardPiece): number => fell(piece.instanceId) ? 0
    : Math.max(0, result.state.board.find((entry) => entry.instanceId === piece.instanceId)?.currentHealth ?? 0);
  const attackerHealthAfter = healthAfter(attacker);
  const defenderHealthAfter = report.sinks ? defender.currentHealth : healthAfter(defender);
  return {
    ...(report.sinks ? { sinksDefender: true } : {}),
    ...(report.evades ? { evades: true } : {}),
    damageToDefender: report.toDefender,
    defenderHealthAfter,
    defenderDies: defenderHealthAfter <= 0,
    retaliationToAttacker: report.toAttacker,
    exposedSide: !isInFront(defender, attacker.position),
    attackerHealthAfter,
    attackerDies: attackerHealthAfter <= 0,
    pierceOverkill: report.overkill,
    ...(report.lostOverkill ? { pierceLost: report.lostOverkill } : {}),
  };
};

export interface AttackNexusPreview {
  readonly damage: number;
  readonly nexusHealthAfter: number;
  readonly lethal: boolean;
}

/** Igual que `previewAttackPiece` pero para un ataque directo al Nexo enemigo. */
export const previewAttackNexus = (
  state: MatchState,
  attackerId: string,
): AttackNexusPreview | undefined => {
  const attacker = state.board.find((piece) => piece.instanceId === attackerId);
  if (!attacker || emptyNexus(state, opponentOf(attacker.owner))) return undefined;
  const card = pieceDefinition(attacker);
  if (!card || card.attack === undefined) return undefined;
  const amount = computeAttackAmount(state, attacker, card);
  const enemy = state.players[opponentOf(attacker.owner)];
  const nexusHealthAfter = Math.max(0, enemy.nexusHealth - amount);
  return { damage: amount, nexusHealthAfter, lethal: nexusHealthAfter <= 0 };
};
