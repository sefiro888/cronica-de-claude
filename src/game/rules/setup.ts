/** Preparar una partida: mazos, comandantes y mano inicial. */
import { validateDeck } from '../deck-validation';
import { balancedShuffle } from '../deckOrder';
import { COMMANDER_BY_ID, expandDeck } from '../decks';
import { ambientFor, hasRule, highGroundFor, HOME_GROUND_BONUS, type OptionalRuleId } from '../optionalRules';
import { deriveSeed } from '../random';
import {
  generateCorsairTerrain, generateDwarvenTerrain, generateMyceliumTerrain, generateNewFactionTerrain, generateTerrain, isBlocked, NEW_FACTION_ROUTE_ROWS,
} from '../terrain';
import type { ActionResult, CardInstance, CommanderDefinition, DeckDefinition, FactionId, MatchState, PlayerId, PlayerState } from '../types';
import { fail, opponentOf, withNexusHealth, withPlayer } from './base';
import { OPENING_HAND_SIZE } from './draw';
import { success } from './damage';
import { HEAD_START_TURNS } from './turn';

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
      : generateTerrain(seed),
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
