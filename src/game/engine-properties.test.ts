import { describe, expect, it } from 'vitest';
import { runAiTurn } from './ai';
import { BOARD_SIZE } from './board';
import { CARD_BY_ID } from './cards';
import { COMMANDER_BY_ID, STARTER_DECKS } from './decks';
import { applyAction, createMatch, decisionOptions, getValidDeploymentPositions, getValidMoves } from './engine';
import type { GameAction, MatchState, PlayerId, Position, SpellTarget } from './types';

/**
 * Mejora 148 · pruebas de propiedad del motor.
 *
 * `invariants.test.ts` mira el estado al final de cada turno de la IA. Aquí
 * se va más lejos: un agitador juega partidas con acciones al azar, muchas de
 * ellas ilegales a propósito (casillas imposibles, objetivos del bando
 * equivocado, el jugador que no tiene el turno…), y tras CADA acción comprueba
 * propiedades que el motor debe cumplir siempre:
 *
 * 1. Una acción rechazada no cambia nada.
 * 2. Una acción aceptada deja un estado legal (tablero, Vida, zonas, cifras).
 * 3. Las cartas de la partida nunca se evaporan ni se duplican.
 * 4. El turno nunca retrocede y solo cambia con «fin de turno», o al contestar
 *    lo que ese fin de turno haya dejado pendiente (escrutar, descartar).
 * 5. El motor es determinista: repetir las mismas acciones da el mismo estado.
 *
 * Corre con pocas partidas en el gate; con más a mano al tocar el motor:
 *
 *   PROP_GAMES=200 npx vitest run src/game/engine-properties.test.ts
 */

const GAMES = Number(process.env.PROP_GAMES ?? 26);
const STEPS = Number(process.env.PROP_STEPS ?? 500);

/** Generador con semilla: el mismo número reproduce exactamente la misma partida. */
const rng = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
type Rng = ReturnType<typeof rng>;
const pick = <T,>(random: Rng, list: readonly T[]): T | undefined => list.length ? list[Math.floor(random() * list.length)] : undefined;
const anyCell = (random: Rng): Position => ({ x: Math.floor(random() * (BOARD_SIZE + 2)) - 1, y: Math.floor(random() * (BOARD_SIZE + 2)) - 1 });

const anyTarget = (state: MatchState, random: Rng): SpellTarget => {
  const roll = random();
  if (roll < 0.15) return { kind: 'none' };
  if (roll < 0.3) return { kind: 'nexus', playerId: random() < 0.5 ? 'player' : 'ai' };
  const piece = pick(random, state.board);
  return piece ? { kind: 'piece', pieceId: random() < 0.05 ? 'no-existe' : piece.instanceId } : { kind: 'none' };
};

/**
 * Una acción al azar. Casi siempre del jugador con el turno y con piezas
 * reales, pero a menudo ilegal en algo: así se ejercitan tanto las reglas
 * como sus rechazos.
 */
const randomAction = (state: MatchState, random: Rng): GameAction => {
  const me: PlayerId = random() < 0.92 ? state.activePlayer : state.activePlayer === 'player' ? 'ai' : 'player';
  const player = state.players[me];
  const mine = state.board.filter((piece) => piece.owner === me);
  if (state.pendingSpark) {
    return { type: 'choose-spark', playerId: state.pendingSpark.owner, face: pick(random, state.pendingSpark.faces) ?? 'cara', target: random() < 0.5 ? anyTarget(state, random) : undefined };
  }
  const decision = state.pendingDecisions?.[0];
  if (decision) {
    const all = decisionOptions(state, decision);
    if (decision.kind === 'scry' && random() < 0.9) {
      const shuffled = all.map(({ pieceId }) => ({ id: pieceId!, key: random() })).sort((a, b) => a.key - b.key).map(({ id }) => id);
      const cut = Math.floor(random() * (shuffled.length + 1));
      return { type: 'resolve-choice', playerId: decision.owner, decisionId: decision.id, order: shuffled.slice(0, cut), bottom: shuffled.slice(random() < 0.1 ? 0 : cut) };
    }
    const option = pick(random, all);
    return { type: 'resolve-choice', playerId: decision.owner, decisionId: decision.id, ...(option ?? {}), ...(!option || random() < 0.1 ? { skip: true } : {}) };
  }
  const roll = random();
  if (roll < 0.06) return { type: 'end-turn', playerId: me };
  if (roll < 0.14) {
    const card = pick(random, player.hand);
    return { type: 'play-resource', playerId: me, cardInstanceId: card?.instanceId ?? 'no-existe' };
  }
  if (roll < 0.42) {
    const card = pick(random, player.hand);
    const definition = card ? CARD_BY_ID[card.cardId] : undefined;
    const deploys = definition && (definition.type === 'unit' || definition.type === 'structure') ? getValidDeploymentPositions(state, me) : [];
    const position = random() < 0.8 ? pick(random, deploys) ?? anyCell(random) : anyCell(random);
    return { type: 'play-card', playerId: me, cardInstanceId: card?.instanceId ?? 'no-existe', position,
      target: random() < 0.85 ? anyTarget(state, random) : undefined, offering: random() < 0.2 };
  }
  if (roll < 0.62) {
    const piece = pick(random, mine) ?? pick(random, state.board);
    if (!piece) return { type: 'end-turn', playerId: me };
    const to = random() < 0.8 ? pick(random, getValidMoves(state, piece.instanceId)) ?? anyCell(random) : anyCell(random);
    return { type: 'move', playerId: me, pieceId: piece.instanceId, to };
  }
  if (roll < 0.85) {
    const attacker = pick(random, mine);
    const defender = random() < 0.85 ? pick(random, state.board.filter((piece) => piece.owner !== me)) : pick(random, state.board);
    if (!attacker || !defender) return { type: 'attack-nexus', playerId: me, attackerId: attacker?.instanceId ?? 'no-existe' };
    return { type: 'attack-piece', playerId: me, attackerId: attacker.instanceId, defenderId: defender.instanceId };
  }
  if (roll < 0.92) return { type: 'attack-nexus', playerId: me, attackerId: pick(random, mine)?.instanceId ?? 'no-existe' };
  if (roll < 0.96) return { type: 'commander-power', playerId: me, target: anyTarget(state, random) };
  if (roll < 0.98) return { type: 'devour-ally', playerId: me, attackerId: pick(random, mine)?.instanceId ?? 'x', targetId: pick(random, mine)?.instanceId ?? 'y' };
  return { type: 'break-obstacle', playerId: me, attackerId: pick(random, mine)?.instanceId ?? 'x', position: anyCell(random) };
};

const allCards = (state: MatchState): string[] => [
  ...(['player', 'ai'] as const).flatMap((id) => {
    const player = state.players[id];
    return [...player.hand, ...player.deck, ...player.discard, ...player.resources].map((card) => card.instanceId);
  }),
  ...state.board.map((piece) => piece.instanceId),
  // Las hundidas (Väinämöinen, Marea) salen del tablero pero siguen en la partida.
  ...(state.sunkenUnits ?? []).map((unit) => unit.instanceId),
];

/** La carta de cada instancia, para reconocer una carta que vuelve con otra etiqueta. */
const cardOf = (state: MatchState): Map<string, string> => {
  const map = new Map<string, string>();
  for (const id of ['player', 'ai'] as const) {
    const player = state.players[id];
    for (const card of [...player.hand, ...player.deck, ...player.discard, ...player.resources]) map.set(card.instanceId, card.cardId);
  }
  for (const piece of state.board) map.set(piece.instanceId, piece.cardId);
  for (const unit of state.sunkenUnits ?? []) map.set(unit.instanceId, unit.cardId);
  return map;
};

/**
 * Algunas cartas vuelven a la mano con una etiqueta nueva (el poder de
 * Indrayani, Karma): la carta no se pierde, cambia de nombre interno. Se
 * acepta si por cada original que falta aparece una instancia nueva de la
 * misma carta; entonces la nueva pasa a ser la original.
 */
const followRenames = (before: MatchState, after: MatchState, originals: Set<string>) => {
  const was = cardOf(before);
  const now = cardOf(after);
  const fresh = [...now].filter(([id]) => !was.has(id));
  for (const id of [...originals]) {
    if (now.has(id)) continue;
    const index = fresh.findIndex(([, cardId]) => cardId === was.get(id));
    if (index < 0) continue;
    originals.delete(id);
    originals.add(fresh[index]![0]);
    fresh.splice(index, 1);
  }
};

/** Busca cualquier número que no sea finito (NaN, Infinity) en todo el estado. */
const brokenNumbers = (value: unknown, path = 'estado', found: string[] = []): string[] => {
  if (typeof value === 'number' && !Number.isFinite(value)) found.push(path);
  else if (Array.isArray(value)) value.forEach((entry, index) => brokenNumbers(entry, `${path}[${index}]`, found));
  else if (value && typeof value === 'object') for (const [key, entry] of Object.entries(value)) {
    if (key !== 'animations') brokenNumbers(entry, `${path}.${key}`, found);
  }
  return found;
};

/** Todo lo que un estado aceptado por el motor debe cumplir. Devuelve los problemas, no lanza. */
const violations = (state: MatchState, originals: ReadonlySet<string>): string[] => {
  const problems: string[] = [];
  const cells = new Set<string>();
  for (const piece of state.board) {
    const where = `${piece.cardId} en (${piece.position.x},${piece.position.y})`;
    if (piece.position.x < 0 || piece.position.y < 0 || piece.position.x >= BOARD_SIZE || piece.position.y >= BOARD_SIZE) problems.push(`${where}: fuera del tablero`);
    const cell = `${piece.position.x},${piece.position.y}`;
    if (cells.has(cell)) problems.push(`${where}: casilla compartida`);
    cells.add(cell);
    if (piece.currentHealth <= 0) problems.push(`${where}: en juego con ${piece.currentHealth} de Vida`);
    if (!CARD_BY_ID[piece.cardId]) problems.push(`${where}: carta desconocida`);
  }
  for (const id of ['player', 'ai'] as const) {
    const player = state.players[id];
    if (player.nexusHealth < 0) problems.push(`Nexo de ${id} en negativo (${player.nexusHealth})`);
    for (const card of [...player.hand, ...player.deck, ...player.discard]) if (!CARD_BY_ID[card.cardId]) problems.push(`${id}: carta desconocida ${card.cardId}`);
    if (!COMMANDER_BY_ID[player.commanderId]) problems.push(`${id}: comandante desconocido`);
  }
  const everything = allCards(state);
  if (new Set(everything).size !== everything.length) problems.push('una carta está en dos sitios a la vez');
  const present = new Set(everything);
  const lost = [...originals].filter((id) => !present.has(id));
  if (lost.length) problems.push(`cartas evaporadas: ${lost.slice(0, 4).join(', ')}`);
  const broken = brokenNumbers(state);
  if (broken.length) problems.push(`cifras rotas: ${broken.slice(0, 4).join(', ')}`);
  if (state.winner && state.phase !== 'finished') problems.push('hay ganador y la partida sigue');
  if (state.phase === 'finished' && !state.winner) problems.push('partida terminada sin ganador');
  if (state.winner) {
    const loser = state.winner === 'player' ? 'ai' : 'player';
    if (state.players[loser].nexusHealth !== 0) problems.push(`gana ${state.winner} con el Nexo rival a ${state.players[loser].nexusHealth}`);
  }
  for (const decision of state.pendingDecisions ?? []) if (decision.owner !== 'player' && decision.owner !== 'ai') problems.push('decisión sin dueño');
  return problems;
};

/** Contexto para depurar un problema: qué se hizo, qué estaba pendiente y dónde estaban las cartas perdidas. */
const explain = (before: MatchState, after: MatchState, action: GameAction): string => {
  const zoneOf = (state: MatchState, id: string) => {
    for (const owner of ['player', 'ai'] as const) for (const zone of ['hand', 'deck', 'discard', 'resources'] as const) {
      const found = state.players[owner][zone].find((card) => card.instanceId === id);
      if (found) return `${owner}.${zone}:${found.cardId}`;
    }
    const piece = state.board.find((unit) => unit.instanceId === id);
    return piece ? `tablero:${piece.cardId}` : 'ninguna';
  };
  const present = new Set(allCards(after));
  const lost = allCards(before).filter((id) => !present.has(id)).map((id) => zoneOf(before, id));
  const decision = before.pendingDecisions?.[0];
  const commander = 'playerId' in action && action.playerId ? before.players[action.playerId]?.commanderId : undefined;
  return `acción ${JSON.stringify(action)}${decision ? ` · decisión ${decision.kind}/${decision.reason ?? ''} de ${decision.sourceCardId}` : ''}`
    + `${action.type === 'commander-power' ? ` · comandante ${commander}` : ''} · perdidas antes en ${lost.join(', ')}`;
};

/** Huella del estado sin la cola de animaciones (que solo es presentación). */
const snapshot = (state: MatchState) => JSON.stringify({ ...state, animations: undefined });

interface GameLog {
  readonly seed: number;
  readonly start: MatchState;
  readonly actions: GameAction[];
  readonly end: MatchState;
  readonly accepted: number;
  readonly problems: string[];
}

/**
 * Una partida del agitador. Para llegar también a mesas llenas, cada medio
 * turno lo juega a veces la IA entera y a veces el azar.
 */
const fuzzGame = (seed: number): GameLog => {
  const random = rng(seed);
  const a = seed % STARTER_DECKS.length;
  const b = (a + 1 + (seed % (STARTER_DECKS.length - 1))) % STARTER_DECKS.length;
  const start = createMatch(STARTER_DECKS[a]!, STARTER_DECKS[b]!, seed * 7919);
  const originals = new Set(allCards(start));
  const actions: GameAction[] = [];
  const problems: string[] = [];
  let state = start;
  let accepted = 0;
  let sinceEnd = 0;
  for (let step = 0; step < STEPS && state.phase !== 'finished' && problems.length === 0; step += 1) {
    // La IA no deja rastro en `actions`: su turno se repite igual porque es determinista con el mismo estado.
    if (sinceEnd === 0 && random() < 0.35 && !state.pendingDecisions?.length && !state.pendingSpark) {
      const before = state;
      state = runAiTurn(state, state.activePlayer);
      followRenames(before, state, originals);
      actions.push({ type: 'draw', playerId: 'ia-turno' as PlayerId });
      for (const problem of violations(state, originals)) problems.push(`semilla ${seed}, turno de IA ${step}: ${problem}`);
      if (state.turn < before.turn) problems.push(`semilla ${seed}: el turno retrocede tras la IA`);
      continue;
    }
    const action = sinceEnd > 60 && !state.pendingDecisions?.length && !state.pendingSpark
      ? { type: 'end-turn', playerId: state.activePlayer } as const
      : randomAction(state, random);
    const before = state;
    const beforeSnapshot = snapshot(before);
    const result = applyAction(state, action);
    actions.push(action);
    const label = `semilla ${seed}, paso ${step} (${action.type})`;
    if (!result.ok) {
      if (snapshot(result.state) !== beforeSnapshot) problems.push(`${label}: rechazada pero cambia el estado (${result.error?.message})`);
      if (!result.error?.message) problems.push(`${label}: rechazada sin explicar por qué`);
      sinceEnd += 1;
      continue;
    }
    accepted += 1;
    state = result.state;
    followRenames(before, state, originals);
    for (const problem of violations(state, originals)) problems.push(`${label}: ${problem} · ${explain(before, state, action)}`);
    if (state.turn < before.turn) problems.push(`${label}: el turno retrocede`);
    if (action.type !== 'end-turn' && !before.endingTurn && state.turn !== before.turn && state.phase !== 'finished') problems.push(`${label}: el turno avanza sin terminarlo`);
    sinceEnd = action.type === 'end-turn' ? 0 : sinceEnd + 1;
  }
  return { seed, start, actions, end: state, accepted, problems };
};

/** Repite una partida registrada: mismas acciones desde el mismo inicio. */
const replay = (log: GameLog): MatchState => {
  let state = log.start;
  for (const action of log.actions) {
    if (action.type === 'draw' && action.playerId === ('ia-turno' as PlayerId)) { state = runAiTurn(state, state.activePlayer); continue; }
    state = applyAction(state, action).state;
  }
  return state;
};

describe('Mejora 148 · propiedades del motor', () => {
  const logs = Array.from({ length: GAMES }, (_, index) => fuzzGame(1000 + index));

  it('ninguna acción, legal o ilegal, deja el motor en un estado imposible', () => {
    expect(logs.flatMap((log) => log.problems)).toEqual([]);
  });

  it('el agitador juega de verdad: muchas acciones aceptadas y todas las facciones', () => {
    const accepted = logs.reduce((total, log) => total + log.accepted, 0);
    expect(accepted).toBeGreaterThan(GAMES * 40);
    const factions = new Set(logs.flatMap((log) => (['player', 'ai'] as const).map((id) => COMMANDER_BY_ID[log.start.players[id].commanderId]?.faction)));
    expect(factions.size).toBeGreaterThanOrEqual(Math.min(GAMES, STARTER_DECKS.length));
    // Y llega lejos: partidas que terminan y mesas con muchas piezas.
    const finished = logs.filter((log) => log.end.phase === 'finished').length;
    const deepest = Math.max(...logs.map((log) => log.end.turn));
    if (process.env.PROP_STATS) console.log(`[propiedades] ${GAMES} partidas · ${accepted} acciones aceptadas · ${finished} terminadas · turno máximo ${deepest}`);
    expect(finished).toBeGreaterThan(0);
    expect(deepest).toBeGreaterThan(10);
  });

  it('el motor es determinista: las mismas acciones dan el mismo estado', () => {
    for (const log of logs.slice(0, 8)) expect(snapshot(replay(log)), `semilla ${log.seed}`).toBe(snapshot(log.end));
  });

  it('crear una partida con la misma semilla da siempre la misma partida', () => {
    for (let seed = 1; seed <= 10; seed += 1) {
      const deck = STARTER_DECKS[seed % STARTER_DECKS.length]!;
      const rival = STARTER_DECKS[(seed + 5) % STARTER_DECKS.length]!;
      expect(snapshot(createMatch(deck, rival, seed))).toBe(snapshot(createMatch(deck, rival, seed)));
    }
  });
});
