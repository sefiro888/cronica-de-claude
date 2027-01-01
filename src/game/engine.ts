import { bannerAttackBonus, CREATURE_LIMIT, emptyNexus, fieldCommander, hasCreatureSpace, isCommander, leaderDuelBonus, syncCommanderHealth } from './commanderTrial';
import { commanderCardId } from './battleCards';
import { isInFront } from './facing';
import {
  addInfamia,
  awardGesta,
  BOUNTY_INFAMIA_THRESHOLD,
  CORVAN_KEEPS,
  findDesertionTarget,
  isAlbaChampion,
  isLegend,
  isOathActive,
  isProscritoPiece,
  oathProtectorFor,
  totalCardCost,
} from './albaGrillete';
import { cardsWithPassive } from './passiveCards';
import { growForever, healthOverPrinted, speaksAs, textActive } from './pieceText';
import { applyMarekMistArrival } from './corsarios';
import { recordContributions } from './contributions';
import { BOARD_SIZE, deploymentRow, isInsideBoard, nexusRow } from './board';
import { BATTLE_CARD_BY_ID as CARD_BY_ID } from './battleCards';
import { COMMANDER_BY_ID, expandDeck } from './decks';
import { activeEffects, canPayOffering, isUnderJudgement, offeringCost, offeringOf } from './duna';
import { pushAll, pushOne, tidePhase } from './marea';
import { assemblyBonus, countStructures, isAutomaton, isForgeStructure, structureEntryBonus, windUpAutomata } from './forja';
import { currentAttack, isChallenge, standingAttack } from './attack';
import { BONFIRE_HEAL, isFullMoon, isLycanSide, isNightfall } from './fullMoon';
import { lycanFormAtStart, spendsWish, wishesRemaining } from './geniosLicantropos';
import { isFurious } from './fimbul';
import { attackSinksDefender, gainRuno, returnSunkenUnits, runoFromSpell, sinkUnit } from './kalevala';
import { consumeAdjacentSpoils, consumeSpoilsOnArrival, hordeDrummerImpulse, hordeThresholdCount, isHordeCommander, registerHordeUnitDeath, spendTrophies } from './horda';
import { applyEntryMist, createMist, expireMistAtTurnStart, mistRangedReduction } from './newFactionMechanics';
import { extinctionVictimIds, grantPredation, herdHealthBonus, packAttackBonus } from './colosos';
import { myceliumNetwork } from './mycelium';
import { createGate, extraGateSource, hasGateSpace } from './gates';
import { grantPetardazoAll, sparkEffects, startSpark, type SparkFace } from './goblins';
import { besideLegend, hasGuard, hasKeyword, pieceDefinition } from './pieceRules';
import {
  frailestBare, leaderAfterDeath, leaderAfterHit, leaderAfterMove, leaderAfterSpell, leaderDecisionCells, leaderEntryShield, leaderGrantsImpulse, leaderMovement,
  leaderPowerBlock, leaderTurnEnd, leaderTurnStart, resolveLeaderChoice, resolveLeaderPower, sparesOwnFromBlast, spendLeader, takesShortcut, type LeaderTools,
} from './secondCommanders';
import { HEALTH_AURAS, continuousHealthBonus, dischargeLine, formationActive, hasDischarge, hasFormation } from './tercios';
import { HEAD_START_PREFIX, payMana, planManaPayment, restoreMana } from './mana';
import { COVER_REDUCTION, generateCorsairTerrain, generateDwarvenTerrain, generateGoblinIllustratedTerrain, generateMyceliumTerrain, generateNewFactionTerrain, generateTerrain, givesCover, goblinRouteConnected, isBlocked, NEW_FACTION_ROUTE_ROWS, terrainAt } from './terrain';
import { ELEMENTS } from './types';
import type { ManaCost } from './types';
import { balancedShuffle } from './deckOrder';
import { deriveSeed, nextRandom } from './random';
import { validateDeck } from './deck-validation';
import {
  ambientFor, ASCENSIONS, canAscend, CENTER_CELLS, CENTER_GOAL, GIFT_AFTER, giftOf, hasRule, highGroundFor, HOME_GROUND_BONUS, isHighGround,
  WORKS_COST, WORKS_PER_MATCH, type AscensionId, type OptionalRuleId,
} from './optionalRules';
import type {
  ActionResult,
  AnimationEvent,
  BoardPiece,
  BoardDecision,
  CardDefinition,
  CardInstance,
  CommanderDefinition,
  DeckDefinition,
  FactionId,
  GameAction,
  GameErrorCode,
  MatchState,
  PlayerId,
  PieceStatus,
  PlayerState,
  Position,
  SpellTarget,
} from './types';

export const OPENING_HAND_SIZE = 10;
export const REFILL_HAND_SIZE = 5;
export const MAX_HAND_REFILLS = 2;
/** Dos filas reservadas para que el asedio final requiera avanzar andando. */
export const PROTECTED_DEPLOYMENT_ROWS = 2;
/** Marca el reparto de fin de turno para su presentación y la crónica. */
export const REFILL_EFFECT = 'hand-refill';

export interface ValidAttacks {
  readonly pieceIds: readonly string[];
  readonly canAttackNexus: boolean;
}

type AnimationDraft = Omit<AnimationEvent, 'id'>;

const opponentOf = (playerId: PlayerId): PlayerId => (playerId === 'player' ? 'ai' : 'player');
const distance = (from: Position, to: Position): number =>
  Math.abs(from.x - to.x) + Math.abs(from.y - to.y);

const withPlayer = (state: MatchState, playerId: PlayerId, player: PlayerState): MatchState => ({
  ...state,
  players: { ...state.players, [playerId]: player },
});

const enqueue = (state: MatchState, ...drafts: readonly AnimationDraft[]): MatchState => {
  let nextId = state.nextId;
  const events = drafts.map((draft) => ({ ...draft, id: `event-${nextId++}` }));
  return { ...state, nextId, animations: [...state.animations, ...events] };
};

/** Anuncia únicamente desplazamientos provocados por empuje para la repetición visual y PvP. */
const announcePushes = (before: MatchState, after: MatchState, sourceFaction: FactionId): MatchState => {
  if (sourceFaction !== 'marea') return after;
  const previous = new Map(before.board.map((piece) => [piece.instanceId, piece]));
  const routes: { from: Position; to: Position }[] = [];
  for (const piece of after.board) {
    const origin = previous.get(piece.instanceId);
    if (!origin || (origin.position.x === piece.position.x && origin.position.y === piece.position.y)) continue;
    routes.push({ from: origin.position, to: piece.position });
  }
  return routes.length ? enqueue(after, { type: 'move', from: routes[0]!.from, to: routes[0]!.to,
    pushedRoutes: routes, faction: sourceFaction, effectId: 'forced-push', durationMs: 440 }) : after;
};

const fail = (state: MatchState, code: GameErrorCode, message: string): ActionResult => ({
  ok: false,
  state,
  error: { code, message },
});

const success = (state: MatchState): ActionResult => {
  const stable = stabilizeFormation(state);
  return { ok: true, state: stable.phase === 'finished' ? { ...stable, pendingSpark: undefined, pendingDecisions: undefined } : stable };
};

const instantiateDeck = (
  deck: DeckDefinition,
  playerId: PlayerId,
): readonly CardInstance[] =>
  expandDeck(deck).map((cardId, index) => ({
    cardId,
    instanceId: `${playerId}-card-${index + 1}`,
  }));

/**
 * Comandante con el que se juega un mazo: el suyo de siempre, o el alternativo
 * de la misma facción si la partida lo pide.
 *
 * Se exige que coincida la facción: un comandante presta su pasiva al mazo
 * entero, y cruzarlos convertiría cualquier lista en la mejor de dos mundos.
 * Si el id no vale, se cae al de la baraja en lugar de reventar la partida.
 */
export const commanderForDeck = (deck: DeckDefinition, override?: string): CommanderDefinition => {
  const chosen = override ? COMMANDER_BY_ID[override] : undefined;
  if (chosen && chosen.faction === deck.faction) return chosen;
  const own = COMMANDER_BY_ID[deck.commanderId];
  if (!own) throw new Error(`Comandante desconocido: ${deck.commanderId}`);
  return own;
};

const createPlayer = (
  id: PlayerId,
  deck: DeckDefinition,
  seed: number,
  commanderOverride?: string,
): PlayerState => {
  const commander = commanderForDeck(deck, commanderOverride);
  const shuffled = balancedShuffle(instantiateDeck(deck, id), seed);
  return {
    id,
    commanderId: commander.id,
    ...(commander.faction === 'kalevala' ? { runo: 0 } : {}),
    ...(commander.id === 'el-hombre-de-las-mil-marcas' ? { infamia: 3 } : {}),
    nexusHealth: commander.nexusHealth,
    hand: shuffled.slice(0, OPENING_HAND_SIZE),
    deck: shuffled.slice(OPENING_HAND_SIZE),
    discard: [],
    resources: [],
    resourcePlayedThisTurn: false,
    spellsCastThisTurn: 0,
    towerLootUsedThisTurn: false,
    forgeBuffUsedThisTurn: false,
    nexusDamagedThisTurn: false,
    unitDiscountPending: false,
    firstUnitDeployedThisTurn: false,
    mulliganTaken: false,
    commanderPowerUsed: false,
    stats: { cardsPlayed: 0, damageDealt: 0 },
  };
};

/** Creates a deterministic match. Same decks + seed always produce the same opening hands. */
/** Ajustes opcionales de partida: hoy solo los usa la Torre del Nexo. */
export interface MatchSetup {
  readonly commanderTrial?: boolean;
  readonly boardLayout?: MatchState['boardLayout'];
  /**
   * Vida con la que empieza cada Nexo, en vez de la del comandante. La Torre
   * encadena combates conservando la Vida que te queda, así que el segundo
   * piso no puede empezar con el marcador a tope.
   */
  readonly playerNexusHealth?: number;
  readonly aiNexusHealth?: number;
  /** Comandante alternativo de la misma facción para cada bando, si se ha elegido uno. */
  readonly playerCommanderId?: string;
  readonly aiCommanderId?: string;
  /** Reglas opcionales de esta partida. */
  readonly rules?: readonly OptionalRuleId[];
  /** Facción dueña del escenario, para la regla «Campo propio». */
  readonly homeFaction?: FactionId;
  /** Quién abre la partida. Sin decirlo, el jugador: en las salas se sortea. */
  readonly startingPlayer?: PlayerId;
  /** Quita a quien juega segundo su Esencia de más: para lecciones y medidas, donde estorba. */
  readonly noHeadStart?: boolean;
}

/** Turnos en los que quien juega segundo tiene una Esencia más. Medido con cientos de partidas: con dos aún gana más quien abre. */
export const HEAD_START_TURNS = 4;

/** Sustituye la Vida inicial del Nexo cuando la partida la fija por fuera. */
const withNexusHealth = (player: PlayerState, health?: number): PlayerState =>
  health === undefined ? player : { ...player, nexusHealth: Math.max(1, Math.trunc(health)) };

export const createMatch = (
  playerDeck: DeckDefinition,
  aiDeck: DeckDefinition,
  seed: number,
  setup: MatchSetup = {},
): MatchState => {
  const playerValidation = validateDeck(playerDeck);
  const aiValidation = validateDeck(aiDeck);
  if (!playerValidation.valid || !aiValidation.valid) {
    const reasons = [...playerValidation.issues, ...aiValidation.issues].map((issue) => issue.message);
    throw new Error(`No se puede iniciar una partida con mazos inválidos: ${reasons.join(' ')}`);
  }
  const second = opponentOf(setup.startingPlayer ?? 'player');
  const seated = (player: PlayerState, health?: number): PlayerState => {
    const ready = withNexusHealth(player, health);
    return player.id === second && !setup.noHeadStart ? { ...ready, headStart: HEAD_START_TURNS } : ready;
  };
  return withOptionalRules({
    ...(setup.commanderTrial ? { commanderTrial: true as const } : {}),
    boardLayout: setup.boardLayout ?? 'standard',
    seed: Math.trunc(seed) >>> 0,
    nextId: 1,
    activePlayer: setup.startingPlayer ?? 'player',
    turn: 1,
    phase: 'main',
    players: {
      player: seated(
        createPlayer('player', playerDeck, deriveSeed(seed, 1), setup.playerCommanderId),
        setup.playerNexusHealth,
      ),
      ai: seated(
        createPlayer('ai', aiDeck, deriveSeed(seed, 2), setup.aiCommanderId),
        setup.aiNexusHealth,
      ),
    },
    board: [],
    tileEffects: [],
    terrain: setup.boardLayout === 'corsair-harbor' ? generateCorsairTerrain()
      : setup.boardLayout === 'dwarven-gate' ? generateDwarvenTerrain()
      : setup.boardLayout === 'mycelium-crossroads' ? generateMyceliumTerrain()
      : setup.boardLayout && setup.boardLayout in NEW_FACTION_ROUTE_ROWS ? generateNewFactionTerrain(setup.boardLayout as keyof typeof NEW_FACTION_ROUTE_ROWS)
      : setup.boardLayout === 'goblin-illustrated' ? generateGoblinIllustratedTerrain() : generateTerrain(seed),
    animations: [],
    contributions: {},
    startedAtTurn: 1,
  }, setup);
};

/** Prepara lo que las reglas opcionales ponen en la mesa antes de empezar. Sin reglas, la partida sale intacta. */
const withOptionalRules = (state: MatchState, setup: MatchSetup): MatchState => {
  if (!setup.rules?.length) return state;
  let next: MatchState = { ...state, rules: [...setup.rules] };
  if (hasRule(next, 'ambient')) next = { ...next, ambient: ambientFor(state.seed) };
  if (hasRule(next, 'high-ground')) next = { ...next, highGround: highGroundFor(state.seed, state.terrain, (cell) => isBlocked(state, cell)) };
  if (hasRule(next, 'center')) next = { ...next, centerPoints: { player: 0, ai: 0 } };
  if (hasRule(next, 'home-ground') && setup.homeFaction) {
    const atHome = (id: PlayerId) => COMMANDER_BY_ID[state.players[id].commanderId]?.faction === setup.homeFaction;
    // Dos bandos de la misma casa se anulan: la ventaja no sería de nadie.
    if (atHome('player') !== atHome('ai')) {
      const host: PlayerId = atHome('player') ? 'player' : 'ai';
      next = withPlayer(next, host, { ...next.players[host], nexusHealth: next.players[host].nexusHealth + HOME_GROUND_BONUS });
    }
  }
  return next;
};

const declareVictory = (state: MatchState, winner: PlayerId, effectId: string): MatchState => enqueue(
  { ...state, winner, phase: 'finished' },
  { type: 'victory', actorId: winner, targetId: `${opponentOf(winner)}-nexus`, effectId, durationMs: 900 },
);

const drawInternal = (state: MatchState, playerId: PlayerId, refill = false): MatchState => {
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
const leaveDiscard = (state: MatchState, instanceId: string): MatchState => {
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
const refillAtTurnEnd = (state: MatchState, owner: PlayerId): MatchState => {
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

export const drawCard = (state: MatchState, playerId: PlayerId = state.activePlayer): ActionResult => {
  if (state.phase === 'finished') return fail(state, 'game-finished', 'La partida ya ha terminado.');
  if (playerId !== state.activePlayer) return fail(state, 'wrong-turn', 'Solo roba el jugador activo.');
  if (state.phase !== 'draw') return fail(state, 'wrong-phase', 'Solo se roba durante la fase de robo.');
  const drawn = drawInternal(state, playerId);
  return success(drawn.phase === 'finished' ? drawn : { ...drawn, phase: 'main' });
};

/** Es una Cría de Colosos: lo dice su carta, y un silencio no la hace mayor. */
const isHatchling = (piece: BoardPiece): boolean =>
  Boolean(CARD_BY_ID[piece.cardId]?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'colosos-hatchling'));
/** Si la pieza lleva ese efecto pasivo, venga de la carta que venga: así una carta nueva puede compartirlo. */
const hasPassive = (piece: BoardPiece, id: string): boolean =>
  pieceDefinition(piece)?.effects.some((effect) => effect.kind === 'passive' && effect.id === id) ?? false;

/** El daño permanente de Tuonela y las mejoras de Vida cambian el máximo,
 * no solo la cifra actual: curar contra la carta impresa los borraba. */
const maximumPieceHealth = (piece: BoardPiece): number => {
  const card = pieceDefinition(piece);
  return Math.max(0, (card?.health ?? card?.resistance ?? piece.currentHealth) + healthOverPrinted(piece));
};

/** Espino, el que Envenena Raíces: lo que tiene al lado no se puede curar. */
const canBeHealed = (state: MatchState, piece: BoardPiece): boolean => pieceDefinition(piece)?.type !== 'unit'
  || !state.board.some((foe) => foe.owner !== piece.owner && speaksAs(foe, 'espino-el-que-envenena-raices') && distance(foe.position, piece.position) === 1);

/**
 * Curar o reparar una ficha. Todas las curas pasan por aquí: así ninguna sube
 * por encima del máximo y Espino las corta todas, vengan de donde vengan.
 */
const healPiece = (state: MatchState, pieceId: string, amount: number): MatchState => {
  const piece = state.board.find((candidate) => candidate.instanceId === pieceId);
  if (!piece || amount <= 0 || !canBeHealed(state, piece)) return state;
  if (isCommander(piece)) return syncCommanderHealth(healNexus(state, piece.owner, amount));
  const healed = Math.min(maximumPieceHealth(piece), piece.currentHealth + amount);
  return healed > piece.currentHealth ? updatePiece(state, pieceId, (unit) => ({ ...unit, currentHealth: healed })) : state;
};
const pieceAt = (state: MatchState, position: Position): BoardPiece | undefined =>
  state.board.find((piece) => piece.position.x === position.x && piece.position.y === position.y);
const isFrozen = (state: MatchState, piece: BoardPiece): boolean =>
  piece.statuses.some((status) => (status.kind === 'frozen' || status.kind === 'ambered') && status.expiresOnTurn > state.turn);

/** Aturdida: no puede atacar este turno, pero sí moverse (Congelado bloquea ambas). */
const isStunned = (state: MatchState, piece: BoardPiece): boolean =>
  piece.statuses.some((status) => status.kind === 'stunned' && status.expiresOnTurn > state.turn);

const pathIsClear = (
  state: MatchState,
  from: Position,
  to: Position,
  ignoredPieceId?: string,
  passAllyOwner?: PlayerId,
  allowWater = false,
): boolean => {
  if (from.x !== to.x && from.y !== to.y) return false;
  const dx = Math.sign(to.x - from.x);
  const dy = Math.sign(to.y - from.y);
  let x = from.x + dx;
  let y = from.y + dy;
  let previous = from;
  while (x !== to.x || y !== to.y) {
    if (!allowWater && state.boardLayout === 'goblin-illustrated' && !goblinRouteConnected(previous, { x, y })) return false;
    if (state.board.some((piece) => piece.instanceId !== ignoredPieceId && piece.position.x === x && piece.position.y === y && piece.owner !== passAllyOwner)) {
      return false;
    }
    // Las ruinas son parte del mapa: tapan el paso y cortan la línea de tiro
    // igual que lo haría una unidad plantada en medio.
    if (isBlocked(state, { x, y }) && (!allowWater || terrainAt(state, { x, y }) !== 'water')) return false;
    previous = { x, y };
    x += dx;
    y += dy;
  }
  if (!allowWater && state.boardLayout === 'goblin-illustrated' && !goblinRouteConnected(previous, to)) return false;
  return true;
};

/** Impulso propio, prestado o contagiado por Garran hecho Leyenda. */
const hasImpulse = (state: MatchState, piece: BoardPiece): boolean =>
  hasKeyword(piece, 'impulse') || besideLegend(state, piece, 'garran-domador-sin-latigo');

/** Perforar, contando los que dependen de la partida: la Horda con 6 Trofeos y Sir Edmar con 3 de Infamia. */
const hasPierce = (state: MatchState, piece: BoardPiece): boolean => hasKeyword(piece, 'pierce') || hasHordePierce(state, piece)
  || (speaksAs(piece, 'sir-edmar-el-perjuro') && (state.players[piece.owner].infamia ?? 0) >= 3);

/** Hjördis: junto a ella no hay hielo ni aturdimiento que valga. */
const besideHjordis = (state: MatchState, piece: BoardPiece): boolean => state.board.some((ally) => ally.owner === piece.owner
  && ally.instanceId !== piece.instanceId && speaksAs(ally, 'hjordis-portadora-del-fuego-de-invierno') && distance(ally.position, piece.position) === 1);

/** ¿Está a salvo de los hechizos enemigos que señalan? Vesna lo está si no atacó en su último turno. */
const spellImmune = (piece: BoardPiece): boolean => hasPassive(piece, 'enemy-spell-immune')
  || (speaksAs(piece, 'vesna-la-que-apaga-velas') && !piece.attackedThisTurn);

/**
 * Vínculo vital, contando la pasiva de Veyra: bajo su mando TODAS las
 * unidades voladoras lo tienen, aunque su carta no lo diga. Va aparte de
 * `hasKeyword` porque depende del comandante, no de la pieza.
 */
/** Guardiana de la Tumba: lleva mil años ahí y no hay forma de aturdirla. */
const isStunImmune = (state: MatchState, pieceId: string): boolean => {
  const piece = state.board.find((candidate) => candidate.instanceId === pieceId);
  return Boolean(
    piece && (hasPassive(piece, 'stun-immune') || besideHjordis(state, piece)),
  );
};

/**
 * Aturde a una unidad: no atacará en el próximo turno de su dueño (turno + 2
 * lo cubre justo), aunque sí se moverá. Un solo sitio para que las inmunidades
 * valgan contra cualquier fuente.
 */
const stunPiece = (state: MatchState, pieceId: string, source?: PlayerId): MatchState => {
  const piece = state.board.find((candidate) => candidate.instanceId === pieceId);
  if (!piece || isStunImmune(state, pieceId)) return state;
  const next = enqueue(updatePiece(state, pieceId, (unit) => ({ ...unit,
    statuses: [...unit.statuses.filter((status) => status.kind !== 'stunned'), { kind: 'stunned', expiresOnTurn: state.turn + 2 }] })), {
    type: 'freeze', targetId: pieceId, to: piece.position, effectId: 'stun-daze', statusTurns: 1, durationMs: 300,
  });
  return source ? applySialuDraw(next, source, pieceId) : next;
};

const hasLifelink = (state: MatchState, piece: BoardPiece, ownerId: PlayerId): boolean =>
  hasKeyword(piece, 'lifelink')
  || (state.players[ownerId].commanderId === 'veyra-espada-consagrada' && hasKeyword(piece, 'flying'))
  // Marea — el Heraldo de la Corriente solo drena con el agua alta.
  || (tidePhase(state) === 'high'
    && (pieceDefinition(piece)?.effects.some(
      (effect) => effect.kind === 'passive' && effect.id === 'lifelink-if-high-tide',
    ) ?? false));

/**
 * Guardia: mientras una unidad enemiga esté adyacente a un Guardia, solo puede
 * atacar a ese Guardia (protege al resto de piezas y al Nexo). Devuelve el
 * conjunto de ids de Guardias enemigos adyacentes al atacante, si los hay.
 */
const adjacentEnemyGuards = (state: MatchState, attacker: BoardPiece): Set<string> => {
  const guards = new Set<string>();
  for (const piece of state.board) {
    if (piece.owner === attacker.owner) continue;
    if (distance(piece.position, attacker.position) === 1
      && (state.boardLayout !== 'goblin-illustrated' || goblinRouteConnected(piece.position, attacker.position))
      && hasGuard(state, piece)) {
      guards.add(piece.instanceId);
    }
  }
  return guards;
};

/** Guardián Escarchado: las unidades enemigas adyacentes a él no pueden atacar. */
const isPacified = (state: MatchState, attacker: BoardPiece): boolean =>
  state.board.some(
    (piece) =>
      piece.owner !== attacker.owner &&
      distance(piece.position, attacker.position) === 1 &&
      pieceDefinition(piece)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'pacify-adjacent-enemies'),
  );

/** Titán Encadenado (Olimpo): no puede atacar hasta que la Hybris de su dueño llegue al mínimo que pide su carta. */
const blockedByLowHybris = (state: MatchState, attacker: BoardPiece): boolean => {
  const requirement = pieceDefinition(attacker)?.effects.find(
    (effect) => effect.kind === 'passive' && effect.id === 'hybris-attack-requirement',
  );
  if (requirement?.kind !== 'passive') return false;
  return (state.players[attacker.owner].hybris ?? 0) < (requirement.value ?? 0);
};

/**
 * ¿Pasa el movimiento en línea recta por encima de una estructura enemiga que
 * cierra el paso (Altar de Combustión)? Solo importa a los voladores: a pie,
 * cualquier ficha del camino ya corta el paso. En un movimiento que no es
 * recto siempre hay un rodeo que no la pisa.
 */
const crossesEnemyBarrier = (state: MatchState, piece: BoardPiece, to: Position): boolean => {
  const from = piece.position;
  if (from.x !== to.x && from.y !== to.y) return false;
  return state.board.some((other) => other.owner !== piece.owner
    && pieceDefinition(other)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'blocking-structure')
    && (from.x === to.x
      ? other.position.x === from.x && other.position.y > Math.min(from.y, to.y) && other.position.y < Math.max(from.y, to.y)
      : other.position.y === from.y && other.position.x > Math.min(from.x, to.x) && other.position.x < Math.max(from.x, to.x)));
};

/**
 * Cuántos pasos da la unidad ahora mismo; 0 si no puede moverse. `extraNear` es
 * el paso de más que solo vale para acercarse a un enemigo herido. Se calcula
 * una vez por unidad: hacerlo por casilla multiplicaba por 64 cada consulta de
 * la IA, y una partida simulada tardaba cinco veces más.
 */
const movementReach = (state: MatchState, piece: BoardPiece): { readonly steps: number; readonly near: number; readonly flies: boolean } => {
  const none = { steps: 0, near: 0, flies: false };
  const definition = pieceDefinition(piece);
  if (!definition || definition.type !== 'unit' || piece.owner !== state.activePlayer) return none;
  if (piece.movedThisTurn || isFrozen(state, piece)) return none;
  if (isCommander(piece)) return state.players[piece.owner].commanderMovedOnTurn === state.turn ? none : { steps: 1, near: 1, flies: false };
  if (definition.effects.some((effect) => effect.kind === 'passive' && effect.id === 'cannot-move')) return none;
  if (state.board.some((other) => other.owner !== piece.owner && distance(other.position, piece.position) === 1
    && speaksAs(other, 'carcelero-comprado'))) return none;
  // Marea — el Ahogado Rencoroso vuelve con la marea baja: en Bajamar entra
  // con Impulso, así que puede atacar el mismo turno en que se despliega.
  const tideImpulse = tidePhase(state) === 'low'
    && definition.effects.some((effect) => effect.kind === 'passive' && effect.id === 'entry-impulse-if-low-tide');
  if (piece.enteredOnTurn === state.turn && !hasImpulse(state, piece) && !tideImpulse && !piece.formationMarch && !hordeDrummerImpulse(state, piece)) return none;
  // Horror Abisal: ralentiza a los enemigos que atacó, sin bajar de 0.
  const movementAura = state.board.filter((ally) => ally.owner === piece.owner && textActive(ally) &&
    (ally.cardId === 'tobogan-de-tubos' || ally.cardId === 'camino-espanol' ||
      (ally.cardId === 'tambor-del-tercio' && distance(ally.position, piece.position) === 1))).length;
  const tracks = piece.tracksOnTurn === state.turn ? 1 : 0;
  const huntsWounded = definition.effects.some((effect) => effect.kind === 'passive' && effect.id === 'colosos-wounded-move');
  const swamp = state.board.some((enemy) => enemy.owner !== piece.owner && speaksAs(enemy, 'cienaga-de-cicadas')
    && distance(enemy.position, piece.position) === 1) ? 1 : 0;
  const gale = state.ambient === 'gale' ? 1 : 0;
  const budget = (definition.movement ?? 1) - (piece.movementModifier ?? 0) + movementAura + tracks + gale + leaderMovement(state, piece);
  const flies = hasKeyword(piece, 'flying') || takesShortcut(state, piece.owner);
  const held = !flies && hasRule(state, 'guard-zones') && adjacentEnemyGuards(state, piece).size > 0;
  const limited = (base: number): number => held ? Math.min(1, base) : piece.colososAfterAttackMove ? 1 : piece.formationMarch ? 1
    : swamp ? Math.max(Math.min(1, base), base - 1) : base;
  const steps = limited(Math.max(0, budget));
  return { steps, near: huntsWounded ? limited(Math.max(0, budget + 1)) : steps, flies };
};

/** Junto a un enemigo herido: ahí llega un paso más quien tiene hambre de heridos. */
const besideWounded = (state: MatchState, owner: PlayerId, to: Position): boolean =>
  state.board.some((enemy) => enemy.owner !== owner && pieceDefinition(enemy)?.type === 'unit' && enemy.currentHealth < maximumPieceHealth(enemy)
    && distance(enemy.position, to) === 1);

const canReach = (state: MatchState, piece: BoardPiece, to: Position, { steps, near, flies }: ReturnType<typeof movementReach>): boolean => {
  const travel = distance(piece.position, to);
  if (travel <= 0 || travel > Math.max(steps, near) || !isInsideBoard(to) || pieceAt(state, to)) return false;
  // Ni siquiera los voladores aterrizan sobre escombros.
  if (isBlocked(state, to)) return false;
  if (near !== steps && travel > (besideWounded(state, piece.owner, to) ? near : steps)) return false;
  // Volador: ignora las piezas del camino (pero no puede aterrizar en casilla
  // ocupada). Lo único que no sobrevuela es un Altar de Combustión enemigo:
  // «las unidades enemigas no pueden atravesar esta casilla».
  if (flies) return !crossesEnemyBarrier(state, piece, to);
  const bridge = state.board.some((ally) => ally.owner === piece.owner && speaksAs(ally, 'puente-sobre-el-escalda'));
  return pathIsClear(state, piece.position, to, piece.instanceId, bridge ? piece.owner : undefined);
};

const canMovePiece = (state: MatchState, piece: BoardPiece, to: Position): boolean => canReach(state, piece, to, movementReach(state, piece));

export const getValidMoves = (state: MatchState, pieceId: string): readonly Position[] => {
  const piece = state.board.find((candidate) => candidate.instanceId === pieceId);
  if (!piece || state.phase === 'finished') return [];
  const reach = movementReach(state, piece);
  if (Math.max(reach.steps, reach.near) <= 0) return [];
  const positions: Position[] = [];
  for (let y = 0; y < BOARD_SIZE; y += 1) {
    for (let x = 0; x < BOARD_SIZE; x += 1) {
      const to = { x, y };
      if (canReach(state, piece, to, reach)) positions.push(to);
    }
  }
  return positions;
};

export interface DecisionOption {
  readonly pieceId?: string;
  readonly to?: Position;
  readonly axis?: 'row' | 'column';
  readonly index?: number;
}

const inMist = (state: MatchState, position: Position): boolean =>
  (state.mist ?? []).some((marker) => marker.position.x === position.x && marker.position.y === position.y);

/** Escudo que no se apila: se queda con el mayor entre el que tenía y el nuevo. */
const grantShield = (state: MatchState, pieceId: string, amount: number): MatchState => updatePiece(state, pieceId, (piece) => ({
  ...piece, statuses: [...piece.statuses.filter((status) => status.kind !== 'shielded'),
    { kind: 'shielded', amount: Math.max(amount, piece.statuses.find((status) => status.kind === 'shielded')?.amount ?? 0) }],
}));

/** Silencio: la ficha pierde su texto. Por defecto dura hasta el final del próximo turno de su dueño. */
const silencePiece = (state: MatchState, pieceId: string, turns = 2): MatchState => stabilizeFormation(updatePiece(state, pieceId, (piece) => ({ ...piece,
  statuses: [...piece.statuses.filter((status) => status.kind !== 'silenced'), { kind: 'silenced', expiresOnTurn: state.turn + turns }] })));

/** Movimiento extra hasta el final del turno para todas tus unidades (salvo `except`). */
const addAlliesMovement = (state: MatchState, owner: PlayerId, amount: number, except?: string): MatchState => ({
  ...state, board: state.board.map((piece) => piece.owner === owner && piece.instanceId !== except && pieceDefinition(piece)?.type === 'unit'
    ? { ...piece, movementModifier: (piece.movementModifier ?? 0) - amount } : piece),
});

/** Entrar en Niebla: favor de Marek y escudo de los astilleros. Todos responden a la misma primera unidad del turno. */
const applyMistArrival = (state: MatchState, pieceId: string): MatchState => {
  let next = applyMarekMistArrival(state, pieceId);
  const piece = next.board.find((entry) => entry.instanceId === pieceId);
  if (!piece || pieceDefinition(piece)?.type !== 'unit' || !inMist(next, piece.position)) return next;
  for (const shipyard of next.board.filter((entry) => entry.owner === piece.owner && entry.firstEntryUsedTurn !== next.turn)) {
    const shield = pieceDefinition(shipyard)?.effects.find((effect) => effect.kind === 'passive' && effect.id === 'corsair-mist-entry-shield');
    if (shield?.kind !== 'passive') continue;
    next = updatePiece(next, shipyard.instanceId, (entry) => ({ ...entry, firstEntryUsedTurn: next.turn }));
    next = grantShield(next, pieceId, shield.value ?? 1);
  }
  return next;
};

/** Efectos negativos que siguen activos, del que más estorba al que menos. */
const ailmentsOf = (state: MatchState, piece: BoardPiece): readonly PieceStatus[] =>
  (['frozen', 'stunned', 'silenced', 'infected', 'cursed'] as const).flatMap((kind) => piece.statuses.filter((status) => status.kind === kind
    && (!('expiresOnTurn' in status) || status.expiresOnTurn > state.turn)));

export const decisionOptions = (state: MatchState, decision: BoardDecision): readonly DecisionOption[] => {
  // Escrutar enseña lo alto del mazo TAL COMO ESTÁ al responder: entre medias puede haberse robado.
  if (decision.kind === 'scry') return state.players[decision.owner].deck.slice(0, decision.amount ?? 1).map(({ instanceId }) => ({ pieceId: instanceId }));
  if (decision.kind === 'discard') return state.players[decision.owner].hand.map(({ instanceId }) => ({ pieceId: instanceId }));
  if (decision.kind === 'mist') {
    const options: DecisionOption[] = [];
    for (let y = 0; y < BOARD_SIZE; y += 1) for (let x = 0; x < BOARD_SIZE; x += 1) {
      const to = { x, y };
      // Navegante del Faro Roto: solo la casilla que acaba de abandonar.
      if (decision.reason === 'corsair-leave-mist' && (decision.anchor?.x !== x || decision.anchor?.y !== y)) continue;
      if (!isBlocked(state, to) && !decision.chosenIds.includes(`${x},${y}`)) options.push({ to });
    }
    return options;
  }
  if (decision.kind === 'ally') {
    // Elección de una pieza aliada (Corsarios): +Ataque, curar o cubrir su casilla de Niebla.
    return state.board.filter((piece) => piece.owner === decision.owner && piece.instanceId !== decision.excludePieceId
      && !decision.chosenIds.includes(piece.instanceId)
      && (!decision.candidateIds || decision.candidateIds.includes(piece.instanceId))
      && (decision.reason === 'ally-mist' || pieceDefinition(piece)?.type === 'unit')
      && (!decision.adjacent || !decision.anchor || distance(piece.position, decision.anchor) === 1)
      && (decision.reason !== 'ally-heal' || piece.currentHealth < maximumPieceHealth(piece))
      && (decision.reason !== 'orc-buff' || pieceDefinition(piece)?.subtype === 'Orco'))
      .map((piece) => ({ pieceId: piece.instanceId }));
  }
  // Sacar una carta de la mano, del mazo o del descarte a una casilla concreta.
  if (decision.kind === 'deploy') {
    if (!hasCreatureSpace(state, decision.owner)) return [];
    const cells = decision.reason === 'pile-return' ? (state.spoils ?? []).filter((position) => !pieceAt(state, position) && !isBlocked(state, position))
      : leaderDecisionCells(state, decision) ?? (decision.reason === 'ambush' ? ambushCells(state, decision.owner) : homeCells(state, decision.owner));
    const { hand, deck, discard } = state.players[decision.owner];
    const stock = decision.reason === 'pile-return' ? discard : [...hand, ...deck];
    return (decision.candidateIds ?? []).filter((id) => stock.some((entry) => entry.instanceId === id))
      .flatMap((pieceId) => cells.map((to) => ({ pieceId, to })));
  }
  // Despojos que se pueden quemar (Chamana de la Ceniza).
  if (decision.kind === 'spoils') return (state.spoils ?? []).map((to) => ({ to }));
  // Pieza enemiga entre las candidatas que fijó el efecto (Atalaya de Piedra: empate en cercanía).
  if (decision.kind === 'enemy') return state.board.filter((piece) => piece.owner !== decision.owner
    && (decision.candidateIds ?? []).includes(piece.instanceId)).map((piece) => ({ pieceId: piece.instanceId }));

  if (decision.kind === 'mycelium') {
    const source = state.board.find((piece) => piece.instanceId === decision.networkSourceId && piece.owner === decision.owner);
    if (!source) return [];
    // Reparar elige una estructura dañada de la red; el resto, otra unidad.
    const repair = decision.reason === 'mycelium-repair';
    return myceliumNetwork(state, source).filter((piece) => piece.instanceId !== source.instanceId
      && pieceDefinition(piece)?.type === (repair ? 'structure' : 'unit')
      && (decision.reason !== 'mycelium-heal' && !repair || piece.currentHealth < maximumPieceHealth(piece)))
      .map((piece) => ({ pieceId: piece.instanceId }));
  }
  if (decision.kind === 'mycelium-power') return state.board.filter((piece) => piece.owner === decision.owner
    && pieceDefinition(piece)?.type === 'unit').map((piece) => ({ pieceId: piece.instanceId }));
  if (decision.kind === 'gate') {
    const options: DecisionOption[] = [];
    for (let y = 0; y < BOARD_SIZE; y += 1) for (let x = 0; x < BOARD_SIZE; x += 1) {
      const to = { x, y };
      if (decision.adjacent && decision.anchor && distance(decision.anchor, to) !== 1) continue;
      if (createGate(state, decision.owner, to)) options.push({ to });
    }
    return options;
  }
  if (decision.kind === 'line') {
    return (decision.rowsOnly ? ['row'] as const : ['row', 'column'] as const).flatMap((axis) =>
      Array.from({ length: BOARD_SIZE }, (_, index) => ({ axis, index })));
  }
  if (decision.kind === 'move' && decision.reason === 'gate-exit') {
    const exits = leaderDecisionCells(state, decision) ?? [];
    return state.board.filter((piece) => piece.owner === decision.owner && pieceDefinition(piece)?.type === 'unit')
      .flatMap(({ instanceId: pieceId }) => exits.map((to) => ({ pieceId, to })));
  }
  const units = state.board.filter((piece) => pieceDefinition(piece)?.type === 'unit' && !decision.chosenIds.includes(piece.instanceId)
    && (!decision.onlyPieceId || piece.instanceId === decision.onlyPieceId)
    && piece.instanceId !== decision.excludePieceId
    && (decision.reason !== 'colosos-stampede' || pieceDefinition(piece)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'colosos-herbivore'))
    && (decision.kind === 'sink' ? piece.owner !== decision.owner : piece.owner === decision.owner));
  const options: DecisionOption[] = [];
  for (const piece of units) {
    const card = pieceDefinition(piece)!;
    if (decision.kind === 'sink') {
      // «No puede ser objetivo de hechizos» no la libra del Canto de Louhi, que es una unidad.
      if (CARD_BY_ID[decision.sourceCardId]?.type === 'instant' && spellImmune(piece)) continue;
      if (decision.adjacent && decision.anchor && distance(piece.position, decision.anchor) !== 1) continue;
      options.push({ pieceId: piece.instanceId });
    } else if (decision.kind === 'formation') {
      // Quien ya forma no gana nada: ofrecerla sería regalar la elección.
      if (!hasFormation(piece)) options.push({ pieceId: piece.instanceId });
    }
    else if (!card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'cannot-move')
      // Quien está congelada o en ámbar no aprovecha las marchas de todo el ejército ni la Retirada.
      && (decision.onlyPieceId !== undefined && decision.reason !== 'centaur-retreat' || !isFrozen(state, piece))) {
      if (decision.adjacent && decision.anchor && distance(piece.position, decision.anchor) !== 1) continue;
      const bridge = state.board.some((ally) => ally.owner === piece.owner && speaksAs(ally, 'puente-sobre-el-escalda'));
      for (let y = 0; y < BOARD_SIZE; y += 1) for (let x = 0; x < BOARD_SIZE; x += 1) {
        const to = { x, y };
        const travel = distance(piece.position, to);
        const occupant = pieceAt(state, to);
        if (travel <= 0 || travel > (decision.distance ?? 1) || isBlocked(state, to)) continue;
        // La Estampida solo embiste a unidades: una estructura la frena, no la hiere.
        if (occupant && !(decision.reason === 'colosos-stampede' && occupant.owner !== piece.owner && pieceDefinition(occupant)?.type === 'unit')) continue;
        if (decision.reason === 'colosos-stampede' && piece.position.x !== to.x && piece.position.y !== to.y) continue;
        if (hasKeyword(piece, 'flying') || pathIsClear(state, piece.position, to, piece.instanceId, bridge ? piece.owner : undefined)) options.push({ pieceId: piece.instanceId, to });
      }
    }
  }
  return options;
};

const queueDecision = (state: MatchState, owner: PlayerId, sourceCardId: string, decision: Omit<BoardDecision, 'id' | 'owner' | 'sourceCardId' | 'chosenIds'>): MatchState => {
  const queued: BoardDecision = { ...decision, id: `decision-${state.nextId}`, owner, sourceCardId, chosenIds: [] };
  if (!decisionOptions(state, queued).length) return state;
  return { ...state, nextId: state.nextId + 1, pendingDecisions: [...(state.pendingDecisions ?? []), queued] };
};

/** Escrutar es una elección: cada carta se queda arriba, en el orden que quieras, o se va al fondo del mazo. */
const queueScry = (state: MatchState, owner: PlayerId, sourceCardId: string, amount: number, targetId?: string): MatchState => queueDecision(
  enqueue(state, { type: 'spell', actorId: owner, targetId, amount, effectId: 'scry-top-cards', durationMs: 300 }),
  owner, sourceCardId, { kind: 'scry', remaining: 1, optional: true, amount });

/** «Escruta 2 y roba 1»: se roba después de ordenar. Sin nada que escrutar, se roba ya. */
const drawAfterScry = (state: MatchState, owner: PlayerId, sourceCardId: string, amount: number): MatchState => {
  const decisions = state.pendingDecisions ?? [];
  const own = decisions.filter((decision) => decision.kind === 'scry' && decision.owner === owner && decision.sourceCardId === sourceCardId).at(-1);
  if (!own) return resolveDrawAndDiscard(state, owner, amount, 0);
  return { ...state, pendingDecisions: decisions.map((decision) => decision === own ? { ...decision, thenDraw: (decision.thenDraw ?? 0) + amount } : decision) };
};

/** Descartar de la mano propia: elige su dueño. Si no le quedan más cartas que las que debe, se van todas. */
const queueDiscard = (state: MatchState, owner: PlayerId, sourceCardId: string, amount: number): MatchState =>
  amount <= 0 || state.players[owner].hand.length <= amount ? resolveDrawAndDiscard(state, owner, 0, amount)
    : queueDecision(state, owner, sourceCardId, { kind: 'discard', remaining: amount, optional: false });

const queueCentaurRetreat = (state: MatchState, pieceId: string): MatchState => {
  const piece = state.board.find((candidate) => candidate.instanceId === pieceId);
  if (!piece || state.phase === 'finished' || piece.centaurRetreatUsedTurn === state.turn
    || (piece.grantedRetreatTurn !== state.turn
      && !pieceDefinition(piece)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'centaur-retreat'))) return state;
  return queueDecision(state, piece.owner, piece.cardId, { kind: 'move', remaining: 1, optional: true,
    distance: 1, onlyPieceId: pieceId, reason: 'centaur-retreat' });
};

/** Espectro Siniestro: incorpóreo, ningún Guardia enemigo puede obligarlo a atacarlo a él. */
const ignoresGuards = (definition: CardDefinition): boolean =>
  definition.effects.some((effect) => effect.kind === 'passive' && effect.id === 'unblockable-ghost');

const canSpendAttack = (state: MatchState, attacker: BoardPiece): boolean => {
  if (state.players[attacker.owner].attacksForbiddenThisTurn) return false;
  const definition = pieceDefinition(attacker);
  if (!definition || definition.type !== 'unit' || attacker.owner !== state.activePlayer) return false;
  if (isCommander(attacker) && state.players[attacker.owner].commanderAttackedOnTurn === state.turn) return false;
  if (attacker.attackedThisTurn || isFrozen(state, attacker)) return false;
  if (isStunned(state, attacker)) return false;
  if (attacker.enteredOnTurn === state.turn && !hasKeyword(attacker, 'swift-strike') && !attacker.formationMarch) return false;
  if (isPacified(state, attacker)) return false;
  return !blockedByLowHybris(state, attacker);
};

const recordAttack = (piece: BoardPiece, turn: number, countsAsAttack = true): BoardPiece => ({
  ...piece, attackedThisTurn: true,
  ...(countsAsAttack ? { attackedOnTurn: turn } : {}),
  ...(piece.chargeOnTurn === turn ? { chargeUsedOnTurn: turn } : {}),
  ...(CARD_BY_ID[piece.cardId]?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'colosos-hunger')
    ? { predatorAttackedOnTurn: turn } : {}),
});

const effectiveAttackRange = (state: MatchState, attacker: BoardPiece, card: CardDefinition): number => {
  const rangeBonus = card.effects.find((effect) => effect.kind === 'passive' && effect.id === 'mycelium-network-range');
  return (card.range ?? 1) + (rangeBonus?.kind === 'passive' && myceliumNetwork(state, attacker).length >= 2 ? rangeBonus.value ?? 1 : 0);
};

/** Lo del atacante que no depende del blanco. Sin ataque que gastar no hay nada que mirar. */
interface AttackStance { readonly guards: ReadonlySet<string>; readonly range: number }
const attackStance = (state: MatchState, attacker: BoardPiece): AttackStance | undefined =>
  canSpendAttack(state, attacker)
    ? { guards: adjacentEnemyGuards(state, attacker), range: effectiveAttackRange(state, attacker, pieceDefinition(attacker)!) }
    : undefined;

const canAttackPiece = (state: MatchState, attacker: BoardPiece, defender: BoardPiece, stance = attackStance(state, attacker)): boolean => {
  if (attacker.owner === defender.owner || !stance) return false;
  const { guards, range } = stance;
  if (defender.statuses.some((status) => (status.kind === 'hidden' || status.kind === 'ambered') && status.expiresOnTurn > state.turn)) return false;
  const definition = pieceDefinition(attacker)!;
  if (pieceDefinition(defender)?.type === 'unit' && state.board.some((ally) => ally.owner === defender.owner && distance(ally.position, defender.position) === 1
    && pieceDefinition(ally)?.effects.some((effect) => effect.kind === 'passive'
      && ((effect.id === 'colosos-shelter' && totalCardCost(definition) <= 2)
        || (effect.id === 'colosos-ferns' && range >= 2))))) return false;
  // Guardia: si hay Guardias enemigos adyacentes, el objetivo debe ser uno de ellos (salvo incorpóreos).
  if (guards.size > 0 && !guards.has(defender.instanceId) && !ignoresGuards(definition)) return false;
  const targetDistance = distance(attacker.position, defender.position);
  // Un golpe cuerpo a cuerpo no atraviesa el hueco entre cubierta y puente.
  if (state.boardLayout === 'goblin-illustrated' && range === 1 && targetDistance === 1
    && !hasKeyword(attacker, 'flying') && !goblinRouteConnected(attacker.position, defender.position)) return false;
  // Forja — la Artillera de Riel no dispara a bocajarro: tiene alcance MÍNIMO
  // además de máximo, que es lo que la obliga a mantener las distancias.
  const minRange = definition.effects.find(
    (effect) => effect.kind === 'passive' && effect.id === 'min-range',
  );
  if (minRange?.kind === 'passive' && targetDistance < (minRange.value ?? 2)) return false;
  // Descarga añade una línea de tiro (por encima de los suyos), no quita la normal: sin esto, ganarla impedía disparar sobre el agua.
  return targetDistance > 0 && targetDistance <= range && (pathIsClear(state, attacker.position, defender.position, attacker.instanceId, undefined, true)
    || (hasDischarge(state, attacker) && dischargeLine(state, attacker, defender.position).clear));
};

const canAttackEnemyNexus = (state: MatchState, attacker: BoardPiece, stance = attackStance(state, attacker)): boolean => {
  if (!stance) return false;
  const definition = pieceDefinition(attacker)!;
  // Guardia: no se puede golpear el Nexo mientras un Guardia enemigo esté adyacente (salvo incorpóreos).
  if (stance.guards.size > 0 && !ignoresGuards(definition)) return false;
  const enemy = opponentOf(attacker.owner);
  if (emptyNexus(state, enemy)) return false;
  const target = { x: attacker.position.x, y: nexusRow(enemy) };
  return distance(attacker.position, target) <= stance.range && (pathIsClear(state, attacker.position, target, attacker.instanceId, undefined, true)
    || (hasDischarge(state, attacker) && dischargeLine(state, attacker, target).clear));
};

export const getValidAttacks = (state: MatchState, pieceId: string): ValidAttacks => {
  const attacker = state.board.find((piece) => piece.instanceId === pieceId);
  const stance = attacker && state.phase !== 'finished' ? attackStance(state, attacker) : undefined;
  if (!attacker || !stance) return { pieceIds: [], canAttackNexus: false };
  return {
    pieceIds: state.board
      .filter((defender) => canAttackPiece(state, attacker, defender, stance))
      .map((defender) => defender.instanceId),
    canAttackNexus: canAttackEnemyNexus(state, attacker, stance),
  };
};

/** ¿Puede esta unidad golpear el Nexo rival desde donde está? Sin calcular el resto de sus blancos. */
export const canStrikeNexus = (state: MatchState, pieceId: string): boolean => {
  const attacker = state.board.find((piece) => piece.instanceId === pieceId);
  return Boolean(attacker) && state.phase !== 'finished' && canAttackEnemyNexus(state, attacker!);
};

/** Si desde la fila `y` el Nexo rival quedaría siempre fuera de alcance, ahorra simular el movimiento. */
export const nexusOutOfReach = (piece: BoardPiece, y: number): boolean => {
  const card = CARD_BY_ID[piece.cardId];
  const network = card?.effects.find((effect) => effect.kind === 'passive' && effect.id === 'mycelium-network-range');
  const range = (card?.range ?? 1) + (network?.kind === 'passive' ? network.value ?? 1 : 0);
  return Math.abs(y - nexusRow(opponentOf(piece.owner))) > range;
};

/**
 * Un aliado asentado abre sus vecinas salvo las dos filas del fondo enemigo. Debe
 * llevar al menos un turno en el tablero (`enteredOnTurn < state.turn`) o
 * haber actuado ya este turno (mover/atacar, p. ej. con Impulso): a propósito
 * para que no se pueda desplegar una unidad y usarla de ancla en el mismo
 * turno sin que haya hecho nada, lo que equivaldría a "teletransportar" un
 * despliegue entero a primera línea de golpe.
 */
const isVeteranAlly = (state: MatchState, piece: BoardPiece): boolean =>
  piece.enteredOnTurn < state.turn || piece.movedThisTurn || piece.attackedThisTurn;

export const getValidDeploymentPositions = (
  state: MatchState,
  playerId: PlayerId,
): readonly Position[] => {
  const row = deploymentRow(playerId);
  const positions = new Map<string, Position>();
  const add = (position: Position): void => {
    if (!isInsideBoard(position) || pieceAt(state, position)) return;
    if (playerId === 'player' ? position.y < PROTECTED_DEPLOYMENT_ROWS : position.y >= BOARD_SIZE - PROTECTED_DEPLOYMENT_ROWS) return;
    // Sobre escombros no se despliega, igual que no se puede caminar por ellos.
    if (isBlocked(state, position)) return;
    positions.set(`${position.x},${position.y}`, position);
  };
  for (let x = 0; x < BOARD_SIZE; x += 1) add({ x, y: row });
  for (const piece of state.board) {
    if (piece.owner !== playerId || !isVeteranAlly(state, piece)) continue;
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dy = -1; dy <= 1; dy += 1) {
        if (dx === 0 && dy === 0) continue;
        const y = piece.position.y + dy;
        add({ x: piece.position.x + dx, y });
      }
    }
  }
  return [...positions.values()];
};

const updatePiece = (
  state: MatchState,
  pieceId: string,
  transform: (piece: BoardPiece) => BoardPiece,
): MatchState => ({
  ...state,
  board: state.board.map((piece) => (piece.instanceId === pieceId ? transform(piece) : piece)),
});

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
const giveTemporaryEssence = (state: MatchState, owner: PlayerId, amount: number): MatchState => {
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
const desertTo = (state: MatchState, pieceId: string, owner: PlayerId): MatchState => {
  const piece = state.board.find((candidate) => candidate.instanceId === pieceId);
  if (!piece || isCommander(piece) || piece.owner === owner || !hasCreatureSpace(state, owner)) return state;
  const moved = updatePiece(state, pieceId, (unit) => ({ ...unit, owner, desertedFrom: unit.desertedFrom === owner ? undefined : unit.owner,
    enteredOnTurn: state.turn, oathTo: undefined, grantedKeywords: undefined, grantedGuard: undefined }));
  return stabilizeFormation(enqueue(moved, { type: 'spell', actorId: owner, targetId: pieceId, to: piece.position, cardId: piece.cardId,
    faction: 'grillete', effectId: 'grillete-desercion', durationMs: 420 }));
};

/** Habilidades de Saqueo: se activan una vez por turno y copia al destruir una unidad enemiga en tu turno. */
const CORSAIR_LOOT = ['corsair-loot-draw', 'corsair-loot-shield', 'corsair-loot-nexus', 'corsair-loot-ally-attack', 'corsair-loot-scry'];

const grantChampionGesta = (state: MatchState, pieceId: string, ignoreTurnLimit = false): MatchState => {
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
const lootFor = (state: MatchState, sourceOwner: PlayerId): MatchState => {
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

const damagePieceDetailed = (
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
  if (!target || amount <= 0) return { state, dealt: 0, healthBefore: target?.currentHealth ?? 0 };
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
const destroyPiece = (state: MatchState, pieceId: string, sourceOwner?: PlayerId, effectId = 'impact', origin?: Position, sourceCard?: CardDefinition): MatchState => {
  const target = state.board.find((piece) => piece.instanceId === pieceId);
  return target && !isCommander(target) ? damagePieceDetailed(state, pieceId, target.currentHealth, sourceOwner, effectId, origin, sourceCard, undefined, true).state : state;
};

const damagePiece = (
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
const springAmbush = (state: MatchState, pieceId: string): MatchState => {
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

const HERD_CARDS = cardsWithPassive('colosos-herd');
const HERBIVORE_CARDS = cardsWithPassive('colosos-herbivore');
const NETWORK_HEALTH_CARDS = cardsWithPassive('mycelium-network-health');
const HORDE_SCALING_CARDS = cardsWithPassive('horde-threshold-scaling');
const SHELTER_CARDS = cardsWithPassive('adjacent-allies-health');
/** Las que hacen que la Vida de la mesa dependa de quién tengan al lado. Si no hay ninguna, no hay nada que estabilizar. */
const LEANING_CARDS: ReadonlySet<string> = new Set([
  ...cardsWithPassive('formation'), ...HERD_CARDS, ...NETWORK_HEALTH_CARDS, ...HORDE_SCALING_CARDS, ...SHELTER_CARDS, ...HEALTH_AURAS,
]);

/** Guardiana del Faro, Arrecife Vivo: la Vida de más que da tener al lado a quien te cobija. */
const shelterHealth = (state: MatchState, piece: BoardPiece): number => pieceDefinition(piece)?.type !== 'unit' ? 0
  : state.board.reduce((sum, ally) => {
    if (ally.owner !== piece.owner || !SHELTER_CARDS.has(ally.cardId) || ally.instanceId === piece.instanceId
      || distance(ally.position, piece.position) !== 1 || !textActive(ally)) return sum;
    const aura = pieceDefinition(ally)?.effects.find((effect) => effect.kind === 'passive' && effect.id === 'adjacent-allies-health');
    return sum + (aura?.kind === 'passive' ? aura.value ?? 1 : 0);
  }, 0);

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
const announceEmptyNexus = (state: MatchState, targetId: PlayerId, amount: number, actorId: string, card?: CardDefinition): MatchState => enqueue(state, {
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
const damageNexus = (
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

const damageEnemyNexus = (state: MatchState, owner: PlayerId, amount: number, card: CardDefinition, actorId: string): MatchState => {
  if (state.phase === 'finished') return state;
  const enemy = opponentOf(owner);
  const hit = damageNexus(state, enemy, amount, owner, actorId, card);
  if (!hit.lethal) return hit.state;
  return enqueue({ ...hit.state, phase: 'finished', winner: owner }, { type: 'victory', actorId: owner, targetId: `${enemy}-nexus`, effectId: `${card.faction}-victory`, durationMs: 900 });
};

/** Paladín Glorioso: sus aliados adyacentes no pueden ser congelados por ninguna vía. */
const isProtectedFromFreeze = (state: MatchState, pieceId: string): boolean => {
  const piece = state.board.find((candidate) => candidate.instanceId === pieceId);
  if (!piece) return false;
  return besideHjordis(state, piece) || state.board.some(
    (ally) =>
      ally.owner === piece.owner &&
      ally.instanceId !== piece.instanceId &&
      distance(ally.position, piece.position) === 1 &&
      pieceDefinition(ally)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'protect-adjacent-from-freeze'),
  );
};

const addStatus = (
  state: MatchState,
  pieceId: string,
  duration: number,
): MatchState => {
  const target = state.board.find((piece) => piece.instanceId === pieceId);
  if (!target || isProtectedFromFreeze(state, pieceId)) return state;
  // Un hielo corto sobre otro más largo no lo acorta.
  const already = target.statuses.find((status) => status.kind === 'frozen');
  const expiresOnTurn = Math.max(state.turn + Math.max(1, duration) * 2, already?.kind === 'frozen' ? already.expiresOnTurn : 0);
  let next = updatePiece(state, pieceId, (piece) => ({
    ...piece,
    statuses: [...piece.statuses.filter((status) => status.kind !== 'frozen'), { kind: 'frozen', expiresOnTurn }],
  }));
  next = enqueue(next, { type: 'freeze', targetId: pieceId, to: target.position, effectId: 'freeze-lock', statusTurns: Math.max(1, duration), durationMs: 360 });
  return next;
};

const requireTargetPiece = (
  state: MatchState,
  target: SpellTarget | undefined,
): BoardPiece | undefined =>
  target?.kind === 'piece'
    ? state.board.find((piece) => piece.instanceId === target.pieceId)
    : undefined;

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
    next = { ...next, winner: playerId, phase: 'finished' };
    next = enqueue(next, {
      type: 'victory', actorId: playerId, targetId: `${enemyId}-nexus`, effectId: 'shadow-victory', durationMs: 900,
    });
  }
  return next;
};

/** Cura el Nexo propio sin superar el máximo del comandante. */
const healNexus = (state: MatchState, playerId: PlayerId, amount: number, lifelink?: { card: CardDefinition; from: Position }): MatchState => {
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
 * Pasiva de Síalu, Lengua de Hielo: la primera vez que su bando congela o
 * aturde a una unidad cada turno, roba 1 carta.
 *
 * Se comprueba sobre el estado YA modificado: un congelar que no llegó a
 * prender (el Paladín Glorioso protege a sus aliados) no cuenta como tal.
 */
const applySialuDraw = (state: MatchState, playerId: PlayerId, pieceId: string): MatchState => {
  const player = state.players[playerId];
  if (player.commanderId !== 'sialu-lengua-de-hielo' || player.commanderControlDrawUsedThisTurn) return state;
  const piece = state.board.find((candidate) => candidate.instanceId === pieceId);
  const landed = piece?.statuses.some((status) => status.kind === 'frozen' || status.kind === 'stunned');
  if (!landed) return state;
  const next = withPlayer(state, playerId, { ...player, commanderControlDrawUsedThisTurn: true });
  return drawInternal(next, playerId);
};

/** Hechizos de Alba y Grillete que señalan a una unidad propia… */
const ALLY_AIMED: ReadonlySet<string> = new Set(['alba-gesta', 'alba-oath', 'alba-swap-guard', 'alba-bounce-draw', 'grillete-no-honor']);
/** …y a una enemiga. */
const ENEMY_AIMED: ReadonlySet<string> = new Set(['alba-gesta-strike', 'grillete-execute', 'grillete-bribe', 'grillete-backstab', 'grillete-mark']);

/**
 * Si un hechizo necesita señalar una ficha del tablero para resolverse.
 *
 * Fuente única de verdad: antes `ai.ts` y `battleHints.ts` mantenían cada uno
 * su propia copia de esta lista a mano, y se desincronizaron — a Maldición
 * Sombra (`curse-drain-health`) se le añadió aquí el requisito de objetivo
 * pero nunca se propagó a esas dos copias. La IA intentaba lanzarla sin
 * objetivo, el motor la rechazaba, y como seguía siendo su mejor jugada cada
 * turno, la repetía indefinidamente turno tras turno sin que la partida
 * avanzara nunca — un jugador humano con esa carta se topaba con el mismo
 * rechazo al intentar «Resolver carta» directamente, porque la interfaz
 * tampoco sabía que hacía falta apuntar.
 */
export const spellNeedsPiece = (card: CardDefinition): boolean =>
  !card.effects.some((effect) => effect.kind === 'spark') && card.effects.some(
    (effect) =>
      effect.kind === 'damage' || effect.kind === 'lycan-form-target' ||
      effect.kind === 'sink' ||
      effect.kind === 'freeze' ||
      effect.kind === 'scorch' ||
      effect.kind === 'refresh-move' ||
      effect.kind === 'refresh-attack' ||
      effect.kind === 'stun' ||
      effect.kind === 'push-target' ||
      effect.kind === 'grant-keyword' ||
      effect.kind === 'grant-formation' || effect.kind === 'heal-unit' || effect.kind === 'silence-unit' || effect.kind === 'mine-structure' ||
      ALLY_AIMED.has(effect.kind) || ENEMY_AIMED.has(effect.kind) ||
      (effect.kind === 'passive' && (effect.id === 'curse-drain-health' || effect.id === 'infect-target')) ||
      (effect.kind === 'passive' && effect.id === 'target-attack-until-end') ||
      (effect.kind === 'passive' && (effect.id === 'mycelium-canto' || effect.id === 'mycelium-link')) ||
      (effect.kind === 'passive' && ['corsair-boarding', 'corsair-signal', 'corsair-escape', 'dwarf-open-gates-move', 'dwarf-safe-path', 'dwarf-oath', 'repair-target-structure', 'target-move-until-end', 'ally-reposition', 'grant-retreat-turn', 'slow-target', 'horde-sacrifice-buff-orcs'].includes(effect.id)) ||
      (effect.kind === 'passive' && effect.id === 'target-permanent-buff') ||
      (effect.kind === 'passive' && (effect.id === 'target-shield' || effect.id === 'target-petardazo')) ||
      (effect.kind === 'passive' && effect.id === 'sacrifice-return-buffed') ||
      (effect.kind === 'passive' && ['colosos-hide', 'colosos-pack-hunt', 'colosos-amber-lock', 'colosos-edge-kill', 'colosos-sacrifice-buff'].includes(effect.id)),
  );

const resolveDrawAndDiscard = (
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

/** Jurar: el protector recibirá los golpes de la jurada mientras sigan pegadas. */
const swearOath = (state: MatchState, protectorId: string, wardId: string): MatchState => {
  const protector = state.board.find((piece) => piece.instanceId === protectorId);
  const ward = state.board.find((piece) => piece.instanceId === wardId);
  if (!protector || !ward) return state;
  let next = updatePiece(state, protectorId, (piece) => ({ ...piece, oathTo: wardId }));
  next = enqueue(next, { type: 'spell', actorId: protectorId, targetId: wardId, from: protector.position, to: ward.position, faction: 'alba', effectId: 'alba-juramento', durationMs: 320 });
  return stabilizeFormation(next);
};

/** Un Juramento se rompe al separarse, y volver a juntarse no lo arregla. */
const breakOaths = (state: MatchState): MatchState => {
  const broken = state.board.filter((piece) => piece.oathTo !== undefined && !isOathActive(piece, state.board));
  return broken.length ? stabilizeFormation(broken.reduce((next, { instanceId }) => updatePiece(next, instanceId, (piece) => ({ ...piece, oathTo: undefined })), state)) : state;
};

/** Juramento Solemne: vale para cualquier unidad y las dos ganan Vida. */
const swearSolemnOath = (state: MatchState, protectorId: string, wardId: string): MatchState => {
  const next = swearOath(state, protectorId, wardId);
  return [protectorId, wardId].reduce((current, id) => updatePiece(current, id, (piece) => growForever(piece, 0, 1)), next);
};

/** Relevo de la Guardia: se cambian el sitio y la que queda delante gana Escudo 1. */
const swapGuards = (state: MatchState, firstId: string, secondId: string): MatchState => {
  const first = state.board.find((piece) => piece.instanceId === firstId);
  const second = state.board.find((piece) => piece.instanceId === secondId);
  if (!first || !second) return state;
  let next: MatchState = { ...state, board: state.board.map((piece) => piece.instanceId === firstId ? { ...piece, position: second.position }
    : piece.instanceId === secondId ? { ...piece, position: first.position } : piece) };
  for (const [piece, to] of [[first, second.position], [second, first.position]] as const) {
    next = enqueue(next, { type: 'move', actorId: piece.instanceId, from: piece.position, to, effectId: 'card-slide', durationMs: 360 });
  }
  const goal = nexusRow(opponentOf(first.owner));
  // Puestas de lado ninguna va delante: se lo lleva la que señalaste.
  const leader = Math.abs(second.position.y - goal) <= Math.abs(first.position.y - goal) ? firstId : secondId;
  return stabilizeFormation(grantShield(next, leader, 1));
};

/** Casillas libres pegadas a una unidad enemiga: donde salta una Emboscada. */
const ambushCells = (state: MatchState, owner: PlayerId): readonly Position[] => {
  const cells = new Map<string, Position>();
  for (const foe of state.board.filter((piece) => piece.owner !== owner && pieceDefinition(piece)?.type === 'unit')) {
    for (const cell of orthogonalNeighbors(foe.position)) if (!pieceAt(state, cell) && !isBlocked(state, cell)) cells.set(`${cell.x},${cell.y}`, cell);
  }
  return [...cells.values()];
};
const ambushers = (state: MatchState, owner: PlayerId): readonly string[] => ambushCells(state, owner).length
  ? state.players[owner].hand.filter((entry) => CARD_BY_ID[entry.cardId]?.subtype === 'Secuaz').map((entry) => entry.instanceId) : [];

/** El Llamamiento de Ysolde: un Campeón de coste 4 o menos del mazo, uno por nombre. */
const championsToCall = (state: MatchState, owner: PlayerId): readonly string[] => {
  const seen = new Set<string>();
  return state.players[owner].deck.filter((entry) => {
    const card = CARD_BY_ID[entry.cardId];
    if (!card || seen.has(card.id) || !isAlbaChampion(card) || totalCardCost(card) > 4) return false;
    seen.add(card.id);
    return true;
  }).map((entry) => entry.instanceId);
};

/** Lo que impide lanzar un efecto que saca una unidad al tablero sin pasar por la fila de despliegue. */
const summonBlockReason = (state: MatchState, owner: PlayerId, effects: CardDefinition['effects']): string | undefined => {
  if (effects.some((effect) => effect.kind === 'grillete-ambush')) {
    if (!state.players[owner].hand.some((entry) => CARD_BY_ID[entry.cardId]?.subtype === 'Secuaz')) return 'No tienes ningún Secuaz en la mano.';
    if (!ambushCells(state, owner).length) return 'No hay ninguna casilla libre junto a una unidad enemiga.';
  }
  if (effects.some((effect) => effect.kind === 'commander-ysolde-call')) {
    if (!championsToCall(state, owner).length) return 'No te queda en el mazo ningún Campeón de coste 4 o menos.';
    if (!homeCells(state, owner).length) return 'No hay ninguna casilla libre junto a tu Nexo.';
  }
  return leaderPowerBlock(state, owner, effects);
};
const homeCells = (state: MatchState, owner: PlayerId): readonly Position[] => Array.from({ length: BOARD_SIZE }, (_, x) => ({ x, y: deploymentRow(owner) }))
  .filter((cell) => !pieceAt(state, cell) && !isBlocked(state, cell));

/** Transformar conserva heridas y acciones; el Cazador premia solo la entrada real en bestia. */
const changeLycanForm = (state: MatchState, pieceId: string, beast: boolean): MatchState => {
  const piece = state.board.find((candidate) => candidate.instanceId === pieceId);
  if (!piece || !CARD_BY_ID[piece.cardId]?.beastForm || !textActive(piece) || Boolean(piece.lycanBeast) === beast) return state;
  let next = updatePiece(state, pieceId, (current) => ({ ...current, lycanBeast: beast }));
  next = enqueue(next, { type: 'reveal', actorId: piece.owner, targetId: pieceId, cardId: piece.cardId, faction: 'licantropos', effectId: 'lycan-transform', durationMs: 480 });
  const player = next.players[piece.owner];
  if (beast && player.commanderId === 'licantropos-el-cazador-mordido' && player.lycanTransformDrawTurn !== next.turn) {
    next = withPlayer(next, piece.owner, { ...player, lycanTransformDrawTurn: next.turn });
    next = resolveDrawAndDiscard(next, piece.owner, 1, 0);
  }
  return next;
};

const resolveSpell = (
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

/** Las 4 casillas ortogonales adyacentes a una posición, dentro del tablero. */
const orthogonalNeighbors = (position: Position): readonly Position[] =>
  ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const)
    .map(([dx, dy]) => ({ x: position.x + dx, y: position.y + dy }))
    .filter(isInsideBoard);

const isUnitPiece = (piece: BoardPiece): boolean => pieceDefinition(piece)?.type === 'unit';

/** «La unidad enemiga con más Ataque»: la misma para todas las cartas que la nombran. */
const strongestEnemy = (state: MatchState, owner: PlayerId): BoardPiece | undefined => {
  return state.board.filter((piece) => piece.owner !== owner && isUnitPiece(piece)).map((piece) => ({ piece, attack: currentAttack(state, piece) }))
    .sort((left, right) => right.attack - left.attack || left.piece.instanceId.localeCompare(right.piece.instanceId))[0]?.piece;
};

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
 * Drena Vida del Nexo enemigo al propio (Malachar, Murciélago Sombra): resta
 * al rival, suma al propio Nexo y comprueba si eso decide la partida.
 */
const applyNexusDrain = (state: MatchState, attackerOwner: PlayerId, amount: number, effectId: string, source?: { readonly actorId: string; readonly card: CardDefinition }): MatchState => {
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
    next = { ...next, winner: attackerOwner, phase: 'finished' };
    next = enqueue(next, {
      type: 'victory', actorId: attackerOwner, targetId: `${enemyId}-nexus`, effectId: 'shadow-victory', durationMs: 900,
    });
  }
  return next;
};

/** Pasiva de Malachar: cada ataque de sus unidades roba 1 Vida al Nexo enemigo. */
const applyMalacharDrain = (state: MatchState, attackerOwner: PlayerId): MatchState => {
  if (state.players[attackerOwner].commanderId !== 'malachar-reidor-sombra') return state;
  return applyNexusDrain(state, attackerOwner, 1, 'commander-shadow-drain');
};

const validateTurn = (state: MatchState, playerId: PlayerId): ActionResult | undefined => {
  if (state.pendingSpark || state.pendingDecisions?.length) return fail(state, 'wrong-phase', 'Resuelve la elección pendiente antes de continuar.');
  if (state.phase === 'finished') return fail(state, 'game-finished', 'La partida ya ha terminado.');
  if (state.activePlayer !== playerId) return fail(state, 'wrong-turn', 'No es el turno de ese jugador.');
  if (state.phase !== 'main' && state.phase !== 'combat') {
    return fail(state, 'wrong-phase', 'La acción no está disponible en esta fase.');
  }
  return undefined;
};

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

/** Pérdida de Vida del Nexo sin fuente de daño detrás: no dispara pasivas de ataque ni cuenta como daño hecho. */
const applyNexusLoss = (state: MatchState, loser: PlayerId, amount: number, effectId: string): MatchState => {
  const player = state.players[loser];
  const nexusHealth = Math.max(0, player.nexusHealth - amount);
  const next = enqueue(withPlayer(state, loser, { ...player, nexusHealth }), {
    type: 'nexus-damage', actorId: opponentOf(loser), targetId: `${loser}-nexus`, amount, effectId, durationMs: 320,
  });
  return nexusHealth <= 0 ? declareVictory(next, opponentOf(loser), `${effectId}-victory`) : next;
};

/** Unidades aliadas pegadas a una ficha: con quién se jura o se cambia de sitio. */
const alliesBeside = (state: MatchState, piece: BoardPiece): readonly BoardPiece[] => state.board.filter((ally) => ally.owner === piece.owner
  && ally.instanceId !== piece.instanceId && pieceDefinition(ally)?.type === 'unit' && distance(ally.position, piece.position) === 1);

/** Campeón con más Gestas: el que presta su Ataque a «Estocada Justa». En empate, el de más Ataque. */
const mostRenowned = (state: MatchState, owner: PlayerId): { readonly piece: BoardPiece; readonly attack: number } | undefined => state.board
  .filter((piece) => piece.owner === owner && isAlbaChampion(pieceDefinition(piece)))
  .map((piece) => ({ piece, attack: currentAttack(state, piece) }))
  .sort((a, b) => (b.piece.gestaCount ?? 0) - (a.piece.gestaCount ?? 0) || b.attack - a.attack || a.piece.instanceId.localeCompare(b.piece.instanceId))[0];

const albaGrilleteRejection = (state: MatchState, playerId: PlayerId, card: CardDefinition, piece: BoardPiece): string | undefined => {
  const definition = pieceDefinition(piece);
  const isAlly = piece.owner === playerId && definition?.type === 'unit';
  const isEnemy = piece.owner !== playerId && definition?.type === 'unit';
  for (const effect of card.effects) {
    if (ALLY_AIMED.has(effect.kind) && !isAlly) return effect.kind === 'alba-gesta' ? 'Selecciona un Campeón aliado.' : 'Selecciona una unidad aliada.';
    if (ENEMY_AIMED.has(effect.kind) && !isEnemy) return 'Selecciona una unidad enemiga.';
    if (effect.kind === 'alba-gesta') {
      if (!isAlbaChampion(definition)) return 'Solo un Campeón del Alba puede ganar Gestas.';
      if (isLegend(piece)) return 'Ese Campeón ya es una Leyenda.';
      if (piece.gestaTurn === state.turn) return 'Ese Campeón ya ha ganado su Gesta de este turno.';
    }
    if ((effect.kind === 'alba-oath' || effect.kind === 'alba-swap-guard') && !alliesBeside(state, piece).length) return 'Necesita otra unidad aliada adyacente.';
    if (effect.kind === 'alba-gesta-strike' && !mostRenowned(state, playerId)?.attack) return 'Necesitas un Campeón con Ataque.';
    if (effect.kind === 'grillete-execute' && piece.currentHealth > effect.maxHealth) return `Solo destruye unidades con ${effect.maxHealth} de Vida o menos.`;
    if (effect.kind === 'grillete-bribe' && totalCardCost(CARD_BY_ID[piece.cardId]!) > effect.maxCost) return `Solo tienta a unidades de coste ${effect.maxCost} o menos.`;
    if (effect.kind === 'grillete-backstab' && hasGuard(state, piece)) return 'No vale contra unidades con Guardia.';
  }
  return undefined;
};

/**
 * Por qué un objetivo concreto no sirve para esta carta, en el mismo texto
 * que se muestra si se intenta jugar de todos modos — antes el rechazo era
 * siempre "El hechizo necesita un objetivo válido", sin decir cuál era la
 * regla incumplida (¿enemigo? ¿poca Vida? ¿solo unidades?). `undefined` si el
 * objetivo SÍ es válido.
 */
const cardTargetRejectionReason = (
  state: MatchState,
  playerId: PlayerId,
  card: CardDefinition,
  target: SpellTarget | undefined,
): string | undefined => {
  if (!spellNeedsPiece(card)) return undefined;
  const piece = requireTargetPiece(state, target);
  if (!piece) return 'Selecciona una ficha del tablero como objetivo.';
  if (card.effects.some((effect) => effect.kind === 'lycan-form-target')
    && (piece.owner !== playerId || !pieceDefinition(piece)?.beastForm || !textActive(piece))) return 'Selecciona una unidad aliada con Transformación activa.';
  if (card.effects.some((effect) => effect.kind === 'damage' && effect.unitsOnly) && pieceDefinition(piece)?.type !== 'unit') return 'Selecciona una unidad enemiga, no una estructura.';
  if (isCommander(piece) && commanderForbiddenTarget(card)) return 'El comandante no se puede destruir, sacrificar, copiar, hundir ni cambiar de dueño o de carta.';
  if (card.faction === 'colosos') {
    if (card.id === 'bajo-los-helechos' && (piece.owner !== playerId || pieceDefinition(piece)?.type !== 'unit')) return 'Selecciona una unidad aliada.';
    if (['la-caza-en-manada', 'el-ambar-que-atrapa', 'el-mosasaurio-emerge'].includes(card.id)
      && (piece.owner === playerId || pieceDefinition(piece)?.type !== 'unit')) return 'Selecciona una unidad enemiga.';
    if (card.id === 'el-mosasaurio-emerge' && ![0, BOARD_SIZE - 1].includes(piece.position.x)
      && ![0, BOARD_SIZE - 1].includes(piece.position.y)) return 'El objetivo debe estar en una casilla del borde.';
    if (card.id === 'la-ley-del-mas-grande' && (piece.owner !== playerId
      || !pieceDefinition(piece)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'colosos-predation')
      || !state.board.some((ally) => ally.owner === playerId && ally.instanceId !== piece.instanceId
        && pieceDefinition(ally)?.type === 'unit' && distance(ally.position, piece.position) === 1))) return 'Selecciona un Superdepredador junto a otra unidad aliada.';
  }
  if (card.effects.some((effect) => effect.kind === 'grant-formation' || effect.kind === 'heal-unit') && (piece.owner !== playerId || pieceDefinition(piece)?.type !== 'unit')) return 'Selecciona una unidad aliada.';
  if (card.effects.some((effect) => effect.kind === 'silence-unit') && (piece.owner === playerId || pieceDefinition(piece)?.type !== 'unit')) return 'Selecciona una unidad enemiga.';
  if (card.effects.some((effect) => effect.kind === 'mine-structure') && (piece.owner === playerId || pieceDefinition(piece)?.type !== 'structure')) return 'Selecciona una estructura enemiga.';
  if (piece.owner !== playerId && card.type === 'instant' && spellImmune(piece)) {
    return 'Esta unidad no puede ser objetivo de hechizos enemigos.';
  }
  const oathRejection = albaGrilleteRejection(state, playerId, card, piece);
  if (oathRejection) return oathRejection;
  const pushes = card.effects.some((effect) => effect.kind === 'push-target');
  const sinks = card.effects.some((effect) => effect.kind === 'sink');
  if (sinks && (piece.owner === playerId || pieceDefinition(piece)?.type !== 'unit')) {
    return 'Solo puede apuntar a una unidad enemiga.';
  }
  if (pushes && (piece.owner === playerId || pieceDefinition(piece)?.type !== 'unit')) {
    return 'Solo puede apuntar a una unidad enemiga.';
  }
  const damage = card.effects.find((effect) => effect.kind === 'damage');
  if (damage?.kind === 'damage' && damage.target === 'enemy-piece' && piece.owner === playerId) {
    return 'Solo puede apuntar a una ficha enemiga.';
  }
  if ((card.id === 'lluvia-ceniza' || card.effects.some((effect) => effect.kind === 'freeze')) && pieceDefinition(piece)?.type !== 'unit') {
    return 'Solo puede apuntar a una unidad, no a una estructura.';
  }
  // Juicio Divino: solo puede destruir unidades enemigas con 2 Vida o menos.
  if (card.id === 'juicio-divino' && piece.currentHealth > 2) {
    return 'Solo puede destruir una unidad enemiga con 2 Vida o menos.';
  }
  // Hilo de las Moiras: solo puede destruir unidades enemigas con 5 Vida o menos.
  if (card.id === 'hilo-de-las-moiras' && piece.currentHealth > 5) {
    return 'Solo puede destruir una unidad enemiga con 5 Vida o menos.';
  }
  // Presa Debilitada (Bestiario): mismo patrón, mismo tope.
  if (card.id === 'presa-debilitada' && piece.currentHealth > 5) {
    return 'Solo puede destruir una unidad enemiga con 5 Vida o menos.';
  }
  // Último Aliento (Plaga): solo puede apuntar a una unidad enemiga ya Infectada.
  if (card.id === 'ultimo-aliento' && !piece.statuses.some((status) => status.kind === 'infected')) {
    return 'Solo puede destruir una unidad enemiga ya Infectada.';
  }
  // Infectar sin daño previo (Marca sobre Piedra Húmeda): solo unidades enemigas.
  if (card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'infect-target')
    && (piece.owner === playerId || pieceDefinition(piece)?.type !== 'unit')) return 'Solo puede apuntar a una unidad enemiga.';
  const curseDrain = card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'curse-drain-health');
  if (curseDrain && piece.owner === playerId) return 'Solo puede apuntar a una ficha enemiga.';
  // Aturdir es un castigo, no una bendición: solo vale contra unidades
  // enemigas. Una estructura no ataca, así que aturdirla no significaría nada.
  const stuns = card.effects.some((effect) => effect.kind === 'stun');
  if (stuns && (piece.owner === playerId || pieceDefinition(piece)?.type !== 'unit')) {
    return 'Solo puede apuntar a una unidad enemiga.';
  }
  const grantsKeyword = card.effects.some((effect) => effect.kind === 'grant-keyword');
  if (grantsKeyword && (piece.owner !== playerId || pieceDefinition(piece)?.type !== 'unit')) {
    return 'Solo puede apuntar a una unidad aliada.';
  }
  const friendlyBuff = card.effects.some(
    (effect) => effect.kind === 'passive' && (
      effect.id === 'target-attack-until-end' || effect.id === 'target-permanent-buff' || effect.id === 'sacrifice-return-buffed' || effect.id === 'target-shield' || effect.id === 'target-petardazo'
      || effect.id === 'mycelium-canto' || effect.id === 'mycelium-link'
      || effect.id === 'corsair-boarding' || effect.id === 'corsair-signal' || effect.id === 'corsair-escape'
      || effect.id === 'dwarf-open-gates-move' || effect.id === 'dwarf-safe-path' || effect.id === 'dwarf-oath'
      || effect.id === 'target-move-until-end' || effect.id === 'ally-reposition' || effect.id === 'grant-retreat-turn'
      || effect.id === 'horde-sacrifice-buff-orcs'
    ),
  );
  if (friendlyBuff && (piece.owner !== playerId || pieceDefinition(piece)?.type !== 'unit')) return 'Solo puede apuntar a una unidad aliada.';
  if (card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'slow-target')
    && (piece.owner === playerId || pieceDefinition(piece)?.type !== 'unit')) return 'Solo puede apuntar a una unidad enemiga.';
  if (card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'repair-target-structure')
    && (piece.owner !== playerId || pieceDefinition(piece)?.type !== 'structure')) return 'Solo puede apuntar a una estructura aliada.';
  if (card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'corsair-boarding') && !inMist(state, piece.position)) return 'Solo puede apuntar a una unidad aliada en Niebla.';
  if (card.effects.some((effect) => effect.kind === 'passive' && (effect.id === 'corsair-ambush-mist' || effect.id === 'enemy-unit-only' || effect.id === 'unit-only')) && pieceDefinition(piece)?.type !== 'unit') return 'Solo puede apuntar a una unidad enemiga.';
  const sacrificeReturn = card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'sacrifice-return-buffed');
  if (sacrificeReturn && pieceDefinition(piece)?.type !== 'unit') return 'Solo puede apuntar a una unidad, no a una estructura.';
  const refreshMove = card.effects.some((effect) => effect.kind === 'refresh-move' || effect.kind === 'refresh-attack');
  if (refreshMove && (piece.owner !== playerId || pieceDefinition(piece)?.type !== 'unit')) {
    return 'Solo puede apuntar a una unidad aliada.';
  }
  return undefined;
};

const cardTargetIsValid = (
  state: MatchState,
  playerId: PlayerId,
  card: CardDefinition,
  target: SpellTarget | undefined,
): boolean => cardTargetRejectionReason(state, playerId, card, target) === undefined;

/**
 * Todas las fichas del tablero que serían un objetivo válido para esta carta,
 * jugada por `playerId`. Fuente única de verdad para "qué se resalta como
 * objetivo": antes `BattlePage.tsx` mantenía su propio filtro a mano
 * (enemyOnly/friendlyOnly/unitsOnly) que no conocía dos reglas reales del
 * motor — Maldición Sombra solo vale contra enemigos (resaltaba también las
 * propias) y Juicio Divino solo contra enemigos con 2 Vida o menos (resaltaba
 * cualquier enemigo). Clicar una ficha resaltada así fallaba igual que
 * clicar una que no lo estuviera, sin que nada lo explicara.
 *
 * Reutiliza `cardTargetIsValid` ficha por ficha en vez de reimplementar sus
 * reglas: cualquier caso especial que se añada ahí (como el de Juicio Divino)
 * queda cubierto aquí automáticamente, sin necesidad de acordarse de tocar
 * un segundo sitio.
 */
export const validSpellTargets = (
  state: MatchState,
  playerId: PlayerId,
  card: CardDefinition,
): readonly BoardPiece[] => {
  if (!spellNeedsPiece(card)) return [];
  return state.board.filter((piece) =>
    cardTargetIsValid(state, playerId, card, { kind: 'piece', pieceId: piece.instanceId }),
  );
};

/**
 * «La primera unidad aliada que entra en su red cada turno»: vale igual para
 * quien se despliega conectado que para quien llega andando. `origin` es la
 * casilla de la que viene; las piezas con las que ya compartía red no le dan
 * la bienvenida otra vez.
 */
const welcomeToNetwork = (state: MatchState, pieceId: string, origin?: Position): MatchState => {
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

const FIRST_CHARGE_CARDS = cardsWithPassive('minotaur-first-charge-buff');
const FIRST_MOVE_BUFF_CARDS = cardsWithPassive('centaur-first-move-buff');
const FIRST_MOVE_SHIELD_CARDS = cardsWithPassive('dwarf-first-move-shield');

/** Lo que deja apuntado un movimiento propio de este turno: Carga, En marcha y la bienvenida de la red a la que llega. */
const recordOwnMovement = (state: MatchState, pieceId: string, origin: Position): MatchState => {
  const moved = state.board.find((piece) => piece.instanceId === pieceId);
  if (!moved || moved.owner !== state.activePlayer || pieceDefinition(moved)?.type !== 'unit') return state;
  const straight = (origin.x === moved.position.x || origin.y === moved.position.y)
    && distance(origin, moved.position) >= 2 && (takesShortcut(state, moved.owner) || pathIsClear(state, origin, moved.position, pieceId));
  let next = updatePiece(state, pieceId, (piece) => ({ ...piece, ownMoveOnTurn: state.turn,
    chargeOnTurn: straight ? state.turn : undefined, chargeUsedOnTurn: undefined,
    ...(straight ? { chargedOnTurn: state.turn } : {}) }));
  if (straight) {
    const arenaSources = state.board.filter((piece) => FIRST_CHARGE_CARDS.has(piece.cardId) && piece.owner === moved.owner
      && piece.minotaurArenaUsedTurn !== state.turn
      && pieceDefinition(piece)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'minotaur-first-charge-buff'));
    for (const arena of arenaSources) {
      next = updatePiece(next, arena.instanceId, (piece) => ({ ...piece, minotaurArenaUsedTurn: state.turn }));
      next = updatePiece(next, pieceId, (piece) => ({ ...piece, attackModifier: piece.attackModifier + 1 }));
    }
    if (state.players[moved.owner].commanderId === 'dhorak-rey-del-umbral-de-arena'
      && state.players[moved.owner].dhorakChargeTurn !== state.turn) {
      next = withPlayer(next, moved.owner, { ...next.players[moved.owner], dhorakChargeTurn: state.turn });
      const current = moved.statuses.find((status) => status.kind === 'shielded')?.amount ?? 0;
      if (current < 1) {
        next = updatePiece(next, pieceId, (piece) => ({ ...piece, statuses: [...piece.statuses.filter((status) => status.kind !== 'shielded'), { kind: 'shielded', amount: 1 }] }));
        next = enqueue(next, { type: 'shield', actorId: pieceId, targetId: pieceId, amount: 1, effectId: 'commander-order-shield', durationMs: 260 });
      }
    }
  }
  let moveBuff = 0;
  if (state.players[moved.owner].commanderId === 'sairon-explorador-del-horizonte'
    && state.players[moved.owner].saironMoveTurn !== state.turn) {
    moveBuff += 1;
    next = withPlayer(next, moved.owner, { ...next.players[moved.owner], saironMoveTurn: state.turn });
  }
  // Saira, Flecha del Ocaso: la primera en moverse cada turno podrá retirarse tras atacar.
  if (state.players[moved.owner].commanderId === 'saira-flecha-del-ocaso' && state.players[moved.owner].sairaMoveTurn !== state.turn) {
    next = withPlayer(next, moved.owner, { ...next.players[moved.owner], sairaMoveTurn: state.turn });
    next = LEADER_TOOLS.shield(updatePiece(next, pieceId, (piece) => ({ ...piece, grantedRetreatTurn: state.turn })), pieceId, 1);
  }
  const banners = state.board.filter((piece) => FIRST_MOVE_BUFF_CARDS.has(piece.cardId) && piece.owner === moved.owner
    && piece.centaurBannerUsedTurn !== state.turn
    && pieceDefinition(piece)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'centaur-first-move-buff'));
  for (const banner of banners) {
    moveBuff += 1;
    next = updatePiece(next, banner.instanceId, (piece) => ({ ...piece, centaurBannerUsedTurn: state.turn }));
  }
  if (moveBuff) next = updatePiece(next, pieceId, (piece) => ({ ...piece, attackModifier: piece.attackModifier + moveBuff }));
  const dwarfPaths = state.board.filter((piece) => FIRST_MOVE_SHIELD_CARDS.has(piece.cardId) && piece.owner === moved.owner
    && piece.dwarfMoveShieldUsedTurn !== state.turn
    && pieceDefinition(piece)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'dwarf-first-move-shield'));
  for (const path of dwarfPaths) next = updatePiece(next, path.instanceId, (piece) => ({ ...piece, dwarfMoveShieldUsedTurn: state.turn }));
  if (dwarfPaths.length || pieceDefinition(moved)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'centaur-move-shield')) {
    const current = next.board.find((piece) => piece.instanceId === pieceId)?.statuses.find((status) => status.kind === 'shielded')?.amount ?? 0;
    if (current < 1) {
      next = updatePiece(next, pieceId, (piece) => ({ ...piece, statuses: [...piece.statuses.filter((status) => status.kind !== 'shielded'), { kind: 'shielded', amount: 1 }] }));
      next = enqueue(next, { type: 'shield', actorId: pieceId, targetId: pieceId, amount: 1, effectId: 'commander-order-shield', durationMs: 260 });
    }
  }
  return leaderAfterMove(welcomeToNetwork(next, pieceId, origin), pieceId, LEADER_TOOLS);
};

const hasHordePierce = (state: MatchState, piece: BoardPiece): boolean =>
  Boolean(pieceDefinition(piece)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'horde-pierce-at-six'))
  && hordeThresholdCount(state, piece.owner) >= 2;

/**
 * Coste efectivo de una carta tras aplicar descuentos activos:
 * Archivo Viviente (hechizos) y la pasiva de Kaela (unidades).
 */
const effectiveCostWithReasons = (state: MatchState, playerId: PlayerId, card: CardDefinition) => {
  let generic = card.cost.generic;
  const reasons: string[] = [];
  const discountBy = (amount: number, reason: string) => {
    const next = Math.max(0, generic - amount);
    if (next !== generic) reasons.push(reason);
    generic = next;
  };
  for (const piece of state.board) {
    if (piece.owner !== playerId || generic === 0) continue;
    const source = pieceDefinition(piece);
    const discount = source?.effects.find((effect) => effect.kind === 'passive' && (
      card.type === 'instant' && (effect.id === 'spell-generic-discount' || effect.id === 'instant-cost-discount') ||
      card.type === 'unit' && card.subtype === 'Autómata' && effect.id === 'automata-cost-discount'
    ));
    if (discount?.kind === 'passive' && source) discountBy(discount.value ?? 1, source.name);
    // Lysandre hecha Leyenda: tus hechizos cuestan 1 genérico menos.
    if (card.type === 'instant' && source && isLegend(piece) && hasPassive(piece, 'alba-lysandre-discount')) discountBy(1, `${source.name} · Leyenda`);
  }
  if (card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'horde-threshold-discount')) {
    discountBy(hordeThresholdCount(state, playerId), 'Umbrales de Trofeos');
  }
  if (card.type === 'unit' && state.players[playerId].unitDiscountPending) discountBy(1, 'Descuento de unidad preparado');
  if (card.type === 'structure' && state.players[playerId].commanderId === 'torvald-maestro-del-yunque') discountBy(1, 'Torvald · Maestro del Yunque');
  if (spendsWish(card) && state.players[playerId].commanderId === 'genios-el-visir-del-trato') discountBy(1, 'El Visir · Deseo');
  return { cost: { generic, colored: card.cost.colored }, reasons };
};

export const effectiveCost = (state: MatchState, playerId: PlayerId, card: CardDefinition): ManaCost =>
  effectiveCostWithReasons(state, playerId, card).cost;

/** Xiwangmu: con el Mandato en su mano, la primera carta de cada turno sale más barata y, si es una unidad, a cubierto. */
const xiwangmuFavours = (state: MatchState, playerId: PlayerId): boolean => state.players[playerId].commanderId === 'xiwangmu-la-reina-madre'
  && state.mandate === playerId && !state.players[playerId].firstCardDiscountUsedThisTurn;

const handCardPayment = (
  state: MatchState,
  playerId: PlayerId,
  card: CardDefinition,
  instance: CardInstance,
) => {
  // Samsara — Pira del Ghat: una copia que ha vuelto por Renacer puede traer
  // consigo un descuento de coste genérico para este despliegue.
  const { cost: baseCost, reasons } = effectiveCostWithReasons(state, playerId, card);
  const renacerDiscount = Math.min(baseCost.generic, instance.costDiscount ?? 0);
  // Xiwangmu (Jade): mientras tengas el Mandato, la primera carta de cada turno cuesta 1 menos.
  const xiwangmuFavour = xiwangmuFavours(state, playerId);
  const xiwangmuDiscount = xiwangmuFavour ? Math.min(baseCost.generic - renacerDiscount, 1) : 0;
  const totalDiscount = renacerDiscount + xiwangmuDiscount;
  if (renacerDiscount > 0) reasons.push('Renacer · Pira del Ghat');
  if (xiwangmuDiscount > 0) reasons.push('Xiwangmu · Mandato Celestial');
  return { cost: { ...baseCost, generic: baseCost.generic - totalDiscount }, xiwangmuFavour, reasons };
};

// La mano y el cobro consultan los descuentos de la misma copia.
export const handCardCost = (state: MatchState, playerId: PlayerId, card: CardDefinition, instance: CardInstance): ManaCost =>
  handCardPayment(state, playerId, card, instance).cost;

export const canPlayHandCard = (
  state: MatchState,
  playerId: PlayerId,
  card: CardDefinition,
  instance: CardInstance,
): boolean => handCardBlockReason(state, playerId, card, instance) === undefined;

/** Comparte el mismo orden de validación que la señal de carta jugable. */
export const handCardBlockReason = (state: MatchState, playerId: PlayerId, card: CardDefinition, instance: CardInstance): string | undefined => {
  if (spendsWish(card) && wishesRemaining(state.players[playerId]) === 0) return 'Has gastado tus tres Deseos. Recupera uno antes de lanzar otro.';
  if (state.pendingSpark) return 'Resuelve la Chispa antes de continuar.';
  const turnError = validateTurn(state, playerId);
  if (turnError) return turnError.error?.message ?? 'Esta fase no permite jugar cartas.';
  const player = state.players[playerId];
  if (card.type === 'mana') return player.resourcePlayedThisTurn ? 'Ya has jugado una fuente este turno.' : undefined;
  if (!planManaPayment(player.resources, handCardCost(state, playerId, card, instance)).payable) return 'Falta Esencia disponible del tipo requerido.';
  if (needsSacrifice(card) && !hasSacrificeAvailable(state, playerId)) return 'Necesitas una unidad propia que sacrificar.';
  const trophyCost = card.effects.find((effect) => effect.kind === 'passive' && effect.id === 'horde-spend-refresh-attacks');
  if (trophyCost?.kind === 'passive' && (player.trophies ?? 0) < (trophyCost.value ?? 5)) return 'No tienes suficientes Trofeos.';
  if (card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'dwarf-spell-gate') && !hasGateSpace(state, playerId)) return 'No hay espacio para otra puerta.';
  if (card.type === 'unit' && !hasCreatureSpace(state, playerId) && !needsSacrifice(card)) return 'Ya tienes seis criaturas en el tablero.';
  if ((card.type === 'unit' || card.type === 'structure') && getValidDeploymentPositions(state, playerId).length === 0) return 'No hay casillas de despliegue disponibles.';
  if (card.type === 'instant' && spellNeedsPiece(card) && validSpellTargets(state, playerId, card).length === 0) return 'No hay un objetivo válido para este hechizo.';
  const blocked = summonBlockReason(state, playerId, card.effects);
  if (blocked) return blocked;
  return undefined;
};

/** Las causas solo se enseñan si cambian realmente el precio de esta copia. */
export const handCardCostDetails = (state: MatchState, playerId: PlayerId, card: CardDefinition, instance: CardInstance) => {
  const payment = handCardPayment(state, playerId, card, instance);
  return { cost: payment.cost, baseCost: card.cost, reasons: payment.reasons };
};

interface Deployment {
  readonly receivesForgeBuff?: boolean;
  readonly paysOffering?: boolean;
  readonly sparkFace?: SparkFace;
}

/** Lo que le pasa a la pieza enemiga elegida. */
const resolveEnemyChoice = (state: MatchState, owner: PlayerId, card: CardDefinition | undefined, reason: BoardDecision['reason'], piece: BoardPiece, amount = 1): MatchState => {
  const effectId = card?.vfx.impactEffect ?? 'impact';
  // Ferro con 6 Infamia: si la estructura ya está floja, la abre del todo.
  if (reason === 'enemy-destroy' || (reason === 'enemy-pick-lock' && piece.currentHealth <= 3)) return destroyPiece(state, piece.instanceId, owner, effectId, undefined, card);
  if (reason === 'enemy-silence' || reason === 'enemy-pick-lock') return silencePiece(state, piece.instanceId);
  if (reason === 'enemy-stun') return stunPiece(state, piece.instanceId, owner);
  if (reason === 'enemy-freeze') return applySialuDraw(addStatus(state, piece.instanceId, amount), owner, piece.instanceId);
  return damagePiece(state, piece.instanceId, amount, owner, effectId, undefined, card);
};

/** Placerias: la Cría elegida gana +0/+2 permanente. */
const feedHatchling = (state: MatchState, pieceId: string): MatchState => updatePiece(state, pieceId, (ally) => ({ ...ally,
  currentHealth: ally.currentHealth + 2, permanentHealthBonus: (ally.permanentHealthBonus ?? 0) + 2 }));

/** Una pieza enemiga que elige el jugador; con una sola candidata no se pregunta. */
const chooseEnemy = (state: MatchState, owner: PlayerId, card: CardDefinition, reason: NonNullable<BoardDecision['reason']>, valid: (piece: BoardPiece) => boolean, amount = 1): MatchState => {
  const foes = state.board.filter((piece) => piece.owner !== owner && valid(piece) && !(isCommander(piece) && reason === 'enemy-destroy'));
  if (foes.length === 1) return resolveEnemyChoice(state, owner, card, reason, foes[0]!, amount);
  return queueDecision(state, owner, card.id, { kind: 'enemy', remaining: 1, optional: false, reason, amount, candidateIds: foes.map((piece) => piece.instanceId) });
};

/** Pone en juego una carta de la mano o del mazo sin pagarla: entra como cualquier otra, con sus efectos de entrada. */
const putIntoPlay = (state: MatchState, owner: PlayerId, instanceId: string, position: Position, extra: Partial<BoardPiece>): MatchState => {
  const player = state.players[owner];
  const instance = [...player.hand, ...player.deck, ...player.discard].find((entry) => entry.instanceId === instanceId);
  const card = instance && CARD_BY_ID[instance.cardId];
  if (!instance || !card) return state;
  const others = (entry: CardInstance) => entry.instanceId !== instanceId;
  const next = withPlayer(state, owner, { ...player, hand: player.hand.filter(others), deck: player.deck.filter(others), discard: player.discard.filter(others) });
  const deployed = deployPiece(state, next, owner, card, instance, position, {});
  return deployed ? updatePiece(deployed, instanceId, (piece) => ({ ...piece, ...extra })) : state;
};

/** Vida de más con la que entran las unidades de un bando por sus cartas en juego. */
const entryHealthAura = (state: MatchState, owner: PlayerId): number => state.board.reduce((sum, ally) => {
  if (ally.owner !== owner) return sum;
  const aura = pieceDefinition(ally)?.effects.find((effect) => effect.kind === 'passive'
    && (effect.id === 'buff-allied-units-health' || effect.id === 'entry-allied-units-gain-health'));
  return aura?.kind === 'passive' ? sum + (aura.value ?? 1) : sum;
}, 0);

/**
 * Meter una pieza en el tablero con todo lo que eso dispara. `state` es la
 * partida antes de pagar la carta (lo que miran los bonos «si ya…») y `paid`,
 * la que sigue.
 */
const deployPiece = (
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

/**
 * Arena de Desafíos: tus unidades adyacentes a la arena tienen +1/+1 mientras
 * atacan a unidades enemigas también adyacentes a ella. El +1 de Vida se
 * aplica restando 1 al contragolpe que reciben en ese ataque. «Adyacente» a
 * la arena incluye las diagonales: los ataques van en línea recta y, con
 * adyacencia ortogonal, la propia arena taparía siempre el tiro.
 */
const ringDistance = (a: Position, b: Position): number => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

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

/** Corsario de las Mil Tormentas: atacar desde Niebla daña también al Nexo enemigo. */
const applyMistRaid = (state: MatchState, playerId: PlayerId, attackerId: string, card: CardDefinition, fromMist: boolean): MatchState => {
  const raid = card.effects.find((effect) => effect.kind === 'passive' && effect.id === 'corsair-mist-nexus-damage');
  return fromMist && raid?.kind === 'passive' ? damageEnemyNexus(state, playerId, raid.value ?? 2, card, attackerId) : state;
};

/** Navegante del Faro Roto: una vez por turno, al moverse (también si lo mueve un hechizo suyo), puede dejar Niebla en la casilla que abandona. */
const offerLeaveMist = (state: MatchState, before: BoardPiece): MatchState =>
  before.leaveMistUsedTurn !== state.turn && pieceDefinition(before)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'corsair-leave-mist')
    ? queueDecision(state, before.owner, before.cardId, { kind: 'mist', remaining: 1, optional: true, anchor: before.position, onlyPieceId: before.instanceId, reason: 'corsair-leave-mist' })
    : state;

export const movePiece = (
  state: MatchState,
  playerId: PlayerId,
  pieceId: string,
  to: Position,
): ActionResult => {
  const turnError = validateTurn(state, playerId);
  if (turnError) return turnError;
  const piece = state.board.find((candidate) => candidate.instanceId === pieceId);
  if (!piece) return fail(state, 'piece-not-found', 'La unidad no existe.');
  if (piece.owner !== playerId) return fail(state, 'not-owner', 'No controlas esa unidad.');
  if (!canMovePiece(state, piece, to)) return fail(state, 'cannot-move', 'La unidad no puede moverse a esa casilla.');
  let next = updatePiece(state, pieceId, (candidate) => ({ ...candidate, position: to, movedThisTurn: true, colososAfterAttackMove: false }));
  if (isCommander(piece)) next = withPlayer(next, playerId, { ...next.players[playerId], commanderMovedOnTurn: state.turn });
  next = recordOwnMovement(next, pieceId, piece.position);
  next = consumeSpoilsOnArrival(next, pieceId, pieceDefinition(piece));
  next = offerLeaveMist(next, piece);
  next = applyMistArrival(next, pieceId);
  next = enqueue(next, {
    type: 'move', actorId: pieceId, from: piece.position, to, effectId: 'card-slide', durationMs: 360,
  });
  return success(springAmbush(next, pieceId));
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

export const getBreakableObstacles = (state: MatchState, pieceId: string): readonly Position[] => {
  const attacker = state.board.find((piece) => piece.instanceId === pieceId);
  if (!attacker || state.phase !== 'main' || state.pendingSpark || state.pendingDecisions?.length
    || !canSpendAttack(state, attacker) || hasKeyword(attacker, 'flying')) return [];
  const card = pieceDefinition(attacker)!;
  if (card.attack === undefined || (adjacentEnemyGuards(state, attacker).size > 0 && !ignoresGuards(card))) return [];
  return [...state.terrain.filter((tile) => tile.kind === 'rubble').map((tile) => tile.position),
    ...(state.gates ?? []).filter((gate) => !gate.open).map((gate) => gate.position)]
    .filter((position) => distance(attacker.position, position) === 1);
};

const toggleGate = (state: MatchState, playerId: PlayerId, gateId: string): ActionResult => {
  const error = validateTurn(state, playerId);
  if (error) return error;
  const gate = state.gates?.find((item) => item.id === gateId);
  const extra = gate?.toggledOnTurn === state.turn ? extraGateSource(state, playerId) : undefined;
  if (!gate || gate.owner !== playerId || (gate.toggledOnTurn === state.turn && !extra)
    || (gate.open && pieceAt(state, gate.position))) return fail(state, 'cannot-move', 'No puedes cambiar esa puerta ahora.');
  const next = extra ? updatePiece(state, extra, (piece) => ({ ...piece, dwarfExtraGateUsedTurn: state.turn })) : state;
  return success({ ...next, gates: next.gates!.map((item) => item.id === gateId ? { ...item, open: !item.open, toggledOnTurn: state.turn } : item) });
};

const breakObstacle = (state: MatchState, action: Extract<GameAction, { type: 'break-obstacle' }>): ActionResult => {
  const error = validateTurn(state, action.playerId);
  if (error) return error;
  const { position, attackerId } = action;
  const attacker = state.board.find((piece) => piece.instanceId === attackerId);
  if (!attacker || attacker.owner !== action.playerId || !getBreakableObstacles(state, attackerId).some((cell) => distance(cell, position) === 0)) {
    return fail(state, 'cannot-attack', 'Elige una ruina adyacente con una unidad terrestre que pueda atacar.');
  }
  const next = updatePiece(state, attackerId, (piece) => recordAttack(piece, state.turn, false));
  return success(enqueue({
    ...next, terrain: next.terrain.filter((tile) => tile.kind !== 'rubble' || distance(tile.position, position) !== 0),
    gates: next.gates?.filter((gate) => gate.open || distance(gate.position, position) !== 0),
  }, {
    type: 'obstacle-break', actorId: attackerId, cardId: attacker.cardId, faction: pieceDefinition(attacker)?.faction,
    from: attacker.position, to: position, durationMs: 1100,
  }));
};

/** Alimentarse gasta el ataque pero no se considera un ataque ni activa Depredar. */
const devourAlly = (state: MatchState, action: Extract<GameAction, { type: 'devour-ally' }>): ActionResult => {
  const error = validateTurn(state, action.playerId);
  if (error) return error;
  const attacker = state.board.find((piece) => piece.instanceId === action.attackerId);
  const target = state.board.find((piece) => piece.instanceId === action.targetId);
  const attackerCard = attacker ? pieceDefinition(attacker) : undefined;
  const targetCard = target ? CARD_BY_ID[target.cardId] : undefined;
  if (!attacker || attacker.owner !== action.playerId || !canSpendAttack(state, attacker)
    || attacker.predatorAteOnTurn === state.turn
    || !attackerCard?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'colosos-predation')
    || !target || target.instanceId === attacker.instanceId || target.owner !== attacker.owner
    || targetCard?.type !== 'unit' || distance(attacker.position, target.position) !== 1
    || !targetCard.effects.some((effect) => effect.kind === 'passive'
      && (effect.id === 'colosos-herbivore' || effect.id === 'colosos-hatchling'))) {
    return fail(state, 'cannot-attack', 'Elige una Cría o Herbívoro aliado adyacente para alimentarte.');
  }
  const spent = updatePiece(state, attacker.instanceId, (piece) => ({
    ...piece, attackedThisTurn: true, predatorAteOnTurn: state.turn,
  }));
  const after = damagePieceDetailed(spent, target.instanceId, target.currentHealth, undefined,
    'colosos-devour', attacker.position, undefined, undefined, true).state;
  if (after.board.some((piece) => piece.instanceId === target.instanceId)) {
    return fail(state, 'cannot-attack', 'Esa unidad no puede ser destruida.');
  }
  const healed = updatePiece(after, attacker.instanceId, (piece) => ({ ...piece, currentHealth: maximumPieceHealth(piece) }));
  return success(healed);
};

/** Consulta las mismas validaciones que la acción, incluidas inmunidades a la destrucción. */
export const getValidDevourTargets = (state: MatchState, attackerId: string): readonly string[] => {
  const attacker = state.board.find((piece) => piece.instanceId === attackerId);
  if (!attacker || attacker.owner !== state.activePlayer || !canSpendAttack(state, attacker)
    || attacker.predatorAteOnTurn === state.turn
    || !pieceDefinition(attacker)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'colosos-predation')) return [];
  return state.board.filter((target) => target.owner === attacker.owner && target.instanceId !== attackerId
    && distance(attacker.position, target.position) === 1
    && devourAlly(state, { type: 'devour-ally', playerId: attacker.owner, attackerId, targetId: target.instanceId }).ok)
    .map((target) => target.instanceId);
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

/** Casilla a la que salta quien esquiva el primer golpe del turno, si le queda alguna libre al lado. */
const evasionCell = (state: MatchState, defender: BoardPiece): Position | undefined => {
  if (!hasPassive(defender, 'colosos-evade') || defender.colososTriggeredOnTurn === state.turn || isFrozen(state, defender)) return undefined;
  const { x, y } = defender.position;
  return [{ x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 }]
    .find((position) => isInsideBoard(position) && !pieceAt(state, position) && !isBlocked(state, position));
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
      next = { ...next, winner: playerId, phase: 'finished' };
      next = enqueue(next, {
        type: 'victory', actorId: playerId, targetId: `${enemyId}-nexus`, effectId: `${card.faction}-victory`, durationMs: 900,
      });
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

/**
 * Poder del comandante: una jugada grande, pagada con Esencia, que solo se
 * puede usar UNA vez por partida.
 *
 * Reutiliza la resolución de hechizos con una carta virtual en vez de duplicar
 * toda la maquinaria de efectos: así cualquier efecto que ya sepa resolver un
 * hechizo vale también para un poder, sin mantener dos caminos distintos.
 */
export const activateCommanderPower = (
  state: MatchState,
  playerId: PlayerId,
  target?: SpellTarget,
): ActionResult => {
  const turnError = validateTurn(state, playerId);
  if (turnError) return turnError;
  const player = state.players[playerId];
  const commander = COMMANDER_BY_ID[player.commanderId];
  if (!commander) return fail(state, 'card-not-found', 'No se encuentra tu comandante.');
  const power = commander.power;
  const trophyCost = power.effects.find((effect) => effect.kind === 'passive' && effect.id === 'horde-spend-refresh-attacks');
  if (trophyCost?.kind === 'passive' && (player.trophies ?? 0) < (trophyCost.value ?? 5)) return fail(state, 'target-required', 'No tienes suficientes Trofeos.');
  if (player.commanderPowerUsed) {
    return fail(state, 'cannot-attack', `${commander.name} ya ha usado su poder en esta partida.`);
  }
  if (power.effects.some((effect) => effect.kind === 'passive' && effect.id === 'mycelium-power-buff')
    && !state.board.some((piece) => piece.owner === playerId && pieceDefinition(piece)?.type === 'unit'
      && pieceDefinition(piece)?.faction === 'hongos' && myceliumNetwork(state, piece).length > 0)) {
    return fail(state, 'target-required', 'Necesitas una unidad de Hongos en el tablero.');
  }
  const blockedSummon = summonBlockReason(state, playerId, power.effects);
  if (blockedSummon) return fail(state, 'target-required', blockedSummon);
  if (power.effects.some((effect) => effect.kind === 'commander-corvan-reckoning') && !player.infamia) return fail(state, 'target-required', 'No tienes Infamia que gastar.');
  if (power.needsEnemyTarget) {
    const piece = target?.kind === 'piece'
      ? state.board.find((candidate) => candidate.instanceId === target.pieceId)
      : undefined;
    if (!piece) return fail(state, 'target-required', 'Señala una unidad enemiga.');
    if (piece.owner === playerId) return fail(state, 'target-required', 'El poder solo apunta a unidades enemigas.');
  }
  const payment = payMana(player.resources, power.cost);
  if (!payment.plan.payable) return fail(state, 'insufficient-mana', 'No hay Esencia disponible suficiente.');

  let next = withPlayer(state, playerId, {
    ...player,
    resources: payment.resources,
    commanderPowerUsed: true,
  });
  // `to` faltaba aquí: EventEffects.tsx exige una posición de casilla para
  // dibujar el destello de un 'spell' (`event.to ? <ImpactBurst/> : null`),
  // así que TODO poder de comandante con un objetivo concreto se lanzaba sin
  // ningún efecto visual — el daño posterior sí se veía (llega en su propio
  // evento 'damage'), pero el propio lanzamiento del poder, no.
  const powerTargetPiece = target?.kind === 'piece'
    ? state.board.find((candidate) => candidate.instanceId === target.pieceId)
    : undefined;
  next = enqueue(next, {
    type: 'spell',
    actorId: playerId,
    targetId: target?.kind === 'piece' ? target.pieceId : `${playerId}-nexus`,
    to: powerTargetPiece?.position,
    targetCardId: powerTargetPiece?.cardId,
    effectId: power.effectId,
    faction: commander.faction,
    cast: { kind: 'power', sourceId: commander.id },
    durationMs: 460,
  });
  // Carta virtual: solo existe para pasar por `resolveSpell`.
  const virtual = {
    id: `${commander.id}-power`,
    name: power.name,
    faction: commander.faction,
    type: 'instant',
    rarity: 'mythic',
    cost: power.cost,
    rules: power.description,
    flavor: commander.flavor,
    keywords: [],
    collectorNumber: 0,
    aiTags: [],
    unique: true,
    effects: power.effects,
    vfx: commander.vfx,
    color: commander.faction,
    art: commander.art,
    set: 'NEX-01 · Despertar',
    artist: 'Atelier del Nexo',
    unlocked: true,
    sfx: { play: `${commander.faction}-play`, impact: `${commander.faction}-impact` },
  } as unknown as CardDefinition;
  next = resolveSpell(next, playerId, virtual, target);
  // Solo hay uno por partida: con la Hybris a cero, la Cuenta del Sol a cero o
  // nadie a quien herir se perdía entero sin que pasara nada.
  if (battleSignature(next) === battleSignature(state)) return fail(state, 'target-required', `${power.name} no haría nada ahora mismo. Guárdalo para otro momento.`);
  // No hace falta comprobar la victoria aquí: los efectos que tocan un Nexo la
  // declaran ellos mismos al aplicar el daño.
  return success(next);
};

/**
 * Hybris (Olimpo): cada vez que una unidad daña de verdad al Nexo enemigo
 * (ataque directo o el exceso de Perforar), gana +1/+1 permanentes y sube en 1
 * el contador de su dueño — el Héroe de los Doce Trabajos dobla su propio
 * bono, pero el contador del jugador sube igual que para cualquier otra.
 */
const applyHybrisGain = (state: MatchState, playerId: PlayerId, attackerId: string): MatchState => {
  const attacker = state.board.find((piece) => piece.instanceId === attackerId);
  if (!attacker) return state;
  const card = pieceDefinition(attacker);
  const doubleGrowth = card?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'hybris-double-growth');
  const growth = doubleGrowth ? 2 : 1;
  let next = updatePiece(state, attackerId, (piece) => growForever(piece, growth));
  const player = next.players[playerId];
  next = withPlayer(next, playerId, { ...player, hybris: (player.hybris ?? 0) + 1 });
  return next;
};

/** Cartas que se pagan, además de con Esencia, entregando una unidad propia. */
export const needsSacrifice = (card: CardDefinition): boolean => card.effects.some((effect) => effect.kind === 'sacrifice');

/** ¿Tiene el jugador alguna unidad propia que ofrecer para pagar un Sacrificio? */
const hasSacrificeAvailable = (state: MatchState, playerId: PlayerId): boolean =>
  state.board.some((piece) => piece.owner === playerId && pieceDefinition(piece)?.type === 'unit');

/** A quién se puede sacrificar, de menos a más Vida: la primera es la que cae si nadie elige. */
export const sacrificeCandidates = (state: MatchState, playerId: PlayerId): readonly BoardPiece[] => state.board
  .filter((piece) => piece.owner === playerId && !isCommander(piece) && pieceDefinition(piece)?.type === 'unit')
  .sort((left, right) => left.currentHealth - right.currentHealth || left.instanceId.localeCompare(right.instanceId));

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
const performSacrifice = (state: MatchState, playerId: PlayerId, chosenId?: string): MatchState => {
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
      next = { ...next, winner: playerId, phase: 'finished' };
      next = enqueue(next, {
        type: 'victory', actorId: playerId, targetId: `${enemyId}-nexus`, effectId: 'sol-victory', durationMs: 900,
      });
    }
  }
  return next;
};

/**
 * Plaga — Contagio: marca una pieza como Infectada por `infectorId`. Cubre
 * también la pasiva de Kessra (la segunda infección de cada turno roba 1),
 * así que toda vía de infectar pasa por aquí en vez de repetir el chequeo en
 * cada sitio que la dispara.
 */
const addInfection = (state: MatchState, pieceId: string, infectorId: PlayerId): MatchState => {
  const target = state.board.find((piece) => piece.instanceId === pieceId);
  if (!target) return state;
  let next = updatePiece(state, pieceId, (piece) => ({
    ...piece,
    statuses: [...piece.statuses.filter((status) => status.kind !== 'infected'), { kind: 'infected' as const, infectorId }],
  }));
  const infector = next.players[infectorId];
  // Volver a infectar a quien ya lo estaba no es una infección nueva, ni cuenta la de una aliada.
  const fresh = target.owner !== infectorId && !target.statuses.some((status) => status.kind === 'infected');
  if (fresh && infector.commanderId === 'kessra-paciente-cero') {
    const infectionsThisTurn = (infector.infectionsThisTurn ?? 0) + 1;
    next = withPlayer(next, infectorId, { ...infector, infectionsThisTurn });
    if (infectionsThisTurn === 2) next = resolveDrawAndDiscard(next, infectorId, 1, 0);
  }
  return next;
};

/** Infecta a todas las unidades enemigas de `casterId` (Alcalde Caído, Niebla Infecciosa, Plaga que no Cesa, poder de Kessra). */
const infectAllEnemies = (state: MatchState, casterId: PlayerId): MatchState => {
  let next = state;
  for (const enemy of next.board.filter((piece) => piece.owner !== casterId && pieceDefinition(piece)?.type === 'unit')) {
    next = addInfection(next, enemy.instanceId, casterId);
  }
  return next;
};

/**
 * Plaga — Contagio: al final de CADA turno (de cualquiera de los dos
 * jugadores, no solo de quien lo termina), toda pieza Infectada pierde 1 de
 * Vida. Por eso no vive dentro de `resolveStructureUpkeep` (que solo mira las
 * piezas del jugador que termina turno): esto recorre el tablero entero.
 */
const resolveContagionDrain = (state: MatchState): MatchState => {
  let next = state;
  for (const infected of state.board.filter((piece) => piece.statuses.some((status) => status.kind === 'infected'))) {
    if (!next.board.some((piece) => piece.instanceId === infected.instanceId)) continue;
    next = damagePiece(next, infected.instanceId, 1, undefined, 'plaga-contagion-drain');
  }
  return next;
};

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
    next = { ...next, winner: playerId, phase: 'finished' };
    next = enqueue(next, {
      type: 'victory', actorId: playerId, targetId: `${enemyId}-nexus`, effectId: `${card.faction}-victory`, durationMs: 900,
    });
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
const resolveStructureUpkeep = (state: MatchState, playerId: PlayerId): MatchState => {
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
          next = { ...next, winner: playerId, phase: 'finished' };
          next = enqueue(next, {
            type: 'victory', actorId: playerId, targetId: `${enemyId}-nexus`,
            effectId: `${card.faction}-victory`, durationMs: 900,
          });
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
          next = { ...next, winner: playerId, phase: 'finished' };
          next = enqueue(next, {
            type: 'victory', actorId: playerId, targetId: `${enemyId}-nexus`,
            effectId: `${card.faction}-victory`, durationMs: 900,
          });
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
          next = { ...next, winner: playerId, phase: 'finished' };
          next = enqueue(next, {
            type: 'victory', actorId: playerId, targetId: `${enemyId}-nexus`,
            effectId: `${card.faction}-victory`, durationMs: 900,
          });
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
        next = { ...next, winner: enemyId, phase: 'finished' };
        next = enqueue(next, {
          type: 'victory', actorId: enemyId, targetId: `${playerId}-nexus`, effectId: 'olimpo-hybris-ruin', durationMs: 900,
        });
        return next;
      }
    }
  }
  return next;
};

/** Tope de mano por encima del cual el mantenimiento deja de robar. */
const UPKEEP_HAND_LIMIT = 5;

/** Jade — Generación: qué elemento genera al elemento dado, en el ciclo fijo de cinco. */
const elementGeneratorOf = (element: (typeof ELEMENTS)[number]): (typeof ELEMENTS)[number] => {
  const index = ELEMENTS.indexOf(element);
  return ELEMENTS[(index - 1 + ELEMENTS.length) % ELEMENTS.length]!;
};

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

const resolveExpansionStart = (state: MatchState, owner: PlayerId): MatchState => {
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

/** La Ley del Más Grande: el Superdepredador se come a la aliada elegida y crece según lo que costaba. */
const feedPredator = (state: MatchState, predatorId: string, prey: BoardPiece): MatchState => {
  const predator = state.board.find((piece) => piece.instanceId === predatorId);
  if (!predator) return state;
  const next = destroyPiece(state, prey.instanceId, predator.owner, 'colosos-cannibal', predator.position, CARD_BY_ID['la-ley-del-mas-grande']);
  // Lo que no se puede destruir no alimenta.
  if (next.board.some((piece) => piece.instanceId === prey.instanceId)) return next;
  return updatePiece(next, predatorId, (piece) => growForever(piece, Math.min(3, totalCardCost(CARD_BY_ID[prey.cardId]!))));
};

/** Huevos con los que un Nido empieza cada tanda: su Eclosión, menos uno si el Nidal de Coll de Nargo lo acompaña. */
const nestCycle = (state: MatchState, owner: PlayerId, card: CardDefinition): number | undefined => {
  const nest = card.effects.find((effect) => effect.kind === 'passive' && effect.id === 'colosos-nest');
  if (nest?.kind !== 'passive') return undefined;
  const nursery = state.board.some((piece) => piece.owner === owner && hasPassive(piece, 'colosos-nest-acceleration'));
  return Math.max(1, (nest.value ?? 2) - (nursery ? 1 : 0));
};

const hatchNest = (state: MatchState, nestId: string, force = false): MatchState => {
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

const advanceColososTurn = (state: MatchState, playerId: PlayerId): MatchState => {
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

/** Lo que las reglas opcionales resuelven al empezar un turno, ya con la carta robada. */
const startOptionalTurn = (state: MatchState, playerId: PlayerId): MatchState => {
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

/** La más herida primero: las curas que no preguntan van a quien más las necesita. */
const mostWounded = (pieces: readonly BoardPiece[]): BoardPiece | undefined => pieces.filter((piece) => piece.currentHealth < maximumPieceHealth(piece))
  .sort((a, b) => (maximumPieceHealth(b) - b.currentHealth) - (maximumPieceHealth(a) - a.currentHealth) || a.instanceId.localeCompare(b.instanceId))[0];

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
const closeTurn = (state: MatchState, playerId: PlayerId): ActionResult => {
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

/**
 * Si un bando puede tomar el mulligan: antes se exigía `state.turn === 1`,
 * pero `turn` es un contador COMPARTIDO que avanza en cada fin de turno de
 * cualquiera de los dos bandos (turno 1 = primer turno de quien empieza,
 * turno 2 = primer turno del otro bando, etc.) — en cuanto el primer
 * jugador terminaba su turno 1, `state.turn` pasaba a 2 y el SEGUNDO
 * jugador, que aún no había decidido su propio mulligan, se quedaba sin
 * poder hacerlo nunca (bug real en PvP: terminar tu turno le cerraba la
 * ventana de mulligan al rival). La condición correcta es por bando: sigue
 * disponible mientras ese jugador no haya jugado nada ni tomado ya su
 * mulligan, sin importar en qué turno global vaya la partida.
 */
export const canTakeMulligan = (state: MatchState, playerId: PlayerId): boolean => {
  const player = state.players[playerId];
  return !player.mulliganTaken && player.stats.cardsPlayed === 0 && !state.board.some((piece) => piece.owner === playerId);
};

export const mulliganOpeningHand = (
  state: MatchState,
  playerId: PlayerId,
  cardInstanceIds: readonly string[],
): ActionResult => {
  const player = state.players[playerId];
  if (!canTakeMulligan(state, playerId)) return fail(state, 'wrong-phase', 'Solo puedes cambiar la mano al comienzo de la partida.');
  const selected = new Set(cardInstanceIds);
  if (selected.size !== cardInstanceIds.length) {
    return fail(state, 'card-not-found', 'Has marcado dos veces la misma carta para cambiarla.');
  }
  if (cardInstanceIds.some((id) => !player.hand.some((card) => card.instanceId === id))) {
    return fail(state, 'card-not-found', 'Una carta seleccionada no pertenece a la mano inicial.');
  }
  const kept = player.hand.filter((card) => !selected.has(card.instanceId));
  const returned = player.hand.filter((card) => selected.has(card.instanceId));
  const shuffled = balancedShuffle(
    [...player.deck, ...returned],
    deriveSeed(state.seed, playerId === 'player' ? 31 + returned.length : 61 + returned.length),
  );
  const replacements = shuffled.slice(0, returned.length);
  return success(withPlayer(state, playerId, {
    ...player,
    hand: [...kept, ...replacements],
    deck: shuffled.slice(returned.length),
    mulliganTaken: true,
  }));
};

const sinkChosenUnits = (state: MatchState, decision: BoardDecision): MatchState => {
  let next = state;
  for (const id of decision.chosenIds) {
    const unit = next.board.find((piece) => piece.instanceId === id);
    if (!unit) continue;
    next = sinkUnit(next, unit);
    next = enqueue(next, { type: 'spell', actorId: decision.owner, targetId: id, to: unit.position, cardId: decision.sourceCardId, effectId: 'kalevala-canto', durationMs: 400 });
  }
  return stabilizeFormation(next);
};

type ChoiceAction = Extract<GameAction, { type: 'resolve-choice' }>;

/** Lo escrutado se reparte entero entre lo alto, en el orden elegido, y el fondo del mazo; después se roba lo que diga la carta. */
const resolveScry = (state: MatchState, decision: BoardDecision, action: ChoiceAction): ActionResult => {
  const player = state.players[decision.owner];
  const seen = player.deck.slice(0, decision.amount ?? 1);
  const settled: MatchState = { ...state, pendingDecisions: state.pendingDecisions!.slice(1) };
  const place = (ids: readonly string[]) => ids.map((id) => seen.find((card) => card.instanceId === id)).filter((card): card is CardInstance => Boolean(card));
  const chosen = [...(action.order ?? []), ...(action.bottom ?? [])];
  if (!action.skip && (chosen.length !== seen.length || new Set(chosen).size !== seen.length || place(chosen).length !== seen.length)) {
    return fail(state, 'card-not-found', 'El orden elegido no coincide con las cartas observadas.');
  }
  const next = action.skip ? settled : withPlayer(settled, decision.owner, {
    ...player, deck: [...place(action.order ?? []), ...player.deck.slice(seen.length), ...place(action.bottom ?? [])],
  });
  return success(resolveDrawAndDiscard(next, decision.owner, decision.thenDraw ?? 0, 0));
};

/** Quien terminaba el turno ya ha contestado a todo: ahora sí, pasa. */
const passTurnIfEnding = (result: ActionResult): ActionResult => {
  if (!result.ok || !result.state.endingTurn || result.state.phase === 'finished' || result.state.pendingDecisions?.length) return result;
  return closeTurn({ ...result.state, endingTurn: undefined }, result.state.activePlayer);
};

const resolveBoardChoice = (state: MatchState, action: ChoiceAction): ActionResult => {
  const decision = state.pendingDecisions?.[0];
  if (state.phase === 'finished' || !decision || decision.id !== action.decisionId || decision.owner !== action.playerId) return fail(state, 'wrong-phase', 'La elección ya no está disponible.');
  if (decision.kind === 'scry') return resolveScry(state, decision, action);
  const rest = state.pendingDecisions!.slice(1);
  const options = decisionOptions(state, decision);
  if (action.skip) {
    if (!decision.optional && options.length) return fail(state, 'target-required', 'Debes completar esta elección.');
    const skipped = { ...state, pendingDecisions: rest };
    return success(decision.kind === 'sink' ? sinkChosenUnits(skipped, decision) : skipped);
  }
  const option = options.find((candidate) => candidate.pieceId === action.pieceId && candidate.axis === action.axis && candidate.index === action.index
    && (candidate.to ? candidate.to.x === action.to?.x && candidate.to.y === action.to?.y : action.to === undefined));
  if (!option) return fail(state, 'target-required', 'La opción elegida no es válida.');
  let next: MatchState = { ...state, pendingDecisions: rest };
  const piece = action.pieceId ? state.board.find((candidate) => candidate.instanceId === action.pieceId) : undefined;
  const source = CARD_BY_ID[decision.sourceCardId];
  if (decision.kind === 'sink' && piece) {
    const updated = { ...decision, remaining: decision.remaining - 1, chosenIds: [...decision.chosenIds, piece.instanceId], anchor: decision.anchor ?? piece.position };
    if (updated.remaining > 0 && decisionOptions(state, updated).length) return success({ ...state, pendingDecisions: [updated, ...rest] });
    return success(sinkChosenUnits(next, updated));
  }
  if (decision.kind === 'discard') {
    const player = next.players[decision.owner];
    next = withPlayer(next, decision.owner, { ...player, hand: player.hand.filter((card) => card.instanceId !== action.pieceId),
      discard: [...player.discard, ...player.hand.filter((card) => card.instanceId === action.pieceId)] });
  } else if (decision.kind === 'mist' && action.to) {
    next = { ...next, mist: createMist(next.mist ?? [], action.to, decision.owner) };
    if (decision.reason === 'corsair-leave-mist' && decision.onlyPieceId) next = updatePiece(next, decision.onlyPieceId, (unit) => ({ ...unit, leaveMistUsedTurn: next.turn }));
  } else if (decision.kind === 'ally' && piece) {
    const amount = decision.amount ?? 1;
    // Hasta el final del turno: el Ataque vuelve a su bono permanente al cerrar el turno.
    if (decision.reason === 'ally-attack') next = updatePiece(next, piece.instanceId, (unit) => ({ ...unit, attackModifier: unit.attackModifier + amount }));
    if (decision.reason === 'ally-heal') next = healPiece(next, piece.instanceId, amount);
    if (decision.reason === 'ally-mist') next = { ...next, mist: createMist(next.mist ?? [], piece.position, decision.owner) };
    if (decision.reason === 'ally-shield') next = grantShield(next, piece.instanceId, amount);
    if (decision.reason === 'ally-petardazo') next = updatePiece(next, piece.instanceId, (unit) => ({ ...unit, grantedPetardazo: 'permanent' }));
    if (decision.reason === 'ally-cleanse') {
      const worst = ailmentsOf(next, piece)[0];
      next = updatePiece(next, piece.instanceId, (unit) => ({ ...unit, statuses: unit.statuses.filter((status) => status !== worst) }));
    }
    if (decision.reason === 'oath' && decision.actorPieceId) {
      next = swearOath(next, decision.actorPieceId, piece.instanceId);
      // Ilyan, el que Cierra Portales: quien queda a su cargo recibe Escudo.
      if (decision.sourceCardId === 'ilyan-el-que-cierra-portales') next = grantShield(next, piece.instanceId, 2);
    }
    if (decision.reason === 'solemn-oath' && decision.actorPieceId) next = swearSolemnOath(next, decision.actorPieceId, piece.instanceId);
    if (decision.reason === 'guard-swap' && decision.actorPieceId) next = swapGuards(next, decision.actorPieceId, piece.instanceId);
    // Movimiento extra hasta el final del turno (el modificador se resta del Movimiento y se borra al cerrar el turno).
    if (decision.reason === 'ally-buff' || decision.reason === 'orc-buff') next = updatePiece(next, piece.instanceId, (unit) => ({ ...unit,
      attackModifier: unit.attackModifier + amount, permanentAttackBonus: (unit.permanentAttackBonus ?? 0) + amount,
      currentHealth: unit.currentHealth + amount, permanentHealthBonus: (unit.permanentHealthBonus ?? 0) + amount }));
    if (decision.reason === 'ally-move') next = updatePiece(next, piece.instanceId, (unit) => ({ ...unit, movementModifier: (unit.movementModifier ?? 0) - amount }));
    if (decision.reason === 'hatchling-health') next = feedHatchling(next, piece.instanceId);
    if (decision.reason === 'law-prey' && decision.actorPieceId) next = feedPredator(next, decision.actorPieceId, piece);
    next = resolveLeaderChoice(next, decision, piece, LEADER_TOOLS);
  } else if (decision.kind === 'spoils' && action.to) {
    const burnt = action.to;
    next = { ...next, spoils: (next.spoils ?? []).filter((position) => position.x !== burnt.x || position.y !== burnt.y) };
    next = healNexus(next, decision.owner, decision.amount ?? 2);
  } else if (decision.kind === 'deploy' && action.pieceId && action.to) {
    next = putIntoPlay(next, decision.owner, action.pieceId, action.to, decision.reason === 'ambush' ? { grantedKeywords: ['impulse'] }
      : decision.reason === 'open-cell' ? { grantedKeywords: ['impulse', 'swift-strike'] }
        : decision.reason === 'pile-return' || decision.reason === 'beast-call' ? {} : { gestaCount: 1, gestaTurn: next.turn });
  } else if (decision.kind === 'enemy' && piece) {
    next = resolveEnemyChoice(next, decision.owner, source, decision.reason, piece, decision.amount);
  } else if (decision.kind === 'gate' && action.to) {
    const created = createGate(next, decision.owner, action.to);
    if (!created) return fail(state, 'target-required', 'Esa casilla ya no admite una puerta.');
    next = created;
    if (next.players[decision.owner].commanderId === 'brottor-guardian-del-umbral' && next.players[decision.owner].brottorGateTurn !== next.turn) {
      next = withPlayer(next, decision.owner, { ...next.players[decision.owner], brottorGateTurn: next.turn });
      const threshold = action.to;
      for (const guard of next.board.filter((unit) => unit.owner === decision.owner && distance(unit.position, threshold) === 1 && pieceDefinition(unit)?.type === 'unit')) {
        next = LEADER_TOOLS.shield(next, guard.instanceId, 1);
      }
      next = healNexus(next, decision.owner, 1);
    }
  } else if (decision.kind === 'mycelium' && piece) {
    const amount = decision.amount ?? 1;
    if (decision.reason === 'mycelium-heal' || decision.reason === 'mycelium-repair') next = healPiece(next, piece.instanceId, amount);
    // Hasta el final del turno: el Ataque vuelve a su bono permanente y el Movimiento a cero al cerrar el turno.
    if (decision.reason === 'mycelium-attack') next = updatePiece(next, piece.instanceId, (unit) => ({ ...unit, attackModifier: unit.attackModifier + amount }));
    if (decision.reason === 'mycelium-move') next = updatePiece(next, piece.instanceId, (unit) => ({ ...unit, movementModifier: (unit.movementModifier ?? 0) - amount }));
    if (decision.reason === 'mycelium-buff') next = updatePiece(next, piece.instanceId, (unit) => ({ ...unit,
      attackModifier: unit.attackModifier + amount, permanentAttackBonus: (unit.permanentAttackBonus ?? 0) + amount,
      currentHealth: unit.currentHealth + amount, permanentHealthBonus: (unit.permanentHealthBonus ?? 0) + amount }));
  } else if (decision.kind === 'mycelium-power' && piece) {
    // Quien no es de Hongos no tiene red: la Gran Conexión le llega solo a ella.
    const network = myceliumNetwork(next, piece);
    for (const ally of network.length ? network.filter((unit) => pieceDefinition(unit)?.type === 'unit') : [piece]) {
      const amount = decision.amount ?? 1;
      next = updatePiece(next, ally.instanceId, (unit) => ({ ...unit,
        attackModifier: unit.attackModifier + amount, permanentAttackBonus: (unit.permanentAttackBonus ?? 0) + amount,
        currentHealth: unit.currentHealth + amount, permanentHealthBonus: (unit.permanentHealthBonus ?? 0) + amount }));
    }
  } else if (decision.kind === 'formation' && piece) next = updatePiece(next, piece.instanceId, (unit) => ({ ...unit, grantedFormation: true }));
  else if (decision.kind === 'move' && piece && action.to) {
    const collision = decision.reason === 'colosos-stampede' ? pieceAt(next, action.to) : undefined;
    if (collision && collision.owner !== decision.owner) next = damagePiece(next, collision.instanceId, 2, decision.owner, 'colosos-stampede', piece.position, source);
    const destination = collision && next.board.some((unit) => unit.instanceId === collision.instanceId)
      ? { x: action.to.x - Math.sign(action.to.x - piece.position.x), y: action.to.y - Math.sign(action.to.y - piece.position.y) }
      : action.to;
    const to = pieceAt(next, destination) || destination.x === piece.position.x && destination.y === piece.position.y ? piece.position : destination;
    next = updatePiece(next, piece.instanceId, (unit) => ({ ...unit, position: to,
      ...(decision.reason === 'centaur-retreat' ? { centaurRetreatUsedTurn: state.turn } : {}) }));
    if (piece.owner === decision.owner) next = recordOwnMovement(next, piece.instanceId, piece.position);
    if (decision.reason === 'mycelium-link') {
      const moved = next.board.find((unit) => unit.instanceId === piece.instanceId);
      if (moved && myceliumNetwork(next, moved).length >= 2) next = updatePiece(next, piece.instanceId, (unit) => ({ ...unit,
        attackModifier: unit.attackModifier + 1, permanentAttackBonus: (unit.permanentAttackBonus ?? 0) + 1,
        currentHealth: unit.currentHealth + 1, permanentHealthBonus: (unit.permanentHealthBonus ?? 0) + 1 }));
    }
    next = consumeSpoilsOnArrival(next, piece.instanceId, pieceDefinition(piece));
    if (piece.owner === decision.owner && (to.x !== piece.position.x || to.y !== piece.position.y)) next = offerLeaveMist(next, piece);
    next = applyMistArrival(next, piece.instanceId);
    if (decision.reason === 'escorted-move' || decision.reason === 'gate-exit') next = LEADER_TOOLS.shield(next, piece.instanceId, decision.amount ?? 1);
    // Escape entre Arrecifes: Niebla en la casilla final.
    if (decision.reason === 'corsair-escape') next = { ...next, mist: createMist(next.mist ?? [], to, decision.owner) };
    next = enqueue(next, { type: 'move', actorId: piece.instanceId, from: piece.position, to, effectId: 'card-slide', durationMs: 360 });
    if (piece.owner === decision.owner) next = springAmbush(next, piece.instanceId);
  } else if (decision.kind === 'line' && source) {
    const victims = next.board.filter((unit) => (action.axis === 'row' ? unit.position.y : unit.position.x) === action.index
      && (!decision.enemiesOnly || unit.owner !== decision.owner) && (!decision.unitsOnly || pieceDefinition(unit)?.type === 'unit'));
    for (const victim of victims) {
      next = damagePiece(next, victim.instanceId, decision.amount ?? 0, decision.owner, source.vfx.impactEffect, undefined, source);
      if (next.phase === 'finished') break;
    }
  }
  next = stabilizeFormation(next);
  if (decision.remaining > 1) {
    const updated: BoardDecision = { ...decision, remaining: decision.remaining - 1, chosenIds: [...decision.chosenIds, ...(piece ? [piece.instanceId] : []), ...(decision.kind === 'mist' && action.to ? [`${action.to.x},${action.to.y}`] : [])], anchor: decision.anchor ?? piece?.position };
    // Lo que se haya abierto entre medias (escrutar, dejar Niebla) espera detrás, no se pierde.
    if (decisionOptions(next, updated).length) next = { ...next, pendingDecisions: [updated, ...(next.pendingDecisions ?? [])] };
  }
  return success(next);
};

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

const prepareReaction = (state: MatchState, playerId: PlayerId, cardInstanceId: string): ActionResult => {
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
const withReaction = (state: MatchState, attackerId: string, attack: (state: MatchState) => ActionResult): ActionResult => {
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

const buildTerrain = (state: MatchState, action: Extract<GameAction, { type: 'build-terrain' }>): ActionResult => {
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

const ascend = (state: MatchState, playerId: PlayerId, ascension: AscensionId): ActionResult => {
  const turnError = validateTurn(state, playerId);
  if (turnError) return turnError;
  if (!canAscend(state, playerId) || !ASCENSIONS.some(({ id }) => id === ascension)) return fail(state, 'wrong-phase', 'Tu comandante no puede ascender ahora.');
  const player = state.players[playerId];
  const next = enqueue(withPlayer(state, playerId, {
    ...player, ascension, ...(ascension === 'command' ? { commanderPowerUsed: false } : {}),
  }), { type: 'spell', actorId: playerId, targetId: `${playerId}-nexus`, effectId: 'commander-ascension', durationMs: 420 });
  return success(ascension === 'bulwark' ? healNexus(next, playerId, 6) : next);
};

/** Salir y regresar gastan el mismo movimiento: no sirven para curarse ni repetir ataques. */
export const getCommanderDeploymentPositions = (state: MatchState, owner: PlayerId): readonly Position[] =>
  state.commanderTrial && state.activePlayer === owner && state.phase !== 'finished'
    && !fieldCommander(state, owner) && state.players[owner].commanderMovedOnTurn !== state.turn
    ? homeCells(state, owner) : [];

export const canReturnCommander = (state: MatchState, owner: PlayerId): boolean => {
  const leader = fieldCommander(state, owner);
  return Boolean(leader && state.activePlayer === owner && state.phase !== 'finished'
    && leader.position.y === deploymentRow(owner) && !leader.movedThisTurn && !isFrozen(state, leader)
    && state.players[owner].commanderMovedOnTurn !== state.turn);
};

const deployCommander = (state: MatchState, owner: PlayerId, position: Position): ActionResult => {
  const turnError = validateTurn(state, owner);
  if (turnError) return turnError;
  if (!getCommanderDeploymentPositions(state, owner).some(cell => cell.x === position.x && cell.y === position.y))
    return fail(state, 'cannot-move', 'El comandante debe salir en una casilla libre de tu fila inicial y necesita su movimiento.');
  const player = state.players[owner];
  const piece: BoardPiece = { ...player.shelteredCommander,
    instanceId: `commander-${owner}`, cardId: commanderCardId(player.commanderId), commander: true,
    owner, position, currentHealth: player.nexusHealth, attackModifier: player.shelteredCommander?.attackModifier ?? 0,
    enteredOnTurn: state.turn - 1, movedThisTurn: true,
    attackedThisTurn: player.commanderAttackedOnTurn === state.turn,
    statuses: (player.shelteredCommander?.statuses ?? []).filter(status => !('expiresOnTurn' in status) || status.expiresOnTurn > state.turn) };
  const next = withPlayer({ ...state, board: [...state.board, piece] }, owner,
    { ...player, shelteredCommander: undefined, commanderMovedOnTurn: state.turn });
  return success(enqueue(next, { type: 'summon', actorId: owner, targetId: piece.instanceId,
    cardId: piece.cardId, to: position, durationMs: 400 }));
};

const returnCommander = (state: MatchState, owner: PlayerId): ActionResult => {
  const turnError = validateTurn(state, owner);
  if (turnError) return turnError;
  const leader = fieldCommander(state, owner);
  if (!leader || !canReturnCommander(state, owner)) return fail(state, 'cannot-move', 'Para regresar, el comandante debe estar en tu fila inicial y conservar su movimiento.');
  return success(withPlayer({ ...state, board: state.board.filter(piece => piece.instanceId !== leader.instanceId) }, owner,
    { ...state.players[owner], shelteredCommander: leader, commanderMovedOnTurn: state.turn }));
};

const commanderForbiddenTarget = (card: CardDefinition): boolean => card.effects.some(effect =>
  /destroy|execute|sacrifice|return.*hand|bounce|control|steal|bribe|tempt|transform|metamorph|copy|clone|sink|devour|swap.*card/.test(effect.kind)
  || (effect.kind === 'damage' && effect.amount >= 99)
  || (effect.kind === 'passive' && /sacrifice|clone|copy|transform|steal/.test(effect.id)));

/** Las reservas y cambios de bando también deben respetar el tope de seis.
 * El comandante no entra en pilas ni se transforma por efectos generales. */
const finishCommanderTrial = (before: MatchState, after: MatchState, action: GameAction): MatchState => {
  if (!after.commanderTrial) return after;
  let next: MatchState = { ...after, board: after.board.filter(piece => !piece.cardId.startsWith('figura-comandante-') || isCommander(piece)) };
  for (const owner of ['player', 'ai'] as const) {
    const leader = fieldCommander(before, owner);
    if (leader && action.type !== 'return-commander') {
      const changed = next.board.find(piece => piece.instanceId === leader.instanceId);
      if (!changed || changed.owner !== owner || changed.cardId !== leader.cardId) {
        next = { ...next, board: [...next.board.filter(piece => piece.instanceId !== leader.instanceId), leader] };
      }
    }
    const player = next.players[owner];
    next = withPlayer(next, owner, { ...player,
      hand: player.hand.filter(entry => !entry.cardId.startsWith('figura-comandante-')),
      discard: player.discard.filter(entry => !entry.cardId.startsWith('figura-comandante-')) });
    // Reclutar o robar una criatura con la mesa llena la devuelve a su dueño anterior.
    for (const piece of next.board.filter(piece => piece.owner === owner && !isCommander(piece) && CARD_BY_ID[piece.cardId]?.type === 'unit')
      .sort((a, b) => Number(before.board.some(unit => unit.instanceId === b.instanceId && unit.owner === owner))
        - Number(before.board.some(unit => unit.instanceId === a.instanceId && unit.owner === owner))).slice(CREATURE_LIMIT)) {
      const original = before.board.find(unit => unit.instanceId === piece.instanceId);
      next = { ...next, board: next.board.filter(unit => unit.instanceId !== piece.instanceId) };
      if (original && original.owner !== owner) next = { ...next, board: [...next.board, original] };
    }
  }
  return syncCommanderHealth(next);
};

const applyActionBase = (state: MatchState, action: GameAction): ActionResult => {
  if (state.pendingSpark && action.type !== 'choose-spark') return fail(state, 'wrong-phase', 'Resuelve la Chispa antes de continuar.');
  if (state.pendingDecisions?.length && action.type !== 'resolve-choice') return fail(state, 'wrong-phase', 'Resuelve la elección pendiente antes de continuar.');
  switch (action.type) {
    case 'deploy-commander': return deployCommander(state, action.playerId, action.position);
    case 'return-commander': return returnCommander(state, action.playerId);
    case 'resolve-choice': return passTurnIfEnding(resolveBoardChoice(state, action));
    case 'choose-spark': {
      const pending = state.pendingSpark;
      if (!pending || pending.owner !== action.playerId || !pending.faces.includes(action.face)) return fail(state, 'wrong-phase', 'La elección no corresponde a esta Chispa.');
      const chosen = playCard({ ...state, pendingSpark: undefined }, action.playerId, pending.cardInstanceId, pending.position, action.target, pending.offering, action.face);
      return chosen.ok ? chosen : { ...chosen, state };
    }
    case 'draw':
      return drawCard(state, action.playerId ?? state.activePlayer);
    case 'play-resource':
      return playResource(state, action.playerId, action.cardInstanceId);
    case 'play-card':
      return playCard(state, action.playerId, action.cardInstanceId, action.position, action.target, action.offering, undefined, action.sacrificeId);
    case 'move':
      return movePiece(state, action.playerId, action.pieceId, action.to);
    case 'break-obstacle':
      return breakObstacle(state, action);
    case 'toggle-gate':
      return toggleGate(state, action.playerId, action.gateId);
    case 'devour-ally':
      return devourAlly(state, action);
    case 'attack-piece':
      return withReaction(state, action.attackerId, (current) => attackPiece(current, action.playerId, action.attackerId, action.defenderId));
    case 'attack-nexus':
      return withReaction(state, action.attackerId, (current) => attackNexus(current, action.playerId, action.attackerId));
    case 'commander-power':
      return activateCommanderPower(state, action.playerId, action.target);
    case 'prepare-reaction':
      return prepareReaction(state, action.playerId, action.cardInstanceId);
    case 'build-terrain':
      return buildTerrain(state, action);
    case 'ascend':
      return ascend(state, action.playerId, action.ascension);
    case 'end-turn':
      return endTurn(state, action.playerId);
  }
};

/**
 * Entre que se pide una elección y le toca responderse puede quedarse sin
 * opciones: dos Tabernas del Sin Puerto y un solo herido, que ya curó la
 * primera. Preguntar por nada dejaba la partida esperando una respuesta que no
 * existe, y si era del rival, en pleno turno ajeno.
 */
const dropSpentDecisions = (result: ActionResult): ActionResult => {
  let current = result;
  for (let decision = current.ok ? current.state.pendingDecisions?.[0] : undefined; decision && current.ok; decision = current.state.pendingDecisions?.[0]) {
    if (current.state.phase === 'finished' || decisionOptions(current.state, decision).length) return current;
    const next = passTurnIfEnding(resolveBoardChoice(current.state, { type: 'resolve-choice', playerId: decision.owner, decisionId: decision.id, skip: true }));
    if (!next.ok) return current;
    current = next;
  }
  return current;
};

export const applyAction = (state: MatchState, action: GameAction): ActionResult => {
  const result = dropSpentDecisions(applyActionBase(state, action));
  return result.ok ? { ...result, state: recordContributions(state, action, finishCommanderTrial(state, breakOaths(result.state), action)) } : result;
};

/**
 * Las mismas reglas para una jugada que solo se imagina: la IA prueba cientos
 * por turno y no hay que apuntar a quién le tocarían los méritos de cada una.
 */
export const imagineAction = (state: MatchState, action: GameAction): ActionResult => {
  const result = dropSpentDecisions(applyActionBase(state, action));
  return result.ok ? { ...result, state: finishCommanderTrial(state, breakOaths(result.state), action) } : result;
};

/** Lo que las reglas de los segundos comandantes necesitan del motor. */
const LEADER_TOOLS: LeaderTools = {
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

export const clearAnimationQueue = (state: MatchState): MatchState => ({ ...state, animations: [] });

export const shiftAnimationQueue = (
  state: MatchState,
): { readonly event?: AnimationEvent; readonly state: MatchState } => ({
  event: state.animations[0],
  state: { ...state, animations: state.animations.slice(1) },
});
