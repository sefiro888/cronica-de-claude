import { isAlbaChampion, isLegend, totalCardCost } from './albaGrillete';
import { BOARD_MAX, BOARD_SIZE, deploymentRow, frontRow, isInsideBoard } from './board';
import { BATTLE_CARD_BY_ID as CARD_BY_ID } from './battleCards';
import { tidePhase } from './marea';
import { myceliumNetwork } from './mycelium';
import { hasKeyword, pieceDefinition } from './pieceRules';
import { growForever } from './pieceText';
import { isBlocked } from './terrain';
import { formationActive, hasFormation } from './tercios';
import type { BoardDecision, BoardPiece, CardDefinition, CardEffect, MatchState, PlayerId, PlayerState, Position } from './types';

/**
 * Segundos comandantes de los diecinueve pueblos que solo tenían uno.
 *
 * Sus reglas viven aquí y no repartidas por el motor: cada función es un
 * momento de la partida («se ha movido», «ha caído», «empieza el turno») y el
 * motor la llama justo ahí. Lo que el motor no exporta —dar escudo, robar,
 * preguntar al jugador— llega en `LeaderTools`, para no cerrar un círculo de
 * importaciones con él.
 */
export const LEADER = {
  nebet: 'nebet-cartografa-de-las-dunas',
  eldrik: 'eldrik-herrero-de-la-escarcha',
  viren: 'viren-barquero-de-la-rueda',
  shenLuo: 'shen-luo-maestro-de-las-esclusas',
  melanto: 'melanto-alfarero-de-los-juramentos',
  tecuan: 'tecuan-guardian-del-eclipse',
  odran: 'odran-pastor-de-grifos',
  morbel: 'morbel-sepulturero-del-pantano',
  brum: 'brum-piloto-de-arrecifes',
  yrsa: 'yrsa-sopladora-de-vidrio',
  pizca: 'pizca-jefa-de-evacuacion',
  ines: 'ines-de-lujan-maestra-de-puentes',
  ailikki: 'ailikki-zurcidora-de-auroras',
  velo: 'velo-mensajera-de-las-esporas',
  sigrun: 'sigrun-escucha-de-las-vetas',
  ardea: 'ardea-trazadora-del-laberinto',
  kirr: 'kirr-vigia-del-risco',
  beltran: 'beltran-custodio-de-los-nombres',
  nara: 'nara-cerrajera-del-motin',
  visir: 'genios-el-visir-del-trato',
  cazador: 'licantropos-el-cazador-mordido',
} as const;
export type LeaderKey = keyof typeof LEADER;

/** Hybris desde la que el barro de Melanto cuece más duro. */
export const MELANTO_HYBRIS = 4;
/** Coste máximo de lo que saca Nara de su celda. */
export const LEADER_CALL_COST = 3;
/** Y de lo que acude al silbido de Odran: sale del mazo, no de la mano, y suele llegar en el turno cinco. */
export const BEAST_CALL_COST = 3;

type Question = Omit<BoardDecision, 'id' | 'owner' | 'sourceCardId' | 'chosenIds'>;

/** Operaciones del motor que necesitan estas reglas. */
export interface LeaderTools {
  readonly shield: (state: MatchState, pieceId: string, amount: number) => MatchState;
  readonly heal: (state: MatchState, pieceId: string, amount: number) => MatchState;
  readonly healNexus: (state: MatchState, owner: PlayerId, amount: number) => MatchState;
  readonly draw: (state: MatchState, owner: PlayerId, amount: number) => MatchState;
  readonly scry: (state: MatchState, owner: PlayerId, amount: number) => MatchState;
  readonly damage: (state: MatchState, pieceId: string, amount: number, owner: PlayerId) => MatchState;
  readonly freeze: (state: MatchState, pieceId: string) => MatchState;
  readonly infect: (state: MatchState, pieceId: string, owner: PlayerId) => MatchState;
  readonly gesta: (state: MatchState, pieceId: string) => MatchState;
  readonly hatch: (state: MatchState, nestId: string) => MatchState;
  readonly ask: (state: MatchState, owner: PlayerId, question: Question) => MatchState;
  /** Desplazamiento que no es un movimiento propio: solo cambia de sitio y lo anuncia. */
  readonly place: (state: MatchState, pieceId: string, to: Position) => MatchState;
}

const steps = (a: Position, b: Position): number => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const rivalOf = (owner: PlayerId): PlayerId => (owner === 'player' ? 'ai' : 'player');
const isUnit = (piece: BoardPiece): boolean => pieceDefinition(piece)?.type === 'unit';
const unitsOf = (state: MatchState, owner: PlayerId): readonly BoardPiece[] => state.board.filter((piece) => piece.owner === owner && isUnit(piece));
const hasShield = (piece: BoardPiece): boolean => piece.statuses.some((status) => status.kind === 'shielded');
const isInfected = (piece: BoardPiece): boolean => piece.statuses.some((status) => status.kind === 'infected');
const isNest = (piece: BoardPiece): boolean => pieceDefinition(piece)?.subtype === 'Nido';
const isHatchling = (piece: BoardPiece): boolean => Boolean(pieceDefinition(piece)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'colosos-hatchling'));
/** Superdepredador: el que pasa hambre. Es su especie, no un texto que se pueda silenciar. */
const isApex = (piece: BoardPiece): boolean => Boolean(pieceDefinition(piece)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'colosos-hunger'));
/** Orden estable por la Vida que les queda: la misma partida se resuelve siempre igual. */
const frailest = (pieces: readonly BoardPiece[]): BoardPiece | undefined =>
  [...pieces].sort((a, b) => a.currentHealth - b.currentHealth || a.instanceId.localeCompare(b.instanceId))[0];
/** La más frágil de las suyas que aún no lleva escudo. */
export const frailestBare = (state: MatchState, owner: PlayerId): BoardPiece | undefined => frailest(unitsOf(state, owner).filter((piece) => !hasShield(piece)));
const editPiece = (state: MatchState, pieceId: string, change: (piece: BoardPiece) => BoardPiece): MatchState => ({
  ...state, board: state.board.map((piece) => piece.instanceId === pieceId ? change(piece) : piece),
});
const editPlayer = (state: MatchState, owner: PlayerId, values: Partial<PlayerState>): MatchState => ({
  ...state, players: { ...state.players, [owner]: { ...state.players[owner], ...values } },
});
const besides = ({ x, y }: Position): readonly Position[] => [{ x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 }].filter(isInsideBoard);
const isFree = (state: MatchState, cell: Position): boolean => !isBlocked(state, cell) && !state.board.some((piece) => steps(piece.position, cell) === 0);

export const leads = (state: MatchState, owner: PlayerId, key: LeaderKey): boolean => state.players[owner].commanderId === LEADER[key];
export const leaderIsFresh = (state: MatchState, owner: PlayerId): boolean => state.players[owner].leaderTurn !== state.turn;
/** Apunta el favor de una vez por turno. */
export const spendLeader = (state: MatchState, owner: PlayerId): MatchState => editPlayer(state, owner, { leaderTurn: state.turn });

// ── Momentos de la partida ───────────────────────────────────────────────

/** ¿Acaba junto a un muro? Vale cualquier obstáculo y también el borde del tablero. */
const besideWall = (state: MatchState, { x, y }: Position): boolean =>
  x === 0 || y === 0 || x === BOARD_MAX || y === BOARD_MAX || besides({ x, y }).some((cell) => isBlocked(state, cell));

/** Escudo de Tecuán según la Cuenta del Sol: 1 de salida, 2 desde tres puntos y 3 desde seis. */
export const eclipseShield = (sunCount: number): number => (sunCount >= 6 ? 3 : sunCount >= 3 ? 2 : 1);

/** Una unidad propia acaba de moverse en el turno de su dueño. */
export const leaderAfterMove = (state: MatchState, pieceId: string, tools: LeaderTools): MatchState => {
  const piece = state.board.find((candidate) => candidate.instanceId === pieceId);
  if (!piece || !leaderIsFresh(state, piece.owner)) return state;
  const { owner, position } = piece;
  if (leads(state, owner, 'nebet') && (owner === 'player' ? position.y < frontRow(owner) : position.y > frontRow(owner))) {
    return tools.scry(spendLeader(state, owner), owner, 1);
  }
  if (leads(state, owner, 'shenLuo')) {
    const spent = spendLeader(state, owner);
    return state.mandate === owner ? tools.shield(spent, pieceId, 2) : { ...spent, mandate: owner };
  }
  if (leads(state, owner, 'tecuan')) return tools.shield(spendLeader(state, owner), pieceId, eclipseShield(state.players[owner].sunCount ?? 0));
  if (leads(state, owner, 'ardea') && besideWall(state, position)) {
    return tools.shield(editPiece(spendLeader(state, owner), pieceId, (unit) => ({ ...unit, attackModifier: unit.attackModifier + 1 })), pieceId, 1);
  }
  return state;
};

/** Una pieza ha caído y ya no está en el tablero. */
export const leaderAfterDeath = (state: MatchState, fallen: BoardPiece, card: CardDefinition, tools: LeaderTools): MatchState => {
  const { owner, position } = fallen;
  if (card.type === 'structure') return leads(state, owner, 'nebet') ? tools.draw(state, owner, 1) : state;
  let next = state;
  if (leads(next, owner, 'viren') && leaderIsFresh(next, owner)) {
    const shore = unitsOf(next, owner).filter((ally) => steps(ally.position, position) === 1);
    if (shore.length) next = shore.reduce((current, ally) => tools.shield(current, ally.instanceId, 1), spendLeader(next, owner));
  }
  if (leads(next, owner, 'velo') && leaderIsFresh(next, owner)) {
    // La red se mira con ella todavía en pie: es la que se acaba de romper.
    const kin = myceliumNetwork({ ...next, board: [...next.board, fallen] }, fallen).filter((piece) => piece.instanceId !== fallen.instanceId && isUnit(piece));
    const heir = frailest(kin);
    if (heir) next = editPiece(spendLeader(next, owner), heir.instanceId, (piece) => growForever(piece, 1));
  }
  if (leads(next, owner, 'beltran') && leaderIsFresh(next, owner) && isAlbaChampion(card)) {
    const champions = unitsOf(next, owner).filter((piece) => isAlbaChampion(pieceDefinition(piece)));
    const heir = [...champions].sort((a, b) => Number(isLegend(a)) - Number(isLegend(b)) || (b.gestaCount ?? 0) - (a.gestaCount ?? 0)
      || b.currentHealth - a.currentHealth || a.instanceId.localeCompare(b.instanceId))[0];
    next = tools.draw(spendLeader(next, owner), owner, 1);
    if (heir) next = tools.gesta(next, heir.instanceId);
  }
  const infection = fallen.statuses.find((status) => status.kind === 'infected');
  if (infection?.kind === 'infected' && leads(next, infection.infectorId, 'morbel') && leaderIsFresh(next, infection.infectorId)) {
    const exposed = unitsOf(next, rivalOf(infection.infectorId)).filter((piece) => steps(piece.position, position) === 1 && !isInfected(piece));
    if (exposed.length) next = exposed.reduce((current, piece) => tools.infect(current, piece.instanceId, infection.infectorId), spendLeader(next, infection.infectorId));
  }
  return next;
};

/** Una unidad ha recibido un golpe y sigue en pie. */
export const leaderAfterHit = (state: MatchState, pieceId: string, tools: LeaderTools): MatchState => {
  const piece = state.board.find((candidate) => candidate.instanceId === pieceId);
  return piece && isUnit(piece) && leads(state, piece.owner, 'eldrik') && leaderIsFresh(state, piece.owner)
    ? tools.shield(spendLeader(state, piece.owner), pieceId, 1) : state;
};

export const leaderTurnStart = (state: MatchState, owner: PlayerId, tools: LeaderTools): MatchState => {
  if (leads(state, owner, 'odran')) {
    const herd = unitsOf(state, owner);
    const strays = new Set(herd.filter((piece) => !herd.some((ally) => steps(ally.position, piece.position) === 1)).map((piece) => piece.instanceId));
    return strays.size ? { ...state, board: state.board.map((piece) => strays.has(piece.instanceId)
      ? { ...piece, movementModifier: (piece.movementModifier ?? 0) - 1 } : piece) } : state;
  }
  if (leads(state, owner, 'sigrun')) {
    const alarm = (state.gates ?? []).some((gate) => gate.owner === owner && unitsOf(state, rivalOf(owner)).some((foe) => steps(foe.position, gate.position) === 1));
    const exposed = alarm ? frailestBare(state, owner) : undefined;
    return alarm ? tools.scry(exposed ? tools.shield(state, exposed.instanceId, 1) : state, owner, 1) : state;
  }
  if (leads(state, owner, 'kirr') && state.board.some((piece) => piece.owner === owner && isNest(piece))) return tools.scry(state, owner, 1);
  return state;
};

/** Al acabar el turno: Márnak arropa a quien echó raíces y Yrsa cubre de cristal a la más frágil, tanto como den sus hornos. */
export const leaderTurnEnd = (state: MatchState, owner: PlayerId, tools: LeaderTools): MatchState => {
  if (state.players[owner].commanderId === 'marnak-raiz-profunda') {
    const rooted = frailest(unitsOf(state, owner).filter((piece) => !piece.movedThisTurn));
    return rooted ? tools.shield(state, rooted.instanceId, 1) : state;
  }
  if (!leads(state, owner, 'yrsa')) return state;
  const ovens = state.board.filter((piece) => piece.owner === owner && pieceDefinition(piece)?.type === 'structure').length;
  const bare = ovens ? frailestBare(state, owner) : undefined;
  return bare ? tools.shield(state, bare.instanceId, ovens >= 3 ? 2 : 1) : state;
};

/** Acaba de resolverse un hechizo jugado de la mano. */
export const leaderAfterSpell = (state: MatchState, owner: PlayerId, tools: LeaderTools): MatchState => {
  if (!leads(state, owner, 'ailikki') || state.players[owner].spellsCastThisTurn !== 1) return state;
  const exposed = frailest(unitsOf(state, owner));
  return exposed ? tools.shield(state, exposed.instanceId, 2) : state;
};

/** Nara: el primer Secuaz de cada turno ya trae la llave puesta. */
export const leaderGrantsImpulse = (state: MatchState, owner: PlayerId, card: CardDefinition): boolean =>
  leads(state, owner, 'nara') && leaderIsFresh(state, owner) && card.type === 'unit' && card.subtype === 'Secuaz';

/** Pasos de más que da el comandante. */
export const leaderMovement = (state: MatchState, piece: BoardPiece): number =>
  (leads(state, piece.owner, 'brum') && tidePhase(state) === 'low')
  || (leads(state, piece.owner, 'ines') && hasFormation(piece) && formationActive(state, piece))
  || (leads(state, piece.owner, 'kirr') && (hasKeyword(piece, 'flying') || isHatchling(piece) || isApex(piece)))
  || takesShortcut(state, piece.owner) ? 1 : 0;

/** El Atajo de Ardea: este turno los suyos pasan por donde no hay paso. */
export const takesShortcut = (state: MatchState, owner: PlayerId): boolean => state.players[owner].shortcutTurn === state.turn;

/** El barro con que Melanto cubre a cada unidad suya al entrar en juego. */
export const leaderEntryShield = (state: MatchState, owner: PlayerId, card: CardDefinition): number =>
  card.type === 'unit' && leads(state, owner, 'melanto') ? ((state.players[owner].hybris ?? 0) >= MELANTO_HYBRIS ? 2 : 1) : 0;

/** Con Pizca, los Petardazos propios no alcanzan a los suyos. */
export const sparesOwnFromBlast = (state: MatchState, owner: PlayerId): boolean => leads(state, owner, 'pizca');

// ── Poderes ──────────────────────────────────────────────────────────────

/** Casillas laterales de la mitad propia: por ahí llega la bandada de Odran. */
export const flankCells = (state: MatchState, owner: PlayerId): readonly Position[] => {
  const rows = [deploymentRow(owner), frontRow(owner)].sort((a, b) => a - b);
  return Array.from({ length: BOARD_SIZE }, (_, y) => y).filter((y) => y >= rows[0]! && y <= rows[1]!)
    .flatMap((y) => [{ x: 0, y }, { x: BOARD_MAX, y }]).filter((cell) => isFree(state, cell));
};

/** Una por nombre: elegir entre tres copias iguales no es elegir. */
const callable = (cards: PlayerState['deck'], faction: CardDefinition['faction'], most: number): readonly string[] => {
  const seen = new Set<string>();
  return cards.filter(({ cardId }) => {
    const card = CARD_BY_ID[cardId];
    if (!card || card.type !== 'unit' || card.faction !== faction || totalCardCost(card) > most || seen.has(cardId)) return false;
    seen.add(cardId);
    return true;
  }).map(({ instanceId }) => instanceId);
};
const beasts = (state: MatchState, owner: PlayerId): readonly string[] => callable(state.players[owner].deck, 'bestiario', BEAST_CALL_COST);
const inmates = (state: MatchState, owner: PlayerId): readonly string[] => callable(state.players[owner].hand, 'grillete', LEADER_CALL_COST);
const foeSides = (state: MatchState, owner: PlayerId): readonly Position[] => {
  const cells = new Map<string, Position>();
  for (const foe of unitsOf(state, rivalOf(owner))) for (const cell of besides(foe.position)) if (isFree(state, cell)) cells.set(`${cell.x},${cell.y}`, cell);
  return [...cells.values()];
};
/** Casillas libres pegadas a cualquiera de tus puertas. */
export const gateExits = (state: MatchState, owner: PlayerId): readonly Position[] => {
  const cells = new Map<string, Position>();
  for (const gate of state.gates ?? []) if (gate.owner === owner) for (const cell of besides(gate.position)) if (isFree(state, cell)) cells.set(`${cell.x},${cell.y}`, cell);
  return [...cells.values()];
};
const namelessChampions = (state: MatchState, owner: PlayerId): readonly BoardPiece[] =>
  unitsOf(state, owner).filter((piece) => isAlbaChampion(pieceDefinition(piece)) && !isLegend(piece));

const hasEffect = (effects: readonly CardEffect[], id: string): boolean => effects.some((effect) => effect.kind === 'passive' && effect.id === id);

/** Poderes que sin una unidad propia en la mesa no harían nada. */
const NEEDS_UNIT: ReadonlySet<string> = new Set(['leader-anchor', 'leader-bull', 'leader-eclipse', 'leader-evacuate', 'leader-shortcut', 'leader-shoreless']);

/** Por qué no se puede usar ahora un poder, dicho antes de pagarlo. */
export const leaderPowerBlock = (state: MatchState, owner: PlayerId, effects: readonly CardEffect[]): string | undefined => {
  const units = unitsOf(state, owner);
  const needsUnit = effects.some((effect) => effect.kind === 'choose-moves' ? effect.shield !== undefined : effect.kind === 'passive' && NEEDS_UNIT.has(effect.id));
  if (needsUnit && !units.length) return 'Necesitas una unidad en el tablero.';
  if (hasEffect(effects, 'leader-unite-network') && !state.board.some((piece) => piece.owner === owner && myceliumNetwork(state, piece).length)) return 'Necesitas una pieza de Hongos en el tablero.';
  if (hasEffect(effects, 'leader-swap') && units.length < 2) return 'Necesitas dos unidades en el tablero.';
  if (hasEffect(effects, 'leader-dig') && !unitsOf(state, rivalOf(owner)).some(isInfected)) return 'No hay ninguna unidad enemiga Infectada.';
  if (hasEffect(effects, 'leader-gate-exit') && (!units.length || !gateExits(state, owner).length)) return 'Necesitas una unidad y una casilla libre junto a una de tus puertas.';
  if (hasEffect(effects, 'leader-hatch') && !state.board.some((piece) => piece.owner === owner && (isNest(piece) || isHatchling(piece)))) return 'No controlas ningún Nido ni ninguna Cría.';
  if (hasEffect(effects, 'leader-names') && !namelessChampions(state, owner).length) return 'No tienes en el tablero ningún Campeón que aún no sea Leyenda.';
  if (hasEffect(effects, 'leader-beast-call')) {
    if (!beasts(state, owner).length) return `No te queda en el mazo ninguna criatura del Bestiario de coste ${BEAST_CALL_COST} o menos.`;
    if (!flankCells(state, owner).length) return 'No hay ninguna casilla lateral libre en tu mitad del tablero.';
  }
  if (hasEffect(effects, 'leader-open-cell')) {
    if (!inmates(state, owner).length) return `No tienes en la mano ninguna unidad Proscrita de coste ${LEADER_CALL_COST} o menos.`;
    if (!foeSides(state, owner).length) return 'No hay ninguna casilla libre junto a una unidad enemiga.';
  }
  return undefined;
};

/** Primera mitad de un poder: lo que pasa al pagarlo o la elección que abre. */
export const resolveLeaderPower = (state: MatchState, owner: PlayerId, id: string, value: number, tools: LeaderTools): MatchState => {
  const ally = (reason: NonNullable<BoardDecision['reason']>, extra: Partial<Question> = {}): MatchState =>
    tools.ask(state, owner, { kind: 'ally', remaining: 1, optional: false, reason, amount: value, ...extra });
  switch (id) {
    case 'leader-anchor': return ally('frost-anchor');
    // Zeph y Márnak son de antes, pero señalan a una de las suyas igual que estos.
    case 'leader-shoreless': return ally('shoreless');
    case 'leader-deep-root': return ally('deep-root');
    case 'leader-swap': return ally('swap-first');
    case 'leader-bull': return ally('clay-bull', { amount: value + Math.floor((state.players[owner].hybris ?? 0) / 2) });
    case 'leader-eclipse': return ally('eclipse', { remaining: value, optional: true });
    // Quien desertó no tiene mano a la que volver.
    case 'leader-evacuate': return ally('evacuate', { candidateIds: unitsOf(state, owner).filter((piece) => piece.desertedFrom === undefined).map((piece) => piece.instanceId) });
    case 'leader-names': return ally('names', { candidateIds: namelessChampions(state, owner).map((piece) => piece.instanceId) });
    case 'leader-gate-exit': return tools.ask(state, owner, { kind: 'move', remaining: 1, optional: false, reason: 'gate-exit', amount: value });
    case 'leader-beast-call': return tools.ask(state, owner, { kind: 'deploy', remaining: 1, optional: false, reason: 'beast-call', candidateIds: beasts(state, owner) });
    case 'leader-open-cell': return tools.ask(state, owner, { kind: 'deploy', remaining: 1, optional: false, reason: 'open-cell', candidateIds: inmates(state, owner) });
    case 'leader-unite-network': return editPlayer(state, owner, { networkUnitedUntil: state.turn + 2 });
    case 'leader-shortcut': return editPlayer(state, owner, { shortcutTurn: state.turn });
    case 'leader-tide': return { ...state, tideShift: state.tideShift ? undefined : 1 };
    case 'leader-dig': {
      let next = state;
      for (const { instanceId } of unitsOf(state, rivalOf(owner)).filter(isInfected)) {
        next = tools.damage(next, instanceId, value, owner);
        if (next.board.some((piece) => piece.instanceId === instanceId)) next = tools.freeze(next, instanceId);
      }
      return next;
    }
    case 'leader-hatch': {
      let next = state;
      for (const nest of state.board.filter((piece) => piece.owner === owner && isNest(piece))) next = tools.hatch(next, nest.instanceId);
      return { ...next, board: next.board.map((piece) => piece.owner === owner && isHatchling(piece) ? growForever(piece, value) : piece) };
    }
    default: return state;
  }
};

/** Destinos propios de estas elecciones; nada si la elección es de las de siempre. */
export const leaderDecisionCells = (state: MatchState, decision: BoardDecision): readonly Position[] | undefined =>
  decision.reason === 'beast-call' ? flankCells(state, decision.owner)
    : decision.reason === 'open-cell' ? foeSides(state, decision.owner)
      : decision.reason === 'gate-exit' ? gateExits(state, decision.owner) : undefined;

const swapPlaces = (state: MatchState, first: BoardPiece, second: BoardPiece, tools: LeaderTools): MatchState =>
  tools.place(tools.place(state, first.instanceId, second.position), second.instanceId, first.position);

/** Segunda mitad: ya se ha elegido a quién. */
export const resolveLeaderChoice = (state: MatchState, decision: BoardDecision, piece: BoardPiece, tools: LeaderTools): MatchState => {
  const { owner, amount = 1 } = decision;
  switch (decision.reason) {
    case 'frost-anchor': {
      const covered = tools.shield(state, piece.instanceId, amount);
      return unitsOf(covered, rivalOf(owner)).filter((foe) => steps(foe.position, piece.position) === 1)
        .reduce((next, foe) => tools.freeze(next, foe.instanceId), covered);
    }
    case 'swap-first':
      return tools.ask(state, owner, { kind: 'ally', remaining: 1, optional: false, reason: 'swap-second', amount, actorPieceId: piece.instanceId, excludePieceId: piece.instanceId });
    case 'swap-second': {
      const first = state.board.find((candidate) => candidate.instanceId === decision.actorPieceId);
      if (!first) return state;
      const next = swapPlaces(state, first, piece, tools);
      // Viren cobra el pasaje al revés: a quien cruza, lo cura y lo cubre.
      return amount <= 0 ? next : [first, piece].reduce((current, { instanceId }) => tools.shield(tools.heal(current, instanceId, 3), instanceId, amount), next);
    }
    case 'shoreless':
      return editPiece(state, piece.instanceId, (unit) => ({ ...unit, movedThisTurn: false, attackedThisTurn: false, grantedKeywords: [...(unit.grantedKeywords ?? []), 'pierce'] }));
    case 'deep-root':
      return editPiece(state, piece.instanceId, (unit) => ({ ...unit, attackModifier: unit.attackModifier + amount }));
    case 'clay-bull':
      return tools.shield(editPiece(state, piece.instanceId, (unit) => ({ ...unit, grantedGuard: 'permanent' })), piece.instanceId, amount);
    case 'eclipse':
      return editPiece(state, piece.instanceId, (unit) => ({ ...unit, statuses: [...unit.statuses.filter((status) => status.kind !== 'hidden'), { kind: 'hidden', expiresOnTurn: state.turn + 2 }] }));
    case 'names': {
      let next = state;
      for (let count = 0; count < amount; count += 1) next = tools.gesta(next, piece.instanceId);
      return tools.shield(next, piece.instanceId, 3);
    }
    case 'evacuate': {
      const player = state.players[owner];
      let next: MatchState = { ...state, nextId: state.nextId + 1, board: state.board.filter((unit) => unit.instanceId !== piece.instanceId) };
      next = editPlayer(next, owner, { hand: [...player.hand, { instanceId: `${piece.instanceId}-ret-${state.nextId}`, cardId: piece.cardId, ...(piece.renacerSpent ? { renacerSpent: true } : {}) }] });
      for (const foe of unitsOf(next, rivalOf(owner)).filter((unit) => steps(unit.position, piece.position) === 1)) next = tools.damage(next, foe.instanceId, amount, owner);
      return next;
    }
    default: return state;
  }
};
