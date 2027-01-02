/** Lo que pasa cuando una carta entra en la mesa. */
import { addInfamia, isAlbaChampion, totalCardCost } from '../albaGrillete';
import { BATTLE_CARD_BY_ID as CARD_BY_ID } from '../battleCards';
import { hasCreatureSpace, isCommander } from '../commanderTrial';
import { activeEffects, isUnderJudgement } from '../duna';
import { assemblyBonus, countStructures, isForgeStructure, structureEntryBonus, windUpAutomata } from '../forja';
import type { SparkFace } from '../goblins';
import { consumeSpoilsOnArrival } from '../horda';
import { gainRuno } from '../kalevala';
import { pushAll, tidePhase } from '../marea';
import { myceliumNetwork } from '../mycelium';
import { applyEntryMist } from '../newFactionMechanics';
import { hasKeyword, pieceDefinition } from '../pieceRules';
import { growForever, speaksAs } from '../pieceText';
import { leaderEntryShield, leaderGrantsImpulse, spendLeader } from '../secondCommanders';
import { type BoardDecision, type BoardPiece, type CardDefinition, type CardInstance, ELEMENTS, type MatchState, type PlayerId, type Position } from '../types';
import { announcePushes, distance, enqueue, isUnitPiece, opponentOf, orthogonalNeighbors, updatePiece, withPlayer } from './base';
import { applyNexusLoss, applySialuDraw, drawInternal, resolveDrawAndDiscard } from './draw';
import { addStatus, alliesBeside, grantShield, inMist, isHatchling, maximumPieceHealth, stunPiece } from './status';
import { addAlliesMovement } from './movement';
import { applyMistArrival, drawAfterScry, queueDecision, queueDiscard, queueScry } from './decisions';
import {
  damagePiece, destroyPiece, entryHealthAura, feedHatchling, healNexus, healPiece, LEADER_TOOLS, nestCycle, silencePiece, stabilizeFormation,
} from './damage';
import { infectAllEnemies } from './oaths';
import { xiwangmuFavours } from './costs';
import { strongestEnemy } from './spells';

const resolveEntryEffects = (
  state: MatchState,
  piece: BoardPiece,
  card: CardDefinition,
  offered = false,
): MatchState => {
  let next = state;
  const resolvedEffects = activeEffects(card, { offered, judged: isUnderJudgement(next, piece.owner), hasMandate: next.mandate === piece.owner, tide: tidePhase(next), structures: countStructures(next, piece.owner) });
  for (const effect of resolvedEffects) {
    if (effect.kind === 'choose-formation') {
      next = queueDecision(next, piece.owner, card.id, { kind: 'formation', remaining: effect.count, optional: false });
    } else if (effect.kind === 'passive' && effect.id === 'entry-draw-structure') {
      const player = next.players[piece.owner];
      const index = player.deck.findIndex((instance) => CARD_BY_ID[instance.cardId]?.type === 'structure');
      const found = player.deck[index];
      if (found) {
        next = withPlayer(next, piece.owner, { ...player, deck: player.deck.filter((_, i) => i !== index), hand: [...player.hand, found] });
        next = enqueue(next, { type: 'draw', actorId: piece.owner, targetId: found.instanceId, cardId: found.cardId, durationMs: 300 });
      }
    } else if (effect.kind === 'gain-runo') {
      next = gainRuno(next, piece.owner, effect.amount);
    } else if (effect.kind === 'adjacent-damage') {
      if (effect.trigger === 'attack') continue;
      const targets = next.board.filter(
        (candidate) =>
          candidate.instanceId !== piece.instanceId &&
          distance(candidate.position, piece.position) === 1 &&
          (effect.includeAllies || candidate.owner !== piece.owner),
      );
      for (const target of targets) {
        next = damagePiece(next, target.instanceId, effect.amount, piece.owner, card.vfx.impactEffect, undefined, card);
      }
    } else if ((effect.kind === 'damage' || effect.kind === 'freeze') && effect.trigger === 'attack') {
      // «Cuando ataca»: lo resuelve el combate, no la llegada.
      continue;
    } else if (effect.kind === 'damage') {
      next = chooseEnemy(next, piece.owner, card, 'enemy-damage', isUnitPiece, effect.amount);
    } else if (effect.kind === 'damage-all-enemies') {
      for (const target of next.board.filter(
        (candidate) =>
          candidate.instanceId !== piece.instanceId &&
          (candidate.owner !== piece.owner || effect.includeAllies) &&
          pieceDefinition(candidate)?.type === 'unit',
      )) {
        next = damagePiece(next, target.instanceId, effect.amount, piece.owner, card.vfx.impactEffect, undefined, card);
      }
    } else if (effect.kind === 'freeze' || effect.kind === 'stun') {
      const [reason, amount] = effect.kind === 'freeze' ? ['enemy-freeze', effect.duration] as const : ['enemy-stun', 1] as const;
      const victim = strongestEnemy(next, piece.owner);
      // Si la carta no dice «la de más Ataque», la elige quien la juega.
      if (effect.aim === 'choose') next = chooseEnemy(next, piece.owner, card, reason, isUnitPiece, amount);
      else if (victim) next = resolveEnemyChoice(next, piece.owner, card, reason, victim, amount);
    } else if (effect.kind === 'draw') {
      next = drawAfterScry(next, piece.owner, card.id, effect.amount);
    } else if (effect.kind === 'push-all-enemies') {
      // Leviatán de las Simas: el empuje al entrar no se resolvía, solo el de los hechizos.
      next = announcePushes(next, pushAll(next, piece.owner, effect.amount, effect.toward, stabilizeFormation).state, card.faction);
    } else if (effect.kind === 'slow-all-enemies') {
      // Tejedora de Algas: igual que el hechizo, la pérdida dura el siguiente turno del rival.
      next = { ...next, board: next.board.map((unit) => unit.owner !== piece.owner
        ? { ...unit, movementModifier: (unit.movementModifier ?? 0) + effect.amount } : unit) };
    } else if (effect.kind === 'refresh-move') {
      // Devuelve el movimiento a una aliada que ya lo hubiera gastado; si
      // ninguna se ha movido, el efecto no tiene a quién beneficiar.
      const ally = next.board.find(
        (candidate) =>
          candidate.owner === piece.owner &&
          candidate.instanceId !== piece.instanceId &&
          candidate.movedThisTurn &&
          pieceDefinition(candidate)?.type === 'unit',
      );
      if (ally) {
        next = updatePiece(next, ally.instanceId, (target) => ({ ...target, movedThisTurn: false }));
        next = enqueue(next, {
          type: 'spell', actorId: piece.owner, targetId: ally.instanceId,
          effectId: 'astral-refresh', durationMs: 320,
        });
      }
    } else if (effect.kind === 'heal-nexus') {
      next = healNexus(next, piece.owner, effect.amount);
    } else if (effect.kind === 'scry') {
      next = queueScry(next, piece.owner, card.id, effect.amount, piece.instanceId);
    } else if (effect.kind === 'passive' && effect.id === 'corsair-entry-mist') {
      next = queueDecision(next, piece.owner, card.id, { kind: 'mist', remaining: effect.value ?? 2, optional: true });
    } else if (effect.kind === 'passive' && effect.id === 'corsair-entry-shift-ally') {
      // Timonel del Arrecife: otra aliada adyacente se desplaza a una casilla vacía junto a ella.
      next = queueDecision(next, piece.owner, card.id, { kind: 'move', remaining: 1, optional: true, distance: 1,
        adjacent: true, anchor: piece.position, excludePieceId: piece.instanceId, reason: 'ally-shift' });
    } else if (effect.kind === 'passive' && effect.id === 'corsair-entry-scry-mist-draw') {
      // Cartógrafo de Mareas Viejas: escruta 2; si entra en Niebla, roba 1.
      next = queueScry(next, piece.owner, card.id, effect.value ?? 2, piece.instanceId);
      if (inMist(next, piece.position)) next = drawAfterScry(next, piece.owner, card.id, 1);
    } else if (effect.kind === 'passive' && effect.id === 'corsair-entry-scry-if-discard') {
      // Buzo del Naufragio: escruta 1 si hay alguna carta en tu descarte.
      if (next.players[piece.owner].discard.length > 0) next = queueScry(next, piece.owner, card.id, effect.value ?? 1, piece.instanceId);
    } else if (effect.kind === 'passive' && effect.id === 'entry-adjacent-ally-attack') {
      // Grumete de la Campana: una aliada adyacente gana Ataque hasta el final del turno.
      next = queueDecision(next, piece.owner, card.id, { kind: 'ally', remaining: 1, optional: false, reason: 'ally-attack',
        amount: effect.value ?? 1, adjacent: true, anchor: piece.position, excludePieceId: piece.instanceId });
    } else if (effect.kind === 'passive' && effect.id === 'entry-damage-strongest') {
      const victim = strongestEnemy(next, piece.owner);
      if (victim) next = damagePiece(next, victim.instanceId, effect.value ?? 1, piece.owner, card.vfx.impactEffect, undefined, card);
    } else if (effect.kind === 'passive' && (effect.id === 'entry-adjacent-enemy-damage' || effect.id === 'entry-adjacent-unit-damage')) {
      // «Una unidad» no alcanza a estructuras; «una pieza» o «una carta», sí.
      const onlyUnits = effect.id === 'entry-adjacent-unit-damage';
      next = chooseEnemy(next, piece.owner, card, 'enemy-damage',
        (candidate) => distance(candidate.position, piece.position) === 1 && (!onlyUnits || isUnitPiece(candidate)), effect.value ?? 1);
    } else if (effect.kind === 'passive' && effect.id === 'copy-adjacent-attack') {
      // Quimera del Caos: copia a la adyacente más fuerte, y para siempre (antes se le iba al acabar el turno).
      const allyAttack = Math.max(0, ...alliesBeside(next, piece).map((ally) => (pieceDefinition(ally)?.attack ?? 0) + (ally.permanentAttackBonus ?? 0)));
      if (allyAttack > 0) next = updatePiece(next, piece.instanceId, (candidate) => growForever(candidate, allyAttack, 0));
    } else if (effect.kind === 'passive' && effect.id === 'avatar-attack-buff') {
      // Samsara — Avatar: bono de +Ataque solo si ya murió una unidad propia este turno.
      if ((next.players[piece.owner].unitsDiedThisTurn ?? 0) > 0) {
        next = updatePiece(next, piece.instanceId, (candidate) => growForever(candidate, effect.value ?? 1, 0));
      }
    } else if (effect.kind === 'passive' && effect.id === 'avatar-stat-buff') {
      if ((next.players[piece.owner].unitsDiedThisTurn ?? 0) > 0) {
        const value = effect.value ?? 1;
        next = updatePiece(next, piece.instanceId, (candidate) => growForever(candidate, value));
      }
    } else if (effect.kind === 'passive' && effect.id === 'avatar-grant-swift-strike') {
      if ((next.players[piece.owner].unitsDiedThisTurn ?? 0) > 0) {
        next = updatePiece(next, piece.instanceId, (candidate) => ({
          ...candidate, grantedKeywords: [...(candidate.grantedKeywords ?? []), 'swift-strike'],
        }));
      }
    } else if (effect.kind === 'passive' && effect.id === 'avatar-discard-enemy') {
      if ((next.players[piece.owner].unitsDiedThisTurn ?? 0) > 0) {
        next = resolveDrawAndDiscard(next, opponentOf(piece.owner), 0, effect.value ?? 1);
      }
    } else if (effect.kind === 'claim-mandate') {
      next = { ...next, mandate: piece.owner };
    } else if (effect.kind === 'destroy-strongest-enemy') {
      // Tzitzimitl, Estrella Caída (Quinto Sol): mismo criterio que la
      // Balanza de Maat, pero como efecto de entrada en vez de hechizo.
      const victim = strongestEnemy(next, piece.owner);
      if (victim) next = destroyPiece(next, victim.instanceId, piece.owner, card.vfx.impactEffect, undefined, card);
    } else if (effect.kind === 'passive' && effect.id === 'entry-self-permanent-buff') {
      // Colibrí del Sur (Quinto Sol): se refuerza a sí mismo al pagar su propio Sacrificio.
      const value = effect.value ?? 1;
      next = updatePiece(next, piece.instanceId, (candidate) => growForever(candidate, value));
    } else if (effect.kind === 'passive' && effect.id === 'entry-draw-per-sun-count') {
      // Serpiente Emplumada (Quinto Sol): roba 1 carta por cada N puntos de Cuenta del Sol.
      const divisor = effect.value ?? 3;
      const draws = Math.floor((next.players[piece.owner].sunCount ?? 0) / divisor);
      if (draws > 0) next = resolveDrawAndDiscard(next, piece.owner, draws, 0);
    } else if (effect.kind === 'passive' && effect.id === 'sun-count-floor') {
      // Piedra del Sol (Quinto Sol): la Cuenta del Sol nunca empieza por debajo de este valor.
      const floor = effect.value ?? 2;
      const owner = next.players[piece.owner];
      if ((owner.sunCount ?? 0) < floor) next = withPlayer(next, piece.owner, { ...owner, sunCount: floor });
    } else if (effect.kind === 'passive' && effect.id === 'entry-infect-all-enemies') {
      // Alcalde Caído (Plaga).
      next = infectAllEnemies(next, piece.owner);
    } else if (effect.kind === 'destroy-low-health-all') {
      // Danzante de la Destrucción: barrido de Vida baja, sin distinguir bando.
      for (const target of next.board.filter(
        (candidate) => pieceDefinition(candidate)?.type === 'unit' && candidate.currentHealth <= effect.threshold,
      )) {
        next = destroyPiece(next, target.instanceId, piece.owner, card.vfx.impactEffect, undefined, card);
      }
    } else if (effect.kind === 'passive' && effect.id === 'scorch-adjacents') {
      const expiresOnTurn = state.turn + 2;
      const scorched = orthogonalNeighbors(piece.position).map((position) => ({
        kind: 'scorched' as const, position, sourceOwner: piece.owner, expiresOnTurn,
      }));
      next = {
        ...next,
        tileEffects: [
          ...next.tileEffects.filter((tile) => !scorched.some((added) => added.position.x === tile.position.x && added.position.y === tile.position.y)),
          ...scorched,
        ],
      };
    }
  }
  const discardEffect = resolvedEffects.find((effect) => effect.kind === 'discard');
  if (discardEffect?.kind === 'discard') {
    const target = discardEffect.target === 'enemy-hand' ? opponentOf(piece.owner) : piece.owner;
    next = target === piece.owner ? queueDiscard(next, target, card.id, discardEffect.amount) : resolveDrawAndDiscard(next, target, 0, discardEffect.amount);
    // Pesadilla Mortal: además de descartar de la mano enemiga, debilita a las unidades enemigas en juego.
    if (discardEffect.target === 'enemy-hand' && card.effects.some((e) => e.kind === 'passive' && e.id === 'discarded-units-weaken')) {
      const weaken = card.effects.find((e) => e.kind === 'passive' && e.id === 'discarded-units-weaken');
      const amount = weaken?.kind === 'passive' ? weaken.value ?? 1 : 1;
      for (const enemyUnit of next.board.filter((p) => p.owner === target && pieceDefinition(p)?.type === 'unit')) {
        next = damagePiece(next, enemyUnit.instanceId, amount, piece.owner, card.vfx.impactEffect, undefined, card);
      }
    }
  }
  return next;
};

/**
 * «La primera unidad aliada que entra en su red cada turno»: vale igual para
 * quien se despliega conectado que para quien llega andando. `origin` es la
 * casilla de la que viene; las piezas con las que ya compartía red no le dan
 * la bienvenida otra vez.
 */
export const welcomeToNetwork = (state: MatchState, pieceId: string, origin?: Position): MatchState => {
  const guest = state.board.find((piece) => piece.instanceId === pieceId);
  if (!guest || pieceDefinition(guest)?.type !== 'unit') return state;
  const network = myceliumNetwork(state, guest);
  if (network.length < 2) return state;
  const past = origin && { ...guest, position: origin };
  const known = new Set(past ? myceliumNetwork({ ...state, board: state.board.map((piece) => piece.instanceId === pieceId ? past : piece) }, past)
    .map((piece) => piece.instanceId) : []);
  let next = state;
  for (const source of network) {
    if (source.instanceId === pieceId || known.has(source.instanceId) || source.myceliumEntryUsedTurn === next.turn) continue;
    const effect = pieceDefinition(source)?.effects.find((candidate) => candidate.kind === 'passive'
      && (candidate.id === 'mycelium-entry-shield' || candidate.id === 'mycelium-entry-health'));
    if (effect?.kind !== 'passive') continue;
    next = updatePiece(next, source.instanceId, (current) => ({ ...current, myceliumEntryUsedTurn: next.turn }));
    if (effect.id === 'mycelium-entry-health') next = updatePiece(next, pieceId, (current) => ({
      ...current, currentHealth: current.currentHealth + 1, permanentHealthBonus: (current.permanentHealthBonus ?? 0) + 1,
    }));
    else next = grantShield(next, pieceId, effect.value ?? 1);
  }
  return next;
};

interface Deployment {
  readonly receivesForgeBuff?: boolean;
  readonly paysOffering?: boolean;
  readonly sparkFace?: SparkFace;
}

/** Lo que le pasa a la pieza enemiga elegida. */
export const resolveEnemyChoice = (state: MatchState, owner: PlayerId, card: CardDefinition | undefined, reason: BoardDecision['reason'], piece: BoardPiece, amount = 1): MatchState => {
  const effectId = card?.vfx.impactEffect ?? 'impact';
  // Ferro con 6 Infamia: si la estructura ya está floja, la abre del todo.
  if (reason === 'enemy-destroy' || (reason === 'enemy-pick-lock' && piece.currentHealth <= 3)) return destroyPiece(state, piece.instanceId, owner, effectId, undefined, card);
  if (reason === 'enemy-silence' || reason === 'enemy-pick-lock') return silencePiece(state, piece.instanceId);
  if (reason === 'enemy-stun') return stunPiece(state, piece.instanceId, owner);
  if (reason === 'enemy-freeze') return applySialuDraw(addStatus(state, piece.instanceId, amount), owner, piece.instanceId);
  return damagePiece(state, piece.instanceId, amount, owner, effectId, undefined, card);
};

/** Una pieza enemiga que elige el jugador; con una sola candidata no se pregunta. */
export const chooseEnemy = (state: MatchState, owner: PlayerId, card: CardDefinition, reason: NonNullable<BoardDecision['reason']>, valid: (piece: BoardPiece) => boolean, amount = 1): MatchState => {
  const foes = state.board.filter((piece) => piece.owner !== owner && valid(piece) && !(isCommander(piece) && reason === 'enemy-destroy'));
  if (foes.length === 1) return resolveEnemyChoice(state, owner, card, reason, foes[0]!, amount);
  return queueDecision(state, owner, card.id, { kind: 'enemy', remaining: 1, optional: false, reason, amount, candidateIds: foes.map((piece) => piece.instanceId) });
};

/** Pone en juego una carta de la mano o del mazo sin pagarla: entra como cualquier otra, con sus efectos de entrada. */
export const putIntoPlay = (state: MatchState, owner: PlayerId, instanceId: string, position: Position, extra: Partial<BoardPiece>): MatchState => {
  const player = state.players[owner];
  const instance = [...player.hand, ...player.deck, ...player.discard].find((entry) => entry.instanceId === instanceId);
  const card = instance && CARD_BY_ID[instance.cardId];
  if (!instance || !card) return state;
  const others = (entry: CardInstance) => entry.instanceId !== instanceId;
  const next = withPlayer(state, owner, { ...player, hand: player.hand.filter(others), deck: player.deck.filter(others), discard: player.discard.filter(others) });
  const deployed = deployPiece(state, next, owner, card, instance, position, {});
  return deployed ? updatePiece(deployed, instanceId, (piece) => ({ ...piece, ...extra })) : state;
};

/**
 * Meter una pieza en el tablero con todo lo que eso dispara. `state` es la
 * partida antes de pagar la carta (lo que miran los bonos «si ya…») y `paid`,
 * la que sigue.
 */
export const deployPiece = (
  state: MatchState,
  paid: MatchState,
  playerId: PlayerId,
  card: CardDefinition,
  instance: CardInstance,
  position: Position,
  { receivesForgeBuff = false, paysOffering = false, sparkFace }: Deployment,
): MatchState | undefined => {
  const player = state.players[playerId];
  let next = paid;
  if (card.type === 'unit' && !hasCreatureSpace(paid, playerId)) return undefined;
  const maximumHealth = card.type === 'unit' ? card.health : card.resistance;
  if (maximumHealth === undefined) return undefined;
  const commanderId = player.commanderId;
  const verdaniaBonus = commanderId === 'verdania-guardiana-raices' && card.type === 'unit' ? 1 : 0;
  // Némesis (Olimpo): mientras la Hybris propia sea baja, sus unidades entran más duras.
  const nemesisBonus =
    commanderId === 'nemesis-la-que-mide' && card.type === 'unit' && (player.hybris ?? 0) <= 5 ? 1 : 0;
  // Vaelith (Bestiario): mientras controles una unidad con Guardia, sus unidades entran más duras.
  const vaelithBonus =
    commanderId === 'vaelith-la-guardabestias' && card.type === 'unit'
    && state.board.some((piece) => piece.owner === playerId && hasKeyword(piece, 'guard'))
      ? 1
      : 0;
  // Oso Forestal / Arboleda Sagrada: cada aliada propia en juego con esta aura suma su bono
  // a toda unidad nueva que entra (no a estructuras: el texto dice «unidades»).
  const alliedAuraBonus = card.type === 'unit' ? entryHealthAura(state, playerId) : 0;
  // El escudo preventivo al entrar lo concede la aura de Asterin o la propia carta (Ángel Celestial).
  const ownShieldEffect = card.type === 'unit'
    ? card.effects.find((effect) => effect.kind === 'passive' && effect.id === 'entry-shield-gain')
    : undefined;
  // Márnak, Raíz Profunda: sus Guardias entran ya escudadas. Se queda con el
  // mayor de los escudos disponibles en vez de sumarlos, para que dos
  // fuentes de escudo no se acumulen sin querer.
  const marnakShield =
    commanderId === 'marnak-raiz-profunda' && card.type === 'unit' && card.keywords.includes('guard') ? 2 : 0;
  // Nerith (Marea): con el agua alta, la primera unidad del turno entra a cubierto.
  const nerithShield = commanderId === 'nerith-voz-de-la-resaca' && card.type === 'unit'
    && !player.firstUnitDeployedThisTurn && tidePhase(state) === 'high' ? 2 : 0;
  const veyraShield = commanderId === 'veyra-espada-consagrada' && card.keywords.includes('flying') ? 1 : 0;
  const zephShield = commanderId === 'zeph-sin-orilla' && card.type === 'unit' && !player.firstUnitDeployedThisTurn ? 1 : 0;
  const shieldAmount = Math.max(
    zephShield,
    veyraShield,
    card.type === 'unit' && xiwangmuFavours(state, playerId) ? 1 : 0,
    commanderId === 'asterin-protector-luz' && card.type === 'unit' ? 1 : 0,
    nerithShield,
    ownShieldEffect?.kind === 'passive' ? ownShieldEffect.value ?? 1 : 0,
    marnakShield,
    leaderEntryShield(state, playerId, card),
  );
  const asterinShield = shieldAmount > 0;
  // Borrán, Yunque Vivo: sus estructuras entran más duras de lo que dice la carta.
  const borranReinforcement = commanderId === 'borran-yunque-vivo' && card.type === 'structure' ? 2 : 0;
  // Nyxaris: la primera unidad del turno entra golpeando, pero no camina: con
  // las dos cosas cruzaba el tablero y caía sobre cualquiera antes de que se
  // la viera venir. Zeph le da pies y un escudo; atacar, hasta el siguiente.
  const firstOfTurn = card.type === 'unit' && !player.firstUnitDeployedThisTurn;
  const nyxarisRush = firstOfTurn && commanderId === 'nyxaris-heraldo-vacio';
  const zephRush = firstOfTurn && commanderId === 'zeph-sin-orilla';
  const naraRush = leaderGrantsImpulse(state, playerId, card);
  if (naraRush) next = spendLeader(next, playerId);
  // Samsara — Renacer/Karma: bonos permanentes que la copia trae de vuelta de la mano.
  const renacerBonusAttack = instance.bonusAttack ?? 0;
  const renacerBonusHealth = instance.bonusHealth ?? 0;
  // Jade — Generación: +1/+1 si ya controlas una unidad del elemento que
  // genera al de esta carta (Madera→Fuego→Tierra→Metal→Agua→Madera).
  const elementBonus =
    card.type === 'unit' && card.element
    && state.board.some(
      (ally) => ally.owner === playerId && pieceDefinition(ally)?.element === elementGeneratorOf(card.element!),
    )
      ? 1
      : 0;
  // Horda (Plaga): al entrar, +N/+N permanentes por cada OTRA unidad
  // propia con Horda que YA estuviera en el tablero (se cuenta una vez, no
  // se recalcula después — a diferencia de la Fosa Común Andante, que
  // recalcula su bono cada vez que ataca).
  const hordaPermanentBuff = card.type === 'unit'
    ? card.effects.find((effect) => effect.kind === 'passive' && effect.id === 'horda-permanent-buff')
    : undefined;
  const hordaPermanentBonus = hordaPermanentBuff?.kind === 'passive'
    ? (hordaPermanentBuff.value ?? 1) * state.board.filter(
        (piece) => piece.owner === playerId
          && pieceDefinition(piece)?.effects.some(
            (effect) => effect.kind === 'passive' && (effect.id === 'horda-attack-bonus' || effect.id === 'horda-permanent-buff'),
          ),
      ).length
    : 0;
  // Forja — Ensamblaje N: +1/+1 por estructura aliada, con tope. Se calcula
  // ANTES de meter la pieza en el tablero, así que una estructura no se
  // cuenta a sí misma si lo que entra es una estructura.
  const forjaAssembly = card.type === 'unit' ? assemblyBonus(state, playerId, card) : 0;
  // Forja — la Cadena de Montaje y Torvald engordan lo que se levanta.
  const forjaAnvilBonus = card.type === 'unit' && card.subtype === 'Autómata'
    ? state.board.filter(
        (ally) => ally.owner === playerId
          && pieceDefinition(ally)?.effects.some(
            (effect) => effect.kind === 'passive' && effect.id === 'automata-attack-bonus',
          ),
      ).length
    : 0;
  const forjaStructureBonus = card.type === 'structure'
    ? structureEntryBonus(state, playerId, player.commanderId)
    : 0;
  // Lo que se entra por encima de la carta es Vida máxima, no un adelanto: así se puede curar.
  const extraHealth = verdaniaBonus + nemesisBonus + vaelithBonus + alliedAuraBonus + borranReinforcement + renacerBonusHealth + elementBonus + hordaPermanentBonus + forjaAssembly + forjaStructureBonus
    + (commanderId === 'turia-la-madre-de-la-manada' && (card.subtype === 'Herbívoro' || card.subtype === 'Nido') ? (card.subtype === 'Nido' ? 2 : 1) : 0);
  const permanentBonus = renacerBonusAttack + elementBonus + hordaPermanentBonus + forjaAssembly + forjaAnvilBonus
    + (commanderId === 'turia-la-madre-de-la-manada' && card.subtype === 'Herbívoro' ? 1 : 0);
  const eggs = nestCycle(state, playerId, card);
  const piece: BoardPiece = {
    sparkFace,
    instanceId: instance.instanceId,
    cardId: card.id,
    owner: playerId,
    position,
    currentHealth: maximumHealth + extraHealth,
    attackModifier: (receivesForgeBuff ? 1 : 0) + permanentBonus,
    movedThisTurn: false,
    attackedThisTurn: false,
    enteredOnTurn: state.turn,
    statuses: asterinShield ? [{ kind: 'shielded', amount: shieldAmount }] : [],
    ...(eggs !== undefined ? { nestEggs: eggs } : {}),
    ...(nyxarisRush ? { grantedKeywords: ['swift-strike' as const] } : zephRush || naraRush ? { grantedKeywords: ['impulse' as const] } : {}),
    ...(extraHealth > 0 ? { permanentHealthBonus: extraHealth } : {}),
    ...(permanentBonus > 0 ? { permanentAttackBonus: permanentBonus } : {}),
    ...(instance.renacerSpent ? { renacerSpent: true } : {}),
  };
  const banner = player.ascension === 'banner' && card.type === 'unit' ? 1 : 0;
  next = stabilizeFormation({ ...next, board: [...next.board, banner
    ? { ...piece, currentHealth: piece.currentHealth + banner, permanentHealthBonus: (piece.permanentHealthBonus ?? 0) + banner } : piece] });
  // Campeones del Alba: al entrar pueden jurar proteger a una aliada adyacente.
  if (isAlbaChampion(card)) next = queueDecision(next, playerId, card.id, { kind: 'ally', remaining: 1, optional: true, reason: 'oath',
    actorPieceId: piece.instanceId, adjacent: true, anchor: position, excludePieceId: piece.instanceId });
  // Garran: otra aliada adyacente, a tu elección, gana +1/+1 para siempre.
  if (card.id === 'garran-domador-sin-latigo') next = queueDecision(next, playerId, card.id, { kind: 'ally', remaining: 1, optional: false, reason: 'ally-buff',
    amount: 1, adjacent: true, anchor: position, excludePieceId: piece.instanceId });
  // Pip: desactiva para siempre una estructura barata del rival.
  if (card.id === 'pip-la-que-desactiva') next = chooseEnemy(next, playerId, card, 'enemy-destroy',
    (foe) => pieceDefinition(foe)?.type === 'structure' && totalCardCost(CARD_BY_ID[foe.cardId]!) <= 2);
  if (card.id === 'brasen-el-que-prendio-su-aldea') {
    const high = (next.players[playerId].infamia ?? 0) >= 6;
    for (const adj of next.board.filter((p) => p.instanceId !== piece.instanceId && distance(p.position, position) === 1 && pieceDefinition(p)?.type === 'unit')) {
      if (high && adj.owner === playerId) continue;
      next = damagePiece(next, adj.instanceId, high ? 2 : 1, playerId, card.vfx.impactEffect, position, card);
    }
  }
  if (card.id === 'el-sin-cuernos') next = addInfamia(next, playerId, 1);
  if (card.id === 'el-desterrado-del-monte') {
    // Una pérdida, no un golpe propio: ni suma daño hecho ni da Infamia, y si te deja a cero, has perdido.
    next = applyNexusLoss(next, playerId, 3, 'grillete-destierro');
    if ((next.players[playerId].infamia ?? 0) >= 9) {
      next = updatePiece(next, piece.instanceId, (p) => ({ ...p, attackModifier: p.attackModifier + 2, permanentAttackBonus: (p.permanentAttackBonus ?? 0) + 2, currentHealth: p.currentHealth + 2, permanentHealthBonus: (p.permanentHealthBonus ?? 0) + 2 }));
    }
  }
  // Ferro: silencia una estructura enemiga; con 6 Infamia, si ya está floja (3 o menos), la destruye.
  if (card.id === 'ferro-el-de-las-llaves-falsas') {
    const infamous = (next.players[playerId].infamia ?? 0) >= 6;
    next = chooseEnemy(next, playerId, card, infamous ? 'enemy-pick-lock' : 'enemy-silence', (foe) => pieceDefinition(foe)?.type === 'structure');
  }
  // Oszar: con 6 Infamia aturde a una unidad enemiga ya dañada.
  if (card.id === 'oszar-el-que-abrio-sin-permiso' && (next.players[playerId].infamia ?? 0) >= 6) {
    next = chooseEnemy(next, playerId, card, 'enemy-stun', (foe) => pieceDefinition(foe)?.type === 'unit' && foe.currentHealth < maximumPieceHealth(foe));
  }
  if (card.subtype === 'Secuaz' && next.board.some((s) => s.owner === playerId && speaksAs(s, 'guarida-de-ladrones') && distance(s.position, position) === 1)) {
    next = updatePiece(next, piece.instanceId, (p) => ({ ...p, grantedKeywords: [...new Set([...(p.grantedKeywords ?? []), 'impulse' as const])] }));
  }
  if (card.id === 'la-estrella-que-cae') next = { ...next, extinction: next.extinction
    ? { ...next.extinction, remaining: Math.max(1, next.extinction.remaining - 1) }
    : { owner: playerId, remaining: 4, sourceId: piece.instanceId } };
  next = applyEntryMist(next, piece, card);
  next = consumeSpoilsOnArrival(next, piece.instanceId, card);
  next = applyMistArrival(next, piece.instanceId);
  if (card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'colosos-entry-draw-with-nest')
    && next.board.some((ally) => ally.owner === playerId && pieceDefinition(ally)?.subtype === 'Nido')) {
    next = drawInternal(next, playerId);
  }
  if (card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'colosos-entry-hatchling-health')) {
    const young = alliesBeside(next, piece).filter(isHatchling);
    next = young.length === 1 ? feedHatchling(next, young[0]!.instanceId)
      : queueDecision(next, playerId, card.id, { kind: 'ally', remaining: 1, optional: false, reason: 'hatchling-health', candidateIds: young.map((ally) => ally.instanceId) });
  }
  const entryGate = card.effects.find((effect) => effect.kind === 'passive' && effect.id === 'dwarf-entry-gate');
  if (entryGate?.kind === 'passive' && next.board.some((candidate) => candidate.instanceId === piece.instanceId)) {
    const count = entryGate.value ?? 1;
    next = queueDecision(next, playerId, card.id, { kind: 'gate', remaining: count, optional: count > 1, adjacent: true, anchor: piece.position });
  }
  if (next.board.some((candidate) => candidate.instanceId === piece.instanceId)) {
    for (const effect of card.effects) {
      if (effect.kind !== 'passive') continue;
      // Centinela del Salón: escudo propio al entrar.
      if (effect.id === 'gain-infamia') next = addInfamia(next, playerId, effect.value ?? 1);
      if (effect.id === 'entry-self-shield') next = grantShield(next, piece.instanceId, effect.value ?? 1);
      // Heraldo de los Reyes: otra aliada elegida gana Ataque hasta el final del turno.
      if (effect.id === 'entry-ally-attack') next = queueDecision(next, playerId, card.id, { kind: 'ally', remaining: 1, optional: false,
        reason: 'ally-attack', amount: effect.value ?? 1, excludePieceId: piece.instanceId });
      // Juez de los Desafíos: una aliada elegida (también ella misma) gana escudo.
      if (effect.id === 'entry-ally-shield') next = queueDecision(next, playerId, card.id, { kind: 'ally', remaining: 1, optional: false,
        reason: 'ally-shield', amount: effect.value ?? 2 });
      // Sanador del Rebaño: cura a otra aliada elegida.
      if (effect.id === 'entry-ally-heal') next = queueDecision(next, playerId, card.id, { kind: 'ally', remaining: 1, optional: false,
        reason: 'ally-heal', amount: effect.value ?? 3, excludePieceId: piece.instanceId });
      // Constructor de Estandartes: otra aliada elegida gana Movimiento hasta el final del turno.
      if (effect.id === 'entry-ally-move') next = queueDecision(next, playerId, card.id, { kind: 'ally', remaining: 1, optional: false,
        reason: 'ally-move', amount: effect.value ?? 1, excludePieceId: piece.instanceId });
      // Heraldo de las Tribus: tus otras unidades ganan Movimiento hasta el final del turno.
      if (effect.id === 'entry-allies-move') next = addAlliesMovement(next, playerId, effect.value ?? 1, piece.instanceId);
      // Portador del Gran Escudo, Muralla del Salón: escudo a una aliada adyacente elegida.
      if (effect.id === 'entry-adjacent-ally-shield') next = queueDecision(next, playerId, card.id, { kind: 'ally', remaining: 1, optional: false,
        reason: 'ally-shield', amount: effect.value ?? 1, adjacent: true, anchor: piece.position, excludePieceId: piece.instanceId });
    }
  }
  const arriving = next.board.find((candidate) => candidate.instanceId === piece.instanceId);
  if (card.type === 'unit' && arriving && card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'mycelium-node')) {
    const network = myceliumNetwork(next, arriving);
    if (network.length >= 2) {
      if (next.players[playerId].commanderId === 'lumino-voz-de-la-red' && next.players[playerId].luminoNetworkTurn !== next.turn) {
        next = withPlayer(next, playerId, { ...next.players[playerId], luminoNetworkTurn: next.turn });
        next = LEADER_TOOLS.shield(healNexus(next, playerId, 1), arriving.instanceId, 1);
      }
      next = welcomeToNetwork(next, arriving.instanceId);
    }
    const ENTRY_REASONS: Readonly<Record<string, NonNullable<BoardDecision['reason']>>> = {
      'mycelium-entry-heal': 'mycelium-heal', 'mycelium-entry-buff': 'mycelium-buff', 'mycelium-entry-attack': 'mycelium-attack',
      'mycelium-entry-move': 'mycelium-move', 'mycelium-entry-repair': 'mycelium-repair',
    };
    for (const effect of card.effects) {
      if (effect.kind !== 'passive') continue;
      // Defensor de las Láminas: escudo propio si entra ya conectado.
      if (effect.id === 'mycelium-self-entry-shield' && network.length >= 2) {
        next = updatePiece(next, arriving.instanceId, (current) => ({ ...current, statuses: [...current.statuses.filter((status) => status.kind !== 'shielded'),
          { kind: 'shielded', amount: Math.max(effect.value ?? 1, current.statuses.find((status) => status.kind === 'shielded')?.amount ?? 0) }] }));
      }
      const reason = ENTRY_REASONS[effect.id];
      if (!reason) continue;
      next = queueDecision(next, playerId, card.id, { kind: 'mycelium', remaining: 1, optional: false,
        networkSourceId: arriving.instanceId, reason, amount: effect.value ?? 1 });
    }
  }
  // Muelle de las Cadenas: la primera unidad aliada que entra cada turno gana +1 Vida permanente.
  const docked = card.type === 'unit' ? next.board.find((candidate) => candidate.instanceId === piece.instanceId) : undefined;
  if (docked) for (const dock of next.board.filter((candidate) => candidate.owner === playerId && candidate.firstEntryUsedTurn !== next.turn)) {
    const welcome = pieceDefinition(dock)?.effects.find((effect) => effect.kind === 'passive' && effect.id === 'first-entry-health');
    if (welcome?.kind !== 'passive') continue;
    next = updatePiece(next, dock.instanceId, (candidate) => ({ ...candidate, firstEntryUsedTurn: next.turn }));
    next = updatePiece(next, docked.instanceId, (candidate) => growForever(candidate, 0, welcome.value ?? 1));
  }
  // Forja — la Remachadora repara al entrar: la estructura aliada más
  // dañada (la que más Resistencia ha perdido, no la que menos tiene).
  const rivetHeal = card.effects.find(
    (effect) => effect.kind === 'passive' && effect.id === 'entry-heal-structure',
  );
  if (rivetHeal?.kind === 'passive') {
    const cantidad = rivetHeal.value ?? 1;
    const maltrecha = next.board
      .filter((item) => {
        if (item.owner !== playerId) return false;
        const definition = pieceDefinition(item);
        return definition?.type === 'structure' && item.currentHealth < maximumPieceHealth(item);
      })
      .sort((a, b) => (maximumPieceHealth(b) - b.currentHealth) - (maximumPieceHealth(a) - a.currentHealth) || a.instanceId.localeCompare(b.instanceId))[0];
    if (maltrecha) {
      next = healPiece(next, maltrecha.instanceId, cantidad);
    }
  }
  // Forja — la Soldadora Veterana escuda a otra unidad aliada al entrar.
  const welderShield = card.effects.find(
    (effect) => effect.kind === 'passive' && effect.id === 'entry-shield-ally',
  );
  if (welderShield?.kind === 'passive') {
    next = queueDecision(next, playerId, card.id, { kind: 'ally', remaining: 1, optional: false, reason: 'ally-shield',
      amount: welderShield.value ?? 1, excludePieceId: piece.instanceId });
  }
  // Forja — el motor de la facción: cada estructura suya que entra da +1 de
  // Ataque PERMANENTE a todos tus autómatas. Va después de meter la pieza en
  // el tablero, pero eso da igual: una estructura no es un autómata, así que
  // no se beneficia de su propia entrada.
  if (isForgeStructure(card)) {
    next = windUpAutomata(next, playerId, 1);
  }
  if (card.type === 'unit') {
    next = withPlayer(next, playerId, { ...next.players[playerId], firstUnitDeployedThisTurn: true });
  }
  if (nyxarisRush || zephRush) {
    next = enqueue(next, {
      type: 'summon', actorId: playerId, targetId: piece.instanceId, to: position,
      effectId: 'commander-void-aura', faction: card.faction, durationMs: 300,
    });
  }
  next = enqueue(next, {
    type: 'summon', actorId: playerId, targetId: piece.instanceId, to: position,
    // La carta viaja en el evento para que la presentación pueda dar a cada
    // rareza su propia entrada; no cambia ninguna regla.
    cardId: card.id,
    effectId: card.vfx.summonEffect, faction: card.faction, durationMs: 440,
    // Las unidades ya se presentan solas al aparecer en su casilla; una
    // estructura cambia reglas del tablero y conviene leerla antes.
    ...(card.type === 'structure' ? { cast: { kind: 'structure' as const, sourceId: card.id } } : {}),
  });
  if (verdaniaBonus > 0) {
    next = enqueue(next, {
      type: 'shield', actorId: playerId, targetId: piece.instanceId, to: position,
      amount: verdaniaBonus, effectId: 'commander-nature-aura', durationMs: 300,
    });
  }
  if (alliedAuraBonus > 0) {
    next = enqueue(next, {
      type: 'shield', actorId: playerId, targetId: piece.instanceId, to: position,
      amount: alliedAuraBonus, effectId: 'nature-ally-aura', durationMs: 300,
    });
  }
  if (asterinShield) {
    next = enqueue(next, {
      type: 'shield', actorId: playerId, targetId: piece.instanceId, to: position,
      amount: shieldAmount, effectId: 'commander-order-aura', durationMs: 300,
    });
  }
  return resolveEntryEffects(next, piece, card, paysOffering);
};

/** Jade — Generación: qué elemento genera al elemento dado, en el ciclo fijo de cinco. */
const elementGeneratorOf = (element: (typeof ELEMENTS)[number]): (typeof ELEMENTS)[number] => {
  const index = ELEMENTS.indexOf(element);
  return ELEMENTS[(index - 1 + ELEMENTS.length) % ELEMENTS.length]!;
};
