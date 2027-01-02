/** Lo que pasa solo al empezar cada turno. */
import { isLegend, isOathActive } from '../albaGrillete';
import { BATTLE_CARD_BY_ID as CARD_BY_ID } from '../battleCards';
import { nexusRow } from '../board';
import { extinctionVictimIds } from '../colosos';
import { COMMANDER_BY_ID } from '../decks';
import { activeEffects, isUnderJudgement } from '../duna';
import { isFurious } from '../fimbul';
import { countStructures, windUpAutomata } from '../forja';
import { BONFIRE_HEAL, isFullMoon, isLycanSide, isNightfall } from '../fullMoon';
import { lycanFormAtStart } from '../geniosLicantropos';
import { hordeThresholdCount } from '../horda';
import { gainRuno } from '../kalevala';
import { pushOne, tidePhase } from '../marea';
import { myceliumNetwork } from '../mycelium';
import { CENTER_CELLS, CENTER_GOAL, hasRule } from '../optionalRules';
import { pieceDefinition } from '../pieceRules';
import { growForever, healthOverPrinted } from '../pieceText';
import { leaderTurnStart } from '../secondCommanders';
import { isBlocked } from '../terrain';
import type { BoardPiece, MatchState, PlayerId } from '../types';
import { announcePushes, distance, enqueue, hasPassive, opponentOf, orthogonalNeighbors, pieceAt, updatePiece, withPlayer } from './base';
import { declareVictory, resolveDrawAndDiscard } from './draw';
import { ailmentsOf, alliesBeside, grantShield, inMist, isHatchling, maximumPieceHealth, mostWounded } from './status';
import { addAlliesMovement } from './movement';
import { drawAfterScry, queueDecision, queueDiscard, queueScry } from './decisions';
import {
  damageEnemyNexus, damageNexus, damagePiece, destroyPiece, giveTemporaryEssence, hatchNest, healNexus, healPiece, LEADER_TOOLS, stabilizeFormation,
} from './damage';
import { changeLycanForm } from './oaths';
import { chooseEnemy } from './entry';

/**
 * Mantenimiento de las estructuras: lo que hacen «al final de tu turno».
 *
 * Hasta la segunda oleada las estructuras solo tenían pasivas continuas
 * (descuentos, bloqueos, bonificaciones al atacar). Estas se disparan una vez
 * por turno de su dueño, que es lo que las convierte en motores lentos en
 * lugar de en estatuas.
 *
 * Se resuelven en el orden en que están sobre el tablero, y solo las del
 * jugador que termina el turno: una estructura no trabaja en el turno del
 * rival.
 */
export const resolveStructureUpkeep = (state: MatchState, playerId: PlayerId): MatchState => {
  let next = state;
  const enemyId = opponentOf(playerId);
  // Se recorre la foto inicial del tablero: si una estructura muere a mitad
  // del mantenimiento (no puede hoy, pero podría), no queremos que el bucle
  // dependa de un array que cambia debajo.
  // Unidades también, no solo estructuras: el Embalsamador de Duna cura al
  // final del turno igual que un pozo, y separarlos obligaría a duplicar todo
  // esto para las piezas que no son edificios.
  const structures = state.board.filter((piece) => piece.owner === playerId);
  for (const structure of structures) {
    const card = pieceDefinition(structure);
    if (!card) continue;
    // Solo si sigue en pie: entre una estructura y otra puede haber muerto.
    if (!next.board.some((piece) => piece.instanceId === structure.instanceId)) continue;
    // Las ramas de Juicio se evalúan aquí, con la Vida tal como está al
    // terminar el turno: es justo el momento que describe la carta.
    // Palacio de Jade: si no tienes el Mandato, la propia estructura lo
    // reclama al final del turno — es la excepción que confirma la regla, así
    // que se mira aparte de las ramas normales de «Mandato: …».
    if (card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'claim-mandate-if-missing') && next.mandate !== playerId) {
      next = { ...next, mandate: playerId };
    }
    for (const effect of activeEffects(card, { offered: false, judged: isUnderJudgement(next, playerId), hasMandate: next.mandate === playerId, tide: tidePhase(next), structures: countStructures(next, playerId) })) {
      if (effect.kind !== 'passive') continue;
      const value = effect.value ?? 1;
      if (effect.id === 'upkeep-heal-nexus') {
        next = healNexus(next, playerId, value);
      } else if (effect.id === 'horde-upkeep-damage-at-ten') {
        if (hordeThresholdCount(next, playerId) >= 3) {
          next = damageEnemyNexus(next, playerId, effect.value ?? 2, card, structure.instanceId);
          if (next.phase === 'finished') return next;
        }
      } else if (effect.id === 'upkeep-buff-automata') {
        // Forja — el Reloj del Gremio: la facción que acumula, acumulando.
        next = windUpAutomata(next, playerId, value);
      } else if (effect.id === 'upkeep-draw-if-structures') {
        if (countStructures(next, playerId) >= value) {
          next = resolveDrawAndDiscard(next, playerId, 1, 0);
        }
      } else if (effect.id === 'upkeep-damage-nearest') {
        // Forja — la Torre de Vapor suelta presión sobre lo que tenga más cerca.
        const source = next.board.find((piece) => piece.instanceId === structure.instanceId);
        const objetivo = source
          ? next.board
              .filter((piece) => piece.owner === enemyId && pieceDefinition(piece)?.type === 'unit')
              .slice()
              .sort((a, b) => distance(a.position, source.position) - distance(b.position, source.position))[0]
          : undefined;
        if (objetivo) {
          next = damagePiece(next, objetivo.instanceId, value, playerId, card.vfx.impactEffect, undefined, card);
        }
      } else if (effect.id === 'upkeep-heal-wounded-ally') {
        // Forja — el Taller Ambulante repara a la más maltrecha.
        const herida = mostWounded(next.board.filter((piece) => piece.owner === playerId && pieceDefinition(piece)?.type === 'unit'));
        if (herida) {
          next = healPiece(next, herida.instanceId, value);
        }
      } else if (effect.id === 'upkeep-heal-if-high-tide') {
        // Marea — el Dique de Nácar solo devuelve algo con el agua alta.
        if (tidePhase(next) === 'high') next = healNexus(next, playerId, value);
      } else if (effect.id === 'upkeep-push-nearest') {
        // Marea — el Altar de la Resaca aparta a quien más se ha acercado al
        // Nexo propio. «Más cercana» se mide por distancia a la fila del Nexo,
        // que es exactamente la amenaza que la carta quiere quitarse de encima.
        const ownNexusRow = nexusRow(playerId);
        const closest = next.board
          .filter((piece) => piece.owner === enemyId && pieceDefinition(piece)?.type === 'unit')
          .slice()
          .sort((a, b) => Math.abs(a.position.y - ownNexusRow) - Math.abs(b.position.y - ownNexusRow))[0];
        if (closest) next = announcePushes(next, stabilizeFormation(pushOne(next, playerId, closest.instanceId, value)), card.faction);
      } else if (effect.id === 'upkeep-drain-nexus') {
        // Drena y cura en el mismo gesto, como la pasiva de Malachar.
        const result = damageNexus(next, enemyId, value, playerId, structure.instanceId, card);
        next = healNexus(result.state, playerId, value);
        if (result.lethal) {
          next = declareVictory(next, playerId, `${card.faction}-victory`);
          return next;
        }
      } else if (effect.id === 'upkeep-splash-weakest-enemy') {
        const weakest = next.board
          .filter((piece) => piece.owner === enemyId && pieceDefinition(piece)?.type === 'unit')
          .sort((left, right) =>
            left.currentHealth - right.currentHealth || left.instanceId.localeCompare(right.instanceId),
          )[0];
        if (weakest) {
          next = damagePiece(next, weakest.instanceId, value, playerId, card.vfx.impactEffect, undefined, card);
        }
      } else if (effect.id === 'upkeep-shield-ally') {
        // La unidad aliada más expuesta: la que menos Vida le queda. Escudar a
        // la que ya está sana desperdiciaría la estructura casi siempre.
        const ally = next.board
          .filter(
            (piece) =>
              piece.owner === playerId &&
              pieceDefinition(piece)?.type === 'unit' &&
              !piece.statuses.some((status) => status.kind === 'shielded'),
          )
          .sort((left, right) =>
            left.currentHealth - right.currentHealth || left.instanceId.localeCompare(right.instanceId),
          )[0];
        if (ally) {
          next = updatePiece(next, ally.instanceId, (piece) => ({
            ...piece,
            statuses: [...piece.statuses, { kind: 'shielded', amount: value }],
          }));
        }
      } else if (effect.id === 'upkeep-burn-nexus') {
        // Quema sin curar: la Devoradora se alimenta del veredicto, no drena.
        const result = damageNexus(next, enemyId, value, playerId, structure.instanceId, card);
        next = result.state;
        if (result.lethal) {
          next = declareVictory(next, playerId, `${card.faction}-victory`);
          return next;
        }
      } else if (effect.id === 'upkeep-draw') {
        next = resolveDrawAndDiscard(next, playerId, value, 0);
      } else if (effect.id === 'upkeep-grow-ally') {
        // Crece la unidad más expuesta: reforzar a la que ya está sana
        // desperdiciaría el turno casi siempre.
        const ally = next.board
          .filter((piece) => piece.owner === playerId && pieceDefinition(piece)?.type === 'unit')
          .sort((left, right) =>
            left.currentHealth - right.currentHealth || left.instanceId.localeCompare(right.instanceId),
          )[0];
        if (ally) {
          next = updatePiece(next, ally.instanceId, (piece) => growForever(piece, value));
        }
      } else if (effect.id === 'upkeep-loot') {
        next = queueDiscard(resolveDrawAndDiscard(next, playerId, value, 0), playerId, card.id, value);
      } else if (effect.id === 'upkeep-draw-if-low') {
        // Con la mano llena no roba: sin este tope, la Biblioteca convertía
        // cada turno en una carta gratis y ninguna partida larga se decidía
        // por otra cosa.
        if (next.players[playerId].hand.length <= UPKEEP_HAND_LIMIT) {
          next = resolveDrawAndDiscard(next, playerId, value, 0);
        }
      } else if (effect.id === 'furor-upkeep-damage-all-enemies' && isFurious(structure, card)) {
        // Gigante de la Escarcha: solo mientras esté malherido. Se relee la
        // pieza del tablero actual porque el bucle puede haberla dañado ya
        // en una vuelta anterior de este mismo mantenimiento.
        const self = next.board.find((piece) => piece.instanceId === structure.instanceId);
        if (self && isFurious(self, card)) {
          for (const target of next.board.filter(
            (piece) => piece.owner === enemyId && pieceDefinition(piece)?.type === 'unit',
          )) {
            next = damagePiece(next, target.instanceId, value, playerId, card.vfx.impactEffect, undefined, card);
          }
        }
      } else if (effect.id === 'upkeep-draw-if-challenged' && next.players[playerId].challengedThisTurn) {
        next = resolveDrawAndDiscard(next, playerId, value, 0);
      } else if (effect.id === 'upkeep-draw-and-heal-if-died' && next.players[playerId].unitDiedThisTurn) {
        next = resolveDrawAndDiscard(next, playerId, 1, 0);
        next = healNexus(next, playerId, value);
      } else if (effect.id === 'upkeep-draw-if-own-death' && (next.players[playerId].unitsDiedThisTurn ?? 0) > 0) {
        // Templo de la Rueda (Samsara).
        next = resolveDrawAndDiscard(next, playerId, 1, 0);
      } else if (effect.id === 'upkeep-heal-per-own-death') {
        // Asceta de la Ceniza (Samsara): cura por CADA unidad propia muerta este turno.
        const deaths = next.players[playerId].unitsDiedThisTurn ?? 0;
        if (deaths > 0) next = healNexus(next, playerId, value * deaths);
      } else if (effect.id === 'upkeep-scry') {
        // Oráculo de Delfos (Olimpo).
        next = queueScry(next, playerId, card.id, value, structure.instanceId);
      } else if (effect.id === 'upkeep-draw-if-hybris-high') {
        // Oráculo de Delfos: además roba si la Hybris ya está alta.
        if ((next.players[playerId].hybris ?? 0) >= 6) next = drawAfterScry(next, playerId, card.id, value);
      } else if (effect.id === 'upkeep-heal-half-hybris') {
        // Sacerdotisa de Eleusis (Olimpo): cura la mitad de la Hybris, redondeando abajo.
        const amount = Math.floor((next.players[playerId].hybris ?? 0) / 2);
        if (amount > 0) next = healNexus(next, playerId, amount);
      } else if (effect.id === 'upkeep-gain-hybris') {
        // Altar de los Doce (Olimpo): sube la Hybris igual que si hubieras golpeado el Nexo.
        next = withPlayer(next, playerId, { ...next.players[playerId], hybris: (next.players[playerId].hybris ?? 0) + value });
      } else if (effect.id === 'upkeep-heal-per-sacrifice') {
        // Señora de la Falda de Jade (Quinto Sol): cura por CADA unidad propia sacrificada este turno.
        const sacrifices = next.players[playerId].sacrificesThisTurn ?? 0;
        if (sacrifices > 0) next = healNexus(next, playerId, value * sacrifices);
      } else if (effect.id === 'upkeep-burn-nexus-if-sacrificed' && (next.players[playerId].sacrificesThisTurn ?? 0) > 0) {
        // Templo Mayor (Quinto Sol).
        const result = damageNexus(next, enemyId, value, playerId, structure.instanceId, card);
        next = result.state;
        if (result.lethal) {
          next = declareVictory(next, playerId, `${card.faction}-victory`);
          return next;
        }
      } else if (effect.id === 'upkeep-burn-infected-enemy') {
        // Laboratorio Clandestino (Plaga): la enemiga Infectada con menos Vida pierde 1 extra.
        const victim = next.board.filter(
          (piece) => piece.owner === enemyId && piece.statuses.some((status) => status.kind === 'infected'),
        ).sort((left, right) => left.currentHealth - right.currentHealth || left.instanceId.localeCompare(right.instanceId))[0];
        if (victim) next = damagePiece(next, victim.instanceId, value, playerId, card.vfx.impactEffect, undefined, card);
      } else if (effect.id === 'upkeep-draw-and-grow-if-infected-death' && next.players[playerId].infectedEnemyDiedThisTurn) {
        // Monumento a la Plaga (Plaga).
        next = resolveDrawAndDiscard(next, playerId, 1, 0);
        const ally = next.board
          .filter((piece) => piece.owner === playerId && pieceDefinition(piece)?.type === 'unit')
          .sort((left, right) => left.currentHealth - right.currentHealth || left.instanceId.localeCompare(right.instanceId))[0];
        if (ally) {
          next = updatePiece(next, ally.instanceId, (piece) => growForever(piece, value));
        }
      } else if (effect.id === 'metamorphosis-grow-if-wounded' && card.type === 'unit') {
        // Hidra de Lerna (Olimpo): si sigue en pie herida al final del turno, +N/+N. Se repite cada turno.
        const self = next.board.find((piece) => piece.instanceId === structure.instanceId);
        if (self && self.currentHealth > 0 && self.currentHealth < maximumPieceHealth(self)) {
          next = updatePiece(next, self.instanceId, (piece) => growForever(piece, value));
        }
      } else if (effect.id === 'metamorphose-into-constellation' && card.type === 'unit') {
        // Pegaso de Corinto (Olimpo): con Hybris 8+ se transforma una vez, a 5/5 fijos.
        const self = next.board.find((piece) => piece.instanceId === structure.instanceId);
        if (self && !self.metamorphosed && (next.players[playerId].hybris ?? 0) >= 8) {
          const targetStat = value || 5;
          next = updatePiece(next, self.instanceId, (piece) => ({
            ...piece,
            attackModifier: targetStat - (card.attack ?? 0),
            permanentAttackBonus: targetStat - (card.attack ?? 0),
            currentHealth: targetStat,
            // «5/5 fijos»: el máximo también son cinco, por mucho que hubiera crecido o menguado antes.
            permanentHealthBonus: targetStat - (card.health ?? 0) - healthOverPrinted({ ...piece, permanentHealthBonus: 0 }),
            metamorphosed: true,
          }));
        }
      }
    }
  }
  // Olimpo: al final de tu turno, si tu Hybris es 6 o más, tu Nexo pierde la
  // mitad de la Hybris (redondeando abajo) — el Templo de Columnas puede
  // rebajar esa pérdida, nunca por debajo de 0.
  const hybris = next.players[playerId].hybris ?? 0;
  if (hybris >= 6) {
    const reduction = next.board
      .filter((piece) => piece.owner === playerId)
      .reduce((total, piece) => {
        const relief = pieceDefinition(piece)?.effects.find(
          (effect) => effect.kind === 'passive' && effect.id === 'hybris-penalty-reduction',
        );
        return relief?.kind === 'passive' ? total + (relief.value ?? 1) : total;
      }, 0);
    const loss = Math.max(0, Math.floor(hybris / 2) - reduction);
    if (loss > 0) {
      const remaining = Math.max(0, next.players[playerId].nexusHealth - loss);
      next = withPlayer(next, playerId, { ...next.players[playerId], nexusHealth: remaining });
      next = enqueue(next, {
        type: 'nexus-damage', actorId: playerId, targetId: `${playerId}-nexus`,
        amount: loss, effectId: 'olimpo-hybris-backlash', durationMs: 420,
      });
      if (remaining <= 0) {
        next = declareVictory(next, enemyId, 'olimpo-hybris-ruin');
        return next;
      }
    }
  }
  return next;
};

/** Tope de mano por encima del cual el mantenimiento deja de robar. */
const UPKEEP_HAND_LIMIT = 5;

/** Los textos de la nueva oleada dicen «al comienzo»: se resuelven tras el
 * robo y antes de dar control al jugador, independientemente del mantenimiento
 * histórico que se cobra al terminar el turno. */
/**
 * El Que Vuelve de la Pila: con 10 Trofeos (los del Estandarte cuentan, es un
 * umbral), al comienzo de tu turno vuelve desde tu descarte a unos Despojos
 * libres, que eliges tú, y al llegar los devora como cualquier Orco.
 */
const returnFromThePile = (state: MatchState, owner: PlayerId): MatchState => {
  if (hordeThresholdCount(state, owner) < 3) return state;
  return state.players[owner].discard.filter((entry) => CARD_BY_ID[entry.cardId]?.effects.some(
    (effect) => effect.kind === 'passive' && effect.id === 'horde-return-from-pile'))
    .reduce((next, entry) => queueDecision(next, owner, entry.cardId,
      { kind: 'deploy', remaining: 1, optional: false, reason: 'pile-return', candidateIds: [entry.instanceId] }), state);
};

export const resolveExpansionStart = (state: MatchState, owner: PlayerId): MatchState => {
  let next = leaderTurnStart(returnFromThePile(state, owner), owner, LEADER_TOOLS);
  const night = isFullMoon(next);
  // Al caer la noche cambian también las del rival: si esperasen a su turno, el
  // que juega primero defendería la noche entera en forma humana.
  for (const piece of next.board.filter((piece) => piece.owner === owner || isNightfall(next))) {
    const beast = lycanFormAtStart(piece, CARD_BY_ID[piece.cardId]);
    if (beast !== undefined) next = changeLycanForm(next, piece.instanceId, night || beast);
  }
  if (night && !isLycanSide(next, owner)) next = healNexus(next, owner, BONFIRE_HEAL);
  if (next.players[owner].commanderId === 'licantropos-la-vieja-alfa' && next.board.some((piece) => piece.owner === owner && piece.lycanBeast)) {
    next = healNexus(next, owner, 1);
  }
  for (const source of state.board.filter((piece) => piece.owner === owner)) {
    if (!next.board.some((piece) => piece.instanceId === source.instanceId)) continue;
    const effects = pieceDefinition(source)?.effects ?? [];
    for (const effect of effects) {
      if (effect.kind !== 'passive') continue;
      const value = effect.value ?? 1;
      if (effect.id === 'corsair-start-mist') {
        next = queueDecision(next, owner, source.cardId, { kind: 'mist', remaining: value, optional: true });
      } else if (effect.id === 'dwarf-start-scry-closed-gate') {
        // Sala de las Llaves: escruta si controlas una puerta cerrada.
        if ((next.gates ?? []).some((gate) => gate.owner === owner && !gate.open)) next = queueScry(next, owner, source.cardId, value, source.instanceId);
      } else if (effect.id === 'horde-start-burn-spoils') {
        // Chamana de la Ceniza: puedes quemar unos Despojos de cualquier casilla para curar al Nexo.
        next = queueDecision(next, owner, source.cardId, { kind: 'spoils', remaining: 1, optional: true, amount: value });
      } else if (effect.id === 'start-buff-ally-choice') {
        // Corazón del Laberinto: una aliada elegida gana +1/+1 permanente.
        next = queueDecision(next, owner, source.cardId, { kind: 'ally', remaining: 1, optional: false, reason: 'ally-buff', amount: value });
      } else if (effect.id === 'start-allies-move') {
        // Refugio del Horizonte: tus unidades ganan Movimiento hasta el final del turno.
        next = addAlliesMovement(next, owner, value);
      } else if (effect.id === 'start-repair-self') {
        // Gran Puerta Profunda: se repara a sí misma.
        next = healPiece(next, source.instanceId, value);
      } else if (effect.id === 'start-strike-nearest-enemy' || effect.id === 'start-damage-nearest') {
        // Atalaya de Piedra, Torreta de Chatarra: daño a la unidad enemiga más cercana; en empate, eliges.
        const current = next.board.find((piece) => piece.instanceId === source.instanceId);
        const enemies = current ? next.board.filter((piece) => piece.owner !== owner && pieceDefinition(piece)?.type === 'unit') : [];
        const closest = Math.min(...enemies.map((piece) => distance(piece.position, current!.position)));
        const nearest = enemies.filter((piece) => distance(piece.position, current!.position) === closest);
        const sourceCard = pieceDefinition(source);
        if (nearest.length === 1 && sourceCard) next = damagePiece(next, nearest[0]!.instanceId, value, owner, sourceCard.vfx.impactEffect, current!.position, sourceCard);
        else if (nearest.length > 1) next = queueDecision(next, owner, source.cardId, { kind: 'enemy', remaining: 1, optional: false,
          reason: 'tower-strike', amount: value, candidateIds: nearest.map((piece) => piece.instanceId) });
      } else if (effect.id === 'corsair-start-mist-own') {
        // Faro del Puerto Oculto: Niebla en una casilla propia ocupada.
        next = queueDecision(next, owner, source.cardId, { kind: 'ally', remaining: 1, optional: false, reason: 'ally-mist' });
      } else if (effect.id === 'start-heal-ally-choice') {
        // Taberna del Sin Puerto: cura a una unidad aliada dañada elegida.
        next = queueDecision(next, owner, source.cardId, { kind: 'ally', remaining: 1, optional: false, reason: 'ally-heal', amount: value });
      } else if (effect.id === 'start-heal-adjacent-ally') {
        // Cocinero de a Bordo: otra aliada adyacente dañada (la más herida) recupera Vida.
        const current = next.board.find((piece) => piece.instanceId === source.instanceId);
        const target = current ? next.board.filter((piece) => piece.owner === owner && piece.instanceId !== current.instanceId
          && pieceDefinition(piece)?.type === 'unit' && distance(piece.position, current.position) === 1 && piece.currentHealth < maximumPieceHealth(piece))
          .sort((a, b) => (maximumPieceHealth(b) - b.currentHealth) - (maximumPieceHealth(a) - a.currentHealth) || a.instanceId.localeCompare(b.instanceId))[0] : undefined;
        if (target) next = healPiece(next, target.instanceId, value);
      } else if (effect.id === 'corsair-start-scry-mist-draw') {
        // Observatorio de las Rocas: escruta 1 y roba si alguna unidad propia está en Niebla.
        next = queueScry(next, owner, source.cardId, value, source.instanceId);
        if (next.board.some((piece) => piece.owner === owner && pieceDefinition(piece)?.type === 'unit' && inMist(next, piece.position))) next = drawAfterScry(next, owner, source.cardId, 1);
      } else if (effect.id === 'start-sampo') {
        const id = `sampo-mana-${next.nextId}`;
        next = { ...next, nextId: next.nextId + 1 };
        next = withPlayer(next, owner, { ...next.players[owner], resources: [...next.players[owner].resources, { instanceId: id, cardId: 'fuente-kalevala', faction: 'kalevala', exhausted: false, temporary: true }] });
        next = gainRuno(next, owner, 1);
        next = enqueue(next, { type: 'resource', actorId: owner, targetId: id, faction: 'kalevala', effectId: 'kalevala-sampo', amount: 1, durationMs: 300 });
      } else if (effect.id === 'mycelium-start-draw-connected') {
        const current = next.board.find((piece) => piece.instanceId === source.instanceId);
        if (current && myceliumNetwork(next, current).length >= 2) next = resolveDrawAndDiscard(next, owner, value, 0);
      } else if (effect.id === 'mycelium-start-scry-connected') {
        // Anciano de las Geodas: escruta si comparte red con otra pieza.
        const current = next.board.find((piece) => piece.instanceId === source.instanceId);
        if (current && myceliumNetwork(next, current).length >= 2) next = queueScry(next, owner, source.cardId, value, source.instanceId);
      } else if (effect.id === 'start-heal-nexus') {
        next = healNexus(next, owner, value);
      } else if (effect.id === 'start-draw-below-five') {
        if (next.players[owner].hand.length < 5) next = resolveDrawAndDiscard(next, owner, value, 0);
      } else if (effect.id === 'start-shield-allies') {
        for (const ally of next.board.filter((piece) => piece.owner === owner && pieceDefinition(piece)?.type === 'unit')) next = grantShield(next, ally.instanceId, value);
      } else if (effect.id === 'start-allies-attack' || effect.id === 'start-other-allies-attack') {
        for (const ally of next.board.filter((piece) => piece.owner === owner && pieceDefinition(piece)?.type === 'unit'
          && (effect.id !== 'start-other-allies-attack' || piece.instanceId !== source.instanceId))) {
          next = updatePiece(next, ally.instanceId, (piece) => ({ ...piece, attackModifier: piece.attackModifier + value }));
        }
      } else if (effect.id === 'grillete-mercado-mana') {
        if ((next.players[owner].infamia ?? 0) >= 3) next = giveTemporaryEssence(next, owner, 1);
      } else if (effect.id === 'alba-ilyan-shield') {
        // Ilyan hecho Leyenda: su jurada estrena Escudo cada turno.
        const current = next.board.find((piece) => piece.instanceId === source.instanceId);
        const ward = current && isLegend(current) ? isOathActive(current, next.board) : undefined;
        if (ward) next = grantShield(next, ward.instanceId, 1);
      } else if (effect.id === 'alba-camp-spawn') {
        // Campamento de Voluntarios: acude un Escudero si sois menos de tres.
        const cell = orthogonalNeighbors(source.position).find((candidate) => !pieceAt(next, candidate) && !isBlocked(next, candidate));
        const squire = CARD_BY_ID['escudero-del-alba'];
        if (cell && squire && next.board.filter((piece) => piece.owner === owner && pieceDefinition(piece)?.type === 'unit').length < 3) {
          const recruit: BoardPiece = { instanceId: `voluntario-${next.nextId}`, cardId: squire.id, owner, position: cell, currentHealth: squire.health ?? 2,
            attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: next.turn, statuses: [], created: true };
          next = stabilizeFormation({ ...next, nextId: next.nextId + 1, board: [...next.board, recruit] });
          next = enqueue(next, { type: 'summon', actorId: owner, targetId: recruit.instanceId, cardId: squire.id, faction: 'alba', from: source.position, to: cell,
            effectId: squire.vfx.summonEffect, durationMs: 420 });
        }
      } else if (effect.id === 'mycelium-start-buff-choice') {
        // Corazón del Micelio: otra unidad de su red, elegida, gana +1/+1 permanente.
        next = queueDecision(next, owner, source.cardId, { kind: 'mycelium', remaining: 1, optional: false, networkSourceId: source.instanceId, reason: 'mycelium-buff', amount: value });
      } else if (effect.id === 'dwarf-start-heal-closed-gates') {
        const closed = (next.gates ?? []).filter((gate) => gate.owner === owner && !gate.open).length;
        next = healNexus(next, owner, Math.min(closed, value));
      } else if (effect.id === 'mycelium-start-heal-network') {
        const current = next.board.find((piece) => piece.instanceId === source.instanceId);
        const target = current ? myceliumNetwork(next, current).filter((piece) => piece.instanceId !== source.instanceId
          && pieceDefinition(piece)?.type === 'unit' && piece.currentHealth < maximumPieceHealth(piece))
          .sort((a, b) => (maximumPieceHealth(b) - b.currentHealth) - (maximumPieceHealth(a) - a.currentHealth) || a.instanceId.localeCompare(b.instanceId))[0] : undefined;
        if (target) next = healPiece(next, target.instanceId, value);
      } else if (effect.id === 'start-canto-adjacent') {
        if ((next.players[owner].runo ?? 0) >= value) next = queueDecision(next, owner, source.cardId, { kind: 'sink', remaining: 1, optional: false, adjacent: true, anchor: source.position });
      } else if (effect.id === 'start-choose-move') next = queueDecision(next, owner, source.cardId, { kind: 'move', remaining: 1, optional: true, distance: value });
      else if (effect.id === 'start-gain-runo') next = gainRuno(next, owner, value);
      else if (effect.id === 'start-scry') next = queueScry(next, owner, source.cardId, value, source.instanceId);
      else if (effect.id === 'start-draw-if-three-units') {
        if (next.board.filter((piece) => piece.owner === owner && pieceDefinition(piece)?.type === 'unit').length >= 3) next = resolveDrawAndDiscard(next, owner, value, 0);
      } else if (effect.id === 'start-heal-unit' || effect.id === 'start-repair-structure' || effect.id === 'start-heal-and-form') {
        const structure = effect.id === 'start-repair-structure';
        const maximum = maximumPieceHealth;
        const target = next.board.filter((piece) => piece.owner === owner && pieceDefinition(piece)?.type === (structure ? 'structure' : 'unit') && piece.currentHealth < maximum(piece))
          .sort((a, b) => (maximum(b) - b.currentHealth) - (maximum(a) - a.currentHealth) || a.instanceId.localeCompare(b.instanceId))[0];
        if (target) {
          next = healPiece(next, target.instanceId, value);
          if (effect.id === 'start-heal-and-form') next = updatePiece(next, target.instanceId, (piece) => ({ ...piece, grantedFormation: true }));
          next = stabilizeFormation(next);
        }
      } else if (effect.id === 'start-cleanse-unit') {
        // Sauna de Humo: eliges a quién alivias; se le quita lo que más le estorbe.
        next = queueDecision(next, owner, source.cardId, { kind: 'ally', remaining: 1, optional: false, reason: 'ally-cleanse',
          candidateIds: next.board.filter((piece) => ailmentsOf(next, piece).length > 0).map((piece) => piece.instanceId) });
      } else if (effect.id === 'start-grant-petardazo') {
        // La Fábrica: eliges quién se vuelve explosiva, entre las que aún no lo son.
        next = queueDecision(next, owner, source.cardId, { kind: 'ally', remaining: 1, optional: false, reason: 'ally-petardazo',
          candidateIds: next.board.filter((piece) => piece.grantedPetardazo !== 'permanent' && !hasPassive(piece, 'petardazo')).map((piece) => piece.instanceId) });
      }
    }
    if (next.phase === 'finished') break;
  }
  return next;
};

export const advanceColososTurn = (state: MatchState, playerId: PlayerId): MatchState => {
  let next = state;
  const forcedHatches = new Set<string>();
  const countdown = next.extinction;
  if (countdown) {
    if (countdown.sourceId && !next.board.some((piece) => piece.instanceId === countdown.sourceId)) {
      next = { ...next, extinction: undefined };
    } else if (countdown.remaining <= 1) {
      next = { ...next, extinction: undefined };
      const unitIds = new Set(Object.values(CARD_BY_ID).filter((card) => card.type === 'unit').map((card) => card.id));
      for (const id of extinctionVictimIds(next.board, unitIds)) {
        const victim = next.board.find((piece) => piece.instanceId === id);
        if (victim) next = destroyPiece(next, id, countdown.owner, 'colosos-extinction');
      }
      for (const nest of next.board.filter((piece) => piece.owner === countdown.owner && pieceDefinition(piece)?.subtype === 'Nido')) {
        forcedHatches.add(nest.instanceId);
        next = hatchNest(next, nest.instanceId, true);
      }
    } else next = { ...next, extinction: { ...countdown, remaining: countdown.remaining - 1 } };
  }
  for (const nest of next.board.filter((piece) => piece.owner === playerId && pieceDefinition(piece)?.effects.some(
    (effect) => effect.kind === 'passive' && effect.id === 'colosos-nest'))) {
    if (forcedHatches.has(nest.instanceId)) continue;
    next = hatchNest(next, nest.instanceId);
  }
  for (const hunter of next.board.filter((piece) => piece.owner === playerId && hasPassive(piece, 'colosos-nest-hunter'))) {
    for (const victim of next.board.filter((piece) => piece.owner !== playerId && distance(piece.position, hunter.position) === 1 && isHatchling(piece))) {
      next = destroyPiece(next, victim.instanceId, playerId, 'colosos-nest-hunter', hunter.position);
    }
    next = chooseEnemy(next, playerId, CARD_BY_ID[hunter.cardId]!, 'enemy-damage', (foe) => pieceDefinition(foe)?.type === 'structure'
      && distance(foe.position, hunter.position) === 1, 2);
  }
  for (const creature of next.board.filter((piece) => piece.owner === playerId && hasPassive(piece, 'colosos-solitary')
    && !next.board.some((ally) => ally.owner === playerId && ally.instanceId !== piece.instanceId
      && pieceDefinition(ally)?.type === 'unit' && distance(ally.position, piece.position) === 1))) {
    next = updatePiece(next, creature.instanceId, (piece) => ({ ...piece, attackModifier: piece.attackModifier + 1 }));
  }
  for (const swamp of next.board.filter((piece) => piece.owner === playerId && hasPassive(piece, 'colosos-swamp'))) {
    const herbivore = mostWounded(alliesBeside(next, swamp).filter((piece) => hasPassive(piece, 'colosos-herbivore')));
    if (herbivore) next = healPiece(next, herbivore.instanceId, 2);
  }
  // Las sendas premian a quien EMPIEZA el turno a su lado: se anota ahora y vale todo el turno.
  const tracks = next.board.filter((piece) => piece.owner === playerId && hasPassive(piece, 'colosos-tracks'));
  return tracks.length ? { ...next, board: next.board.map((piece) => piece.owner === playerId && pieceDefinition(piece)?.type === 'unit'
    && tracks.some((track) => distance(track.position, piece.position) === 1) ? { ...piece, tracksOnTurn: next.turn } : piece) } : next;
};

/** Lo que las reglas opcionales resuelven al empezar un turno, ya con la carta robada. */
export const startOptionalTurn = (state: MatchState, playerId: PlayerId): MatchState => {
  let next = state;
  const player = next.players[playerId];
  if (player.savedEssence) {
    next = withPlayer({ ...next, nextId: next.nextId + 1 }, playerId, {
      ...player, savedEssence: undefined,
      resources: [...player.resources, { instanceId: `guardada-${next.nextId}`, ...player.savedEssence, exhausted: false, temporary: true }],
    });
  }
  const full = COMMANDER_BY_ID[player.commanderId]?.nexusHealth ?? 35;
  if (next.ambient === 'spring' && player.nexusHealth * 2 < full) next = healNexus(next, playerId, 1);
  if (hasRule(next, 'center')) {
    const held = (owner: PlayerId) => CENTER_CELLS.filter((cell) => {
      const piece = pieceAt(next, cell);
      return piece?.owner === owner && pieceDefinition(piece)?.type === 'unit';
    }).length;
    if (held(playerId) > held(opponentOf(playerId))) {
      const points = { player: 0, ai: 0, ...next.centerPoints };
      points[playerId] += 1;
      next = enqueue({ ...next, centerPoints: points }, {
        type: 'spell', actorId: playerId, amount: points[playerId], to: CENTER_CELLS[0], effectId: 'center-point', durationMs: 320,
      });
      if (points[playerId] >= CENTER_GOAL) return declareVictory(next, playerId, 'center-victory');
    }
  }
  return next;
};
