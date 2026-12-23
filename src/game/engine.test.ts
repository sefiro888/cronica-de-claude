import { describe, expect, it } from 'vitest';
import { CARD_BY_ID } from './cards';
import { STARTER_DECKS } from './decks';
import {
  applyAction,
  clearAnimationQueue,
  createMatch,
  getValidAttacks,
  getValidMoves,
  mulliganOpeningHand,
  reorderTopCards,
  shiftAnimationQueue,
} from './engine';
import type {
  BoardPiece,
  CardInstance,
  FactionId,
  MatchState,
  PlayerId,
  Position,
  ResourceState,
} from './types';

/**
 * Partida de pruebas SIN terreno: estos tests colocan piezas en casillas
 * concretas y disparan en línea recta, así que unas ruinas repartidas por la
 * semilla romperían el caso por un motivo que no es el que se está probando.
 * El terreno tiene sus propios tests en `terrain.test.ts`.
 */
const freshMatch = (seed = 42): MatchState => ({ ...createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, seed), terrain: [] });

const handCard = (cardId: string, instanceId = `hand-${cardId}`): CardInstance => ({ cardId, instanceId });

const SOURCE_BY_FACTION: Record<FactionId, string> = {
  fury: 'fuente-furia',
  arcane: 'fuente-arcana',
  nature: 'fuente-naturaleza',
  order: 'fuente-orden',
  shadow: 'fuente-sombra',
  void: 'fuente-vacio',
  duna: 'fuente-duna',
  fimbul: 'fuente-fimbul',
  samsara: 'fuente-samsara',
  jade: 'fuente-jade',
  olimpo: 'fuente-olimpo',
  sol: 'fuente-sol',
  bestiario: 'fuente-bestiario',
  plaga: 'fuente-plaga',
  marea: 'fuente-marea',
  forja: 'fuente-forja',
  corsarios: 'corsarios-fuente-de-bruma',
  hongos: 'hongos-fuente-de-micelio',
  enanos: 'enanos-fuente-del-umbral',
  centauros: 'centauros-fuente-del-horizonte',
  minotauros: 'minotauros-fuente-del-laberinto',
  orcos: 'fuente-orcos',
  goblins: 'fuente-goblin', tercios: 'fuente-tercios', kalevala: 'fuente-kalevala', colosos: 'fuente-colosos',
  alba: 'fuente-alba', grillete: 'fuente-grillete',
};

const resources = (faction: FactionId, count: number, exhausted = false): readonly ResourceState[] =>
  Array.from({ length: count }, (_, index) => ({
    instanceId: `${faction}-mana-${index}`,
    cardId: SOURCE_BY_FACTION[faction],
    faction,
    exhausted,
  }));

const withPlayer = (
  state: MatchState,
  playerId: PlayerId,
  values: Partial<MatchState['players'][PlayerId]>,
): MatchState => ({
  ...state,
  players: {
    ...state.players,
    [playerId]: { ...state.players[playerId], ...values },
  },
});

const makePiece = (
  instanceId: string,
  cardId: string,
  owner: PlayerId,
  position: Position,
  options: Partial<BoardPiece> = {},
): BoardPiece => {
  const card = CARD_BY_ID[cardId]!;
  return {
    instanceId,
    cardId,
    owner,
    position,
    currentHealth: card.health ?? card.resistance ?? 1,
    attackModifier: 0,
    movedThisTurn: false,
    attackedThisTurn: false,
    enteredOnTurn: 0,
    statuses: [],
    ...options,
  };
};

describe('inicio, robo y mulligan', () => {
  it('crea manos reproducibles de diez cartas sin alterar los mazos definidos', () => {
    const first = freshMatch(90210);
    const second = freshMatch(90210);
    expect(first.players.player.hand).toEqual(second.players.player.hand);
    expect(first.players.ai.hand).toEqual(second.players.ai.hand);
    expect(first.players.player.hand).toHaveLength(10);
    expect(first.players.player.deck).toHaveLength(40);
    expect(first.players.ai.hand).toHaveLength(10);
    expect(first.players.ai.deck).toHaveLength(40);
    expect(first.players.player.nexusHealth).toBe(35);
    expect(first.players.ai.nexusHealth).toBe(35);
  });

  it('roba del tope y crea un evento sin mutar el estado anterior', () => {
    const state: MatchState = { ...freshMatch(), phase: 'draw' };
    const top = state.players.player.deck[0];
    const result = applyAction(state, { type: 'draw', playerId: 'player' });
    expect(result.ok).toBe(true);
    expect(result.state.players.player.hand.at(-1)).toEqual(top);
    expect(result.state.players.player.deck).toHaveLength(39);
    expect(result.state.phase).toBe('main');
    expect(result.state.animations.at(-1)?.type).toBe('draw');
    expect(state.players.player.hand).toHaveLength(10);
  });

  it('impide robar manualmente fuera de la fase de robo', () => {
    const state = freshMatch();
    const result = applyAction(state, { type: 'draw', playerId: 'player' });
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe('wrong-phase');
    expect(result.state.players.player.hand).toHaveLength(10);
  });

  it('sin mazo ni cementerio no añade cartas ni daña el Nexo', () => {
    const state: MatchState = { ...withPlayer(freshMatch(), 'player', { deck: [], nexusHealth: 24 }), phase: 'draw' };
    const first = applyAction(state, { type: 'draw', playerId: 'player' });
    expect(first.ok).toBe(true);
    expect(first.state.players.player.nexusHealth).toBe(24);
    expect(first.state.players.player.hand).toHaveLength(10); // no se añade carta alguna
    expect(first.state.winner).toBeUndefined();

    const second = applyAction({ ...first.state, activePlayer: 'player', phase: 'draw' }, { type: 'draw', playerId: 'player' });
    expect(second.state.players.player.nexusHealth).toBe(24); // sigue sin penalización, por más veces que se intente
  });

  it.each(['player', 'ai'] as const)('recicla el cementerio de %s con barajado reproducible y sin tocar las piezas ni las fuentes', (playerId) => {
    const discard = Array.from({ length: 8 }, (_, index) => handCard('sabueso-brasa', `fallen-${index}`));
    const base = withPlayer(freshMatch(), playerId, { deck: [], hand: [], discard, resources: resources('fury', 2) });
    const state: MatchState = { ...base, phase: 'draw', activePlayer: playerId,
      board: [makePiece('alive', 'sabueso-brasa', playerId, { x: 3, y: 4 })] };
    const first = applyAction(state, { type: 'draw', playerId });
    const replay = applyAction(state, { type: 'draw', playerId });
    expect(first.ok).toBe(true);
    expect(first.state).toEqual(replay.state);
    const after = first.state.players[playerId];
    expect(after.hand).toHaveLength(1);
    expect(after.deck).toHaveLength(7);
    expect(after.discard).toEqual([]);
    const recovered = [...after.hand, ...after.deck];
    expect(recovered.map((card) => card.instanceId).sort()).toEqual(discard.map((card) => card.instanceId).sort());
    expect(recovered).not.toEqual(discard);
    expect(first.state.board).toBe(state.board);
    expect(after.resources).toBe(state.players[playerId].resources);
    expect(first.state.players[playerId === 'player' ? 'ai' : 'player']).toBe(state.players[playerId === 'player' ? 'ai' : 'player']);
    expect(state.players[playerId].discard).toEqual(discard);
    expect(state.players[playerId].deck).toEqual([]);
    expect(first.state.animations.at(-1)?.targetId).toBe(after.hand[0]?.instanceId);
  });

  it('agota el mazo antes de reciclar y no rellena una mano vacía automáticamente', () => {
    const top = handCard('sabueso-brasa', 'last-in-deck');
    const fallen = handCard('gigante-magma', 'fallen');
    const state = withPlayer(freshMatch(), 'player', { hand: [], deck: [top], discard: [fallen] });
    const first = applyAction({ ...state, phase: 'draw' }, { type: 'draw', playerId: 'player' });
    expect(first.state.players.player.hand).toEqual([top]);
    expect(first.state.players.player.discard).toEqual([fallen]);
    const second = applyAction({ ...first.state, phase: 'draw' }, { type: 'draw', playerId: 'player' });
    expect(second.state.players.player.hand).toEqual([top, fallen]);
    expect(second.state.players.player.discard).toEqual([]);
    expect(second.state.players.player.deck).toEqual([]);
  });

  it('un efecto de robo múltiple cruza el final del mazo sin duplicar la unidad que lo provoca', () => {
    const archive = handCard('archivo-viviente', 'archive');
    const top = handCard('fuente-arcana', 'last');
    const fallen = handCard('eco-cronomante', 'used-spell');
    const state = withPlayer(freshMatch(), 'player', { hand: [archive], deck: [top], discard: [fallen], resources: resources('arcane', 6) });
    const result = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: archive.instanceId, position: { x: 3, y: 7 } });
    expect(result.ok).toBe(true);
    expect(result.state.players.player.hand).toEqual([top, fallen]);
    expect(result.state.players.player.deck).toEqual([]);
    expect(result.state.players.player.discard).toEqual([]);
    expect(result.state.board.map((piece) => piece.instanceId)).toEqual([archive.instanceId]);
    expect(result.state.players.player.resources).toHaveLength(6);
  });

  it('permite reciclar durante varios ciclos conservando las mismas instancias', () => {
    const cards = Array.from({ length: 3 }, (_, index) => handCard('sabueso-brasa', `reused-${index}`));
    let state = withPlayer(freshMatch(), 'player', { hand: [], deck: [], discard: cards });
    for (let cycle = 0; cycle < 3; cycle += 1) {
      for (let draw = 0; draw < cards.length; draw += 1) {
        const result = applyAction({ ...state, phase: 'draw' }, { type: 'draw', playerId: 'player' });
        expect(result.ok).toBe(true);
        state = result.state;
      }
      expect(state.players.player.hand.map((card) => card.instanceId).sort()).toEqual(cards.map((card) => card.instanceId).sort());
      expect(state.players.player.deck).toEqual([]);
      state = withPlayer(state, 'player', { hand: [], discard: state.players.player.hand });
    }
  });

  it('el cambio de turno recicla el cementerio rival y roba solamente una carta', () => {
    const cards = [handCard('fuente-arcana', 'used-source'), handCard('eco-cronomante', 'used-echo')];
    const state = withPlayer(freshMatch(), 'ai', { hand: [], deck: [], discard: cards });
    const result = applyAction(state, { type: 'end-turn', playerId: 'player' });
    expect(result.ok).toBe(true);
    expect(result.state.activePlayer).toBe('ai');
    expect(result.state.players.ai.hand).toHaveLength(1);
    expect(result.state.players.ai.deck).toHaveLength(1);
    expect(result.state.players.ai.discard).toEqual([]);
    expect([...result.state.players.ai.hand, ...result.state.players.ai.deck].map((card) => card.instanceId).sort()).toEqual(cards.map((card) => card.instanceId).sort());
  });

  it('una carta infectada recuperada genera otro zombi sin duplicar el anterior', () => {
    const victim = makePiece('recycled-victim', 'sabueso-brasa', 'ai', { x: 3, y: 2 },
      { statuses: [{ kind: 'infected', infectorId: 'player' }] });
    const initial: MatchState = { ...freshMatch(), board: [makePiece('attacker', 'gigante-magma', 'player', { x: 3, y: 3 }), victim] };
    const first = applyAction(initial, { type: 'attack-piece', playerId: 'player', attackerId: 'attacker', defenderId: victim.instanceId });
    expect(first.ok).toBe(true);
    // La misma carta vuelve a entrar tras recuperarse; su primer zombi sigue vivo.
    const returned: MatchState = { ...withPlayer(first.state, 'ai', { discard: [] }),
      board: [...first.state.board.map((piece) => ({ ...piece, attackedThisTurn: false })), { ...victim, position: { x: 4, y: 3 } }] };
    const second = applyAction(returned, { type: 'attack-piece', playerId: 'player', attackerId: 'attacker', defenderId: victim.instanceId });
    expect(second.ok).toBe(true);
    const zombies = second.state.board.filter((piece) => piece.cardId === 'zombi-contagiado');
    expect(zombies).toHaveLength(2);
    expect(new Set(zombies.map((piece) => piece.instanceId)).size).toBe(2);
    expect(second.state.players.ai.discard.map((card) => card.instanceId)).toEqual([victim.instanceId]);
  });

  it.each(['player', 'ai'] as const)('permite cambiar las diez cartas iniciales de %s conservando las 50 instancias', (playerId) => {
    const state = freshMatch();
    const result = mulliganOpeningHand(state, playerId, state.players[playerId].hand.map((card) => card.instanceId));
    expect(result.ok).toBe(true);
    expect(result.state.players[playerId].hand).toHaveLength(10);
    expect(result.state.players[playerId].deck).toHaveLength(40);
    expect(new Set([...result.state.players[playerId].hand, ...result.state.players[playerId].deck].map((card) => card.instanceId)).size).toBe(50);
  });

  it('el robo automático de endTurn con el mazo vacío tampoco daña el Nexo ni termina la partida', () => {
    const state: MatchState = withPlayer(freshMatch(), 'ai', { deck: [], nexusHealth: 1 });
    const result = applyAction(state, { type: 'end-turn', playerId: 'player' });
    expect(result.ok).toBe(true);
    expect(result.state.players.ai.nexusHealth).toBe(1);
    expect(result.state.winner).toBeUndefined();
    expect(result.state.phase).not.toBe('finished');
  });

  it('hace mulligan determinista y conserva las 50 instancias', () => {
    const state = freshMatch(7);
    const selected = state.players.player.hand.slice(0, 2).map((card) => card.instanceId);
    const one = mulliganOpeningHand(state, 'player', selected);
    const two = mulliganOpeningHand(state, 'player', selected);
    expect(one.ok).toBe(true);
    expect(one.state.players.player.hand).toEqual(two.state.players.player.hand);
    expect(one.state.players.player.hand).toHaveLength(10);
    const allIds = [...one.state.players.player.hand, ...one.state.players.player.deck].map((card) => card.instanceId);
    expect(new Set(allIds).size).toBe(50);
    expect(mulliganOpeningHand(one.state, 'player', []).ok).toBe(false);
  });

  it('el mulligan del rival sigue disponible aunque el turno global ya haya avanzado (bug de PvP)', () => {
    // `state.turn` es un contador COMPARTIDO: al terminar el turno 1 de
    // 'player', pasa a ser el turno 2 — el primer turno de 'ai' — pero eso no
    // debe cerrarle a 'ai' su propia ventana de mulligan, que depende de SU
    // estado (no ha jugado nada, no tiene fichas, no lo ha tomado ya), no del
    // número de turno global.
    let state = freshMatch();
    const ended = applyAction(state, { type: 'end-turn', playerId: 'player' });
    expect(ended.ok).toBe(true);
    state = ended.state;
    expect(state.turn).toBe(2);
    const selected = state.players.ai.hand.slice(0, 1).map((card) => card.instanceId);
    const result = mulliganOpeningHand(state, 'ai', selected);
    expect(result.ok).toBe(true);
    expect(result.state.players.ai.mulliganTaken).toBe(true);
  });

  it('aplica el orden elegido a las cartas observadas por escrutinio', () => {
    const state = freshMatch();
    const top = state.players.player.deck.slice(0, 2);
    const reversed = [...top].reverse().map((card) => card.instanceId);
    const result = reorderTopCards(state, 'player', reversed);
    expect(result.ok).toBe(true);
    expect(result.state.players.player.deck.slice(0, 2).map((card) => card.instanceId)).toEqual(reversed);
    expect(reorderTopCards(state, 'player', ['inventada']).ok).toBe(false);
  });
});

describe('fuentes y despliegue', () => {
  it('juega una sola fuente por turno en una zona separada', () => {
    let state = freshMatch();
    state = withPlayer(state, 'player', {
      hand: [handCard('fuente-furia', 'source-1'), handCard('fuente-furia', 'source-2')],
    });
    const first = applyAction(state, { type: 'play-resource', playerId: 'player', cardInstanceId: 'source-1' });
    expect(first.ok).toBe(true);
    expect(first.state.players.player.resources).toHaveLength(1);
    expect(first.state.players.player.resources[0]?.exhausted).toBe(false);
    expect(first.state.board).toHaveLength(0);
    const second = applyAction(first.state, { type: 'play-resource', playerId: 'player', cardInstanceId: 'source-2' });
    expect(second.ok).toBe(false);
    expect(second.error?.code).toBe('resource-already-played');
  });

  it('rechaza costes impagables sin modificar la partida', () => {
    let state = freshMatch();
    state = withPlayer(state, 'player', {
      hand: [handCard('berserker-ignivoro', 'berserker')],
      resources: resources('fury', 2),
    });
    const result = applyAction(state, {
      type: 'play-card', playerId: 'player', cardInstanceId: 'berserker', position: { x: 2, y: 7 },
    });
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe('insufficient-mana');
    expect(result.state).toBe(state);
    expect(state.players.player.resources.every((entry) => !entry.exhausted)).toBe(true);
  });

  it('paga, agota maná e invoca una unidad solo en la fila propia', () => {
    let state = freshMatch();
    state = withPlayer(state, 'player', {
      hand: [handCard('sabueso-brasa', 'hound'), handCard('sabueso-brasa', 'reserva')],
      resources: resources('fury', 1),
    });
    const invalid = applyAction(state, {
      type: 'play-card', playerId: 'player', cardInstanceId: 'hound', position: { x: 2, y: 3 },
    });
    expect(invalid.ok).toBe(false);
    const result = applyAction(state, {
      type: 'play-card', playerId: 'player', cardInstanceId: 'hound', position: { x: 2, y: 7 },
    });
    expect(result.ok).toBe(true);
    expect(result.state.board[0]).toMatchObject({ cardId: 'sabueso-brasa', currentHealth: 1, position: { x: 2, y: 7 } });
    expect(result.state.players.player.resources[0]?.exhausted).toBe(true);
    expect(result.state.animations.map((event) => event.type)).toEqual(['mana-flow', 'summon']);
  });

  it('Forja Carmesí potencia solo la primera unidad aunque esa unidad sea destruida', () => {
    let state: MatchState = {
      ...freshMatch(),
      board: [makePiece('forge', 'forja-carmesi', 'player', { x: 0, y: 7 })],
    };
    state = withPlayer(state, 'player', {
      hand: [handCard('sabueso-brasa', 'first'), handCard('sabueso-brasa', 'second')],
      resources: resources('fury', 2),
    });
    const first = applyAction(state, {
      type: 'play-card', playerId: 'player', cardInstanceId: 'first', position: { x: 1, y: 7 },
    });
    expect(first.ok).toBe(true);
    expect(first.state.board.find((piece) => piece.instanceId === 'first')?.attackModifier).toBe(1);
    const afterDestruction: MatchState = {
      ...first.state,
      board: first.state.board.filter((piece) => piece.instanceId !== 'first'),
      players: {
        ...first.state.players,
        player: {
          ...first.state.players.player,
          resources: first.state.players.player.resources.map((entry) => ({ ...entry, exhausted: false })),
        },
      },
    };
    const second = applyAction(afterDestruction, {
      type: 'play-card', playerId: 'player', cardInstanceId: 'second', position: { x: 2, y: 7 },
    });
    expect(second.ok).toBe(true);
    expect(second.state.board.find((piece) => piece.instanceId === 'second')?.attackModifier).toBe(0);
  });

  it('permite desplegar junto a una unidad propia que ya lleva un turno en el tablero, incluida diagonal', () => {
    let state: MatchState = {
      ...freshMatch(),
      turn: 3,
      board: [makePiece('vet', 'sabueso-brasa', 'player', { x: 3, y: 3 }, { enteredOnTurn: 1 })],
    };
    state = withPlayer(state, 'player', {
      hand: [handCard('sabueso-brasa', 'reinforcement')],
      resources: resources('fury', 1),
    });
    // Diagonal (3,3) -> (4,4): no es adyacencia ortogonal, pero sí cuenta.
    const result = applyAction(state, {
      type: 'play-card', playerId: 'player', cardInstanceId: 'reinforcement', position: { x: 4, y: 4 },
    });
    expect(result.ok).toBe(true);
    expect(result.state.board.find((piece) => piece.instanceId === 'reinforcement')?.position).toEqual({ x: 4, y: 4 });
  });

  it('no deja usar de ancla una unidad recién desplegada este mismo turno sin haber actuado', () => {
    let state: MatchState = {
      ...freshMatch(),
      turn: 3,
      board: [makePiece('fresh', 'sabueso-brasa', 'player', { x: 3, y: 3 }, { enteredOnTurn: 3 })],
    };
    state = withPlayer(state, 'player', {
      hand: [handCard('sabueso-brasa', 'reinforcement')],
      resources: resources('fury', 1),
    });
    const result = applyAction(state, {
      type: 'play-card', playerId: 'player', cardInstanceId: 'reinforcement', position: { x: 4, y: 4 },
    });
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe('out-of-bounds');
  });

  it('una unidad desplegada este turno SÍ sirve de ancla si ya ha atacado o movido (p. ej. con Impulso)', () => {
    let state: MatchState = {
      ...freshMatch(),
      turn: 3,
      board: [makePiece('haste', 'sabueso-brasa', 'player', { x: 3, y: 3 }, { enteredOnTurn: 3, attackedThisTurn: true })],
    };
    state = withPlayer(state, 'player', {
      hand: [handCard('sabueso-brasa', 'reinforcement')],
      resources: resources('fury', 1),
    });
    const result = applyAction(state, {
      type: 'play-card', playerId: 'player', cardInstanceId: 'reinforcement', position: { x: 4, y: 4 },
    });
    expect(result.ok).toBe(true);
  });

  it('las unidades rivales adyacentes no sirven de ancla para desplegar', () => {
    let state: MatchState = {
      ...freshMatch(),
      turn: 3,
      board: [makePiece('enemy-vet', 'centinela-cristal', 'ai', { x: 4, y: 4 }, { enteredOnTurn: 1 })],
    };
    state = withPlayer(state, 'player', {
      hand: [handCard('sabueso-brasa', 'reinforcement')],
      resources: resources('fury', 1),
    });
    const result = applyAction(state, {
      type: 'play-card', playerId: 'player', cardInstanceId: 'reinforcement', position: { x: 3, y: 3 },
    });
    expect(result.ok).toBe(false);
  });
});

describe('movimiento táctico', () => {
  it('permite movimiento ortogonal, una sola vez y sin atravesar ocupantes', () => {
    let state: MatchState = {
      ...freshMatch(),
      board: [
        makePiece('runner', 'lancera-magma', 'player', { x: 2, y: 2 }),
        makePiece('blocker', 'centinela-cristal', 'ai', { x: 2, y: 3 }),
      ],
    };
    expect(getValidMoves(state, 'runner')).not.toContainEqual({ x: 2, y: 7 });
    expect(getValidMoves(state, 'runner')).toContainEqual({ x: 1, y: 2 });
    const moved = applyAction(state, { type: 'move', playerId: 'player', pieceId: 'runner', to: { x: 1, y: 2 } });
    expect(moved.ok).toBe(true);
    state = moved.state;
    const twice = applyAction(state, { type: 'move', playerId: 'player', pieceId: 'runner', to: { x: 0, y: 2 } });
    expect(twice.ok).toBe(false);
    expect(twice.error?.code).toBe('cannot-move');
  });

  it('aplica mareo de invocación y la excepción Impulso', () => {
    const state: MatchState = {
      ...freshMatch(),
      board: [
        makePiece('normal', 'berserker-ignivoro', 'player', { x: 1, y: 7 }, { enteredOnTurn: 1 }),
        makePiece('impulse', 'sabueso-brasa', 'player', { x: 3, y: 7 }, { enteredOnTurn: 1 }),
      ],
    };
    expect(getValidMoves(state, 'normal')).toEqual([]);
    expect(getValidMoves(state, 'impulse')).toContainEqual({ x: 3, y: 6 });
  });
});

describe('combate, daño y destrucción', () => {
  it('aplica la bonificación del Berserker, destruye y descarta al objetivo', () => {
    const state: MatchState = {
      ...freshMatch(),
      board: [
        makePiece('berserker', 'berserker-ignivoro', 'player', { x: 2, y: 2 }),
        makePiece('target', 'centinela-cristal', 'ai', { x: 2, y: 1 }, { currentHealth: 4 }),
      ],
    };
    const result = applyAction(state, {
      type: 'attack-piece', playerId: 'player', attackerId: 'berserker', defenderId: 'target',
    });
    expect(result.ok).toBe(true);
    expect(result.state.board.some((piece) => piece.instanceId === 'target')).toBe(false);
    expect(result.state.players.ai.discard).toContainEqual({ instanceId: 'target', cardId: 'centinela-cristal' });
    expect(result.state.players.player.stats.damageDealt).toBe(4);
    // Combate cuerpo a cuerpo mutuo: aunque el Centinela muere, alcanza a devolver
    // su propio Ataque (1) al Berserker antes de ser destruido — de ahí el segundo "damage".
    expect(result.state.animations.map((event) => event.type)).toEqual(['attack', 'damage', 'destroy', 'damage']);
    expect(result.state.board.find((piece) => piece.instanceId === 'berserker')?.currentHealth)
      .toBe((CARD_BY_ID['berserker-ignivoro']!.health ?? 0) - 1);
  });

  it('el daño que sobra al rematar no suma al daño causado', () => {
    const state: MatchState = {
      ...freshMatch(),
      board: [
        makePiece('berserker', 'berserker-ignivoro', 'player', { x: 2, y: 2 }),
        makePiece('target', 'centinela-cristal', 'ai', { x: 2, y: 1 }, { currentHealth: 1 }),
      ],
    };
    const result = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'berserker', defenderId: 'target' });
    expect(result.ok).toBe(true);
    expect(result.state.players.player.stats.damageDealt).toBe(1);
  });

  it('el combate cuerpo a cuerpo (Alcance 1) es mutuo: la defensora también daña al atacante', () => {
    const state: MatchState = {
      ...freshMatch(),
      board: [
        makePiece('atacante', 'gigante-magma', 'player', { x: 2, y: 2 }),
        makePiece('defensora', 'sabueso-brasa', 'ai', { x: 2, y: 3 }, { currentHealth: 5 }),
      ],
    };
    const result = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'atacante', defenderId: 'defensora' });
    expect(result.ok).toBe(true);
    // Gigante de Magma (ATQ 5) deja a la defensora (5 vida) en 0: destruida.
    expect(result.state.board.some((piece) => piece.instanceId === 'defensora')).toBe(false);
    // Sabueso de Brasa (ATQ 2) devuelve 2 de daño al Gigante (6 de vida) antes de morir.
    expect(result.state.board.find((piece) => piece.instanceId === 'atacante')?.currentHealth).toBe(4);
  });

  it('un ataque a distancia (Alcance 2+) no recibe contragolpe', () => {
    const state: MatchState = {
      ...freshMatch(),
      board: [
        makePiece('mago', 'mago-celestial', 'player', { x: 2, y: 0 }),
        makePiece('defensora', 'gigante-magma', 'ai', { x: 2, y: 2 }, { currentHealth: 10 }),
      ],
    };
    const result = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'mago', defenderId: 'defensora' });
    expect(result.ok).toBe(true);
    // Mago Celestial (Alcance 3, ataca desde distancia 2) no recibe contragolpe:
    // sigue con su vida máxima intacta.
    expect(result.state.board.find((piece) => piece.instanceId === 'mago')?.currentHealth)
      .toBe(CARD_BY_ID['mago-celestial']!.health);
  });

  it('atacar una estructura (sin Ataque) tampoco causa contragolpe', () => {
    const state: MatchState = {
      ...freshMatch(),
      board: [
        makePiece('atacante', 'sabueso-brasa', 'player', { x: 2, y: 2 }),
        makePiece('muro', 'altar-combustion', 'ai', { x: 2, y: 3 }),
      ],
    };
    const result = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'atacante', defenderId: 'muro' });
    expect(result.ok).toBe(true);
    expect(result.state.board.find((piece) => piece.instanceId === 'atacante')?.currentHealth)
      .toBe(CARD_BY_ID['sabueso-brasa']!.health);
  });

  it('un intercambio cuerpo a cuerpo puede matar a las dos piezas a la vez', () => {
    const state: MatchState = {
      ...freshMatch(),
      board: [
        makePiece('atacante', 'sabueso-brasa', 'player', { x: 2, y: 2 }, { currentHealth: 1 }),
        makePiece('defensora', 'sabueso-tumba', 'ai', { x: 2, y: 3 }, { currentHealth: 1 }),
      ],
    };
    const result = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'atacante', defenderId: 'defensora' });
    expect(result.ok).toBe(true);
    expect(result.state.board.some((piece) => piece.instanceId === 'atacante')).toBe(false);
    expect(result.state.board.some((piece) => piece.instanceId === 'defensora')).toBe(false);
  });

  it('respeta alcance y bloqueos de línea', () => {
    const clear: MatchState = {
      ...freshMatch(),
      board: [
        makePiece('weaver', 'tejedora-escarcha', 'player', { x: 2, y: 2 }),
        makePiece('target', 'sabueso-brasa', 'ai', { x: 2, y: 0 }),
      ],
    };
    expect(getValidAttacks(clear, 'weaver').pieceIds).toContain('target');
    const blocked: MatchState = {
      ...clear,
      board: [...clear.board, makePiece('wall', 'altar-combustion', 'player', { x: 2, y: 1 })],
    };
    expect(getValidAttacks(blocked, 'weaver').pieceIds).not.toContain('target');
  });

  it('gana al reducir el Nexo enemigo a cero', () => {
    let state: MatchState = {
      ...freshMatch(),
      board: [makePiece('dragon', 'dragon-caldera', 'player', { x: 2, y: 0 })],
    };
    state = withPlayer(state, 'ai', { nexusHealth: 7 });
    expect(getValidAttacks(state, 'dragon').canAttackNexus).toBe(true);
    const result = applyAction(state, { type: 'attack-nexus', playerId: 'player', attackerId: 'dragon' });
    expect(result.ok).toBe(true);
    expect(result.state.players.ai.nexusHealth).toBe(0);
    expect(result.state.winner).toBe('player');
    expect(result.state.phase).toBe('finished');
    expect(result.state.animations.at(-1)?.type).toBe('victory');
  });
});

describe('palabras clave: Volador y Guardia', () => {
  it('Volador ignora las piezas del camino al moverse', () => {
    const state: MatchState = {
      ...freshMatch(),
      board: [
        // Águila Celestial (volador, movimiento 2) con una pieza en su columna.
        makePiece('flyer', 'aguila-celestial', 'player', { x: 2, y: 5 }),
        makePiece('wallA', 'oso-forestal', 'player', { x: 2, y: 4 }),
        // Sabueso (terrestre, movimiento 2) con un bloqueo idéntico como control.
        makePiece('ground', 'sabueso-brasa', 'player', { x: 5, y: 5 }),
        makePiece('wallB', 'oso-forestal', 'player', { x: 5, y: 4 }),
      ],
    };
    expect(getValidMoves(state, 'flyer')).toContainEqual({ x: 2, y: 3 });
    expect(getValidMoves(state, 'ground')).not.toContainEqual({ x: 5, y: 3 });
  });

  it('Guardia obliga a atacarlo antes que a otras piezas', () => {
    const state: MatchState = {
      ...freshMatch(),
      board: [
        makePiece('attacker', 'sabueso-brasa', 'player', { x: 3, y: 3 }),
        makePiece('guard', 'guardian-robledal', 'ai', { x: 2, y: 3 }),
        makePiece('other', 'sabueso-brasa', 'ai', { x: 4, y: 3 }),
      ],
    };
    const attacks = getValidAttacks(state, 'attacker');
    expect(attacks.pieceIds).toContain('guard');
    expect(attacks.pieceIds).not.toContain('other');
  });

  it('Guardia protege el Nexo enemigo mientras esté adyacente', () => {
    const attacker = makePiece('striker', 'sabueso-brasa', 'player', { x: 4, y: 0 });
    const free: MatchState = { ...freshMatch(), board: [attacker] };
    expect(getValidAttacks(free, 'striker').canAttackNexus).toBe(true);
    const guarded: MatchState = {
      ...freshMatch(),
      board: [attacker, makePiece('guard', 'guardian-robledal', 'ai', { x: 4, y: 1 })],
    };
    expect(getValidAttacks(guarded, 'striker').canAttackNexus).toBe(false);
  });
});

describe('efectos de cartas principales', () => {
  it('el Dragón de la Caldera hace 2 de daño a todas las cartas adyacentes al entrar', () => {
    let state: MatchState = {
      ...freshMatch(),
      board: [
        makePiece('enemy', 'centinela-cristal', 'ai', { x: 1, y: 7 }),
        makePiece('ally', 'berserker-ignivoro', 'player', { x: 3, y: 7 }),
      ],
    };
    state = withPlayer(state, 'player', {
      hand: [handCard('dragon-caldera', 'dragon-hand')], resources: resources('fury', 7),
    });
    const result = applyAction(state, {
      type: 'play-card', playerId: 'player', cardInstanceId: 'dragon-hand', position: { x: 2, y: 7 },
    });
    expect(result.ok).toBe(true);
    expect(result.state.board.find((piece) => piece.instanceId === 'enemy')?.currentHealth).toBe(1);
    expect(result.state.board.find((piece) => piece.instanceId === 'ally')?.currentHealth).toBe(1);
  });

  it('Lluvia de Ceniza daña y deja la casilla abrasada', () => {
    let state: MatchState = {
      ...freshMatch(),
      board: [makePiece('victim', 'centinela-cristal', 'ai', { x: 2, y: 2 })],
    };
    state = withPlayer(state, 'player', {
      hand: [handCard('lluvia-ceniza', 'ash'), handCard('fuente-furia', 'discard-me')], resources: resources('fury', 3),
    });
    const result = applyAction(state, {
      type: 'play-card', playerId: 'player', cardInstanceId: 'ash', target: { kind: 'piece', pieceId: 'victim' },
    });
    expect(result.ok).toBe(true);
    expect(result.state.board[0]?.currentHealth).toBe(1);
    expect(result.state.tileEffects).toContainEqual(expect.objectContaining({
      kind: 'scorched', position: { x: 2, y: 2 }, sourceOwner: 'player',
    }));
    expect(result.state.players.player.discard[0]?.cardId).toBe('lluvia-ceniza');
  });

  it('Prisión Glacial impide moverse y atacar durante el siguiente turno del objetivo', () => {
    let state: MatchState = {
      ...freshMatch(),
      board: [
        makePiece('frozen', 'centinela-cristal', 'ai', { x: 2, y: 2 }),
        makePiece('enemy', 'sabueso-brasa', 'player', { x: 2, y: 3 }),
      ],
    };
    state = withPlayer(state, 'player', {
      hand: [handCard('prision-glacial', 'prison')], resources: resources('arcane', 2),
    });
    const cast = applyAction(state, {
      type: 'play-card', playerId: 'player', cardInstanceId: 'prison', target: { kind: 'piece', pieceId: 'frozen' },
    });
    expect(cast.ok).toBe(true);
    const aiTurn = applyAction(cast.state, { type: 'end-turn', playerId: 'player' });
    expect(aiTurn.ok).toBe(true);
    expect(getValidMoves(aiTurn.state, 'frozen')).toEqual([]);
    expect(getValidAttacks(aiTurn.state, 'frozen').pieceIds).toEqual([]);
  });

  it('Cometa Arcano inflige 6 a un objetivo congelado', () => {
    let state: MatchState = {
      ...freshMatch(),
      board: [makePiece('victim', 'dragon-caldera', 'ai', { x: 2, y: 2 }, {
        currentHealth: 6,
        statuses: [{ kind: 'frozen', expiresOnTurn: 99 }],
      })],
    };
    state = withPlayer(state, 'player', {
      hand: [handCard('cometa-arcano', 'comet')], resources: resources('arcane', 5),
    });
    const result = applyAction(state, {
      type: 'play-card', playerId: 'player', cardInstanceId: 'comet', target: { kind: 'piece', pieceId: 'victim' },
    });
    expect(result.ok).toBe(true);
    expect(result.state.board).toHaveLength(0);
    expect(result.state.players.ai.discard.at(-1)?.cardId).toBe('dragon-caldera');
    expect(result.state.players.player.stats.damageDealt).toBe(6);
  });

  it('Centinela anuncia el escrutinio y Torre del Horizonte filtra una vez por turno', () => {
    const summonState = withPlayer(freshMatch(), 'player', {
      hand: [handCard('centinela-cristal', 'sentinel')], resources: resources('arcane', 2),
    });
    const summoned = applyAction(summonState, {
      type: 'play-card', playerId: 'player', cardInstanceId: 'sentinel', position: { x: 2, y: 7 },
    });
    expect(summoned.ok).toBe(true);
    expect(summoned.state.animations.some((event) => event.effectId === 'scry-top-cards' && event.amount === 2)).toBe(true);

    let state: MatchState = {
      ...freshMatch(),
      board: [
        makePiece('tower', 'torre-horizonte', 'player', { x: 0, y: 7 }),
        makePiece('victim', 'centinela-cristal', 'ai', { x: 2, y: 2 }),
      ],
    };
    state = withPlayer(state, 'player', {
      hand: [handCard('lluvia-ceniza', 'ash'), handCard('fuente-furia', 'discard-me')],
      // La que se roba es de acción: con solo fuentes en la mano entraría la mano nueva.
      deck: [handCard('sabueso-brasa', 'robada'), ...state.players.player.deck.slice(1)],
      resources: resources('fury', 3),
    });
    const deckBefore = state.players.player.deck.length;
    const cast = applyAction(state, {
      type: 'play-card', playerId: 'player', cardInstanceId: 'ash', target: { kind: 'piece', pieceId: 'victim' },
    });
    expect(cast.ok).toBe(true);
    expect(cast.state.players.player.towerLootUsedThisTurn).toBe(true);
    expect(cast.state.players.player.deck).toHaveLength(deckBefore - 1);
    expect(cast.state.players.player.discard).toHaveLength(2);
    expect(cast.state.players.player.discard.some((card) => card.instanceId === 'discard-me')).toBe(true);
    expect(cast.state.players.player.hand).toHaveLength(1);
    expect(cast.state.animations.some((event) => event.effectId === 'horizon-loot')).toBe(true);
  });
});

describe('habilidades de comandante', () => {
  it('Verdania da +1 Vida a cada unidad aliada que entra en juego', () => {
    let state = freshMatch();
    state = withPlayer(state, 'player', {
      commanderId: 'verdania-guardiana-raices',
      hand: [handCard('ciervo-sagrado', 'deer')],
      resources: resources('nature', 2),
    });
    const result = applyAction(state, {
      type: 'play-card', playerId: 'player', cardInstanceId: 'deer', position: { x: 3, y: 7 },
    });
    expect(result.ok).toBe(true);
    // El Ciervo Sagrado tiene 2 de vida base.
    expect(result.state.board[0]?.currentHealth).toBe(3);
    expect(result.state.animations.some((event) => event.effectId === 'commander-nature-aura')).toBe(true);
  });

  it('Asterin otorga escudo preventivo 1 que absorbe el primer daño', () => {
    let state = freshMatch();
    state = withPlayer(state, 'player', {
      commanderId: 'asterin-protector-luz',
      hand: [handCard('aguila-celestial', 'eagle')],
      resources: resources('order', 3),
    });
    const deployed = applyAction(state, {
      type: 'play-card', playerId: 'player', cardInstanceId: 'eagle', position: { x: 3, y: 7 },
    });
    expect(deployed.ok).toBe(true);
    expect(deployed.state.board[0]?.statuses).toContainEqual({ kind: 'shielded', amount: 1 });

    // Un ataque enemigo de 2 solo debe restar 1 tras consumir el escudo.
    const combat: MatchState = {
      ...deployed.state,
      activePlayer: 'ai',
      board: [
        { ...deployed.state.board[0]!, position: { x: 3, y: 1 } },
        makePiece('ai-attacker', 'sabueso-brasa', 'ai', { x: 3, y: 0 }),
      ],
    };
    const attack = applyAction(combat, {
      type: 'attack-piece', playerId: 'ai', attackerId: 'ai-attacker', defenderId: 'eagle',
    });
    expect(attack.ok).toBe(true);
    const eagle = attack.state.board.find((piece) => piece.instanceId === 'eagle');
    // Águila 2 de vida, Sabueso 2 de ataque: el escudo absorbe 1, quedan 1.
    expect(eagle?.currentHealth).toBe(1);
    expect(eagle?.statuses.some((status) => status.kind === 'shielded')).toBe(false);
  });

  it('Malachar drena 1 Vida del Nexo enemigo cada vez que ataca', () => {
    let state: MatchState = {
      ...freshMatch(),
      board: [
        makePiece('shadow-unit', 'esqueleto-guerrero', 'player', { x: 3, y: 6 }),
        makePiece('ai-target', 'centinela-cristal', 'ai', { x: 3, y: 5 }),
      ],
    };
    state = withPlayer(state, 'player', { commanderId: 'malachar-reidor-sombra', nexusHealth: 20 });
    const result = applyAction(state, {
      type: 'attack-piece', playerId: 'player', attackerId: 'shadow-unit', defenderId: 'ai-target',
    });
    expect(result.ok).toBe(true);
    expect(result.state.players.ai.nexusHealth).toBe(34);
    expect(result.state.players.player.nexusHealth).toBe(21);
    expect(result.state.animations.some((event) => event.effectId === 'commander-shadow-drain')).toBe(true);
  });

  it('el drenaje de Malachar no supera la vida máxima del propio Nexo', () => {
    let state: MatchState = {
      ...freshMatch(),
      board: [
        makePiece('shadow-unit', 'esqueleto-guerrero', 'player', { x: 3, y: 6 }),
        makePiece('ai-target', 'centinela-cristal', 'ai', { x: 3, y: 5 }),
      ],
    };
    state = withPlayer(state, 'player', { commanderId: 'malachar-reidor-sombra' });
    const result = applyAction(state, {
      type: 'attack-piece', playerId: 'player', attackerId: 'shadow-unit', defenderId: 'ai-target',
    });
    expect(result.ok).toBe(true);
    expect(result.state.players.player.nexusHealth).toBe(35);
    expect(result.state.players.ai.nexusHealth).toBe(34);
  });

  it('Nyxaris libra del mareo de invocación solo a la primera unidad del turno', () => {
    let state = freshMatch();
    state = withPlayer(state, 'player', {
      commanderId: 'nyxaris-heraldo-vacio',
      hand: [handCard('horror-abisal', 'first'), handCard('horror-abisal', 'second')],
      resources: resources('void', 8),
    });
    const first = applyAction(state, {
      type: 'play-card', playerId: 'player', cardInstanceId: 'first', position: { x: 2, y: 7 },
    });
    expect(first.ok).toBe(true);
    expect(getValidMoves(first.state, 'first').length).toBeGreaterThan(0);

    const second = applyAction(first.state, {
      type: 'play-card', playerId: 'player', cardInstanceId: 'second', position: { x: 4, y: 7 },
    });
    expect(second.ok).toBe(true);
    expect(getValidMoves(second.state, 'second')).toHaveLength(0);
  });

  it('los comandantes sin pasiva de entrada no alteran la vida de sus unidades', () => {
    let state = freshMatch();
    state = withPlayer(state, 'player', {
      hand: [handCard('sabueso-brasa', 'hound')],
      resources: resources('fury', 1),
    });
    const result = applyAction(state, {
      type: 'play-card', playerId: 'player', cardInstanceId: 'hound', position: { x: 2, y: 7 },
    });
    expect(result.ok).toBe(true);
    expect(result.state.board[0]?.currentHealth).toBe(1);
    expect(result.state.board[0]?.statuses).toEqual([]);
  });
});

describe('cambio de turno y cola visual', () => {
  it('restaura recursos, estados de acción, roba y cede el turno', () => {
    let state: MatchState = {
      ...freshMatch(),
      board: [makePiece('ai-unit', 'centinela-cristal', 'ai', { x: 2, y: 0 }, {
        movedThisTurn: true, attackedThisTurn: true,
      })],
    };
    const oldAiHand = state.players.ai.hand.length;
    state = withPlayer(state, 'ai', { resources: resources('arcane', 3, true), resourcePlayedThisTurn: true });
    const result = applyAction(state, { type: 'end-turn', playerId: 'player' });
    expect(result.ok).toBe(true);
    expect(result.state.activePlayer).toBe('ai');
    expect(result.state.turn).toBe(2);
    expect(result.state.phase).toBe('main');
    expect(result.state.players.ai.resources.every((entry) => !entry.exhausted)).toBe(true);
    expect(result.state.players.ai.hand).toHaveLength(oldAiHand + 1);
    expect(result.state.board[0]).toMatchObject({ movedThisTurn: false, attackedThisTurn: false });
  });

  it('mantiene una cola FIFO con ids únicos que puede vaciarse', () => {
    let state = withPlayer(freshMatch(), 'player', { hand: [handCard('fuente-furia', 'source'), handCard('fuente-furia', 'reserva')] });
    const played = applyAction(state, { type: 'play-resource', playerId: 'player', cardInstanceId: 'source' });
    expect(played.ok).toBe(true);
    state = played.state;
    const shifted = shiftAnimationQueue(state);
    expect(shifted.event?.type).toBe('resource');
    expect(shifted.state.animations).toHaveLength(0);
    expect(clearAnimationQueue(state).animations).toEqual([]);
    expect(new Set(state.animations.map((event) => event.id)).size).toBe(state.animations.length);
  });
});
