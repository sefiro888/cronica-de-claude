/** Lo que hace cada hechizo. */
import { addInfamia, CORVAN_KEEPS, isAlbaChampion, totalCardCost } from '../albaGrillete';
import { currentAttack } from '../attack';
import { BATTLE_CARD_BY_ID as CARD_BY_ID } from '../battleCards';
import { BOARD_SIZE } from '../board';
import { isCommander } from '../commanderTrial';
import { COMMANDER_BY_ID } from '../decks';
import { activeEffects, isUnderJudgement } from '../duna';
import { countStructures, isAutomaton, windUpAutomata } from '../forja';
import { wishesRemaining } from '../geniosLicantropos';
import { grantPetardazoAll } from '../goblins';
import { hordeThresholdCount, spendTrophies } from '../horda';
import { gainRuno, sinkUnit } from '../kalevala';
import { pushAll, pushOne, tidePhase } from '../marea';
import { myceliumNetwork } from '../mycelium';
import { createMist } from '../newFactionMechanics';
import { pieceDefinition } from '../pieceRules';
import { growForever } from '../pieceText';
import { resolveLeaderPower } from '../secondCommanders';
import { formationActive, hasFormation } from '../tercios';
import type { BoardPiece, CardDefinition, MatchState, PlayerId, SpellTarget } from '../types';
import { announcePushes, distance, enqueue, isUnitPiece, opponentOf, requireTargetPiece, updatePiece, withPlayer } from './base';
import { applyNexusLoss, applySialuDraw, declareVictory, leaveDiscard, resolveDrawAndDiscard } from './draw';
import { addInfection, addStatus, alliesBeside, grantShield, inMist, isFrozen, maximumPieceHealth, mostRenowned, stunPiece } from './status';
import { addAlliesMovement } from './movement';
import { ambushers, commanderForbiddenTarget } from './reach';
import { drawAfterScry, queueDecision, queueDiscard, queueScry } from './decisions';
import {
  damageEnemyNexus, damageNexus, damagePiece, desertTo, destroyPiece, feedPredator, grantChampionGesta, hatchNest, healNexus, healPiece, LEADER_TOOLS,
  silencePiece, stabilizeFormation,
} from './damage';
import { championsToCall, changeLycanForm, infectAllEnemies, swapGuards, swearSolemnOath } from './oaths';
import { sacrificeCandidates } from './costs';

export const resolveSpell = (
  state: MatchState,
  caster: PlayerId,
  card: CardDefinition,
  target: SpellTarget | undefined,
  offered = false,
): MatchState => {
  let next = state;
  const initialTarget = requireTargetPiece(next, target);
  const frozenAtCast = initialTarget ? isFrozen(next, initialTarget) : false;
  let draws = 0;
  let discards = 0;
  let scried = false;
  let damageDealt = 0;
  const alliedUnitIdsAtCast = state.board.filter((piece) => piece.owner === caster && pieceDefinition(piece)?.type === 'unit').map((piece) => piece.instanceId);
  // Duna: las ramas de Ofrenda y Juicio se podan aquí, así que el bucle no se
  // entera de que existen.
  for (const effect of activeEffects(card, { offered, judged: isUnderJudgement(next, caster), hasMandate: next.mandate === caster, tide: tidePhase(next), structures: countStructures(next, caster) })) {
    if (next.phase === 'finished') break;
    const chosenPiece = requireTargetPiece(next, target);
    const targetPiece = chosenPiece && !(isCommander(chosenPiece) && commanderForbiddenTarget(card)) ? chosenPiece : undefined;
    if (effect.kind === 'spend-wish') {
      if (wishesRemaining(next.players[caster]) === 0) break;
      next = withPlayer(next, caster, { ...next.players[caster], wishesUsed: (next.players[caster].wishesUsed ?? 0) + 1 });
      if (next.players[caster].commanderId === 'genios-la-guardiana-de-la-lampara') next = healNexus(next, caster, 2);
      next = enqueue(next, { type: 'spell', actorId: caster, faction: 'genios', effectId: 'genios-wish', amount: wishesRemaining(next.players[caster]), durationMs: 450 });
    } else if (effect.kind === 'restore-wish') {
      next = withPlayer(next, caster, { ...next.players[caster], wishesUsed: Math.max(0, (next.players[caster].wishesUsed ?? 0) - effect.amount) });
    } else if (effect.kind === 'damage-own-nexus') {
      // El precio se paga después de robar, tal como está escrito, incluso si ese robo agota el mazo.
      next = resolveDrawAndDiscard(next, caster, draws, 0);
      draws = 0;
      if (next.phase === 'finished') break;
      next = applyNexusLoss(next, caster, effect.amount, 'genios-precio');
    } else if (effect.kind === 'lycan-form-all') {
      for (const piece of next.board.filter((piece) => piece.owner === caster)) next = changeLycanForm(next, piece.instanceId, effect.beast);
    } else if (effect.kind === 'lycan-form-target' && targetPiece?.owner === caster) {
      next = changeLycanForm(next, targetPiece.instanceId, effect.beast);
    } else if (effect.kind === 'passive' && effect.id === 'colosos-hatch-advance') {
      for (const nest of next.board.filter((piece) => piece.owner === caster && pieceDefinition(piece)?.effects.some((candidate) => candidate.kind === 'passive' && candidate.id === 'colosos-nest'))) {
        next = hatchNest(next, nest.instanceId);
      }
    } else if (effect.kind === 'passive' && effect.id === 'colosos-migration') {
      let herbivores = 0;
      next = { ...next, board: next.board.map((piece) => {
        if (piece.owner !== caster || !pieceDefinition(piece)?.effects.some((candidate) => candidate.kind === 'passive' && candidate.id === 'colosos-herbivore')) return piece;
        herbivores += 1;
        return { ...piece, attackModifier: piece.attackModifier + 1, currentHealth: piece.currentHealth + 1,
          colososMigrationTurn: next.turn };
      }) };
      next = healNexus(next, caster, herbivores);
      next = queueDecision(next, caster, card.id, { kind: 'move', remaining: next.board.filter((piece) => piece.owner === caster && pieceDefinition(piece)?.type === 'unit').length,
        optional: true, distance: 2, reason: 'colosos-migration' });
    } else if (effect.kind === 'passive' && effect.id === 'colosos-stampede') {
      next = queueDecision(next, caster, card.id, { kind: 'move', remaining: next.board.filter((piece) => piece.owner === caster
        && pieceDefinition(piece)?.effects.some((candidate) => candidate.kind === 'passive' && candidate.id === 'colosos-herbivore')).length,
        optional: true, distance: 2, reason: 'colosos-stampede' });
    } else if (effect.kind === 'passive' && effect.id === 'colosos-pack-hunt' && targetPiece && targetPiece.owner !== caster) {
      const hunters = next.board.filter((piece) => piece.owner === caster && distance(piece.position, targetPiece.position) === 1
        && pieceDefinition(piece)?.effects.some((candidate) => candidate.kind === 'passive' && candidate.id === 'colosos-hunter'));
      for (const hunter of hunters) {
        const victim = next.board.find((piece) => piece.instanceId === targetPiece.instanceId);
        if (!victim) break;
        next = damagePiece(next, victim.instanceId, currentAttack(next, hunter), caster, 'colosos-pack-hunt', hunter.position, card);
      }
    } else if (effect.kind === 'passive' && effect.id === 'colosos-hide' && targetPiece?.owner === caster) {
      next = updatePiece(next, targetPiece.instanceId, (piece) => ({ ...piece, statuses: [...piece.statuses, { kind: 'hidden', expiresOnTurn: next.turn + 2 }] }));
      if (pieceDefinition(targetPiece)?.effects.some((candidate) => candidate.kind === 'passive' && candidate.id === 'colosos-hatchling') || pieceDefinition(targetPiece)?.subtype?.includes('Mamífero')) draws += 1;
    } else if (effect.kind === 'passive' && effect.id === 'colosos-amber-lock' && targetPiece && targetPiece.owner !== caster) {
      next = updatePiece(next, targetPiece.instanceId, (piece) => ({ ...piece, statuses: [...piece.statuses, { kind: 'ambered', expiresOnTurn: next.turn + 4 }] }));
    } else if (effect.kind === 'passive' && effect.id === 'colosos-edge-kill' && targetPiece && targetPiece.owner !== caster) {
      if ([0, BOARD_SIZE - 1].includes(targetPiece.position.x) || [0, BOARD_SIZE - 1].includes(targetPiece.position.y))
        next = destroyPiece(next, targetPiece.instanceId, caster, 'colosos-mosasaur', undefined, card);
    } else if (effect.kind === 'passive' && effect.id === 'colosos-sacrifice-buff' && targetPiece?.owner === caster) {
      const prey = alliesBeside(next, targetPiece);
      next = prey.length === 1 ? feedPredator(next, targetPiece.instanceId, prey[0]!)
        : queueDecision(next, caster, card.id, { kind: 'ally', remaining: 1, optional: false, reason: 'law-prey',
          candidateIds: prey.map((piece) => piece.instanceId), actorPieceId: targetPiece.instanceId });
    } else if (effect.kind === 'passive' && effect.id === 'colosos-extinction') {
      next = { ...next, extinction: next.extinction
        ? { ...next.extinction, remaining: Math.max(1, next.extinction.remaining - 1) }
        : { owner: caster, remaining: effect.value ?? 3 } };
    } else if (effect.kind === 'passive' && effect.id === 'horde-spend-refresh-attacks') {
      const paid = spendTrophies(next, caster, effect.value ?? 5);
      if (paid) next = { ...paid, board: paid.board.map((piece) => piece.owner === caster && piece.attackedOnTurn === paid.turn
        ? { ...piece, attackedThisTurn: false } : piece) };
    } else if (effect.kind === 'passive' && effect.id === 'horde-draw-per-threshold') {
      draws += Math.max(1, hordeThresholdCount(next, caster));
    } else if (effect.kind === 'passive' && effect.id === 'horde-burn-spoils-heal') {
      const consumed = (next.spoils ?? []).length;
      next = healNexus({ ...next, spoils: [] }, caster, consumed * (effect.value ?? 2));
    } else if (effect.kind === 'passive' && effect.id === 'horde-war-cry') {
      const player = next.players[caster];
      const previous = player.hordeWarCryTurn === next.turn ? player.hordeWarCryBonus ?? 0 : 0;
      const amount = hordeThresholdCount(next, caster) >= 2 ? 2 : 1;
      next = withPlayer(next, caster, { ...player, hordeWarCryTurn: next.turn, hordeWarCryBonus: previous + amount });
    } else if (effect.kind === 'passive' && effect.id === 'horde-double-trophies-this-turn') {
      next = withPlayer(next, caster, { ...next.players[caster], hordeDoubleTrophiesTurn: next.turn });
    } else if (effect.kind === 'passive' && effect.id === 'corsair-choose-mist') {
      next = queueDecision(next, caster, card.id, { kind: 'mist', remaining: effect.value ?? 2, optional: true });
    } else if (effect.kind === 'passive' && effect.id === 'corsair-boarding' && targetPiece?.owner === caster) {
      // Abordaje entre Brumas: +2 Ataque hasta el final del turno y, si quieres, una casilla de movimiento.
      next = updatePiece(next, targetPiece.instanceId, (piece) => ({ ...piece, attackModifier: piece.attackModifier + (effect.value ?? 2) }));
      next = queueDecision(next, caster, card.id, { kind: 'move', remaining: 1, optional: true, distance: 1, onlyPieceId: targetPiece.instanceId, reason: 'corsair-boarding' });
    } else if (effect.kind === 'passive' && effect.id === 'corsair-signal' && targetPiece?.owner === caster) {
      // Señal de la Campana: +2 Ataque hasta el final del turno y Niebla en su casilla.
      next = updatePiece(next, targetPiece.instanceId, (piece) => ({ ...piece, attackModifier: piece.attackModifier + (effect.value ?? 2) }));
      next = { ...next, mist: createMist(next.mist ?? [], targetPiece.position, caster) };
    } else if (effect.kind === 'passive' && effect.id === 'corsair-escape' && targetPiece?.owner === caster) {
      // Escape entre Arrecifes: hasta dos casillas; la Niebla se crea al llegar. No recupera su ataque.
      next = queueDecision(next, caster, card.id, { kind: 'move', remaining: 1, optional: false, distance: effect.value ?? 2, onlyPieceId: targetPiece.instanceId, reason: 'corsair-escape' });
    } else if (effect.kind === 'passive' && effect.id === 'corsair-mist-under-own-units') {
      // La Última Travesía: Niebla bajo cada unidad propia que siga en pie.
      for (const piece of next.board.filter((candidate) => candidate.owner === caster && pieceDefinition(candidate)?.type === 'unit')) {
        next = { ...next, mist: createMist(next.mist ?? [], piece.position, caster) };
      }
    } else if (effect.kind === 'passive' && effect.id === 'dwarf-open-gates-move' && targetPiece?.owner === caster) {
      // Abrir las Puertas: abre hasta dos puertas propias cerradas (las más cercanas a la elegida) y le da +1 de Movimiento.
      const opened = new Set((next.gates ?? []).filter((gate) => gate.owner === caster && !gate.open)
        .sort((a, b) => distance(a.position, targetPiece.position) - distance(b.position, targetPiece.position) || a.id.localeCompare(b.id))
        .slice(0, effect.value ?? 2).map((gate) => gate.id));
      next = { ...next, gates: (next.gates ?? []).map((gate) => opened.has(gate.id) ? { ...gate, open: true } : gate) };
      next = updatePiece(next, targetPiece.instanceId, (piece) => ({ ...piece, movementModifier: (piece.movementModifier ?? 0) - 1 }));
    } else if (effect.kind === 'passive' && effect.id === 'choose-allies-shield') {
      // Cerco de Escudos: dos aliadas elegidas ganan escudo.
      next = queueDecision(next, caster, card.id, { kind: 'ally', remaining: 2, optional: false, reason: 'ally-shield', amount: effect.value ?? 2 });
    } else if (effect.kind === 'passive' && effect.id === 'dwarf-safe-path' && targetPiece?.owner === caster) {
      // Camino Seguro: escudo y una casilla de movimiento.
      next = grantShield(next, targetPiece.instanceId, effect.value ?? 1);
      next = queueDecision(next, caster, card.id, { kind: 'move', remaining: 1, optional: false, distance: 1, onlyPieceId: targetPiece.instanceId, reason: 'dwarf-safe-path' });
    } else if (effect.kind === 'passive' && effect.id === 'dwarf-oath' && targetPiece?.owner === caster) {
      // Juramento del Portero: +1/+2 permanente; roba si está junto a una puerta propia.
      next = updatePiece(next, targetPiece.instanceId, (piece) => ({ ...piece,
        attackModifier: piece.attackModifier + 1, permanentAttackBonus: (piece.permanentAttackBonus ?? 0) + 1,
        currentHealth: piece.currentHealth + 2, permanentHealthBonus: (piece.permanentHealthBonus ?? 0) + 2 }));
      if ((next.gates ?? []).some((gate) => gate.owner === caster && distance(gate.position, targetPiece.position) === 1)) next = resolveDrawAndDiscard(next, caster, 1, 0);
    } else if (effect.kind === 'passive' && effect.id === 'repair-target-structure' && targetPiece?.owner === caster) {
      // La Puerta Resiste: repara la estructura elegida.
      next = healPiece(next, targetPiece.instanceId, effect.value ?? 3);
    } else if (effect.kind === 'passive' && effect.id === 'target-move-until-end' && targetPiece?.owner === caster) {
      // Rumbo al Horizonte: Movimiento extra hasta el final del turno.
      next = updatePiece(next, targetPiece.instanceId, (piece) => ({ ...piece, movementModifier: (piece.movementModifier ?? 0) - (effect.value ?? 2) }));
    } else if (effect.kind === 'passive' && effect.id === 'ally-reposition' && targetPiece?.owner === caster) {
      // Vuelta entre Hierbas: mueve hasta dos casillas; no recupera su ataque.
      next = queueDecision(next, caster, card.id, { kind: 'move', remaining: 1, optional: false, distance: effect.value ?? 2, onlyPieceId: targetPiece.instanceId });
    } else if (effect.kind === 'passive' && effect.id === 'grant-retreat-turn' && targetPiece?.owner === caster) {
      // Retirada Fingida: +1 de Ataque y Retirada hasta el final del turno.
      next = updatePiece(next, targetPiece.instanceId, (piece) => ({ ...piece, attackModifier: piece.attackModifier + (effect.value ?? 1), grantedRetreatTurn: next.turn }));
    } else if (effect.kind === 'passive' && effect.id === 'slow-target' && targetPiece && targetPiece.owner !== caster) {
      // Cerrar el Pasaje: pierde Movimiento hasta el final de su próximo turno (nunca baja de 0).
      next = updatePiece(next, targetPiece.instanceId, (piece) => ({ ...piece, movementModifier: (piece.movementModifier ?? 0) + (effect.value ?? 2) }));
    } else if (effect.kind === 'passive' && effect.id === 'allies-pierce-until-end') {
      // La Gran Embestida: tus unidades ganan Perforar hasta el final del turno (las palabras prestadas caducan al cerrar el turno).
      next = { ...next, board: next.board.map((piece) => piece.owner === caster && pieceDefinition(piece)?.type === 'unit' && !piece.grantedKeywords?.includes('pierce')
        ? { ...piece, grantedKeywords: [...(piece.grantedKeywords ?? []), 'pierce'] } : piece) };
    } else if (effect.kind === 'passive' && effect.id === 'horde-sacrifice-buff-orcs' && targetPiece?.owner === caster) {
      // Carne para la Horda: destruye la aliada elegida; hasta dos Orcos aliados ganan +2/+2 permanente.
      next = destroyPiece(next, targetPiece.instanceId, caster, card.vfx.impactEffect, undefined, card);
      next = queueDecision(next, caster, card.id, { kind: 'ally', remaining: 2, optional: true, reason: 'orc-buff', amount: effect.value ?? 2 });
    } else if (effect.kind === 'passive' && effect.id === 'horde-last-charge') {
      // La Última Carga: quema todos los Trofeos; +1 de Ataque por cada 3 y Perforar para todas, este turno.
      const burnt = next.players[caster].trophies ?? 0;
      next = withPlayer(next, caster, { ...next.players[caster], trophies: 0 });
      const bonus = Math.floor(burnt / 3);
      next = { ...next, board: next.board.map((piece) => piece.owner === caster && pieceDefinition(piece)?.type === 'unit'
        ? { ...piece, attackModifier: piece.attackModifier + bonus,
          grantedKeywords: piece.grantedKeywords?.includes('pierce') ? piece.grantedKeywords : [...(piece.grantedKeywords ?? []), 'pierce'] }
        : piece) };
    } else if (effect.kind === 'passive' && effect.id === 'allies-move-until-end') {
      // El Gran Galope: tus unidades ganan Movimiento hasta el final del turno.
      next = addAlliesMovement(next, caster, effect.value ?? 1);
    } else if (effect.kind === 'passive' && effect.id === 'corsair-heal-if-looted') {
      if (next.players[caster].corsairLootActivatedTurn === next.turn) next = healNexus(next, caster, effect.value ?? 2);
    } else if (effect.kind === 'passive' && effect.id === 'mycelium-power-buff') {
      next = queueDecision(next, caster, card.id, { kind: 'mycelium-power', remaining: 1, optional: false, amount: effect.value ?? 1 });
    } else if (effect.kind === 'passive' && effect.id === 'centaur-power-march') {
      next = { ...next, board: next.board.map((piece) => piece.owner === caster && pieceDefinition(piece)?.type === 'unit'
        ? { ...piece, attackModifier: piece.attackModifier + 1, movementModifier: (piece.movementModifier ?? 0) - 1 } : piece) };
    } else if (effect.kind === 'passive' && effect.id === 'minotaur-power-challenge') {
      next = { ...next, board: next.board.map((piece) => piece.owner === caster && pieceDefinition(piece)?.type === 'unit'
        ? { ...piece, attackModifier: piece.attackModifier + 1, movementModifier: (piece.movementModifier ?? 0) - 1 } : piece) };
    } else if (effect.kind === 'passive' && (effect.id === 'dwarf-spell-gate' || effect.id === 'dwarf-spell-gates-optional')) {
      next = queueDecision(next, caster, card.id, { kind: 'gate', remaining: effect.value ?? 1, optional: effect.id === 'dwarf-spell-gates-optional' });
    } else if (effect.kind === 'grant-formation' && targetPiece) {
      // A la Pica premia a quien ya formaba; el Tambor del Último Relevo, no.
      const extra = hasFormation(targetPiece) ? effect.repeatHealth ?? 0 : 0;
      next = updatePiece(next, targetPiece.instanceId, (piece) => ({ ...piece, grantedFormation: true,
        currentHealth: piece.currentHealth + extra, permanentHealthBonus: (piece.permanentHealthBonus ?? 0) + extra,
      }));
      next = stabilizeFormation(next);
    } else if (effect.kind === 'heal-unit' && targetPiece) {
      next = healPiece(next, targetPiece.instanceId, effect.amount);
      if (effect.nexusRunoThreshold !== undefined && (next.players[caster].runo ?? 0) >= effect.nexusRunoThreshold) next = healNexus(next, caster, effect.amount);
    } else if (effect.kind === 'silence-unit' && targetPiece) {
      next = silencePiece(next, targetPiece.instanceId, 1);
    } else if (effect.kind === 'mine-structure' && targetPiece) {
      const center = targetPiece.position;
      const shield = targetPiece.statuses.find((status) => status.kind === 'shielded');
      const reduction = pieceDefinition(targetPiece)?.effects.find((candidate) => candidate.kind === 'passive' && candidate.id === 'first-damage-reduction');
      const lethal = targetPiece.currentHealth + (shield?.amount ?? 0) + (reduction?.kind === 'passive' && targetPiece.reductionUsedOnTurn !== next.turn ? reduction.value ?? 1 : 0);
      next = damagePiece(next, targetPiece.instanceId, lethal, caster, card.vfx.impactEffect, undefined, card);
      for (const victim of next.board.filter((piece) => pieceDefinition(piece)?.type === 'unit' && distance(piece.position, center) === 1)) next = damagePiece(next, victim.instanceId, effect.splash, caster, card.vfx.impactEffect, center, card);
    } else if (effect.kind === 'boost-discharge') {
      next = withPlayer(next, caster, { ...next.players[caster], dischargeDamageBonusThisTurn: (next.players[caster].dischargeDamageBonusThisTurn ?? 0) + effect.amount });
    } else if (effect.kind === 'forbid-own-attacks') {
      next = withPlayer(next, caster, { ...next.players[caster], attacksForbiddenThisTurn: true });
    } else if (effect.kind === 'rocroi') {
      next = withPlayer(next, caster, { ...next.players[caster], formationInvulnerableTurn: next.turn, rocroiEndDamage: (next.players[caster].rocroiEndDamage ?? 0) + 2 });
    } else if (effect.kind === 'formation-march' || effect.kind === 'formation-protection') {
      for (const unit of next.board.filter((piece) => piece.owner === caster && hasFormation(piece) && formationActive(next, piece))) {
        if (effect.kind === 'formation-march') next = updatePiece(next, unit.instanceId, (piece) => ({ ...piece, formationMarch: true, movedThisTurn: false, attackedThisTurn: false }));
        else next = updatePiece(next, unit.instanceId, (piece) => ({ ...piece, statuses: [
          ...piece.statuses.filter((status) => status.kind !== 'shielded' && status.kind !== 'anchored'),
          { kind: 'shielded', amount: Math.max(effect.amount, piece.statuses.find((status) => status.kind === 'shielded')?.amount ?? 0) },
          { kind: 'anchored', expiresOnTurn: next.turn + 2 },
        ] }));
      }
    } else if (effect.kind === 'choose-formation') {
      next = queueDecision(next, caster, card.id, { kind: 'formation', remaining: effect.count, optional: false });
    } else if (effect.kind === 'choose-moves') {
      next = queueDecision(next, caster, card.id, { kind: 'move', remaining: effect.count, optional: true, distance: effect.distance,
        ...(effect.shield ? { reason: 'escorted-move', amount: effect.shield } : {}) });
    } else if (effect.kind === 'passive' && effect.id.startsWith('leader-')) {
      next = resolveLeaderPower(next, caster, effect.id, effect.value ?? 1, LEADER_TOOLS);
    } else if (effect.kind === 'choose-sinks') {
      next = queueDecision(next, caster, card.id, { kind: 'sink', remaining: effect.count, optional: true, adjacent: effect.adjacent });
    } else if (effect.kind === 'choose-line') {
      next = queueDecision(next, caster, card.id, { kind: 'line', remaining: 1, optional: false, amount: effect.amount, enemiesOnly: effect.enemiesOnly, unitsOnly: effect.unitsOnly, rowsOnly: effect.rowsOnly });
    } else if (effect.kind === 'passive' && effect.id === 'draw-own-casualties') {
      draws += alliedUnitIdsAtCast.filter((id) => !next.board.some((piece) => piece.instanceId === id)).length;
    } else if (effect.kind === 'damage-enemy-nexus') {
      next = damageEnemyNexus(next, caster, effect.amount, card, caster);
    } else if (effect.kind === 'passive' && effect.id === 'gain-runo-per-spell') {
      next = gainRuno(next, caster, next.players[caster].spellsCastThisTurn);
    } else if (effect.kind === 'gain-runo') {
      next = gainRuno(next, caster, effect.amount);
    } else if (effect.kind === 'sink-low-health') {
      for (const victim of next.board.filter((piece) => piece.owner !== caster && pieceDefinition(piece)?.type === 'unit' && piece.currentHealth <= effect.maximumHealth)) {
        next = sinkUnit(next, victim);
      }
      next = stabilizeFormation(next);
    } else if (effect.kind === 'grant-petardazo-all') {
      next = grantPetardazoAll(next, caster);
    } else if (effect.kind === 'sink' && targetPiece) {
      next = stabilizeFormation(sinkUnit(next, targetPiece));
    } else if (effect.kind === 'damage') {
      const victim = targetPiece ?? (card.type === 'unit' && effect.target === 'enemy-piece'
        ? next.board.find((p) => p.owner !== caster && pieceDefinition(p)?.type === 'unit')
        : undefined);
      if (!victim) continue;
      const bonus = frozenAtCast
        ? card.effects.find((candidate) => candidate.kind === 'passive' && candidate.id === 'frozen-bonus-damage')
        : undefined;
      // Marea — la sal escuece sobre lo ya abierto: si el objetivo llega herido
      // (menos Vida de la que tiene la carta), el daño sube.
      const targetDefinition = pieceDefinition(victim);
      const alreadyWounded = targetDefinition ? victim.currentHealth < maximumPieceHealth(victim) : false;
      const woundBonus = alreadyWounded
        ? card.effects.find((candidate) => candidate.kind === 'passive' && candidate.id === 'bonus-damage-wounded-target')
        : undefined;
      const chargeMarker = card.effects.find((candidate) => candidate.kind === 'passive' && candidate.id === 'minotaur-spell-charge-bonus');
      const chargeBonus = chargeMarker && next.board.some((piece) => piece.owner === caster && piece.chargedOnTurn === next.turn && pieceDefinition(piece)?.type === 'unit') ? chargeMarker : undefined;
      const marchMarker = card.effects.find((candidate) => candidate.kind === 'passive' && candidate.id === 'centaur-spell-march-bonus');
      const marchBonus = marchMarker && next.board.some((piece) => piece.owner === caster && piece.ownMoveOnTurn === next.turn && pieceDefinition(piece)?.type === 'unit') ? marchMarker : undefined;
      // Emboscada del Faro: un punto más si el objetivo está en Niebla.
      const ambush = card.effects.find((candidate) => candidate.kind === 'passive' && candidate.id === 'corsair-ambush-mist');
      const ambushBonus = ambush?.kind === 'passive' && inMist(next, victim.position) ? ambush.value ?? 1 : 0;
      const bonusDamage = ambushBonus + (bonus?.kind === 'passive' ? bonus.value ?? 0 : 0)
        + (woundBonus?.kind === 'passive' ? woundBonus.value ?? 0 : 0)
        + (chargeBonus?.kind === 'passive' ? chargeBonus.value ?? 1 : 0)
        + (marchBonus?.kind === 'passive' ? marchBonus.value ?? 1 : 0);
      const before = victim.currentHealth;
      next = damagePiece(next, victim.instanceId, effect.amount + bonusDamage, caster, card.vfx.impactEffect, undefined, card);
      damageDealt += Math.min(effect.amount + bonusDamage, before);
    } else if (effect.kind === 'damage-all-enemies') {
      const enemy = opponentOf(caster);
      for (const piece of next.board.filter(
        (candidate) => (candidate.owner === enemy || effect.includeAllies) && pieceDefinition(candidate)?.type === 'unit',
      )) {
        const before = piece.currentHealth;
        next = damagePiece(next, piece.instanceId, effect.amount, caster, card.vfx.impactEffect, undefined, card);
        damageDealt += Math.min(effect.amount, before);
        if (effect.scorch) {
          const expiresOnTurn = state.turn + 2;
          next = {
            ...next,
            tileEffects: [
              ...next.tileEffects.filter((tile) => tile.position.x !== piece.position.x || tile.position.y !== piece.position.y),
              { kind: 'scorched', position: piece.position, sourceOwner: caster, expiresOnTurn },
            ],
          };
        }
      }
    } else if (effect.kind === 'destroy-all-enemy-structures') {
      const enemy = opponentOf(caster);
      const structures = next.board.filter((piece) => piece.owner === enemy && pieceDefinition(piece)?.type === 'structure');
      let gainedEssence = 0;
      for (const structure of structures) {
        gainedEssence += pieceDefinition(structure)?.resistance ?? 0;
        next = damagePiece(next, structure.instanceId, structure.currentHealth, caster, card.vfx.impactEffect, undefined, card);
      }
      if (effect.gainEssencePerResistance && gainedEssence > 0) {
        const player = next.players[caster];
        const newResources = Array.from({ length: gainedEssence }, (_, index) => ({
          instanceId: `${caster}-void-essence-${next.nextId + index}`,
          cardId: card.id, faction: card.faction, exhausted: false,
        }));
        next = { ...next, nextId: next.nextId + gainedEssence };
        next = withPlayer(next, caster, { ...player, resources: [...player.resources, ...newResources] });
      }
    } else if (effect.kind === 'freeze' && targetPiece) {
      next = addStatus(next, targetPiece.instanceId, effect.duration);
      next = applySialuDraw(next, caster, targetPiece.instanceId);
    } else if (effect.kind === 'passive' && effect.id === 'freeze-all-enemies') {
      // Eclipse del Dragón (Jade): congela TODAS las unidades enemigas a la vez.
      const duration = effect.value ?? 1;
      for (const enemy of next.board.filter(
        (piece) => piece.owner !== caster && pieceDefinition(piece)?.type === 'unit',
      )) {
        next = addStatus(next, enemy.instanceId, duration);
      }
    } else if (effect.kind === 'buff-automata') {
      next = windUpAutomata(next, caster, effect.attack);
      if (effect.health) {
        const extra = effect.health;
        for (const piece of next.board.filter((candidate) => candidate.owner === caster && isAutomaton(candidate))) {
          next = updatePiece(next, piece.instanceId, (target) => ({
            ...target,
            currentHealth: target.currentHealth + extra,
            permanentHealthBonus: (target.permanentHealthBonus ?? 0) + extra,
          }));
        }
      }
    } else if (effect.kind === 'restore-structures') {
      next = {
        ...next,
        board: next.board.map((piece) => {
          if (piece.owner !== caster) return piece;
          // Hasta su máximo de verdad: contra la carta impresa, a las de Torvald les quitaba el punto de más.
          return pieceDefinition(piece)?.type === 'structure' ? { ...piece, currentHealth: Math.max(piece.currentHealth, maximumPieceHealth(piece)) } : piece;
        }),
      };
    } else if (effect.kind === 'push-target' && targetPiece) {
      next = announcePushes(next, stabilizeFormation(pushOne(next, caster, targetPiece.instanceId, effect.amount, effect.toward ?? 'away')), card.faction);
    } else if (effect.kind === 'push-all-enemies') {
      const pushed = pushAll(next, caster, effect.amount, effect.toward, stabilizeFormation);
      next = announcePushes(next, pushed.state, card.faction);
      if (effect.stunIfBlocked) {
        // Las que no tuvieron hueco donde ir quedan aturdidas: el remolino no
        // las mueve, pero tampoco las deja atacar.
        for (const blockedId of pushed.blocked) {
          next = stunPiece(next, blockedId);
        }
      }
    } else if (effect.kind === 'stun' && targetPiece) {
      next = stunPiece(next, targetPiece.instanceId, caster);
    } else if (effect.kind === 'passive' && effect.id === 'target-shield' && targetPiece?.owner === caster) {
      const amount = effect.value ?? 1;
      next = grantShield(next, targetPiece.instanceId, amount);
      next = enqueue(next, {
        type: 'shield', actorId: caster, targetId: targetPiece.instanceId,
        to: targetPiece.position, amount, effectId: 'linen-wrap', durationMs: 300,
      });
    } else if (effect.kind === 'grant-keyword' && effect.keyword === 'guard' && targetPiece?.owner === caster) {
      // Guardia protege en el turno del rival: si se borrara al acabar el propio, no serviría de nada.
      next = updatePiece(next, targetPiece.instanceId, (piece) => ({ ...piece, grantedGuard: effect.permanent || piece.grantedGuard === 'permanent' ? 'permanent' : 'round' }));
    } else if (effect.kind === 'grant-keyword' && targetPiece?.owner === caster) {
      const keyword = effect.keyword;
      next = updatePiece(next, targetPiece.instanceId, (piece) => ({
        ...piece,
        grantedKeywords: piece.grantedKeywords?.includes(keyword)
          ? piece.grantedKeywords
          : [...(piece.grantedKeywords ?? []), keyword],
      }));
    } else if (effect.kind === 'scorch' && initialTarget) {
      const expiresOnTurn = state.turn + Math.max(1, effect.duration) * 2;
      next = {
        ...next,
        tileEffects: [
          ...next.tileEffects.filter(
            (tile) => tile.position.x !== initialTarget.position.x || tile.position.y !== initialTarget.position.y,
          ),
          { kind: 'scorched', position: initialTarget.position, sourceOwner: caster, expiresOnTurn },
        ],
      };
    } else if (effect.kind === 'draw') {
      if (scried) next = drawAfterScry(next, caster, card.id, effect.amount);
      else draws += effect.amount;
    } else if (effect.kind === 'discard') {
      // El descarte de un hechizo puede ser un coste propio o un castigo al
      // rival. Antes se acumulaba todo como coste propio y `target` se
      // ignoraba: un Diezmo de Sangre te vaciaba a ti la mano en vez de a tu
      // rival. Las unidades ya distinguían los dos casos; los hechizos no.
      if (effect.target === 'enemy-hand') {
        next = resolveDrawAndDiscard(next, opponentOf(caster), 0, effect.amount);
      } else {
        discards += effect.amount;
      }
    } else if (effect.kind === 'slow-all-enemies') {
      const enemyId = opponentOf(caster);
      next = {
        ...next,
        board: next.board.map((piece) =>
          piece.owner === enemyId
            ? { ...piece, movementModifier: (piece.movementModifier ?? 0) + effect.amount }
            : piece,
        ),
      };
    } else if (effect.kind === 'destroy-strongest-enemy') {
      // La más peligrosa, no la primera: el Ataque manda, y el id desempata
      // para que la misma partida se resuelva siempre igual.
      const victim = strongestEnemy(next, caster);
      if (victim) {
        next = destroyPiece(next, victim.instanceId, caster, card.vfx.impactEffect, undefined, card);
      }
    } else if (effect.kind === 'damage-all-enemies-by-sun-count') {
      // Cuenta de los Días / poder de Itzpapálotl (Quinto Sol).
      const raw = next.players[caster].sunCount ?? 0;
      const amount = effect.cap !== undefined ? Math.min(raw, effect.cap) : raw;
      if (amount > 0) {
        for (const piece of next.board.filter(
          (candidate) => candidate.owner !== caster && pieceDefinition(candidate)?.type === 'unit',
        )) {
          next = damagePiece(next, piece.instanceId, amount, caster, card.vfx.impactEffect, undefined, card);
        }
      }
    } else if (effect.kind === 'conditional-damage-all-enemies') {
      // Ofrenda de Fuego (Samsara): más daño si ya murió una unidad propia este turno.
      const amount = (next.players[caster].unitsDiedThisTurn ?? 0) > 0 ? effect.deathAmount : effect.baseAmount;
      for (const piece of next.board.filter(
        (candidate) => candidate.owner !== caster && pieceDefinition(candidate)?.type === 'unit',
      )) {
        next = damagePiece(next, piece.instanceId, amount, caster, card.vfx.impactEffect, undefined, card);
      }
    } else if (effect.kind === 'alba-gesta' && targetPiece) {
      next = grantChampionGesta(next, targetPiece.instanceId);
    } else if (effect.kind === 'alba-oath' && targetPiece) {
      // Señalas a quien jura; si tiene a más de una al lado, eliges a quién.
      const wards = alliesBeside(next, targetPiece);
      next = wards.length === 1 ? swearSolemnOath(next, targetPiece.instanceId, wards[0]!.instanceId)
        : queueDecision(next, caster, card.id, { kind: 'ally', remaining: 1, optional: false, reason: 'solemn-oath',
          actorPieceId: targetPiece.instanceId, adjacent: true, anchor: targetPiece.position, excludePieceId: targetPiece.instanceId });
    } else if (effect.kind === 'alba-swap-guard' && targetPiece) {
      const partners = alliesBeside(next, targetPiece);
      next = partners.length === 1 ? swapGuards(next, targetPiece.instanceId, partners[0]!.instanceId)
        : queueDecision(next, caster, card.id, { kind: 'ally', remaining: 1, optional: false, reason: 'guard-swap',
          actorPieceId: targetPiece.instanceId, adjacent: true, anchor: targetPiece.position, excludePieceId: targetPiece.instanceId });
    } else if (effect.kind === 'alba-bounce-draw' && targetPiece?.owner === caster) {
      const nextId = next.nextId;
      next = stabilizeFormation({ ...next, nextId: nextId + 1, board: next.board.filter((piece) => piece.instanceId !== targetPiece.instanceId) });
      next = withPlayer(next, caster, { ...next.players[caster], hand: [...next.players[caster].hand, { instanceId: `${targetPiece.instanceId}-ret-${nextId}`, cardId: targetPiece.cardId }] });
      draws += 1;
    } else if (effect.kind === 'alba-gesta-strike' && targetPiece && targetPiece.owner !== caster) {
      const champion = mostRenowned(next, caster);
      if (champion) next = damagePiece(next, targetPiece.instanceId, champion.attack, caster, card.vfx.impactEffect, champion.piece.position, card);
    } else if (effect.kind === 'alba-heal-all') {
      for (const ally of next.board.filter((p) => p.owner === caster && pieceDefinition(p)?.type === 'unit')) {
        next = healPiece(next, ally.instanceId, effect.amount);
      }
      if (effect.nexusHeal > 0) next = healNexus(next, caster, effect.nexusHeal);
    } else if (effect.kind === 'alba-consejo') {
      draws += next.board.filter((piece) => piece.owner === caster && isAlbaChampion(pieceDefinition(piece))).length >= 3 ? 3 : 2;
    } else if (effect.kind === 'alba-march') {
      next = addAlliesMovement(next, caster, effect.amount);
    } else if (effect.kind === 'grillete-execute' && targetPiece && targetPiece.owner !== caster) {
      if (targetPiece.currentHealth <= effect.maxHealth) next = destroyPiece(next, targetPiece.instanceId, caster, card.vfx.impactEffect, undefined, card);
    } else if (effect.kind === 'grillete-bribe' && targetPiece && targetPiece.owner !== caster) {
      next = desertTo(next, targetPiece.instanceId, caster);
    } else if (effect.kind === 'grillete-backstab' && targetPiece && targetPiece.owner !== caster) {
      next = damagePiece(next, targetPiece.instanceId, effect.amount, caster, card.vfx.impactEffect, undefined, card);
    } else if (effect.kind === 'grillete-rumor') {
      next = withPlayer(next, caster, { ...next.players[caster], rumorMotinTurn: next.turn });
    } else if (effect.kind === 'grillete-ambush') {
      next = queueDecision(next, caster, card.id, { kind: 'deploy', remaining: 1, optional: false, reason: 'ambush', candidateIds: ambushers(next, caster) });
    } else if (effect.kind === 'grillete-mark' && targetPiece && targetPiece.owner !== caster) {
      next = damagePiece(next, targetPiece.instanceId, 1, caster, card.vfx.impactEffect, undefined, card);
      next = updatePiece(next, targetPiece.instanceId, (piece) => ({ ...piece, huntedOnTurn: next.turn }));
    } else if (effect.kind === 'grillete-no-honor' && targetPiece?.owner === caster) {
      next = updatePiece(next, targetPiece.instanceId, (piece) => ({ ...piece, grantedKeywords: [...new Set([...(piece.grantedKeywords ?? []), 'swift-strike' as const, 'pierce' as const])] }));
    } else if (effect.kind === 'grillete-prison-break') {
      const villains = next.players[caster].discard.filter((entry) => CARD_BY_ID[entry.cardId]?.subtype === 'Villano')
        .sort((a, b) => totalCardCost(CARD_BY_ID[b.cardId]!) - totalCardCost(CARD_BY_ID[a.cardId]!)).slice(0, 2);
      if (villains.length > 0) {
        const ids = new Set(villains.map((v) => v.instanceId));
        next = withPlayer(next, caster, {
          ...next.players[caster],
          discard: next.players[caster].discard.filter((d) => !ids.has(d.instanceId)),
          hand: [...next.players[caster].hand, ...villains],
        });
      }
      next = addInfamia(next, caster, 1);
    } else if (effect.kind === 'commander-ysolde-call') {
      next = queueDecision(next, caster, COMMANDER_BY_ID[next.players[caster].commanderId]?.id ?? card.id, { kind: 'deploy', remaining: 1, optional: false,
        reason: 'champion-call', candidateIds: championsToCall(next, caster) });
    } else if (effect.kind === 'commander-corvan-reckoning') {
      const spent = next.players[caster].infamia ?? 0;
      if (spent > 0) {
        next = withPlayer(next, caster, { ...next.players[caster], infamia: Math.min(spent, CORVAN_KEEPS) });
        if (targetPiece && targetPiece.owner !== caster) {
          next = damagePiece(next, targetPiece.instanceId, spent, caster, card.vfx.impactEffect, undefined, card);
        }
      }
    } else if (effect.kind === 'return-fallen-allies') {
      // Karma (Samsara): recupera TODAS las unidades propias muertas este turno, con bono.
      // Las que ya volvieron por su cuenta (Renacer) no están en el descarte: ninguna carta vuelve dos veces.
      const fell = new Set(next.players[caster].unitsDiedThisTurnLog ?? []);
      const fallen = next.players[caster].discard.filter((entry) => fell.has(entry.instanceId));
      if (fallen.length > 0) {
        const revived = fallen.map(({ cardId, renacerSpent }, index) => ({
          instanceId: `karma-${next.turn}-${index}-${cardId}`,
          cardId,
          bonusAttack: effect.bonus,
          bonusHealth: effect.bonus,
          ...(renacerSpent ? { renacerSpent } : {}),
        }));
        next = withPlayer(next, caster, {
          ...next.players[caster],
          discard: next.players[caster].discard.filter((entry) => !fell.has(entry.instanceId)),
          hand: [...next.players[caster].hand, ...revived],
          unitsDiedThisTurnLog: [],
        });
      }
    } else if (effect.kind === 'passive' && effect.id === 'gain-hybris') {
      // Hybris (hechizo, Olimpo): sube el contador directamente, sin pasar por el Nexo enemigo.
      next = withPlayer(next, caster, { ...next.players[caster], hybris: (next.players[caster].hybris ?? 0) + (effect.value ?? 1) });
    } else if (effect.kind === 'passive' && effect.id === 'gain-infamia') {
      next = addInfamia(next, caster, effect.value ?? 1);
    } else if (effect.kind === 'reset-hybris-and-heal') {
      // Poder de Némesis: cura tanta Vida como Hybris borra.
      const current = next.players[caster].hybris ?? 0;
      if (current > 0) {
        next = withPlayer(next, caster, { ...next.players[caster], hybris: 0 });
        next = healNexus(next, caster, current);
      }
    } else if (effect.kind === 'buff-all-allies-permanent') {
      // Hybris (hechizo, Olimpo): +N/+N permanentes a toda la mesa propia.
      for (const piece of next.board.filter(
        (candidate) => candidate.owner === caster && pieceDefinition(candidate)?.type === 'unit',
      )) {
        next = updatePiece(next, piece.instanceId, (target) => growForever(target, effect.amount));
      }
    } else if (effect.kind === 'passive' && effect.id === 'infect-target' && targetPiece && targetPiece.owner !== caster) {
      // Mordisco Infeccioso (Plaga): infecta al mismo objetivo al que ya se
      // le ha hecho daño. Si el daño lo mató, no queda a quién infectar.
      if (next.board.some((piece) => piece.instanceId === targetPiece.instanceId)) {
        next = addInfection(next, targetPiece.instanceId, caster);
      }
    } else if (effect.kind === 'passive' && effect.id === 'infect-all-enemies') {
      // Niebla Infecciosa, Plaga que no Cesa, poder de Kessra (Plaga).
      next = infectAllEnemies(next, caster);
    } else if (effect.kind === 'passive' && effect.id === 'damage-all-infected-enemies') {
      // Plaga que no Cesa / poder de Kessra: daño extra a TODAS las
      // unidades enemigas ya Infectadas en este momento (incluidas las que
      // el propio hechizo acaba de infectar un instante antes).
      const amount = effect.value ?? 1;
      for (const piece of next.board.filter(
        (candidate) => candidate.owner !== caster && candidate.statuses.some((status) => status.kind === 'infected'),
      )) {
        next = damagePiece(next, piece.instanceId, amount, caster, card.vfx.impactEffect, undefined, card);
      }
    } else if (effect.kind === 'claim-mandate') {
      // Jade: el Mandato Celestial pasa a manos de quien lanza la carta,
      // arrebatándoselo al rival si lo tenía. Mandato Revocado premia
      // arrebatarlo de verdad con cartas extra.
      const rivalHeldIt = next.mandate !== undefined && next.mandate !== caster;
      next = { ...next, mandate: caster };
      if (rivalHeldIt && effect.bonusDrawIfRivalHeld) {
        next = resolveDrawAndDiscard(next, caster, effect.bonusDrawIfRivalHeld, 0);
      }
    } else if (effect.kind === 'return-graveyard-renacer') {
      // Poder de Indrayani: recupera del cementerio TODA carta con Renacer,
      // haya gastado ya su revivificación o no — le da a la rueda una vuelta
      // más, sin bono de estadísticas (eso ya lo dio Renacer al morir la
      // primera vez).
      const eligible = next.players[caster].discard.filter((entry) => {
        const definition = CARD_BY_ID[entry.cardId];
        return definition?.effects.some((e) => e.kind === 'passive' && e.id === 'revive-on-death');
      });
      if (eligible.length > 0) {
        const eligibleIds = new Set(eligible.map((entry) => entry.instanceId));
        const revivedCards = eligible.map((entry, index) => ({
          instanceId: `indrayani-${next.turn}-${index}-${entry.cardId}`, cardId: entry.cardId,
        }));
        next = withPlayer(next, caster, {
          ...next.players[caster],
          discard: next.players[caster].discard.filter((entry) => !eligibleIds.has(entry.instanceId)),
          hand: [...next.players[caster].hand, ...revivedCards],
        });
      }
    } else if (effect.kind === 'scry') {
      next = queueScry(next, caster, card.id, effect.amount);
      scried = true;
    } else if (effect.kind === 'heal-nexus') {
      next = healNexus(next, caster, effect.amount);
    } else if (effect.kind === 'refresh-move' && targetPiece?.owner === caster) {
      next = updatePiece(next, targetPiece.instanceId, (piece) => ({
        ...piece,
        movedThisTurn: false,
        enteredOnTurn: Math.min(piece.enteredOnTurn, state.turn - 1),
      }));
      next = enqueue(next, {
        type: 'spell', targetId: targetPiece.instanceId, effectId: 'astral-refresh', durationMs: 320,
      });
    } else if (effect.kind === 'refresh-attack' && targetPiece?.owner === caster) {
      // Holmgang: le devuelve el golpe a una unidad que ya había atacado.
      // Mismo patrón que refresh-move, sobre `attackedThisTurn` en vez de
      // `movedThisTurn`.
      next = updatePiece(next, targetPiece.instanceId, (piece) => ({ ...piece, attackedThisTurn: false }));
      next = enqueue(next, {
        type: 'spell', targetId: targetPiece.instanceId, effectId: 'astral-refresh', durationMs: 320,
      });
    } else if (effect.kind === 'splash-weakest-enemy') {
      const enemy = opponentOf(caster);
      const candidates = next.board
        .filter(
          (piece) =>
            piece.owner === enemy &&
            piece.instanceId !== initialTarget?.instanceId &&
            pieceDefinition(piece)?.type === 'unit',
        )
        .sort(
          (left, right) =>
            left.currentHealth - right.currentHealth || left.instanceId.localeCompare(right.instanceId),
        );
      const weakest = candidates[0];
      if (weakest) {
        const before = weakest.currentHealth;
        next = damagePiece(next, weakest.instanceId, effect.amount, caster, card.vfx.impactEffect, undefined, card);
        damageDealt += Math.min(effect.amount, before);
      }
    } else if (effect.kind === 'passive' && effect.id === 'corsair-entry-mist') {
      next = queueDecision(next, caster, card.id, { kind: 'mist', remaining: effect.value ?? 2, optional: true });
    } else if (effect.kind === 'passive' && effect.id === 'entry-damage-strongest') {
      // Poder de Vaelith (Bestiario): mismo id que el disparador de entrada
      // de unidad, cableado también al contexto de hechizo/poder de comandante.
      const victim = strongestEnemy(next, caster);
      if (victim) next = damagePiece(next, victim.instanceId, effect.value ?? 1, caster, card.vfx.impactEffect, undefined, card);
    } else if (effect.kind === 'passive' && effect.id === 'target-petardazo' && targetPiece?.owner === caster) {
      next = updatePiece(next, targetPiece.instanceId, (piece) => ({ ...piece, grantedPetardazo: 'permanent' }));
    } else if (effect.kind === 'passive' && effect.id === 'mycelium-canto' && targetPiece?.owner === caster) {
      // Canto de los Filamentos: la elegida y, si quieres, otra de su red ganan Ataque hasta el final del turno.
      const amount = effect.value ?? 1;
      next = updatePiece(next, targetPiece.instanceId, (piece) => ({ ...piece, attackModifier: piece.attackModifier + amount }));
      next = queueDecision(next, caster, card.id, { kind: 'mycelium', remaining: 1, optional: true, networkSourceId: targetPiece.instanceId, reason: 'mycelium-attack', amount });
    } else if (effect.kind === 'passive' && effect.id === 'mycelium-link' && targetPiece?.owner === caster) {
      // Enlace Vivo: mueve una casilla a la elegida; si acaba conectada, +1/+1 permanente.
      next = queueDecision(next, caster, card.id, { kind: 'move', remaining: 1, optional: false, distance: 1, onlyPieceId: targetPiece.instanceId, reason: 'mycelium-link' });
    } else if (effect.kind === 'passive' && effect.id === 'mycelium-draw-large-network') {
      // Ecos de la Comunidad: roba otra más si alguna red propia tiene tres piezas o más.
      if (next.board.some((piece) => piece.owner === caster && myceliumNetwork(next, piece).length >= 3)) next = resolveDrawAndDiscard(next, caster, effect.value ?? 1, 0);
    } else if (effect.kind === 'passive' && effect.id === 'heal-all-own') {
      // Floración del Valle: cura a todas tus unidades y repara tus estructuras.
      const amount = effect.value ?? 1;
      for (const piece of next.board.filter((candidate) => candidate.owner === caster && candidate.currentHealth < maximumPieceHealth(candidate))) {
        next = healPiece(next, piece.instanceId, amount);
      }
    } else if (effect.kind === 'passive' && effect.id === 'target-attack-until-end' && targetPiece?.owner === caster) {
      next = updatePiece(next, targetPiece.instanceId, (piece) => ({
        ...piece,
        attackModifier: piece.attackModifier + (effect.value ?? 0),
      }));
    } else if (effect.kind === 'passive' && effect.id === 'target-health-permanent' && targetPiece?.owner === caster) {
      next = updatePiece(next, targetPiece.instanceId, (piece) => ({
        ...piece, currentHealth: piece.currentHealth + (effect.value ?? 1),
        permanentHealthBonus: (piece.permanentHealthBonus ?? 0) + (effect.value ?? 1),
      }));
    } else if (effect.kind === 'passive' && effect.id === 'target-permanent-buff' && targetPiece?.owner === caster) {
      // Runa de la Victoria: mismo patrón que la Necrópolis (upkeep-grow-ally),
      // pero disparado por un hechizo con objetivo en vez de al final del
      // turno. El bono de Ataque no caduca porque se acumula en
      // `permanentAttackBonus`, al que vuelve `attackModifier` en cada
      // cambio de turno.
      const value = effect.value ?? 1;
      next = updatePiece(next, targetPiece.instanceId, (piece) => ({
        ...piece,
        attackModifier: piece.attackModifier + value,
        currentHealth: piece.currentHealth + value,
        permanentAttackBonus: (piece.permanentAttackBonus ?? 0) + value,
        permanentHealthBonus: (piece.permanentHealthBonus ?? 0) + value,
      }));
    } else if (effect.kind === 'passive' && effect.id === 'sacrifice-return-buffed' && targetPiece?.owner === caster) {
      // Rueda que Gira (Samsara): destruye a la propia y la trae de vuelta a
      // la mano ya mejorada. Pasa por `damagePiece` (no un simple `filter`)
      // para que dispare los mismos enganches que cualquier otra muerte
      // (cuenta de Samsara, pasiva de Indrayani, Renacer si la carta también
      // lo trae de casa).
      const bonus = effect.value ?? 1;
      const { cardId, instanceId, created, renacerSpent } = targetPiece;
      next = destroyPiece(next, instanceId, caster, card.vfx.impactEffect, undefined, card);
      const { hand } = next.players[caster];
      const reborn = hand.find((entry) => entry.instanceId.startsWith(`${instanceId}-renacer-`));
      if (reborn) {
        // Ya ha vuelto por su propio Renacer: esa misma carta se lleva también este bono, en vez de volver dos veces.
        next = withPlayer(next, caster, { ...next.players[caster], hand: hand.map((entry) => entry === reborn
          ? { ...entry, bonusAttack: (entry.bonusAttack ?? 0) + bonus, bonusHealth: (entry.bonusHealth ?? 0) + bonus } : entry) });
      } else if (!next.board.some((piece) => piece.instanceId === instanceId)) {
        next = leaveDiscard(next, instanceId);
        next = withPlayer(next, caster, {
          ...next.players[caster],
          hand: [...hand, { instanceId: `${instanceId}-rueda-${next.turn}`, cardId, bonusAttack: bonus, bonusHealth: bonus,
            ...(renacerSpent && !created ? { renacerSpent } : {}) }],
        });
      }
    } else if (effect.kind === 'shield-all-allies') {
      // Juramento del Anillo: un escudo para cada unidad propia a la vez.
      for (const piece of next.board.filter(
        (candidate) => candidate.owner === caster && pieceDefinition(candidate)?.type === 'unit',
      )) {
        next = grantShield(next, piece.instanceId, effect.amount);
      }
    } else if (effect.kind === 'buff-all-allies-attack') {
      // Elección del Campo (Hildr): +N de Ataque hasta el final del turno
      // para todas las unidades propias, sin necesitar objetivo.
      for (const piece of next.board.filter(
        (candidate) => candidate.owner === caster && pieceDefinition(candidate)?.type === 'unit',
      )) {
        next = updatePiece(next, piece.instanceId, (target) => ({
          ...target, attackModifier: target.attackModifier + effect.amount,
        }));
      }
    } else if (effect.kind === 'refresh-attack-all' || effect.kind === 'refresh-move-all') {
      // Elección del Campo (Hildr) y Dar cuerda (Torvald): como refresh-attack
      // y refresh-move, pero sobre todas las unidades propias a la vez.
      const again = effect.kind === 'refresh-attack-all' ? { attackedThisTurn: false } : { movedThisTurn: false };
      next = { ...next, board: next.board.map((piece) => piece.owner === caster && pieceDefinition(piece)?.type === 'unit' ? { ...piece, ...again } : piece) };
    } else if (effect.kind === 'passive' && effect.id === 'survivors-permanent-attack-buff') {
      // Ocaso de los Dioses: se resuelve DESPUÉS del barrido que lo precede en
      // la misma lista de efectos, así que `next.board` ya solo contiene a
      // quien sobrevivió.
      const value = effect.value ?? 1;
      for (const piece of next.board.filter(
        (candidate) => candidate.owner === caster && pieceDefinition(candidate)?.type === 'unit',
      )) {
        next = updatePiece(next, piece.instanceId, (target) => ({
          ...target,
          attackModifier: target.attackModifier + value,
          permanentAttackBonus: (target.permanentAttackBonus ?? 0) + value,
        }));
      }
    } else if (effect.kind === 'passive' && effect.id === 'curse-drain-health' && targetPiece && targetPiece.owner !== caster) {
      next = updatePiece(next, targetPiece.instanceId, (piece) => ({
        ...piece, statuses: [...piece.statuses.filter((status) => status.kind !== 'cursed'), { kind: 'cursed', amount: effect.value ?? 1 }],
      }));
    }
  }
  // Nigromante Oscuro: los hechizos propios que hayan hecho daño drenan esa Vida al Nexo.
  if (damageDealt > 0 && next.board.some(
    (piece) => piece.owner === caster && pieceDefinition(piece)?.effects.some((e) => e.kind === 'passive' && e.id === 'drain-spells'),
  )) {
    next = healNexus(next, caster, damageDealt);
  }
  return queueDiscard(resolveDrawAndDiscard(next, caster, draws, 0), caster, card.id, discards);
};

/** «La unidad enemiga con más Ataque»: la misma para todas las cartas que la nombran. */
export const strongestEnemy = (state: MatchState, owner: PlayerId): BoardPiece | undefined => {
  return state.board.filter((piece) => piece.owner !== owner && isUnitPiece(piece)).map((piece) => ({ piece, attack: currentAttack(state, piece) }))
    .sort((left, right) => right.attack - left.attack || left.piece.instanceId.localeCompare(right.piece.instanceId))[0]?.piece;
};

/**
 * Quinto Sol — Sacrificio: destruye la unidad propia elegida (o, si nadie
 * eligió, la de menos Vida) para pagar el coste adicional de la carta que se
 * está jugando.
 * Dispara sus dos dependencias: los «cuando esta unidad es sacrificada» de
 * la propia víctima, y la Cuenta del Sol del jugador (el Sacerdote del
 * Templo Mayor la duplica mientras esté en juego). Se resuelve ANTES que la
 * carta que se está pagando, así que sus efectos de entrada ya ven la
 * Cuenta actualizada.
 */
export const performSacrifice = (state: MatchState, playerId: PlayerId, chosenId?: string): MatchState => {
  const candidates = sacrificeCandidates(state, playerId);
  const victim = candidates.find((piece) => piece.instanceId === chosenId) ?? candidates[0];
  if (!victim) return state;
  const victimCard = pieceDefinition(victim)!;
  let next = destroyPiece(state, victim.instanceId, playerId, victimCard.vfx.impactEffect, undefined, victimCard);
  const onSacrificeDraw = victimCard.effects.find((effect) => effect.kind === 'passive' && effect.id === 'on-sacrifice-draw');
  if (onSacrificeDraw?.kind === 'passive') next = resolveDrawAndDiscard(next, playerId, onSacrificeDraw.value ?? 1, 0);
  const onSacrificeHeal = victimCard.effects.find((effect) => effect.kind === 'passive' && effect.id === 'on-sacrifice-heal-nexus');
  if (onSacrificeHeal?.kind === 'passive') next = healNexus(next, playerId, onSacrificeHeal.value ?? 1);
  const doublesCount = next.board.some(
    (piece) => piece.owner === playerId
      && pieceDefinition(piece)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'sacrifice-counts-double'),
  );
  const gain = doublesCount ? 2 : 1;
  const beforeCount = next.players[playerId];
  next = withPlayer(next, playerId, {
    ...beforeCount,
    sunCount: (beforeCount.sunCount ?? 0) + gain,
    sacrificesThisTurn: (beforeCount.sacrificesThisTurn ?? 0) + 1,
  });
  // Itzpapálotl: el primer Sacrificio de cada turno también golpea al Nexo enemigo.
  const afterCount = next.players[playerId];
  if (afterCount.commanderId === 'itzpapalotl-mariposa-obsidiana' && !afterCount.firstSacrificeDamageUsedThisTurn) {
    next = withPlayer(next, playerId, { ...afterCount, firstSacrificeDamageUsedThisTurn: true });
    const enemyId = opponentOf(playerId);
    const struck = damageNexus(next, enemyId, 1, playerId, victim.instanceId, victimCard);
    next = struck.state;
    if (struck.lethal) {
      next = declareVictory(next, playerId, 'sol-victory');
    }
  }
  return next;
};
