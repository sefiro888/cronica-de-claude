import { canReturnCommander, getCommanderDeploymentPositions } from './engine';
import { lycanFromRegistry, spendsWish } from './geniosLicantropos';
import { creatureCount, fieldCommander, isCommander } from './commanderTrial';
import { enemyCommander, objectiveDistance } from './aiObjective';
import { genieCardIsUseful } from './aiGenios';
import { hasKeyword } from './pieceRules';
import { BATTLE_TACTICAL_BUDGET, replyNexusDamage, tacticalValue, type TacticalBudget } from './aiTactics';
import { STRATEGY_BUDGET, actionGain, changesTheBattle, growingHaste, lethalAction, planStrategicAction, pressAdvantage, standoffNerve, strategyMood, type StrategicPlan } from './aiStrategy';
import { BOARD_SIZE, distanceToCenter, distanceToEnemyNexusRow, nexusRow } from './board';
import { givesCover, isBlocked } from './terrain';
import { BATTLE_CARD_BY_ID as CARD_BY_ID } from './battleCards';

const aiCardOf = (entry: { readonly cardId: string; readonly lycanBeast?: boolean }) => lycanFromRegistry(entry, CARD_BY_ID);
import { canPayOffering, offeringCost, offeringOf } from './duna';
import { COMMANDER_BY_ID } from './decks';
import {
  applyAction,
  battleSignature,
  imagineAction,
  canPlayHandCard,
  canStrikeNexus,
  effectiveCost,
  getValidAttacks,
  getValidDevourTargets,
  getBreakableObstacles,
  getValidDeploymentPositions,
  getValidMoves,
  getWorksPositions,
  needsSacrifice,
  nexusOutOfReach,
  reactionBlockReason,
  spellNeedsPiece,
  validSpellTargets,
  decisionOptions,
  stabilizeFormation,
} from './engine';
import { canAscend, hasRule, hidePreparedReaction, isCenter, WORKS_COST, type AscensionId } from './optionalRules';
import { planManaPayment } from './mana';
import { attackSinksDefender } from './kalevala';
import { standingAttack } from './attack';
import { sparkEffects } from './goblins';
import { allyFavour, chooseHandAction, sacrificeOrder, settleHandChoices } from './aiChoices';
import { leaderFavour, leaderPowerIsRipe } from './secondCommandersAi';
import { spendTrophies, spoilsMoveValue } from './horda';
import { dischargeLine, formationAttackBonus, hasDischarge } from './tercios';
import { healthOverPrinted, textActive } from './pieceText';
import { isAlbaChampion, isLegend } from './albaGrillete';
import type {
  BoardPiece,
  CardDefinition,
  CardInstance,
  FactionId,
  GameAction,
  MatchState,
  PlayerId,
  Position,
  SpellTarget,
} from './types';

/**
 * Todas las rutinas de decisión reciben el asiento en el que juegan (`me`).
 * En la partida real siempre es 'ai' —el valor por defecto, para no cambiar
 * ninguna llamada existente—, pero dejarlo parametrizado permite enfrentar a
 * la IA contra sí misma en los dos bandos (ver la simulación de balance),
 * que es la única forma de medir el equilibrio entre facciones sin que el
 * resultado dependa de qué lado juega mejor.
 */
const rivalOf = (me: PlayerId): PlayerId => (me === 'player' ? 'ai' : 'player');

const MAX_AI_ACTIONS = 64;

/**
 * Nivel de la IA rival. Nunca cambia qué jugadas son legales, solo cuáles elige:
 *
 * - `easy`: no remata el Nexo, pelea solo en el tablero y deja respirar.
 * - `normal`: el planificador de `aiStrategy.ts` mirando pocas jugadas y como
 *   mucho dos seguidas. Hasta el 24 de diciembre golpeaba pieza por pieza en un orden fijo, y con
 *   los pueblos que no viven de eso no ganaba nunca.
 * - `hard`: planifica el turno entero con `aiStrategy.ts`. Su base evalúa TODOS los pares atacante-objetivo posibles antes de mover
 *   ficha y elige el mejor intercambio, midiendo qué muere de cada lado y el
 *   contragolpe que va a recibir. Solo golpea el Nexo cuando eso vale más que
 *   el mejor intercambio disponible (o cuando es letal).
 * - `master`: el mismo planificador con una búsqueda más ancha y profunda, y
 *   además simula la respuesta del rival antes de decidirse.
 */
export type AiDifficulty = 'easy' | 'normal' | 'hard' | 'master';

/**
 * Sesgo de puntuación por arquetipo de facción: cada IA rival prioriza sus
 * propias cartas y objetivos de forma distinta según su identidad temática
 * (ver src/game/factions.ts). Solo reordena candidatos ya válidos; nunca
 * habilita una jugada que el motor rechazaría.
 */
export const factionCardBias = (card: CardDefinition, faction: FactionId | undefined): number => {
  if (!faction) return 0;
  switch (faction) {
    case 'fury':
      return (card.attack ?? 0) * 1.5 + card.effects.reduce((sum, effect) => sum + (effect.kind === 'scorch' ? 5 : effect.kind === 'damage' ? effect.amount : 0), 0);
    case 'arcane':
      return card.effects.reduce((sum, effect) => sum + (effect.kind === 'freeze' ? 6 : effect.kind === 'draw' ? effect.amount * 3 : effect.kind === 'scry' ? effect.amount * 2 : 0), 0);
    case 'nature':
      return (card.health ?? card.resistance ?? 0) * 1.5 + card.effects.reduce((sum, effect) => sum + (effect.kind === 'heal-nexus' ? effect.amount * 2 : 0), 0);
    case 'order':
      return (card.type === 'structure' ? 6 : 0) + card.effects.reduce((sum, effect) => sum + (effect.kind === 'passive' && effect.id === 'target-attack-until-end' ? 4 : 0), 0);
    case 'shadow':
      return card.effects.reduce((sum, effect) => sum + (effect.kind === 'discard' ? effect.amount * 4 : effect.kind === 'adjacent-damage' ? effect.amount * 2 : effect.kind === 'splash-weakest-enemy' ? effect.amount * 2 : 0), 0);
    case 'void':
      return (card.unique ? 4 : 0) + card.effects.reduce((sum, effect) => sum + (effect.kind === 'refresh-move' ? 5 : effect.kind === 'passive' ? 2 : 0), 0);
    default:
      return 0;
  }
};

const seatFaction = (state: MatchState, me: PlayerId): FactionId | undefined =>
  COMMANDER_BY_ID[state.players[me].commanderId]?.faction;

const cardScore = (card: CardDefinition, faction?: FactionId): number => {
  const cost = card.cost.generic + Object.values(card.cost.colored).reduce<number>((sum, value) => sum + (value ?? 0), 0);
  const boardValue = (card.attack ?? 0) * 2 + (card.health ?? card.resistance ?? 0);
  const removalValue = card.effects.reduce(
    (sum, effect) => sum + (effect.kind === 'damage' ? effect.amount * 3 : effect.kind === 'freeze' || effect.kind === 'sink' ? 4 : effect.kind === 'draw' ? effect.amount * 2 : 0),
    0,
  );
  // Palabras clave que valen más de lo que dicen los números impresos: sin
  // esto la IA trataba a un Ariete con Perforar igual que a un 4/5 cualquiera.
  const keywordValue =
    (card.keywords.includes('pierce') ? (card.attack ?? 0) : 0) +
    (card.keywords.includes('lifelink') ? (card.attack ?? 0) : 0) +
    (card.keywords.includes('stun') ? 3 : 0) +
    (card.keywords.includes('guard') ? 2 : 0) +
    (card.keywords.includes('flying') ? 2 : 0);
  return boardValue + removalValue + keywordValue + cost + (card.unique ? 2 : 0) + factionCardBias(card, faction);
};

const stableTieBreaker = (value: string, seed: number): number => {
  let hash = seed >>> 0;
  for (const character of value) hash = Math.imul(hash ^ character.charCodeAt(0), 16_777_619) >>> 0;
  return hash;
};

const chooseEnemyTarget = (state: MatchState, card: CardDefinition, me: PlayerId): BoardPiece | undefined => {
  // `validSpellTargets` es la misma comprobación que usa el motor para
  // aceptar la jugada, así que ya filtra estructuras cuando el hechizo las
  // rechaza, y también casos por carta (Juicio Divino solo contra 2 Vida o
  // menos) que antes esta función no conocía — la IA podía elegir un
  // objetivo que el motor iba a rechazar siempre, con el mismo riesgo de
  // bucle que tuvo Maldición Sombra.
  const allowed = validSpellTargets(state, me, card).filter((piece) => piece.owner !== me);
  return [...allowed].sort((left, right) => {
    const leftCard = aiCardOf(left);
    const rightCard = aiCardOf(right);
    const leftThreat = (leftCard?.attack ?? 0) * 3 - left.currentHealth;
    const rightThreat = (rightCard?.attack ?? 0) * 3 - right.currentHealth;
    return rightThreat - leftThreat || left.currentHealth - right.currentHealth || left.instanceId.localeCompare(right.instanceId);
  })[0];
};

const enemiesBeside = (state: MatchState, piece: BoardPiece): number => state.board.filter((foe) => foe.owner !== piece.owner && textActive(foe)
  && Math.abs(foe.position.x - piece.position.x) + Math.abs(foe.position.y - piece.position.y) === 1).length;
const attackOf = (piece: BoardPiece): number => (aiCardOf(piece)?.attack ?? 0) + piece.attackModifier;

/** A quién señala la IA con los hechizos de Alba y Grillete sobre una unidad propia; con 0, mejor guardarlo. */
const ALLY_AIMS: Readonly<Record<string, (state: MatchState, piece: BoardPiece) => number>> = {
  'lycan-form-target': (_, piece) => {
    const card = aiCardOf(piece);
    return !piece.lycanBeast && card?.beastForm && textActive(piece)
      ? card.beastForm.attack - (card.attack ?? 0) + (piece.attackedThisTurn ? 0 : 2) + (piece.movedThisTurn ? 0 : 1) : 0;
  },
  // Al que esté más cerca de ser Leyenda.
  'alba-gesta': (_, piece) => 1 + (piece.gestaCount ?? 0) * 10 + attackOf(piece),
  // Jura quien más aguanta.
  'alba-oath': (_, piece) => piece.oathTo ? 0 : piece.currentHealth - 2,
  // Pasa delante quien más Vida tiene, y solo si hay enemigas cerca de alguna.
  'alba-swap-guard': (state, piece) => state.board.some((ally) => ally.owner === piece.owner && ally.currentHealth * 2 <= piece.currentHealth
    && enemiesBeside(state, ally) > 0 && Math.abs(ally.position.x - piece.position.x) + Math.abs(ally.position.y - piece.position.y) === 1) ? piece.currentHealth : 0,
  // Se rescata a la que está a punto de caer, no a una Leyenda ni a una sana.
  'alba-bounce-draw': (_, piece) => {
    const full = (aiCardOf(piece)?.health ?? 1) + healthOverPrinted(piece);
    return isLegend(piece) || piece.currentHealth * 2 > full ? 0 : 1 + full;
  },
  // Golpe veloz solo rinde en una recién llegada que ya tenga a quién pegar.
  'grillete-no-honor': (state, piece) => piece.enteredOnTurn === state.turn && !piece.attackedThisTurn && enemiesBeside(state, piece) ? 1 + attackOf(piece) : 0,
};

/** Cartas cuya mejor destinataria no se deduce mirando cómo queda la mesa. */
const hasNaturalAim = (card: CardDefinition | undefined): boolean => Boolean(card?.effects.some((effect) =>
  effect.kind in ALLY_AIMS || (effect.kind === 'passive' && effect.id === 'sacrifice-return-buffed')));

const targetForCard = (state: MatchState, card: CardDefinition, me: PlayerId): SpellTarget | undefined => {
  // Impulso solo desbloquea a una recién llegada; dárselo a una veterana desperdiciaba Favor Prestado.
  if (card.effects.some(effect => effect.kind === 'grant-keyword' && effect.keyword === 'impulse')) {
    const ally = validSpellTargets(state, me, card).filter(piece => piece.owner === me
      && piece.enteredOnTurn === state.turn && !hasKeyword(piece, 'impulse')
      && (!piece.attackedThisTurn || !piece.movedThisTurn))
      .sort((a, b) => attackOf(b) - attackOf(a) || a.instanceId.localeCompare(b.instanceId))[0];
    return ally ? { kind: 'piece', pieceId: ally.instanceId } : undefined;
  }
  // Carne para la Horda sacrifica a la aliada elegida: la IA entrega a la más débil.
  if (card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'horde-sacrifice-buff-orcs')) {
    const victim = validSpellTargets(state, me, card).filter((piece) => piece.owner === me)
      .sort((a, b) => ((aiCardOf(a)?.attack ?? 0) + a.currentHealth) - ((aiCardOf(b)?.attack ?? 0) + b.currentHealth) || a.instanceId.localeCompare(b.instanceId))[0];
    return victim ? { kind: 'piece', pieceId: victim.instanceId } : undefined;
  }
  // Rueda que Gira y Resurrección Forzada: vuelve a la mano, más fuerte, la que
  // ya está malherida. Sin este caso la IA buscaba una enemiga, el motor lo
  // rechazaba y la carta se quedaba en la mano toda la partida.
  if (card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'sacrifice-return-buffed')) {
    const wounds = (piece: BoardPiece) => (aiCardOf(piece)?.health ?? 0) + healthOverPrinted(piece) - piece.currentHealth;
    const hurt = validSpellTargets(state, me, card).filter((piece) => piece.owner === me && wounds(piece) > 0)
      .sort((a, b) => wounds(b) - wounds(a) || a.instanceId.localeCompare(b.instanceId))[0];
    return hurt ? { kind: 'piece', pieceId: hurt.instanceId } : undefined;
  }
  if (card.id === 'bajo-los-helechos' || card.id === 'la-ley-del-mas-grande'
    || card.effects.some((effect) => effect.kind === 'passive' && ['corsair-boarding', 'corsair-signal', 'corsair-escape', 'dwarf-open-gates-move', 'dwarf-safe-path', 'dwarf-oath', 'repair-target-structure', 'target-move-until-end', 'ally-reposition', 'grant-retreat-turn'].includes(effect.id))) {
    const ally = validSpellTargets(state, me, card).filter((piece) => piece.owner === me)
      .sort((a, b) => (aiCardOf(b)?.attack ?? 0) - (aiCardOf(a)?.attack ?? 0))[0];
    return ally ? { kind: 'piece', pieceId: ally.instanceId } : undefined;
  }
  // Alba y Grillete: cada hechizo sobre una propia tiene su candidata natural.
  const allyAim = card.effects.map((effect) => ALLY_AIMS[effect.kind]).find(Boolean);
  if (allyAim) {
    const ally = validSpellTargets(state, me, card).filter((piece) => piece.owner === me)
      .map((piece) => ({ piece, value: allyAim(state, piece) })).filter(({ value }) => value > 0)
      .sort((a, b) => b.value - a.value || a.piece.instanceId.localeCompare(b.piece.instanceId))[0];
    return ally ? { kind: 'piece', pieceId: ally.piece.instanceId } : undefined;
  }
  const refreshMove = card.effects.some((effect) => effect.kind === 'refresh-move');
  if (refreshMove) {
    const movedAlly = state.board
      .filter(
        (piece) =>
          piece.owner === me && piece.movedThisTurn && aiCardOf(piece)?.type === 'unit',
      )
      .sort((left, right) => left.instanceId.localeCompare(right.instanceId))[0];
    return movedAlly ? { kind: 'piece', pieceId: movedAlly.instanceId } : undefined;
  }
  const friendlyBuff = card.effects.some((effect) => effect.kind === 'heal-unit' || effect.kind === 'grant-formation') || card.effects.some(
    (effect) => effect.kind === 'passive' && ['target-attack-until-end', 'target-permanent-buff', 'target-shield', 'target-petardazo', 'mycelium-canto', 'mycelium-link'].includes(effect.id),
  );
  if (friendlyBuff) {
    const ally = state.board
      .filter((piece) => piece.owner === me && aiCardOf(piece)?.type === 'unit')
      .sort((left, right) => {
        const attackDifference = (aiCardOf(right)?.attack ?? 0) - (aiCardOf(left)?.attack ?? 0);
        return attackDifference || left.instanceId.localeCompare(right.instanceId);
      })[0];
    return ally ? { kind: 'piece', pieceId: ally.instanceId } : undefined;
  }
  // A estas alturas ya se han resuelto los efectos con objetivo propio
  // (arriba); lo que quede que pida ficha es, por descarte, sobre una
  // enemiga. Usa la misma lista que valida el motor (`spellNeedsPiece`) en
  // vez de mantener aquí una copia — una copia separada fue justo lo que
  // dejó a Maldición Sombra sin detectar y a la IA lanzándola en vacío turno
  // tras turno sin que la partida avanzara nunca.
  if (!spellNeedsPiece(card)) return { kind: 'none' };
  const target = chooseEnemyTarget(state, card, me);
  return target ? { kind: 'piece', pieceId: target.instanceId } : undefined;
};

/**
 * Facciones con plan de asedio (punto 25). Sus mazos son muy defensivos y la
 * IA básica los perdía casi siempre: tapiaba a sus propias unidades con
 * estructuras y mandaba las tropas de una en una a morir. Con el plan, no se
 * encierra al desplegar, no da pasos de lado sin sentido y cruza el centro
 * en grupo.
 */
const SIEGE: ReadonlySet<FactionId> = new Set(['enanos', 'centauros']);
const besieger = (state: MatchState, me: PlayerId): boolean => SIEGE.has(seatFaction(state, me) as FactionId);
/** Sentido de avance en filas: hacia la fila del Nexo rival. */
const forwardStep = (me: PlayerId): number => Math.sign(nexusRow(rivalOf(me)) - nexusRow(me));
/** Turno a partir del cual el asediador deja de esperar escolta y carga igualmente. */
const SIEGE_PATIENCE_TURN = 16;
/** Aliadas que deben ir cerca para cruzar el centro; con dos rendía peor. */
const SIEGE_ESCORT = 1;

const chooseDeployment = (state: MatchState, me: PlayerId, card?: CardDefinition): Position | undefined => {
  const positions = getValidDeploymentPositions(state, me);
  if (positions.length === 0) return undefined;
  const enemyPieces = state.board.filter((piece) => piece.owner === rivalOf(me));
  // Asedio: una estructura no va justo delante de una unidad propia, ni una
  // unidad justo detrás de una estructura propia; se taparían el paso.
  const siege = besieger(state, me) && card ? forwardStep(me) : 0;
  const ownAt = (x: number, y: number, structure: boolean) => state.board.some((piece) => piece.owner === me
    && piece.position.x === x && piece.position.y === y && (aiCardOf(piece)?.type === 'structure') === structure);
  const blocking = (position: Position): number => !siege ? 0
    : card!.type === 'structure' ? (ownAt(position.x, position.y - siege, false) ? 1 : 0)
    : ownAt(position.x, position.y + siege, true) ? 1 : 0;
  return [...positions].sort((left, right) => {
    const proximity = (position: Position): number =>
      enemyPieces.length === 0
        ? distanceToCenter(position.x)
        : Math.min(...enemyPieces.map((piece) => Math.abs(position.x - piece.position.x)));
    return blocking(left) - blocking(right) || proximity(left) - proximity(right) || left.x - right.x;
  })[0];
};

/**
 * Colchón de Vida por debajo del cual la IA deja de pagar Ofrendas.
 *
 * Duna gana pagando con su Nexo, pero un bot que ofrenda siempre se suicida en
 * cinco turnos. Con este margen paga mientras va sobrada y aprieta el freno en
 * cuanto la partida se pone seria, que es más o menos lo que haría alguien.
 */
const AI_OFFERING_RESERVE = 12;

/** ¿Le conviene a la IA pagar la Ofrenda de esta carta? */
const shouldOffer = (state: MatchState, card: CardDefinition, me: PlayerId): boolean => {
  const base = offeringOf(card);
  if (base === undefined) return false;
  if (!canPayOffering(state, me, base)) return false;
  return state.players[me].nexusHealth - offeringCost(state, me, base) >= AI_OFFERING_RESERVE;
};

const actionForCard = (state: MatchState, instance: CardInstance, me: PlayerId): GameAction | undefined => {
  const card = aiCardOf(instance);
  if (!card || card.type === 'mana') return undefined;
  if (!planManaPayment(state.players[me].resources, effectiveCost(state, me, card)).payable) return undefined;
  // Las demás condiciones del motor (Sacrificio sin unidad que ofrecer,
  // Trofeos, puertas…). Sin esto, el Quinto Sol intentaba jugar sus cartas de
  // Sacrificio con el tablero vacío y el jugador veía el error del motor.
  if (!canPlayHandCard(state, me, card, instance)) return undefined;
  if (!genieCardIsUseful(state, me, card)) return undefined;
  // El campo solo se añade cuando de verdad se ofrenda: así las acciones de
  // las otras seis facciones salen exactamente igual que antes.
  const offering = shouldOffer(state, card, me) ? { offering: true } : {};
  const tribute = needsSacrifice(card) ? { sacrificeId: sacrificeOrder(state, me)[0]?.instanceId } : {};
  if (card.type === 'unit' || card.type === 'structure') {
    const position = chooseDeployment(state, me, card);
    return position
      ? { type: 'play-card', playerId: me, cardInstanceId: instance.instanceId, position, ...offering, ...tribute }
      : undefined;
  }
  const target = targetForCard(state, card, me);
  if (spellNeedsPiece(card) && (!target || target.kind !== 'piece')) return undefined;
  return { type: 'play-card', playerId: me, cardInstanceId: instance.instanceId, target, ...offering, ...tribute };
};

const chooseCardAction = (state: MatchState, skipped: ReadonlySet<string>, me: PlayerId, expired?: () => boolean): GameAction | undefined => {
  const faction = seatFaction(state, me);
  let baseline: number | undefined;
  const candidates = state.players[me].hand
    .filter((instance) => !skipped.has(instance.instanceId))
    .map((instance) => ({ instance, card: aiCardOf(instance) }))
    .filter((candidate): candidate is { instance: CardInstance; card: CardDefinition } => Boolean(candidate.card))
    .sort((left, right) =>
      cardScore(right.card, faction) - cardScore(left.card, faction) ||
      stableTieBreaker(left.instance.instanceId, state.seed + state.turn) -
        stableTieBreaker(right.instance.instanceId, state.seed + state.turn),
    );
  const plans: { action: GameAction; score: number }[] = [];
  for (const candidate of candidates) {
    const displaces = candidate.card.type === 'instant' && candidate.card.effects.some(
      (effect) => effect.kind === 'push-target' || effect.kind === 'push-all-enemies',
    );
    if (displaces) {
      if (!planManaPayment(state.players[me].resources, effectiveCost(state, me, candidate.card)).payable) continue;
      if (!canPlayHandCard(state, me, candidate.card, candidate.instance)) continue;
      if (expired?.()) continue;
      baseline ??= positionalValue(state, me, expired);
      if (expired?.()) continue;
      const plan = chooseDisplacement(state, candidate.instance, candidate.card, me, baseline, expired);
      if (plan) plans.push({ action: plan.action, score: cardScore(candidate.card, faction) + plan.value });
      continue;
    }
    const action = actionForCard(state, candidate.instance, me);
    if (action) plans.push({ action, score: cardScore(candidate.card, faction) });
  }
  return plans.sort((left, right) => right.score - left.score)[0]?.action;
};

const targetScore = (state: MatchState, pieceId: string): number => {
  const piece = state.board.find((candidate) => candidate.instanceId === pieceId);
  if (!piece) return Number.NEGATIVE_INFINITY;
  const definition = aiCardOf(piece);
  const doomed = piece.statuses.filter((s) => s.kind === 'infected' || s.kind === 'cursed').length >= piece.currentHealth;
  return (definition?.attack ?? 0) * 4 + (definition?.type === 'structure' ? 2 : 0) - piece.currentHealth - (doomed ? 25 : 0);
};

/** Lo que vale una ficha en el tablero: perderla o matarla pesa esto. */
const pieceValue = (piece: BoardPiece): number => {
  const definition = aiCardOf(piece);
  if (!definition) return 0;
  const keywordBonus =
    (definition.keywords.includes('guard') ? 2 : 0) +
    (definition.keywords.includes('flying') ? 2 : 0) +
    (definition.keywords.includes('lifelink') ? 2 : 0) +
    (definition.keywords.includes('pierce') ? 2 : 0) +
    (definition.keywords.includes('stun') ? 2 : 0);
  return (definition.attack ?? 0) * 2 + piece.currentHealth + keywordBonus;
};

/** Daño que reparte `piece` al atacar, con sus modificadores ya aplicados. */
const attackPower = (state: MatchState, piece: BoardPiece, target?: Position): number => {
  const source = aiCardOf(piece);
  const definition = source && !textActive(piece)
    ? { ...source, effects: [] }
    : source && piece.sparkFace ? { ...source, effects: sparkEffects(source.effects, piece.sparkFace) } : source;
  if (!definition || definition.attack === undefined) return 0;
  const onAttackBuff = definition.effects.find((effect) => effect.kind === 'buff-self-on-attack');
  const dischargeBonus = target && hasDischarge(state, piece) && dischargeLine(state, piece, target).throughAlly
    ? 2 + (definition.id === 'mosquetero-veterano' ? 1 : 0) : 0;
  return Math.max(0, standingAttack(state, piece) + (onAttackBuff?.kind === 'buff-self-on-attack' ? onAttackBuff.attack : 0) + dischargeBonus +
    (target && hasDischarge(state, piece) ? state.players[piece.owner].dischargeDamageBonusThisTurn ?? 0 : 0));
};

/**
 * Cuánto gana la IA con un intercambio concreto. Positivo = le compensa.
 *
 * Suma lo que destruye y resta lo que va a perder por el contragolpe: por eso
 * la IA difícil no lanza un 2/2 contra un Guardia 4/5 solo porque «podía
 * atacar», que es justo lo que hace la normal.
 */
const tradeValue = (state: MatchState, attacker: BoardPiece, defender: BoardPiece): number => {
  // La retirada es temporal: conserva valor táctico, pero no equivale a
  // destruir definitivamente ni permite contar un contragolpe inexistente.
  if (attackSinksDefender(state, attacker, defender)) return pieceValue(defender) * 0.65;
  const attackerCard = aiCardOf(attacker);
  const damage = attackPower(state, attacker, defender.position);
  const defenderDies = damage >= defender.currentHealth;
  // El contragolpe solo existe cuerpo a cuerpo y si la defensora tiene Ataque.
  const meleeRange = (attackerCard?.range ?? 1) === 1;
  const retaliation = meleeRange ? attackPower(state, defender) : 0;
  const attackerDies = retaliation >= attacker.currentHealth;
  let value = defenderDies ? pieceValue(defender) : Math.min(damage, defender.currentHealth);
  if (attackerDies) value -= pieceValue(attacker);
  // Rematar a la defensora con Perforar además empuja daño al Nexo.
  if (defenderDies && attackerCard?.keywords.includes('pierce')) {
    value += Math.max(0, damage - defender.currentHealth) * NEXUS_DAMAGE_WEIGHT;
  }
  return value;
};

/**
 * La distancia por sí sola engaña: un Sabueso empujado aún puede volver y
 * golpear. Se cede el turno con el motor para respetar mantenimiento, estados
 * y modificadores, y se prueba también cada movimiento legal antes del golpe.
 * Es una cota conservadora: las amenazas se miran por separado, sin planear
 * combinaciones de varias unidades ni las cartas de la mano rival.
 */
/** Daño que el rival podría hacer al Nexo de `me` en su turno, unidad a unidad (sin combinar). */
const rivalNexusDamage = (next: MatchState, me: PlayerId, expired?: () => boolean): number => {
  let damage = 0;
  const commander = next.commanderTrial ? fieldCommander(next, me) : undefined;
  for (const piece of next.board) {
    if (expired?.()) break;
    if (piece.owner === me || aiCardOf(piece)?.type !== 'unit') continue;
    const nexusDamage = (positioned: MatchState): number => {
      if (commander) {
        const hit = imagineAction(positioned, { type: 'attack-piece', playerId: piece.owner,
          attackerId: piece.instanceId, defenderId: commander.instanceId });
        return hit.ok ? Math.max(0, positioned.players[me].nexusHealth - hit.state.players[me].nexusHealth) : 0;
      }
      if (!canStrikeNexus(positioned, piece.instanceId)) return 0;
      const hit = imagineAction(positioned, {
        type: 'attack-nexus', playerId: piece.owner, attackerId: piece.instanceId,
      });
      return hit.ok ? Math.max(0, positioned.players[me].nexusHealth - hit.state.players[me].nexusHealth) : 0;
    };
    let best = nexusDamage(next);
    for (const to of getValidMoves(next, piece.instanceId)) {
      if (expired?.()) break;
      if (!commander && nexusOutOfReach(piece, to.y)) continue;
      const moved = imagineAction(next, { type: 'move', playerId: piece.owner, pieceId: piece.instanceId, to });
      if (moved.ok) best = Math.max(best, nexusDamage(moved.state));
    }
    damage += best;
  }
  return damage;
};

/**
 * Aviso de peligro para la interfaz: cuánto daño puede recibir tu Nexo si
 * cierras el turno ahora. Misma cota conservadora que usa la IA.
 */
export const incomingNexusDamage = (state: MatchState, me: PlayerId): number => {
  const ended = imagineAction(state, { type: 'end-turn', playerId: me });
  if (!ended.ok || ended.state.phase === 'finished') return 0;
  return rivalNexusDamage(settleHandChoices(ended.state), me);
};

const nextNexusThreat = (state: MatchState, me: PlayerId, expired?: () => boolean): number => {
  const ended = imagineAction(state, { type: 'end-turn', playerId: me });
  if (!ended.ok) return 0;
  const next = settleHandChoices(ended.state);
  if (next.phase === 'finished') return next.winner === me ? -1000 : 1000;
  const damage = rivalNexusDamage(next, me, expired);
  // Evitar un remate pesa más que todo el material; con Vida de sobra se
  // conserva el tempo de desplegar en vez de gastar todo en empujes menores.
  return damage * 4 + (damage >= next.players[me].nexusHealth ? 1000 : 0);
};

const positionalValue = (state: MatchState, me: PlayerId, expired?: () => boolean): number => {
  if (state.phase === 'finished') return state.winner === me ? 10000 : -10000;
  let value = (state.players[me].nexusHealth - state.players[rivalOf(me)].nexusHealth) * 4;
  for (const piece of state.board) {
    if (expired?.()) break;
    value += pieceValue(piece) * (piece.owner === me ? 1 : -1);
    if (piece.owner !== me) {
      // Un empuje que aún no evita daño compra distancia para turnos futuros,
      // pero ese valor pequeño no debe imponerse a una defensa inmediata.
      if (aiCardOf(piece)?.type === 'unit') {
        value += distanceToEnemyNexusRow(piece.owner, piece.position.y) * 0.5;
      }
      continue;
    }
    const attacks = getValidAttacks(state, piece.instanceId);
    let best = attacks.canAttackNexus ? attackPower(state, piece, { x: piece.position.x, y: nexusRow(rivalOf(piece.owner)) }) * NEXUS_DAMAGE_WEIGHT : 0;
    for (const defenderId of attacks.pieceIds) {
      const defender = state.board.find((candidate) => candidate.instanceId === defenderId);
      if (defender) best = Math.max(best, tradeValue(state, piece, defender));
    }
    value += best;
  }
  return value - nextNexusThreat(state, me, expired);
};

const chooseDisplacement = (
  state: MatchState,
  instance: CardInstance,
  card: CardDefinition,
  me: PlayerId,
  baseline: number,
  expired?: () => boolean,
): { action: GameAction; value: number } | undefined => {
  const targets: SpellTarget[] = spellNeedsPiece(card)
    ? validSpellTargets(state, me, card)
      .slice().sort((left, right) => left.instanceId.localeCompare(right.instanceId))
      .map((piece) => ({ kind: 'piece', pieceId: piece.instanceId }))
    : [{ kind: 'none' }];
  let best: { action: GameAction; value: number } | undefined;
  for (const target of targets) {
    if (expired?.()) break;
    const action: GameAction = { type: 'play-card', playerId: me, cardInstanceId: instance.instanceId, target };
    const result = imagineAction(state, action);
    if (!result.ok) continue;
    const value = positionalValue(settleHandChoices(result.state), me, expired) - baseline;
    if (expired?.()) break;
    // No gastar una carta contra un inmune, un borde o una atracción que
    // solo acerca al rival al Nexo. El motor sigue permitiendo esas jugadas.
    if (value > 0 && (!best || value > best.value)) best = { action, value };
  }
  return best;
};

/**
 * Cuánto vale cada punto de daño al Nexo frente a un intercambio de fichas.
 *
 * Valor calibrado a base de simular, no elegido a ojo: ver
 * `ai-strength-sim.test.ts`. Pesos altos (10-40) hacen que la difícil corra al
 * Nexo ignorando el tablero y PIERDA contra la normal (45-48%); por debajo de
 * 1 se estabiliza en un 57% de victorias. Un golpe letal se trata aparte, como
 * infinito, así que bajar este peso nunca le hace perder un remate.
 */
const NEXUS_DAMAGE_WEIGHT = 0.5;

interface AttackPlan {
  readonly action: GameAction;
  readonly value: number;
  /** Solo para desempatar de forma determinista. */
  readonly key: string;
}

/**
 * Plan de ataque de la IA difícil: mira todos los pares atacante-objetivo del
 * tablero de una vez, en lugar de recorrer sus fichas en orden fijo y lanzar
 * la primera que tenga algo a tiro.
 */
/** Nexo propio a partir del cual la IA mira la respuesta del rival (mejora 29). */
const ENDGAME_NEXUS = 10;

/**
 * Mejora 29 · búsqueda a dos turnos en finales: con el Nexo propio bajo, si
 * la respuesta del rival tras cerrar el turno sería letal, se busca el
 * ataque que la evita (el que deja menos daño posible, y entre iguales el
 * mejor blanco). No actúa si hay un remate propio disponible.
 */
const chooseEndgameDefense = (state: MatchState, me: PlayerId): GameAction | undefined => {
  if (state.players[me].nexusHealth > ENDGAME_NEXUS) return undefined;
  const pieces = state.board.filter((piece) => piece.owner === me && aiCardOf(piece)?.type === 'unit');
  const attacks: GameAction[] = [];
  for (const piece of pieces) {
    const valid = getValidAttacks(state, piece.instanceId);
    if (valid.canAttackNexus) {
      const hit = imagineAction(state, { type: 'attack-nexus', playerId: me, attackerId: piece.instanceId });
      if (hit.ok && hit.state.winner === me) return undefined;
    }
    for (const defenderId of valid.pieceIds) attacks.push({ type: 'attack-piece', playerId: me, attackerId: piece.instanceId, defenderId });
  }
  if (!attacks.length) return undefined;
  const now = replyNexusDamage(state, me);
  if (!now || now.winner || now.total < now.nexusHealth) return undefined;
  const replyTotal = (position: MatchState): number | undefined => {
    const reply = replyNexusDamage(position, me);
    if (!reply || (reply.winner && reply.winner !== me)) return undefined;
    return reply.winner === me ? -1 : reply.total;
  };
  let best: { action: GameAction; total: number; target: number } | undefined;
  for (const action of attacks) {
    const result = imagineAction(state, action);
    if (!result.ok) continue;
    const after = { ...result.state, animations: [] };
    let total = replyTotal(after);
    if (total === undefined) continue;
    // Una amenaza que un solo golpe no tumba: se mira también el segundo
    // ataque de otra pieza propia, que es el que la remata.
    if (total >= now.nexusHealth && !after.winner) {
      for (const second of pieces) {
        if (action.type === 'attack-piece' && second.instanceId === action.attackerId) continue;
        for (const defenderId of after.board.some((entry) => entry.instanceId === second.instanceId) ? getValidAttacks(after, second.instanceId).pieceIds : []) {
          const follow = imagineAction(after, { type: 'attack-piece', playerId: me, attackerId: second.instanceId, defenderId });
          if (!follow.ok) continue;
          const followTotal = replyTotal({ ...follow.state, animations: [] });
          if (followTotal !== undefined && followTotal < total) total = followTotal;
        }
      }
    }
    const target = action.type === 'attack-piece' ? targetScore(state, action.defenderId) : 0;
    if (!best || total < best.total || (total === best.total && target > best.target)) best = { action, total, target };
  }
  return best && best.total < now.total ? best.action : undefined;
};

const chooseBestAttack = (state: MatchState, me: PlayerId): GameAction | undefined => {
  const enemy = state.players[rivalOf(me)];
  const plans: AttackPlan[] = [];
  for (const piece of state.board) {
    if (piece.owner !== me) continue;
    const attacks = getValidAttacks(state, piece.instanceId);
    if (attacks.canAttackNexus) {
      const damage = attackPower(state, piece, { x: piece.position.x, y: nexusRow(rivalOf(piece.owner)) });
      const lethal = damage >= enemy.nexusHealth;
      const pressure = enemy.nexusHealth <= 15 ? 1.4 : 0.9;
      plans.push({
        action: { type: 'attack-nexus', playerId: me, attackerId: piece.instanceId },
        // Un golpe letal termina la partida: nada puede valer más que eso.
        // Con el Nexo ya alcanzable, presionar al Nexo supera a rascar daño
        // sin baja contra un defensor duro, sin llegar a ignorar muertes limpias.
        value: lethal ? Number.POSITIVE_INFINITY : damage * pressure,
        key: `nexus-${piece.instanceId}`,
      });
    }
    for (const defenderId of attacks.pieceIds) {
      const defender = state.board.find((candidate) => candidate.instanceId === defenderId);
      if (!defender) continue;
      plans.push({
        action: { type: 'attack-piece', playerId: me, attackerId: piece.instanceId, defenderId },
        value: tradeValue(state, piece, defender),
        key: `piece-${piece.instanceId}-${defenderId}`,
      });
    }
  }
  // Siempre se ataca si hay con qué: se probó a que la difícil rechazara los
  // intercambios malos y salía perdiendo (45-50% frente al 57% de atacar
  // siempre). Quedarse quieta le regala el tempo al rival, y la ficha que
  // «salva» acaba muriendo igual un turno después. Lo que la hace fuerte no es
  // atacar menos, sino elegir mejor con qué ficha y contra cuál.
  const best = plans.sort((left, right) => right.value - left.value || left.key.localeCompare(right.key))[0];
  return best?.action;
};

/**
 * Carácter de la IA según la facción de su comandante. No toca qué jugadas
 * son legales ni cómo se ataca: solo cómo mueve las piezas que no tienen un
 * golpe a mano, para que cada rival se sienta distinto en la mesa.
 *
 * - `aggressive`: avanza hacia el Nexo rival en cuanto puede (el de siempre).
 * - `guarded`: si hay enemigos pisando su mitad, sale a cerrarles el paso
 *   antes de avanzar; un Nexo defendido por un muro de fichas.
 * - `opportunist`: entre casillas igual de buenas, se arrima a la presa más
 *   débil para rematarla en el siguiente paso.
 */
export type AiPersonality = 'aggressive' | 'guarded' | 'opportunist';

const GUARDED: ReadonlySet<FactionId> = new Set(['order', 'nature', 'arcane', 'enanos', 'jade', 'fimbul', 'kalevala', 'colosos', 'alba']);
const OPPORTUNIST: ReadonlySet<FactionId> = new Set(['shadow', 'void', 'marea', 'plaga', 'corsarios', 'hongos', 'bestiario', 'grillete']);

export const aiPersonality = (faction: FactionId | undefined): AiPersonality =>
  !faction ? 'aggressive' : GUARDED.has(faction) ? 'guarded' : OPPORTUNIST.has(faction) ? 'opportunist' : 'aggressive';

/** ¿Está la casilla en la mitad de tablero de `owner`? (fila del Nexo propio = su lado). */
const inOwnHalf = (owner: PlayerId, y: number): boolean =>
  Math.abs(y - nexusRow(owner)) < Math.abs(y - nexusRow(rivalOf(owner)));

const chooseMove = (state: MatchState, pieceId: string, me: PlayerId): Position | undefined => {
  const moves = getValidMoves(state, pieceId);
  const rival = rivalOf(me);
  const piece = state.board.find((candidate) => candidate.instanceId === pieceId);
  const card = piece ? aiCardOf(piece) : undefined;
  const personality = (me === 'ai' && state.aiPersonality) || aiPersonality(seatFaction(state, me));
  const enemies = state.board.filter((candidate) => candidate.owner === rival);
  const intruders = personality === 'guarded' ? enemies.filter((enemy) => inOwnHalf(me, enemy.position.y)) : [];
  const near = (cell: Position, other: BoardPiece) => Math.abs(other.position.x - cell.x) + Math.abs(other.position.y - cell.y);
  // Distancia al intruso más cercano: el guardián la acorta antes de avanzar.
  const guardDistance = (cell: Position) => intruders.length ? Math.min(...intruders.map((enemy) => near(cell, enemy))) : 0;
  // Debilidad de las presas adyacentes: menos Vida, mejor para el oportunista.
  const preyWeakness = (cell: Position) => personality !== 'opportunist' ? 0
    : enemies.filter((enemy) => near(cell, enemy) === 1).reduce((best, enemy) => Math.max(best, 10 - enemy.currentHealth), 0);
  const targetsNear = (cell: Position) => enemies.filter((enemy) => near(cell, enemy) === 1).length;
  // Mejora 32: la cobertura resta daño a los disparos. Si el rival tiene
  // tiradores, a igual avance se prefiere la casilla parapetada.
  const rivalShoots = enemies.some((enemy) => (aiCardOf(enemy)?.range ?? 1) > 1);
  const covered = (cell: Position) => Number(rivalShoots && givesCover(state, cell));
  if (enemyCommander(state, me)) return [...moves].sort((a, b) =>
    objectiveDistance(state, me, a) - objectiveDistance(state, me, b)
    || targetsNear(b) - targetsNear(a) || covered(b) - covered(a) || a.x - b.x)[0];
  if (piece && besieger(state, me)) {
    // Asedio: cruzar a la mitad rival solo con escolta (otra unidad propia
    // a 2 casillas o menos del destino), salvo que haya presa al lado o ya
    // se haya esperado bastante. Y nada de pasos que no acercan ni dan presa.
    const mobile = state.board.filter((ally) => ally.owner === me && ally.instanceId !== pieceId && aiCardOf(ally)?.type === 'unit');
    const escorted = (cell: Position) => mobile.filter((ally) => near(cell, ally) <= 2).length >= SIEGE_ESCORT;
    const here = distanceToEnemyNexusRow(me, piece.position.y);
    // Mejora 37: el Nexo rival también es presa. Sin esto, Enanos y Centauros
    // no cruzaban sin escolta aunque el paso les diera el remate (posiciones
    // de ai-puzzles.test.ts). Se simula solo con el Nexo rival bajo.
    const lethal = state.players[rival].nexusHealth <= 10
      ? new Set(moves.filter((cell) => {
        const moved = imagineAction(state, { type: 'move', playerId: me, pieceId, to: cell });
        if (!moved.ok || !getValidAttacks(moved.state, pieceId).canAttackNexus) return false;
        const hit = imagineAction(moved.state, { type: 'attack-nexus', playerId: me, attackerId: pieceId });
        return hit.ok && hit.state.winner === me;
      }))
      : new Set<Position>();
    // Mejora 32: si ningún paso acerca (agua o ruina justo delante), vale un
    // paso lateral que deje libre la casilla de delante. Sin esto, Enanos y
    // Centauros se quedaban parados para siempre detrás del agua.
    const step = forwardStep(me);
    const stuck = !moves.some((cell) => distanceToEnemyNexusRow(me, cell.y) < here);
    const freesColumn = (cell: Position) => stuck && distanceToEnemyNexusRow(me, cell.y) === here
      && cell.y + step >= 0 && cell.y + step < BOARD_SIZE && !isBlocked(state, { x: cell.x, y: cell.y + step });
    const useful = moves.filter((cell) => lethal.has(cell) || freesColumn(cell) || targetsNear(cell) > 0 || guardDistance(cell) < guardDistance(piece.position)
      || (distanceToEnemyNexusRow(me, cell.y) < here
        && (inOwnHalf(me, cell.y) || escorted(cell) || state.turn >= SIEGE_PATIENCE_TURN)));
    if (!useful.length) return undefined;
    return [...useful].sort((left, right) => Number(lethal.has(right)) - Number(lethal.has(left))
      || targetsNear(right) - targetsNear(left) || guardDistance(left) - guardDistance(right)
      || Number(escorted(right)) - Number(escorted(left))
      || distanceToEnemyNexusRow(me, left.y) - distanceToEnemyNexusRow(me, right.y) || covered(right) - covered(left) || left.x - right.x)[0];
  }
  return [...moves].sort((left, right) => {
    // Avanza hacia el Nexo rival y prefiere casillas con objetivos adyacentes.
    const leftDistance = distanceToEnemyNexusRow(me, left.y);
    const rightDistance = distanceToEnemyNexusRow(me, right.y);
    const leftTargets = state.board.filter((piece) => piece.owner === rival && Math.abs(piece.position.x - left.x) + Math.abs(piece.position.y - left.y) === 1).length;
    const rightTargets = state.board.filter((piece) => piece.owner === rival && Math.abs(piece.position.x - right.x) + Math.abs(piece.position.y - right.y) === 1).length;
    return rightTargets - leftTargets || preyWeakness(right) - preyWeakness(left) || guardDistance(left) - guardDistance(right)
      || spoilsMoveValue(state, card, right) - spoilsMoveValue(state, card, left) || leftDistance - rightDistance || covered(right) - covered(left) || left.x - right.x;
  })[0];
};

const actWithPiece = (state: MatchState, pieceId: string, me: PlayerId): MatchState => {
  let next = state;
  let attacks = getValidAttacks(next, pieceId);
  if (attacks.canAttackNexus) {
    const result = applyAction(next, { type: 'attack-nexus', playerId: me, attackerId: pieceId });
    return result.ok ? result.state : next;
  }
  if (attacks.pieceIds.length > 0) {
    const targetId = [...attacks.pieceIds].sort(
      (left, right) => targetScore(next, right) - targetScore(next, left) || left.localeCompare(right),
    )[0];
    if (targetId) {
      const result = applyAction(next, { type: 'attack-piece', playerId: me, attackerId: pieceId, defenderId: targetId });
      return result.ok ? result.state : next;
    }
  }
  const move = chooseMove(next, pieceId, me);
  if (move) {
    const result = applyAction(next, { type: 'move', playerId: me, pieceId, to: move });
    if (result.ok) next = result.state;
  }
  attacks = getValidAttacks(next, pieceId);
  if (attacks.canAttackNexus) {
    const result = applyAction(next, { type: 'attack-nexus', playerId: me, attackerId: pieceId });
    return result.ok ? result.state : next;
  }
  const targetId = [...attacks.pieceIds].sort(
    (left, right) => targetScore(next, right) - targetScore(next, left) || left.localeCompare(right),
  )[0];
  if (targetId) {
    const result = applyAction(next, { type: 'attack-piece', playerId: me, attackerId: pieceId, defenderId: targetId });
    if (result.ok) next = result.state;
  }
  return next;
};

/**
 * Decide la SIGUIENTE acción individual de la IA para el estado actual.
 * Permite reproducir el turno rival paso a paso, con una animación por acción.
 * Devuelve siempre una acción legal según las validaciones locales; si no queda
 * nada útil por hacer, devuelve el fin de turno.
 */
/**
 * Turno a partir del cual la IA se plantea gastar el poder del comandante aun
 * sin una jugada redonda. Antes de eso prefiere guardarlo: es una sola vez por
 * partida y quemarlo en el turno 2 contra una unidad de 2 de Vida es tirarlo.
 */
const POWER_PATIENCE_TURN = 8;

const powerTargetValue = (piece: BoardPiece): number => {
  const card = aiCardOf(piece);
  if (!card) return 0;
  const cost = card.cost.generic + Object.values(card.cost.colored).reduce<number>((sum, amount) => sum + (amount ?? 0), 0);
  return cost + Math.max(0, (card.attack ?? 0) + piece.attackModifier) * 0.5;
};

/** Descarta el pago de un poder que solo agota Esencia y marca su uso. */
const powerChangesBattle = (state: MatchState, action: GameAction): boolean => {
  const outcome = imagineAction(state, action);
  if (!outcome.ok) return false;
  return battleSignature(outcome.state) !== battleSignature(state);
};

/**
 * El poder del comandante, una vez por partida.
 *
 * La IA no lo usaba NUNCA, así que el jugador tenía una jugada grande que su
 * rival jamás respondía. Aquí se decide cuándo merece la pena, mirando qué
 * hace el poder en concreto y no solo si se puede pagar.
 */
export const shouldUseHordeRally = (state: MatchState, me: PlayerId, cost: number): boolean => {
  const paid = spendTrophies(state, me, cost);
  if (!paid) return false;
  // Bajar de umbral puede retirar Vida máxima y destruir a la unidad que se
  // pretendía reactivar; primero se simula esa consecuencia real.
  const stabilized = stabilizeFormation(paid);
  const eligible = stabilized.board.filter((piece) => piece.owner === me && piece.attackedOnTurn === state.turn && piece.attackedThisTurn);
  if (!eligible.length) return false;
  const restored = { ...stabilized, board: stabilized.board.map((piece) => eligible.some((unit) => unit.instanceId === piece.instanceId)
    ? { ...piece, attackedThisTurn: false } : piece) };
  return eligible.some((piece) => {
    const attacks = getValidAttacks(restored, piece.instanceId);
    return attacks.canAttackNexus || attacks.pieceIds.length > 0;
  });
};

/**
 * El poder del comandante cuando su momento se reconoce a simple vista. Con
 * `habit` se añaden las costumbres de la IA base: barrer en cuanto hay dos,
 * curarse a media Vida y, pasado el turno ocho, gastarlo en lo que haya.
 */
const choosePowerAction = (state: MatchState, me: PlayerId, habit = true): GameAction | undefined => {
  const player = state.players[me];
  if (player.commanderPowerUsed) return undefined;
  const power = COMMANDER_BY_ID[player.commanderId]?.power;
  if (!power) return undefined;
  if (!planManaPayment(player.resources, power.cost).payable) return undefined;
  if (power.effects.some((effect) => effect.kind === 'restore-wish') && (player.wishesUsed ?? 0) > 0
    && ((player.wishesUsed ?? 0) >= 2 || player.hand.some((entry) => aiCardOf(entry) && spendsWish(aiCardOf(entry)!)))) {
    return { type: 'commander-power', playerId: me };
  }
  const rally = power.effects.find((effect) => effect.kind === 'passive' && effect.id === 'horde-spend-refresh-attacks');
  if (rally?.kind === 'passive') return shouldUseHordeRally(state, me, rally.value ?? 5)
    ? { type: 'commander-power', playerId: me } : undefined;

  const enemyId: PlayerId = me === 'player' ? 'ai' : 'player';
  const enemyUnits = state.board.filter(
    (piece) => piece.owner === enemyId && aiCardOf(piece)?.type === 'unit',
  );
  if (power.effects.some((effect) => effect.kind === 'passive' && effect.id === 'colosos-extinction')) {
    const enemyLarge = enemyUnits.filter((piece) => piece.currentHealth >= 5).length;
    const ownLarge = state.board.filter((piece) => piece.owner === me && aiCardOf(piece)?.type === 'unit' && piece.currentHealth >= 5).length;
    const nests = state.board.filter((piece) => piece.owner === me && aiCardOf(piece)?.subtype === 'Nido').length;
    return !state.extinction && enemyLarge >= 2 && enemyLarge > ownLarge + (nests ? 0 : 1)
      ? { type: 'commander-power', playerId: me } : undefined;
  }
  const maxHealth = COMMANDER_BY_ID[player.commanderId]?.nexusHealth ?? 35;
  const herido = player.nexusHealth <= maxHealth * 0.6;
  const tarde = state.turn >= POWER_PATIENCE_TURN;

  const efecto = (kind: string) => power.effects.find((candidate) => candidate.kind === kind);
  const ownUnits = state.board.filter((piece) => piece.owner === me && aiCardOf(piece)?.type === 'unit');
  if (habit && efecto('choose-sinks') && enemyUnits.length >= 2) return { type: 'commander-power', playerId: me };
  if (efecto('formation-protection') && enemyUnits.length && ownUnits.filter((piece) => formationAttackBonus(state, piece) > 0).length >= 2) return { type: 'commander-power', playerId: me };
  if (habit && efecto('grant-petardazo-all') && ownUnits.length >= 2 && ownUnits.some((own) => enemyUnits.some((enemy) => Math.abs(own.position.x - enemy.position.x) + Math.abs(own.position.y - enemy.position.y) === 1))) return { type: 'commander-power', playerId: me };
  // Ysolde: un Campeón gratis de coste 4 o menos con una Gesta; cuanto antes, mejor.
  if (efecto('commander-ysolde-call')) {
    const action: GameAction = { type: 'commander-power', playerId: me };
    return imagineAction(state, action).ok ? action : undefined;
  }
  // Corvan: se cobra una pieza que valga la pena, o descarga antes de seguir pagando su propio precio.
  if (efecto('commander-corvan-reckoning')) {
    const infamia = player.infamia ?? 0;
    const prey = [...enemyUnits].filter((piece) => powerTargetValue(piece) >= 4 && (piece.currentHealth <= infamia || infamia >= 8))
      .sort((a, b) => powerTargetValue(b) - powerTargetValue(a))[0];
    return prey && infamia >= 3 ? { type: 'commander-power', playerId: me, target: { kind: 'piece', pieceId: prey.instanceId } } : undefined;
  }
  // Segundos comandantes: cada uno sabe cuándo luce; si no es el momento, queda el último recurso.
  if (leaderPowerIsRipe(state, me)) {
    const action: GameAction = { type: 'commander-power', playerId: me };
    if (powerChangesBattle(state, action)) return action;
  }
  if (!habit) return undefined;
  const barrido = efecto('damage-all-enemies');
  const cura = efecto('heal-nexus');
  const golpe = efecto('damage');

  // Barrido: se guarda para cuando haya al menos dos unidades a las que pillar,
  // o una sola que muera con él.
  if (barrido?.kind === 'damage-all-enemies') {
    if (enemyUnits.length >= 2 || enemyUnits.some((piece) => piece.currentHealth <= barrido.amount && powerTargetValue(piece) >= 4)) {
      return { type: 'commander-power', playerId: me };
    }
  }

  // Golpe dirigido: contra la unidad más peligrosa, y mejor si la mata.
  if (golpe?.kind === 'damage' && power.needsEnemyTarget) {
    const objetivo = [...enemyUnits].sort((left, right) => {
      const muereL = left.currentHealth <= golpe.amount ? 1 : 0;
      const muereR = right.currentHealth <= golpe.amount ? 1 : 0;
      if (muereL !== muereR) return muereR - muereL;
      const atkL = (aiCardOf(left)?.attack ?? 0) + left.attackModifier;
      const atkR = (aiCardOf(right)?.attack ?? 0) + right.attackModifier;
      return atkR - atkL;
    })[0];
    if (objetivo && powerTargetValue(objetivo) >= 4 && (objetivo.currentHealth <= golpe.amount || tarde)) {
      return { type: 'commander-power', playerId: me, target: { kind: 'piece', pieceId: objetivo.instanceId } };
    }
  }

  // Curación: solo cuando de verdad hace falta, y sin desperdiciarla estando
  // casi a tope.
  if (cura?.kind === 'heal-nexus' && herido && !power.needsEnemyTarget) {
    return { type: 'commander-power', playerId: me };
  }

  // Último recurso: partida larga, poder sin gastar y algo a lo que apuntar.
  if (tarde && !power.needsEnemyTarget && power.effects.length > 0) {
    const action: GameAction = { type: 'commander-power', playerId: me };
    return powerChangesBattle(state, action) ? action : undefined;
  }
  if (tarde && power.needsEnemyTarget) {
    const target = [...enemyUnits].sort((a, b) => powerTargetValue(b) - powerTargetValue(a))[0];
    if (target && powerTargetValue(target) >= 4) {
      const action: GameAction = { type: 'commander-power', playerId: me, target: { kind: 'piece', pieceId: target.instanceId } };
      return powerChangesBattle(state, action) ? action : undefined;
    }
  }
  return undefined;
};

/**
 * Cuánto tiene que mejorar el turno para gastar algo que solo hay una vez por
 * partida. Al principio se pide mucho; conforme se acaba la partida, guardarlo
 * vale cada vez menos. Antes se iba en el turno ocho, sirviera o no, y encima
 * con la Esencia de las cartas (26 de diciembre de 2026).
 */
const POWER_WORTH = { start: 12, step: 0.35, least: 2 };

/** Poderes con regla propia: lo que hacen no se ve comparando la mesa de este turno. */
const OWN_RULE_POWERS: ReadonlySet<string> = new Set(['horde-spend-refresh-attacks', 'colosos-extinction']);
const OWN_RULE_KINDS: ReadonlySet<string> = new Set(['commander-ysolde-call', 'commander-corvan-reckoning']);

/** Compara el turno tal como está pensado con el mismo turno empezado por el poder. */
const weighPower = (state: MatchState, me: PlayerId, before: StrategicPlan, think: (from: MatchState, unseen: readonly string[]) => StrategicPlan): GameAction | undefined => {
  const player = state.players[me];
  const power = COMMANDER_BY_ID[player.commanderId]?.power;
  if (player.commanderPowerUsed || !power || before.outcome >= 50_000 || !planManaPayment(player.resources, power.cost).payable) return undefined;
  if (power.effects.some((effect) => OWN_RULE_KINDS.has(effect.kind) || effect.kind === 'passive' && OWN_RULE_POWERS.has(effect.id))) return undefined;
  const targets = power.needsEnemyTarget
    ? state.board.filter((piece) => piece.owner !== me && aiCardOf(piece)?.type === 'unit')
      .sort((a, b) => powerTargetValue(b) - powerTargetValue(a) || a.instanceId.localeCompare(b.instanceId)).slice(0, 3).map(({ instanceId }) => instanceId)
    : [undefined];
  let best: { readonly action: GameAction; readonly gain: number } | undefined;
  for (const pieceId of targets) {
    const action: GameAction = { type: 'commander-power', playerId: me, ...(pieceId ? { target: { kind: 'piece' as const, pieceId } } : {}) };
    const used = imagineAction(state, action);
    if (!used.ok) continue;
    let next = used.state;
    for (let guard = 0; guard < 8 && next.pendingDecisions?.[0]?.owner === me; guard += 1) {
      const choice = chooseBoardAction(next, me);
      const answered = choice ? imagineAction(next, choice) : undefined;
      if (!answered?.ok) break;
      next = answered.state;
    }
    // Lo que robe el poder no se conoce todavía: vale como carta, pero no se planea con ella.
    const unseen = next.players[me].hand.filter((card) => !player.hand.some((held) => held.instanceId === card.instanceId)).map((card) => card.instanceId);
    const gain = think(next, unseen).outcome - before.outcome;
    if (!best || gain > best.gain) best = { action, gain };
  }
  return best && best.gain >= Math.max(POWER_WORTH.least, POWER_WORTH.start - state.turn * POWER_WORTH.step) ? best.action : undefined;
};

/** Lo que vale el Ataque de una ficha al comparar mesas: parada por hielo o aturdimiento, bastante menos. */
const attackValue = (state: MatchState, piece: BoardPiece): number => {
  const held = piece.statuses.some((status) => (status.kind === 'stunned' || status.kind === 'frozen') && status.expiresOnTurn > state.turn);
  return (aiCardOf(piece)?.attack ?? 0) * (held ? 1 : 2);
};

/** Jurar compensa cuando el Campeón aguanta más que la que protege, o cuando le queda Vida de sobra para sumar Gestas. */
const oathValue = (state: MatchState, protectorId: string | undefined, wardId: string): number => {
  const protector = state.board.find((piece) => piece.instanceId === protectorId);
  const ward = state.board.find((piece) => piece.instanceId === wardId);
  return protector && ward && isAlbaChampion(aiCardOf(protector)) ? (protector.currentHealth - ward.currentHealth) * .5 + (protector.currentHealth >= 4 ? 1 : -1) : 0;
};

/**
 * Dónde levantar una puerta: pegada a cuantas más de las suyas (varias de sus
 * cartas valen más con una al lado), que corte la columna por la que baja un
 * enemigo y que no le cierre el paso a nadie propio. Antes ganaba la primera
 * casilla de la lista, que solía ser la de delante.
 */
const gateValue = (state: MatchState, me: PlayerId, cell: Position): number => {
  const home = nexusRow(me);
  let value = 0;
  for (const piece of state.board) {
    if (aiCardOf(piece)?.type !== 'unit') continue;
    const { x, y } = piece.position;
    const between = x === cell.x && Math.abs(y - home) > Math.abs(cell.y - home);
    if (piece.owner !== me) value += between ? 1.2 - Math.abs(y - cell.y) * 0.1 : 0;
    else if (Math.abs(x - cell.x) + Math.abs(y - cell.y) === 1) value += x === cell.x && !between ? 0.3 : 1;
    else if (x === cell.x && !between) value -= 0.4;
  }
  return value;
};

const chooseBoardAction = (state: MatchState, me: PlayerId): GameAction | undefined => {
  const decision = state.pendingDecisions?.[0];
  if (!decision || decision.owner !== me) return undefined;
  const fromHand = chooseHandAction(state, me, decision);
  if (fromHand) return fromHand;
  const score = (position: MatchState): number => position.winner ? (position.winner === me ? 1e6 : -1e6) :
    position.board.reduce((sum, piece) => sum + (attackValue(position, piece) + piece.currentHealth
      + formationAttackBonus(position, piece) * 2 - distanceToEnemyNexusRow(piece.owner, piece.position.y) * 0.15) * (piece.owner === me ? 1 : -1), 0)
    + (position.players[me].nexusHealth - position.players[rivalOf(me)].nexusHealth) * 3;
  const skip: GameAction = { type: 'resolve-choice', playerId: me, decisionId: decision.id, skip: true };
  let best: { action: GameAction; value: number } | undefined = decision.optional ? { action: skip, value: score(state) } : undefined;
  for (const option of decisionOptions(state, decision)) {
    const action: GameAction = { type: 'resolve-choice', playerId: me, decisionId: decision.id, ...option };
    const result = imagineAction(state, action);
    if (!result.ok) continue;
    const mistValue = decision.kind === 'mist' ? result.state.board.reduce((sum, piece) => {
      if (aiCardOf(piece)?.type !== 'unit' || !result.state.mist?.some((marker) => marker.position.x === piece.position.x && marker.position.y === piece.position.y)) return sum;
      return sum + (piece.owner === me ? .5 : -.5);
    }, 0) : 0;
    const favoured = decision.kind === 'ally' ? state.board.find((piece) => piece.instanceId === option.pieceId) : undefined;
    const value = score(result.state) + mistValue + (decision.kind === 'gate' && option.to ? gateValue(state, me, option.to) : 0) + (favoured ? leaderFavour(state, decision, favoured) ?? allyFavour(state, decision, favoured) * 0.01 : 0) + (decision.reason === 'oath' && option.pieceId ? oathValue(state, decision.actorPieceId, option.pieceId) : 0);
    if (!best || value > best.value) best = { action, value };
  }
  return best?.action ?? skip;
};

const chooseSparkAction = (state: MatchState, me: PlayerId, tactical = false): GameAction | undefined => {
  const pending = state.pendingSpark;
  if (!pending || pending.owner !== me) return undefined;
  const instance = state.players[me].hand.find((card) => card.instanceId === pending.cardInstanceId);
  const card = instance ? aiCardOf(instance) : undefined;
  if (!card) return undefined;
  let best: { action: GameAction; value: number } | undefined;
  for (const face of [...new Set(pending.faces)]) {
    const resolved = { ...card, effects: sparkEffects(card.effects, face) };
    const targets = card.type === 'instant' ? validSpellTargets(state, me, resolved) : [];
    // Una cara sin objetivo legal se puede consumir sin blanco. El motor
    // distingue un objetivo ausente de una selección explícita inválida.
    const options: (SpellTarget | undefined)[] = targets.length
      ? targets.map((piece) => ({ kind: 'piece', pieceId: piece.instanceId }))
      : [undefined];
    for (const target of options) {
      const action: GameAction = { type: 'choose-spark', playerId: me, face, target };
      const result = imagineAction(state, action);
      if (!result.ok) continue;
      const next = result.state;
      const material = next.board.reduce((sum, piece) => sum + ((aiCardOf(piece)?.attack ?? 0) * 2 + piece.currentHealth) * (piece.owner === me ? 1 : -1), 0);
      const value = next.winner ? (next.winner === me ? 1e6 : -1e6) : material + (next.players[me].nexusHealth - next.players[rivalOf(me)].nexusHealth) * 3 + (next.players[me].hand.length - next.players[rivalOf(me)].hand.length) * 2;
      const score = tactical ? tacticalValue(next, me) : value;
      if (!best || score > best.value) best = { action, value: score };
    }
  }
  return best?.action;
};

/** Alguien espera respuesta de este bando: puede pasar en el turno del otro, y entonces hay que contestar igual. */
export const isAsked = (state: MatchState, me: PlayerId): boolean =>
  (state.pendingDecisions?.[0]?.owner ?? state.pendingSpark?.owner) === me;

export const chooseBaselineAiAction = (
  state: MatchState,
  skippedCardIds: ReadonlySet<string> = new Set(),
  difficulty: AiDifficulty = 'normal',
  me: PlayerId = 'ai',
  expired?: () => boolean,
): GameAction => {
  const endTurn: GameAction = { type: 'end-turn', playerId: me };
  if ((state.activePlayer !== me && !isAsked(state, me)) || state.phase === 'finished') return endTurn;
  if (state.pendingSpark) return chooseSparkAction(state, me) ?? endTurn;
  if (state.pendingDecisions?.length) return chooseBoardAction(state, me) ?? endTurn;

  const resource = state.players[me].hand.find((instance) => aiCardOf(instance)?.type === 'mana');
  if (resource && !state.players[me].resourcePlayedThisTurn && !skippedCardIds.has(resource.instanceId)) {
    return { type: 'play-resource', playerId: me, cardInstanceId: resource.instanceId };
  }

  // El poder va ANTES de jugar cartas: un barrido que despeja el tablero
  // cambia qué despliegue tiene sentido después.
  const powerAction = choosePowerAction(state, me);
  if (powerAction) return powerAction;

  const cardAction = chooseCardAction(state, skippedCardIds, me, expired);
  if (cardAction) return cardAction;

  // Mejora 29: en finales, antes que el mejor blanco va el que evita perder.
  if (difficulty !== 'easy') {
    const defense = chooseEndgameDefense(state, me);
    if (defense) return defense;
  }

  // En difícil/maestro el combate se decide mirando el tablero entero de una vez y
  // eligiendo el mejor intercambio, no ficha por ficha en orden fijo.
  if (difficulty === 'hard' || difficulty === 'master') {
    const best = chooseBestAttack(state, me);
    if (best) return best;
  }

  const pieces = state.board
    .filter((piece) => piece.owner === me)
    .sort((left, right) => left.instanceId.localeCompare(right.instanceId));
  if (difficulty !== 'hard' && difficulty !== 'master') {
    for (const piece of pieces) {
      const attacks = getValidAttacks(state, piece.instanceId);
      // En fácil la IA no remata el Nexo: pelea en el tablero y deja respirar al jugador.
      if (attacks.canAttackNexus && difficulty !== 'easy') {
        return { type: 'attack-nexus', playerId: me, attackerId: piece.instanceId };
      }
      if (attacks.pieceIds.length > 0) {
        const targetId = [...attacks.pieceIds].sort(
          (left, right) => targetScore(state, right) - targetScore(state, left) || left.localeCompare(right),
        )[0];
        if (targetId) {
          return { type: 'attack-piece', playerId: me, attackerId: piece.instanceId, defenderId: targetId };
        }
      }
    }
  }
  // Solo sacrifica una presa pequeña si la curación es sustancial y no había
  // un ataque disponible: alimentarse no debe convertirse en la jugada por defecto.
  for (const predator of pieces) {
    const card = aiCardOf(predator);
    if (!card || predator.currentHealth > 2) continue;
    const maxHealth = (card.health ?? 0) + healthOverPrinted(predator);
    const recovered = maxHealth - predator.currentHealth;
    // Comer no cuenta como ataque: todavía perderá 1 Vida por Hambre.
    if (recovered < 3 && !(predator.currentHealth === 1 && recovered >= 2)) continue;
    const target = getValidDevourTargets(state, predator.instanceId)
      .map((id) => state.board.find((piece) => piece.instanceId === id))
      .filter((piece): piece is BoardPiece => Boolean(piece && piece.currentHealth <= 2))
      .sort((a, b) => a.currentHealth - b.currentHealth || a.instanceId.localeCompare(b.instanceId))[0];
    if (target) return { type: 'devour-ally', playerId: me, attackerId: predator.instanceId, targetId: target.instanceId };
  }
  // Abrir una puerta propia no gasta el ataque: hacerlo antes de mover evita
  // que la IA rompa su propia defensa para despejar el camino.
  for (const gate of state.gates ?? []) {
    if (gate.owner !== me || gate.open || gate.toggledOnTurn === state.turn) continue;
    const action: GameAction = { type: 'toggle-gate', playerId: me, gateId: gate.id };
    const opened = imagineAction(state, action);
    if (!opened.ok) continue;
    const gainsAttack = pieces.some((piece) => {
      const before = getValidAttacks(state, piece.instanceId);
      const after = getValidAttacks(opened.state, piece.instanceId);
      return (!before.canAttackNexus && after.canAttackNexus) || after.pieceIds.some((id) => !before.pieceIds.includes(id));
    });
    const enemyNear = state.board.some((piece) => piece.owner !== me
      && Math.abs(piece.position.x - gate.position.x) + Math.abs(piece.position.y - gate.position.y) <= 1);
    const gainsForwardMove = !enemyNear && pieces.some((piece) => {
      const before = getValidMoves(state, piece.instanceId);
      const after = getValidMoves(opened.state, piece.instanceId);
      const forward = (cell: Position) => distanceToEnemyNexusRow(me, cell.y) < distanceToEnemyNexusRow(me, piece.position.y);
      return !before.some(forward) && after.some(forward);
    });
    if (gainsAttack || gainsForwardMove) return action;
  }
  for (const piece of pieces) {
    if (piece.movedThisTurn) continue;
    const move = chooseMove(state, piece.instanceId, me);
    if (move) return { type: 'move', playerId: me, pieceId: piece.instanceId, to: move };
  }
  // Abrir una ruta es útil cuando ya no hay un ataque ni un avance mejores.
  for (const piece of pieces) {
    const forward = getBreakableObstacles(state, piece.instanceId)
      .find((cell) => !(state.gates ?? []).some((gate) => gate.owner === me && gate.position.x === cell.x && gate.position.y === cell.y)
        && Math.abs(cell.y - nexusRow(rivalOf(me))) < Math.abs(piece.position.y - nexusRow(rivalOf(me))));
    if (forward) return { type: 'break-obstacle', playerId: me, attackerId: piece.instanceId, position: forward };
  }
  return endTurn;
};

/**
 * Farol (2.4): de vez en cuando, con la partida tranquila, la IA se guarda un
 * despliegue que no corre prisa y deja su Esencia a la vista. En la crónica
 * se lee igual que cuando de verdad tiene una respuesta en la mano, así que
 * el jugador no puede saber cuál de las dos cosas es.
 */
const bluffs = (state: MatchState, action: GameAction, gain: number, me: PlayerId): boolean => {
  if (action.type !== 'play-card' || !action.position || gain > 6 || state.turn < 6) return false;
  const player = state.players[me];
  const ready = player.resources.filter((resource) => !resource.exhausted).length;
  if (ready < 3 || player.nexusHealth < 18 || player.hand.length < 3) return false;
  if (state.board.filter((piece) => piece.owner === me).length <= state.board.filter((piece) => piece.owner !== me).length) return false;
  return stableTieBreaker('farol', state.seed + state.turn * 7) % 6 === 0;
};

/** Una jugada de la IA base que empeora la mesa más que esto no se hace. */
const FALLBACK_TOLERANCE = -2.5;

/**
 * Difícil y Maestro: manda el planificador estratégico, y la IA base solo
 * propone lo que él no sabe valorar (Chispas, puertas, devorar, efectos que
 * no se ven en la mesa). Sus propuestas pasan un filtro: ni jugadas que no
 * cambian nada ni jugadas que empeoran claramente la posición.
 */
const chooseStrategicAction = (
  state: MatchState, skipped: ReadonlySet<string>, level: 'normal' | 'hard' | 'master', me: PlayerId, timed: boolean,
): GameAction => {
  const endTurn: GameAction = { type: 'end-turn', playerId: me };
  if ((state.activePlayer !== me && !isAsked(state, me)) || state.phase === 'finished') return endTurn;
  if (state.pendingSpark) return chooseSparkAction(state, me, true) ?? endTurn;
  if (state.pendingDecisions?.length) return chooseBoardAction(state, me) ?? endTurn;
  const resource = state.players[me].hand.find((instance) => aiCardOf(instance)?.type === 'mana');
  if (resource && !state.players[me].resourcePlayedThisTurn && !skipped.has(resource.instanceId)) {
    return { type: 'play-resource', playerId: me, cardInstanceId: resource.instanceId };
  }
  const lethal = lethalAction(state, me);
  if (lethal) return lethal;
  const power = choosePowerAction(state, me, false);
  if (power) return power;
  const memory = state.aiMemory;
  const temper = strategyMood((me === 'ai' && state.aiPersonality) || aiPersonality(seatFaction(state, me)), memory);
  const pressure = pressAdvantage(state, me);
  const nerve = standoffNerve(state.turn);
  const mood = { ...temper, push: pressure * (level === 'normal' ? growingHaste(state.turn) : nerve), daring: (1 + (pressure - 1) * 0.5) * nerve };
  // Una partida normal dura unos treinta turnos. Si sigue pasado el cincuenta es que hay dos muros
  // reponiéndose a la par, y mirando poco Normal no encuentra la rendija por la que romperlo.
  const budget = STRATEGY_BUDGET[level === 'normal' && state.turn > 50 ? 'hard' : level];
  // Lo que hacen estas cartas no se ve en la mesa: las apunta la IA base, cuando ya no hay nada mejor.
  const aimed = state.players[me].hand.filter((instance) => !skipped.has(instance.instanceId) && hasNaturalAim(aiCardOf(instance)));
  const planned = aimed.length ? new Set([...skipped, ...aimed.map((instance) => instance.instanceId)]) : skipped;
  const think = (from: MatchState, unseen: readonly string[] = []): StrategicPlan => planStrategicAction(from, me,
    unseen.length ? new Set([...planned, ...unseen]) : planned, timed ? budget : { ...budget, maxMs: undefined }, memory, mood);
  const plan = think(state);
  // El poder se piensa dos veces por turno: al abrirlo, con todo por hacer, y al acabarlo, con la Esencia que sobre.
  const untouched = !state.players[me].spellsCastThisTurn && !state.board.some((piece) => piece.owner === me && (piece.movedThisTurn || piece.attackedThisTurn || piece.enteredOnTurn === state.turn));
  const nothingLeft = !plan.action || plan.gain <= 0.01;
  const timely = untouched || nothingLeft ? weighPower(state, me, plan, think) : undefined;
  if (timely) return timely;
  // Una amenaza mortal que piden dos golpes: el primero, solo, no arregla nada, y la
  // búsqueda lo descarta antes de ver el segundo. Se mira aparte, salvo si ya se gana.
  const defense = plan.gain < 50_000 ? chooseEndgameDefense(state, me) : undefined;
  if (defense) return defense;
  if (plan.action && plan.gain > 0.01) {
    // El farol se guarda esa carta, no renuncia al resto del turno.
    return plan.action.type === 'play-card' && bluffs(state, plan.action, plan.gain, me)
      ? chooseStrategicAction(state, new Set([...skipped, plan.action.cardInstanceId]), level, me, timed)
      : plan.action;
  }
  for (const instance of aimed) {
    const action = actionForCard(state, instance, me);
    if (action && changesTheBattle(state, action)) return action;
  }
  const rejected = new Set(planned);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const proposal = chooseBaselineAiAction(state, rejected, level, me);
    if (proposal.type === 'end-turn') return proposal;
    if (actionGain(state, proposal, me, memory, mood) >= FALLBACK_TOLERANCE && changesTheBattle(state, proposal)) return proposal;
    if (proposal.type !== 'play-card') return endTurn;
    rejected.add(proposal.cardInstanceId);
  }
  return endTurn;
};

/** La simulación A/B usa esta misma entrada con un límite de nodos fijo. */
export const chooseNextAiAction = (
  state: MatchState,
  skipped: ReadonlySet<string> = new Set(),
  difficulty: AiDifficulty = 'normal',
  me: PlayerId = 'ai',
  budget: TacticalBudget = BATTLE_TACTICAL_BUDGET,
): GameAction => {
  const leaderAction = commanderTrialAction(state, me);
  if (leaderAction) return leaderAction;
  if (!state.rules?.length || state.activePlayer !== me || state.phase === 'finished' || state.pendingSpark || state.pendingDecisions?.length) {
    return chooseCoreAction(state, skipped, difficulty, me, budget);
  }
  // La reacción del jugador está boca abajo: la IA sabe que existe, no cuál es.
  const seen = hidePreparedReaction(state, me);
  return ascendAction(seen, me)
    ?? withOptionalPlans(seen, chooseCoreAction(seen, skipped, difficulty, me, budget), skipped, difficulty, me);
};

/** Sale para acompañar tropas, sin regalar la Vida compartida a una emboscada. */
const commanderTrialAction = (state: MatchState, me: PlayerId): GameAction | undefined => {
  if (!state.commanderTrial || state.activePlayer !== me || state.phase === 'finished' || state.pendingSpark || state.pendingDecisions?.length) return undefined;
  const leader = fieldCommander(state, me);
  if (leader && state.players[me].nexusHealth <= 10 && canReturnCommander(state, me)) return { type: 'return-commander', playerId: me };
  const troops = state.board.filter(piece => piece.owner === me && !isCommander(piece) && aiCardOf(piece)?.type === 'unit');
  if (!leader && creatureCount(state, me) >= 2 && state.players[me].nexusHealth > 10) {
    const positions = getCommanderDeploymentPositions(state, me).filter(cell => !state.board.some(piece => piece.owner !== me
      && Math.abs(piece.position.x - cell.x) + Math.abs(piece.position.y - cell.y) <= 3));
    const near = (cell: Position) => Math.min(...troops.map(piece => Math.abs(piece.position.x - cell.x) + Math.abs(piece.position.y - cell.y)));
    positions.sort((a, b) => near(a) - near(b) || a.x - b.x);
    if (positions[0]) return { type: 'deploy-commander', playerId: me, position: positions[0] };
  }
  return undefined;
};

const ascendAction = (state: MatchState, me: PlayerId): GameAction | undefined => {
  if (!canAscend(state, me)) return undefined;
  const player = state.players[me];
  const ascension: AscensionId = player.nexusHealth <= 14 ? 'bulwark' : player.commanderPowerUsed ? 'command' : 'banner';
  return { type: 'ascend', playerId: me, ascension };
};

/**
 * Lo que la IA añade a su turno normal cuando hay reglas opcionales: pelear el
 * centro antes que avanzar sin más, y gastar la Esencia que iba a dejar sin
 * usar en una reacción o en una Cobertura. En fácil no usa las dos últimas.
 */
const withOptionalPlans = (state: MatchState, action: GameAction, skipped: ReadonlySet<string>, difficulty: AiDifficulty, me: PlayerId): GameAction => {
  if ((action.type !== 'move' && action.type !== 'end-turn') || (difficulty !== 'easy' && lethalAction(state, me))) return action;
  const units = state.board.filter((piece) => piece.owner === me && aiCardOf(piece)?.type === 'unit');
  if (hasRule(state, 'center')) {
    const holders = (owner: PlayerId) => state.board.filter((piece) => piece.owner === owner && isCenter(piece.position) && aiCardOf(piece)?.type === 'unit').length;
    // Con uno más que el rival basta: el resto del ejército sigue a lo suyo.
    if (holders(me) <= holders(rivalOf(me))) {
      const entry = units.filter((piece) => !isCenter(piece.position)).sort((a, b) => b.currentHealth - a.currentHealth || a.instanceId.localeCompare(b.instanceId))
        .flatMap((piece) => getValidMoves(state, piece.instanceId).filter(isCenter).map((to) => ({ pieceId: piece.instanceId, to })))[0];
      if (entry) return { type: 'move', playerId: me, ...entry };
    } else if (action.type === 'move' && isCenter(units.find((piece) => piece.instanceId === action.pieceId)?.position ?? { x: -1, y: -1 }) && holders(me) - 1 <= holders(rivalOf(me))) {
      return withOptionalPlans(state, { type: 'end-turn', playerId: me }, skipped, difficulty, me);
    }
  }
  if (action.type !== 'end-turn' || difficulty === 'easy') return action;
  const player = state.players[me];
  const armed = player.hand.find((instance) => !skipped.has(instance.instanceId) && reactionBlockReason(state, me, instance) === undefined);
  if (armed) return { type: 'prepare-reaction', playerId: me, cardInstanceId: armed.instanceId };
  const ready = player.resources.filter((resource) => !resource.exhausted).length;
  // Guardar una para el turno siguiente vale más que un parapeto de última hora.
  if (ready >= WORKS_COST + (hasRule(state, 'saved-essence') ? 1 : 0)) {
    const front = units.map((piece) => piece.position);
    const cell = getWorksPositions(state, me).find((spot) => front.some((unit) => Math.abs(unit.x - spot.x) + Math.abs(unit.y - spot.y) === 1
      && Math.abs(spot.y - nexusRow(rivalOf(me))) < Math.abs(unit.y - nexusRow(rivalOf(me)))));
    if (cell) return { type: 'build-terrain', playerId: me, kind: 'cover', position: cell };
  }
  return action;
};

const chooseCoreAction = (
  state: MatchState,
  skipped: ReadonlySet<string>,
  difficulty: AiDifficulty,
  me: PlayerId,
  budget: TacticalBudget,
): GameAction => {
  if (difficulty !== 'easy') return chooseStrategicAction(state, skipped, difficulty, me, budget.maxMs !== undefined);
  return chooseBaselineAiAction(state, skipped, difficulty, me);
};

/** Runs a complete, bounded and deterministic AI turn, always yielding control when possible. */
/**
 * Resuelve las elecciones que dejan pendientes los ataques y movimientos
 * (Saqueo del Contramaestre, Niebla del Navegante, retirada de Centauros…).
 * Sin esto, una elección abierta bloqueaba el resto de acciones y el fin de
 * turno, y la partida se quedaba parada.
 */
const settleDecisions = (state: MatchState, me: PlayerId): MatchState => {
  let next = state;
  for (let guard = 0; guard < 12 && next.phase !== 'finished' && next.pendingDecisions?.[0]?.owner === me; guard += 1) {
    const choice = chooseBoardAction(next, me);
    const chosen = choice ? applyAction(next, choice) : undefined;
    if (!chosen?.ok) break;
    next = chosen.state;
  }
  return next;
};

export const runAiTurn = (state: MatchState, me: PlayerId = 'ai'): MatchState => {
  if (state.activePlayer !== me || state.phase === 'finished') return state;
  let next = state;
  let actions = 0;
  const resource = next.players[me].hand.find((instance) => aiCardOf(instance)?.type === 'mana');
  if (resource && !next.players[me].resourcePlayedThisTurn && !next.pendingSpark && !next.pendingDecisions?.length) {
    const result = applyAction(next, { type: 'play-resource', playerId: me, cardInstanceId: resource.instanceId });
    if (result.ok) {
      next = result.state;
      actions += 1;
    }
  }

  const skipped = new Set<string>();
  while (actions < MAX_AI_ACTIONS && next.phase !== 'finished') {
    if (next.pendingDecisions?.length) {
      const choice = chooseBoardAction(next, me);
      if (!choice) break;
      const chosen = applyAction(next, choice);
      if (!chosen.ok) break;
      next = chosen.state;
      actions += 1;
      continue;
    }
    if (next.pendingSpark) {
      const choice = chooseSparkAction(next, me);
      if (!choice) break;
      const chosen = applyAction(next, choice);
      if (!chosen.ok) break;
      next = chosen.state;
      actions += 1;
      continue;
    }
    const action = chooseCardAction(next, skipped, me);
    if (!action || action.type !== 'play-card') break;
    const result = applyAction(next, action);
    if (!result.ok) {
      skipped.add(action.cardInstanceId);
    } else {
      next = result.state;
      actions += 1;
    }
  }

  const pieceIds = next.board
    .filter((piece) => piece.owner === me)
    .map((piece) => piece.instanceId)
    .sort();
  for (const pieceId of pieceIds) {
    if (actions >= MAX_AI_ACTIONS || next.phase === 'finished') break;
    const before = next;
    next = settleDecisions(actWithPiece(next, pieceId, me), me);
    if (next !== before) actions += 1;
  }
  next = settleDecisions(next, me);
  if (next.phase === 'finished') return next;
  const ended = applyAction(next, { type: 'end-turn', playerId: me });
  // «Al final de tu turno, escruta 1»: el turno no pasa hasta contestar.
  return ended.ok ? settleDecisions(ended.state, me) : next;
};
