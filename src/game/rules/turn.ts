/** Acabar un turno y empezar el siguiente. */
import { findDesertionTarget, isLegend, isProscritoPiece } from '../albaGrillete';
import { BATTLE_CARD_BY_ID as CARD_BY_ID } from '../battleCards';
import { COMMANDER_BY_ID } from '../decks';
import { returnSunkenUnits } from '../kalevala';
import { HEAD_START_PREFIX, restoreMana } from '../mana';
import { expireMistAtTurnStart } from '../newFactionMechanics';
import { hasRule } from '../optionalRules';
import { pieceDefinition } from '../pieceRules';
import { speaksAs } from '../pieceText';
import { leaderTurnEnd } from '../secondCommanders';
import type { ActionResult, MatchState, PlayerId, PlayerState } from '../types';
import { distance, enqueue, fail, opponentOf, validateTurn, withPlayer } from './base';
import { drawInternal, refillAtTurnEnd } from './draw';
import { alliesBeside, maximumPieceHealth, mostWounded } from './status';
import { damagePiece, damagePieceDetailed, desertTo, healNexus, healPiece, LEADER_TOOLS, stabilizeFormation, success } from './damage';
import { resolveContagionDrain } from './oaths';
import { advanceColososTurn, resolveExpansionStart, resolveStructureUpkeep, startOptionalTurn } from './upkeep';

/** Turnos en los que quien juega segundo tiene una Esencia más. Medido con cientos de partidas: con dos aún gana más quien abre. */
export const HEAD_START_TURNS = 4;

export const drawCard = (state: MatchState, playerId: PlayerId = state.activePlayer): ActionResult => {
  if (state.phase === 'finished') return fail(state, 'game-finished', 'La partida ya ha terminado.');
  if (playerId !== state.activePlayer) return fail(state, 'wrong-turn', 'Solo roba el jugador activo.');
  if (state.phase !== 'draw') return fail(state, 'wrong-phase', 'Solo se roba durante la fase de robo.');
  const drawn = drawInternal(state, playerId);
  return success(drawn.phase === 'finished' ? drawn : { ...drawn, phase: 'main' });
};

const savedFrom = (player: PlayerState): PlayerState['savedEssence'] => {
  const spare = player.resources.find((resource) => !resource.exhausted && !resource.temporary);
  return spare && { cardId: spare.cardId, faction: spare.faction };
};

/** La Esencia de más de quien juega segundo: dura solo este turno y no cuenta como fuente jugada. */
const grantHeadStart = (state: MatchState, playerId: PlayerId): MatchState => {
  const { headStart, ...player } = state.players[playerId];
  const faction = COMMANDER_BY_ID[player.commanderId]?.faction;
  const source = faction && [...player.resources, ...player.hand, ...player.deck].find(({ cardId }) => CARD_BY_ID[cardId]?.type === 'mana' && CARD_BY_ID[cardId]?.faction === faction);
  if (!headStart || !source) return state;
  return withPlayer({ ...state, nextId: state.nextId + 1 }, playerId, {
    ...player, ...(headStart > 1 ? { headStart: headStart - 1 } : {}),
    resources: [...player.resources, { instanceId: `${HEAD_START_PREFIX}${state.nextId}`, cardId: source.cardId, faction, exhausted: false, temporary: true }],
  });
};

/** Mantenimiento de Alba y Grillete al final del turno, y Deserción. */
const closeAlbaGrillete = (state: MatchState, playerId: PlayerId): MatchState => {
  let next = state;
  const infamy = next.players[playerId].infamia ?? 0;
  for (const { instanceId } of state.board.filter((piece) => piece.owner === playerId)) {
    const piece = next.board.find((candidate) => candidate.instanceId === instanceId);
    if (!piece) continue;
    if (speaksAs(piece, 'bran-pastor-de-robles')) {
      const amount = isLegend(piece) ? 2 : 1;
      const wounded = mostWounded(alliesBeside(next, piece));
      if (wounded) next = healPiece(next, wounded.instanceId, amount);
      if (isLegend(piece)) next = healPiece(next, instanceId, amount);
    } else if (speaksAs(piece, 'torre-del-alba')) {
      for (const ally of alliesBeside(next, piece)) next = healPiece(next, ally.instanceId, 1);
    } else if (speaksAs(piece, 'nefru-la-escriba-justa') && isLegend(piece)) {
      next = healNexus(next, playerId, 1);
    } else if (speaksAs(piece, 'espino-el-que-envenena-raices') && infamy >= 6) {
      for (const foe of next.board.filter((candidate) => candidate.owner !== playerId && pieceDefinition(candidate)?.type === 'unit' && distance(candidate.position, piece.position) === 1)) {
        next = damagePieceDetailed(next, foe.instanceId, 1, playerId, 'shadow-curse', undefined, undefined, undefined, true).state;
      }
    } else if (speaksAs(piece, 'el-boticario-de-la-fosa')) {
      // Prepara la Deserción: hiere a la sana más peligrosa que tenga a tiro.
      const healthy = next.board.filter((candidate) => candidate.owner !== playerId && pieceDefinition(candidate)?.type === 'unit'
        && distance(candidate.position, piece.position) <= 2 && candidate.currentHealth >= maximumPieceHealth(candidate))
        .sort((a, b) => (pieceDefinition(b)?.attack ?? 0) - (pieceDefinition(a)?.attack ?? 0) || a.instanceId.localeCompare(b.instanceId))[0];
      if (healthy) next = damagePiece(next, healthy.instanceId, 1, playerId, 'shadow-curse', piece.position, pieceDefinition(piece));
    }
  }
  // Deserción: como mucho una unidad enemiga herida y rodeada por turno.
  const deserter = next.phase !== 'finished' && next.board.some((piece) => isProscritoPiece(piece, playerId, CARD_BY_ID))
    ? findDesertionTarget(next, playerId, CARD_BY_ID) : undefined;
  return deserter ? desertTo(next, deserter.instanceId, playerId) : next;
};

export const endTurn = (state: MatchState, playerId: PlayerId): ActionResult => {
  const turnError = validateTurn(state, playerId);
  if (turnError) return turnError;
  // Las estructuras cobran ANTES de que el turno pase: su texto dice «al final
  // de tu turno», no «al principio del turno del rival».
  const upkept = resolveStructureUpkeep(state, playerId);
  if (upkept.phase === 'finished') return success(upkept);
  const afterUpkeep = leaderTurnEnd(upkept, playerId, LEADER_TOOLS);
  // «Al final de tu turno, escruta 1»: se contesta en ese turno, y al contestar pasa solo.
  return afterUpkeep.pendingDecisions?.length ? success({ ...afterUpkeep, endingTurn: true }) : closeTurn(afterUpkeep, playerId);
};

/** Segunda mitad del fin de turno, ya sin nada pendiente de quien lo termina. */
export const closeTurn = (state: MatchState, playerId: PlayerId): ActionResult => {
  // Hambre es pérdida de Vida, no daño: no consume escudo ni reducción de daño.
  const hungry = state.board.filter((piece) => piece.owner === playerId
    && piece.predatorAttackedOnTurn !== state.turn
    && (!piece.attackedThisTurn || piece.predatorAteOnTurn === state.turn)
    && pieceDefinition(piece)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'colosos-hunger'))
    .map((piece) => piece.instanceId);
  for (const id of hungry) {
    state = damagePieceDetailed(state, id, 1, undefined, 'colosos-hunger', undefined, undefined, undefined, true).state;
    if (state.phase === 'finished') return success(state);
  }
  // Plaga — Contagio: el drenaje de las Infectadas es de CUALQUIERA de los
  // dos turnos, no solo el de quien lo termina.
  state = resolveContagionDrain(state);
  if (state.phase === 'finished') return success(state);
  const rocDamage = state.players[playerId].rocroiEndDamage ?? 0;
  if (rocDamage > 0) {
    const targets = state.board.filter((enemy) => enemy.owner !== playerId && pieceDefinition(enemy)?.type === 'unit'
      && state.board.some((ally) => ally.owner === playerId && pieceDefinition(ally)?.type === 'unit' && distance(ally.position, enemy.position) === 1));
    for (const target of targets) state = damagePiece(state, target.instanceId, rocDamage, playerId, 'tercios-rocroi', undefined, CARD_BY_ID['rocroi']);
    if (state.phase === 'finished') return success(state);
  }
  state = returnSunkenUnits(state, playerId);
  // Jade: el Mandato Celestial se cae solo si terminas tu turno sin ninguna
  // unidad propia en el tablero — el Cielo no respalda a quien no tiene nada.
  if (state.mandate === playerId && !state.board.some((piece) => piece.owner === playerId)) {
    state = { ...state, mandate: undefined };
  }
  state = closeAlbaGrillete(state, playerId);
  if (state.phase === 'finished') return success(state);
  const nextPlayerId = opponentOf(playerId);
  const nextTurn = state.turn + 1;
  const incoming = state.players[nextPlayerId];
  const outgoing = state.players[playerId];
  let next: MatchState = {
    ...state,
    ...(state.mist ? { mist: expireMistAtTurnStart(state.mist, nextPlayerId) } : {}),
    activePlayer: nextPlayerId,
    turn: nextTurn,
    phase: 'start',
    players: {
      ...state.players,
      [playerId]: {
        ...outgoing,
        resources: outgoing.resources.filter((resource) => !resource.temporary),
        ...(hasRule(state, 'saved-essence') ? { savedEssence: savedFrom(outgoing) } : {}),
        resourcePlayedThisTurn: false,
        spellsCastThisTurn: 0,
        sparkRolledThisTurn: false,
        dischargeDamageBonusThisTurn: 0,
        attacksForbiddenThisTurn: false,
        formationInvulnerableTurn: undefined,
        rocroiEndDamage: 0,
        towerLootUsedThisTurn: false,
        forgeBuffUsedThisTurn: false,
        nexusDamagedThisTurn: false,
        firstUnitDeployedThisTurn: false,
        commanderKillHealUsedThisTurn: false,
        commanderControlDrawUsedThisTurn: false,
        commanderDrainCountThisTurn: 0,
        offeringsPaidThisTurn: 0,
        challengedThisTurn: false,
        unitDiedThisTurn: false,
        unitsDiedThisTurn: 0,
        unitsDiedThisTurnLog: [],
        firstUnitDeathDrawUsedThisTurn: false,
        firstCardDiscountUsedThisTurn: false,
        sacrificesThisTurn: 0,
        firstSacrificeDamageUsedThisTurn: false,
        infectionsThisTurn: 0,
        infectedEnemyDiedThisTurn: false,
      },
      [nextPlayerId]: {
        ...incoming,
        resources: restoreMana(incoming.resources),
        resourcePlayedThisTurn: false,
        sparkRolledThisTurn: false,
        nexusDamagedThisTurn: false,
        firstUnitDeployedThisTurn: false,
        commanderKillHealUsedThisTurn: false,
        commanderControlDrawUsedThisTurn: false,
        commanderDrainCountThisTurn: 0,
        offeringsPaidThisTurn: 0,
        challengedThisTurn: false,
        unitDiedThisTurn: false,
        unitsDiedThisTurn: 0,
        unitsDiedThisTurnLog: [],
        firstUnitDeathDrawUsedThisTurn: false,
        firstCardDiscountUsedThisTurn: false,
        sacrificesThisTurn: 0,
        firstSacrificeDamageUsedThisTurn: false,
        infectionsThisTurn: 0,
        infectedEnemyDiedThisTurn: false,
      },
    },
    board: state.board.map((piece) => ({
      ...piece,
      movedThisTurn: piece.owner === nextPlayerId ? false : piece.movedThisTurn,
      colososAfterAttackMove: piece.owner === nextPlayerId ? false : piece.colososAfterAttackMove,
      attackedThisTurn: piece.owner === nextPlayerId ? false : piece.attackedThisTurn,
      // Se vuelve al bono permanente, no a cero: lo que dio la Necrópolis se queda.
      attackModifier: piece.owner === playerId ? (piece.permanentAttackBonus ?? 0) : piece.attackModifier,
      currentHealth: piece.owner === playerId && piece.colososMigrationTurn === state.turn
        ? Math.min(piece.currentHealth, maximumPieceHealth(piece)) : piece.currentHealth,
      colososMigrationTurn: piece.owner === playerId ? undefined : piece.colososMigrationTurn,
      // Las palabras clave prestadas caducan con el turno de quien las recibió.
      grantedKeywords: piece.owner === playerId ? undefined : piece.grantedKeywords,
      grantedGuard: piece.owner === nextPlayerId && piece.grantedGuard === 'round' ? undefined : piece.grantedGuard,
      // El Petardazo prestado aguanta el turno del rival: es entonces cuando caen las tuyas.
      grantedPetardazo: piece.owner === nextPlayerId && piece.grantedPetardazo === 'turn' ? undefined : piece.grantedPetardazo,
      formationMarch: piece.owner === playerId ? undefined : piece.formationMarch,
      // Horror Abisal: la ralentización dura exactamente el siguiente turno del enemigo.
      movementModifier: piece.owner === playerId ? 0 : piece.movementModifier,
      statuses: piece.statuses.filter((status) => !('expiresOnTurn' in status) || status.expiresOnTurn > nextTurn),
    })),
    tileEffects: state.tileEffects.filter((tile) => tile.expiresOnTurn > nextTurn),
  };
  next = stabilizeFormation(next);
  next = advanceColososTurn(next, nextPlayerId);
  // Maldición Sombra: cada unidad maldita pierde Vida al final de cada turno.
  for (const cursed of state.board.filter((piece) => piece.statuses.some((status) => status.kind === 'cursed'))) {
    const curse = cursed.statuses.find((status) => status.kind === 'cursed');
    if (curse?.kind === 'cursed') next = damagePiece(next, cursed.instanceId, curse.amount, undefined, 'curse-drain');
  }
  next = refillAtTurnEnd(next, playerId);
  next = enqueue(next, {
    type: 'turn', actorId: nextPlayerId, effectId: 'turn-transition', durationMs: 400,
  });
  next = { ...next, phase: 'draw' };
  next = drawInternal(next, nextPlayerId);
  if (next.phase !== 'finished') next = grantHeadStart(next, nextPlayerId);
  if (next.rules?.length && next.phase !== 'finished') next = startOptionalTurn(next, nextPlayerId);
  if (next.phase !== 'finished') next = resolveExpansionStart(next, nextPlayerId);
  if (next.phase !== 'finished') next = { ...next, phase: 'main' };
  return success(next);
};
