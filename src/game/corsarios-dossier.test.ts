import { describe, expect, it } from 'vitest';
import { settleHandChoices } from './aiChoices';
import { CARD_BY_ID } from './cards';
import { STARTER_DECKS } from './decks';
import { applyAction, createMatch, decisionOptions, getValidDeploymentPositions } from './engine';
import type { BoardPiece, GameAction, MatchState, Position, ResourceState, SpellTarget } from './types';

/**
 * Mejora 41 · Corsarios: cada carta hace lo que dice su dosier, no la
 * adaptación con la que entró (Niebla al entrar o Saqueo repartidos casi al
 * azar). La Niebla se marca con `state.mist` y caduca al comenzar el turno
 * de quien la creó.
 */

const corsarios = STARTER_DECKS.find((deck) => deck.faction === 'corsarios')!;
const rival = STARTER_DECKS.find((deck) => deck.faction === 'fury')!;
const BRAWLER = 'oso-forestal';

const piece = (id: string, cardId: string, owner: 'player' | 'ai', x: number, y: number, extra: Partial<BoardPiece> = {}): BoardPiece => ({
  instanceId: id, cardId, owner, position: { x, y }, currentHealth: CARD_BY_ID[cardId]?.health ?? CARD_BY_ID[cardId]?.resistance ?? 1,
  attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [], ...extra,
});

const mistAt = (...cells: readonly Position[]) => cells.map((position) => ({ position, creator: 'player' as const }));

const table = (cardIds: string | readonly string[], board: readonly BoardPiece[], extra: Partial<MatchState> = {}): MatchState => {
  const base = createMatch(corsarios, rival, 41);
  const resources: ResourceState[] = Array.from({ length: 10 }, (_, index) => ({ instanceId: `src-${index}`, cardId: 'corsarios-fuente-de-bruma', faction: 'corsarios', exhausted: false }));
  const hand = (typeof cardIds === 'string' ? [cardIds] : cardIds).map((cardId, index) => ({ instanceId: index === 0 ? 'probada' : `probada-${index}`, cardId }));
  return { ...base, phase: 'main', activePlayer: 'player', turn: 3, terrain: [], board: [...board], mist: [],
    players: { ...base.players, player: { ...base.players.player, hand, resources, nexusHealth: 20, discard: [],
      unitDiscountPending: false, firstCardDiscountUsedThisTurn: true } }, ...extra };
};

const act = (state: MatchState, action: GameAction) => {
  const result = applyAction(state, action);
  expect(result.ok, result.error?.message).toBe(true);
  return result.state;
};

const deployAt = (state: MatchState, position: Position, instanceId = 'probada') =>
  act(state, { type: 'play-card', playerId: 'player', cardInstanceId: instanceId, position });

/** Primera casilla de despliegue válida, o la primera junto a `nextTo`. */
const deployCell = (state: MatchState, nextTo?: Position): Position => {
  const cell = getValidDeploymentPositions(state, 'player').find((candidate) => !nextTo || Math.abs(candidate.x - nextTo.x) + Math.abs(candidate.y - nextTo.y) === 1);
  expect(cell, 'hay casilla de despliegue').toBeDefined();
  return cell!;
};

const cast = (state: MatchState, target?: SpellTarget) =>
  act(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'probada', ...(target ? { target } : {}) });

/** Robos de una carta; la mano nueva lleva otra marca y no cuenta. */
const draws = (state: MatchState) => state.animations.filter((event) => event.effectId === 'draw-card').length;

const choose = (state: MatchState, pick: { pieceId?: string; to?: Position }) => {
  const decision = state.pendingDecisions?.[0];
  expect(decision, 'hay una elección pendiente').toBeDefined();
  return act(state, { type: 'resolve-choice', playerId: 'player', decisionId: decision!.id, ...pick });
};

const attack = (state: MatchState, attackerId: string, defenderId: string) =>
  act(state, { type: 'attack-piece', playerId: 'player', attackerId, defenderId });

/** Pasa al comienzo del siguiente turno propio; `during` modifica el estado en el turno rival. */
const nextOwnTurn = (state: MatchState, during: (rivalTurn: MatchState) => MatchState = (rivalTurn) => rivalTurn) => {
  const first = act(state, { type: 'end-turn', playerId: 'player' });
  return act(during({ ...first, pendingDecisions: [], pendingSpark: undefined }), { type: 'end-turn', playerId: 'ai' });
};

const find = (state: MatchState, id: string) => state.board.find((unit) => unit.instanceId === id)!;
const scries = (state: MatchState) => state.animations.filter((event) => event.effectId === 'scry-top-cards').length;
const misty = (state: MatchState, cell: Position) => (state.mist ?? []).some((marker) => marker.position.x === cell.x && marker.position.y === cell.y);
const shield = (state: MatchState, id: string) => find(state, id).statuses.find((status) => status.kind === 'shielded')?.amount ?? 0;

describe('Mejora 41 · Corsarios según su dosier', () => {
  it('Timonel del Arrecife desplaza a otra aliada adyacente una casilla', () => {
    const state = table('corsarios-timonel-del-arrecife', [piece('aliada', BRAWLER, 'player', 3, 6)]);
    const entered = deployAt(state, deployCell(state, { x: 3, y: 6 }));
    const decision = entered.pendingDecisions?.[0];
    expect(decision?.reason).toBe('ally-shift');
    const option = decisionOptions(entered, decision!).find((candidate) => candidate.pieceId === 'aliada')!;
    expect(decisionOptions(entered, decision!).every((candidate) => candidate.pieceId === 'aliada')).toBe(true);
    const after = choose(entered, option);
    expect(find(after, 'aliada').position).toEqual(option.to);
  });

  it('Cartógrafo de Mareas Viejas escruta 2 y roba solo si entra en Niebla', () => {
    const dry = table(['corsarios-cartografo-de-mareas-viejas'], []);
    const cell = deployCell(dry);
    const plain = deployAt(dry, cell);
    expect(scries(plain)).toBeGreaterThan(scries(dry));
    expect(draws(settleHandChoices(plain))).toBe(draws(dry));
    const wet = settleHandChoices(deployAt({ ...dry, mist: mistAt(cell) }, cell));
    expect(draws(wet)).toBe(draws(dry) + 1);
  });

  it('Contramaestre del Puerto Oculto: Saqueo da +1 de Ataque a otra aliada', () => {
    const state = table([], [piece('contramaestre', 'corsarios-contramaestre-del-puerto-oculto', 'player', 1, 6),
      piece('aliada', BRAWLER, 'player', 3, 4, { currentHealth: 9 }), piece('presa', BRAWLER, 'ai', 3, 3, { currentHealth: 1 })]);
    const looted = attack(state, 'aliada', 'presa');
    const decision = looted.pendingDecisions?.[0];
    expect(decision?.reason).toBe('ally-attack');
    expect(decisionOptions(looted, decision!).map((option) => option.pieceId)).not.toContain('contramaestre');
    expect(find(choose(looted, { pieceId: 'aliada' }), 'aliada').attackModifier).toBe(1);
  });

  it('Artillero de la Bruma hace 1 de daño previo al atacar desde Niebla', () => {
    const board = [piece('artillero', 'corsarios-artillero-de-la-bruma', 'player', 3, 5), piece('blanco', BRAWLER, 'ai', 3, 2, { currentHealth: 9 })];
    const plain = attack(table([], board), 'artillero', 'blanco');
    const misted = attack(table([], board, { mist: mistAt({ x: 3, y: 5 }) }), 'artillero', 'blanco');
    expect(find(plain, 'blanco').currentHealth - find(misted, 'blanco').currentHealth).toBe(1);
  });

  it('Buzo del Naufragio escruta 1 solo si hay cartas en el descarte', () => {
    const empty = table('corsarios-buzo-del-naufragio', []);
    expect(scries(deployAt(empty, deployCell(empty)))).toBe(scries(empty));
    const stocked = { ...empty, players: { ...empty.players, player: { ...empty.players.player, discard: [{ instanceId: 'vieja', cardId: BRAWLER }] } } };
    expect(scries(deployAt(stocked, deployCell(stocked)))).toBeGreaterThan(scries(stocked));
  });

  it('Cocinero de a Bordo cura 1 a otra aliada adyacente dañada al comenzar tu turno', () => {
    const state = table([], [piece('cocinero', 'corsarios-cocinero-de-a-bordo', 'player', 3, 6, { currentHealth: 2 }),
      piece('herida', BRAWLER, 'player', 4, 6, { currentHealth: 2 }), piece('lejana', BRAWLER, 'player', 0, 6, { currentHealth: 2 })]);
    const after = nextOwnTurn(state);
    expect(find(after, 'herida').currentHealth).toBe(3);
    expect(find(after, 'lejana').currentHealth).toBe(2);
    expect(find(after, 'cocinero').currentHealth).toBe(2);
  });

  it('Navegante del Faro Roto puede dejar Niebla en la casilla que abandona, una vez por turno', () => {
    const state = table([], [piece('navegante', 'corsarios-navegante-del-faro-roto', 'player', 3, 5)]);
    const moved = act(state, { type: 'move', playerId: 'player', pieceId: 'navegante', to: { x: 3, y: 4 } });
    const decision = moved.pendingDecisions?.[0];
    expect(decision?.reason).toBe('corsair-leave-mist');
    expect(decisionOptions(moved, decision!)).toEqual([{ to: { x: 3, y: 5 } }]);
    const after = choose(moved, { to: { x: 3, y: 5 } });
    expect(misty(after, { x: 3, y: 5 })).toBe(true);
    expect(find(after, 'navegante').leaveMistUsedTurn).toBe(after.turn);
  });

  it('Grumete de la Campana da +1 de Ataque a una aliada adyacente', () => {
    const state = table('corsarios-grumete-de-la-campana', [piece('aliada', BRAWLER, 'player', 3, 6)]);
    const entered = deployAt(state, deployCell(state, { x: 3, y: 6 }));
    expect(find(choose(entered, { pieceId: 'aliada' }), 'aliada').attackModifier).toBe(1);
  });

  it('Cazador de Recompensas roba 1 la primera vez que destruye una unidad', () => {
    const state = table([], [piece('cazador', 'corsarios-cazador-de-recompensas', 'player', 3, 5), piece('presa', BRAWLER, 'ai', 3, 4, { currentHealth: 1 })]);
    const after = attack(state, 'cazador', 'presa');
    expect(draws(after)).toBe(draws(state) + 1);
    expect(find(after, 'cazador').killDrawUsedTurn).toBe(after.turn);
  });

  it('Corsario de las Mil Tormentas daña 2 al Nexo enemigo al atacar desde Niebla', () => {
    const board = [piece('corsario', 'corsarios-corsario-de-las-mil-tormentas', 'player', 3, 5), piece('blanco', BRAWLER, 'ai', 3, 4, { currentHealth: 9 })];
    const plain = attack(table([], board), 'corsario', 'blanco');
    const misted = attack(table([], board, { mist: mistAt({ x: 3, y: 5 }) }), 'corsario', 'blanco');
    expect(plain.players.ai.nexusHealth - misted.players.ai.nexusHealth).toBe(2);
  });

  it('Abordaje entre Brumas: aliada en Niebla gana +2 y puede moverse una casilla', () => {
    const board = [piece('aliada', BRAWLER, 'player', 3, 5)];
    expect(applyAction(table('corsarios-abordaje-entre-brumas', board), { type: 'play-card', playerId: 'player', cardInstanceId: 'probada', target: { kind: 'piece', pieceId: 'aliada' } }).ok).toBe(false);
    const cast_ = cast(table('corsarios-abordaje-entre-brumas', board, { mist: mistAt({ x: 3, y: 5 }) }), { kind: 'piece', pieceId: 'aliada' });
    expect(find(cast_, 'aliada').attackModifier).toBe(2);
    expect(cast_.pendingDecisions?.[0]?.reason).toBe('corsair-boarding');
    const after = choose(cast_, { pieceId: 'aliada', to: { x: 3, y: 4 } });
    expect(find(after, 'aliada').position).toEqual({ x: 3, y: 4 });
  });

  it('Rumbo Desconocido escruta 2 y roba 1', () => {
    const state = table(['corsarios-rumbo-desconocido'], []);
    const after = cast(state);
    expect(scries(after)).toBeGreaterThan(scries(state));
    // Primero se mira y se ordena; la carta llega después.
    expect(draws(after)).toBe(draws(state));
    expect(draws(settleHandChoices(after))).toBe(draws(state) + 1);
  });

  it('Emboscada del Faro hace 3 de daño, o 4 si el objetivo está en Niebla', () => {
    const board = [piece('blanco', BRAWLER, 'ai', 3, 3, { currentHealth: 9 })];
    const target = { kind: 'piece', pieceId: 'blanco' } as const;
    expect(find(cast(table('corsarios-emboscada-del-faro', board), target), 'blanco').currentHealth).toBe(6);
    expect(find(cast(table('corsarios-emboscada-del-faro', board, { mist: mistAt({ x: 3, y: 3 }) }), target), 'blanco').currentHealth).toBe(5);
  });

  it('Señal de la Campana: +2 de Ataque y Niebla en la casilla de la aliada', () => {
    const after = cast(table('corsarios-senal-de-la-campana', [piece('aliada', BRAWLER, 'player', 3, 5)]), { kind: 'piece', pieceId: 'aliada' });
    expect(find(after, 'aliada').attackModifier).toBe(2);
    expect(misty(after, { x: 3, y: 5 })).toBe(true);
  });

  it('Escape entre Arrecifes mueve hasta dos casillas, crea Niebla al llegar y no devuelve el ataque', () => {
    const state = table('corsarios-escape-entre-arrecifes', [piece('aliada', BRAWLER, 'player', 3, 5, { attackedThisTurn: true })]);
    const cast_ = cast(state, { kind: 'piece', pieceId: 'aliada' });
    expect(cast_.pendingDecisions?.[0]?.distance).toBe(2);
    const after = choose(cast_, { pieceId: 'aliada', to: { x: 3, y: 3 } });
    expect(find(after, 'aliada').position).toEqual({ x: 3, y: 3 });
    expect(misty(after, { x: 3, y: 3 })).toBe(true);
    expect(find(after, 'aliada').attackedThisTurn).toBe(true);
  });

  it('La Última Travesía daña 2 a cada enemiga y cubre de Niebla a tus supervivientes', () => {
    const after = cast(table('corsarios-la-ultima-travesia', [piece('aliada', BRAWLER, 'player', 3, 5),
      piece('enemiga', BRAWLER, 'ai', 2, 2, { currentHealth: 5 }), piece('otra', BRAWLER, 'ai', 5, 2, { currentHealth: 5 })]));
    expect(find(after, 'enemiga').currentHealth).toBe(3);
    expect(find(after, 'otra').currentHealth).toBe(3);
    expect(misty(after, { x: 3, y: 5 })).toBe(true);
    expect(misty(after, { x: 2, y: 2 })).toBe(false);
  });

  it('Faro del Puerto Oculto cubre de Niebla una casilla propia ocupada al comenzar tu turno', () => {
    const state = table([], [piece('faro', 'corsarios-faro-del-puerto-oculto', 'player', 0, 7), piece('aliada', BRAWLER, 'player', 3, 5)]);
    const turn = nextOwnTurn(state);
    expect(turn.pendingDecisions?.[0]?.reason).toBe('ally-mist');
    expect(misty(choose(turn, { pieceId: 'aliada' }), { x: 3, y: 5 })).toBe(true);
  });

  it('Muelle de las Cadenas da +1 de Vida permanente solo a la primera unidad que entra cada turno', () => {
    const state = table(['corsarios-grumete-de-la-campana', 'corsarios-vigia-de-la-niebla'], [piece('muelle', 'corsarios-muelle-de-las-cadenas', 'player', 0, 7)]);
    const first = deployAt(state, deployCell(state));
    const grumete = first.board.find((unit) => unit.cardId === 'corsarios-grumete-de-la-campana')!;
    expect(grumete.currentHealth).toBe(CARD_BY_ID['corsarios-grumete-de-la-campana']!.health! + 1);
    const cleared = { ...first, pendingDecisions: [] };
    const second = deployAt(cleared, deployCell(cleared), 'probada-1');
    const vigia = second.board.find((unit) => unit.cardId === 'corsarios-vigia-de-la-niebla')!;
    expect(vigia.currentHealth).toBe(CARD_BY_ID['corsarios-vigia-de-la-niebla']!.health);
  });

  it('Almacén de Botín: Saqueo escruta 1', () => {
    const state = table([], [piece('almacen', 'corsarios-almacen-de-botin', 'player', 0, 7),
      piece('aliada', BRAWLER, 'player', 3, 4), piece('presa', BRAWLER, 'ai', 3, 3, { currentHealth: 1 })]);
    expect(scries(attack(state, 'aliada', 'presa'))).toBeGreaterThan(scries(state));
  });

  it('Taberna del Sin Puerto cura 1 a una aliada dañada elegida al comenzar tu turno', () => {
    const state = table([], [piece('taberna', 'corsarios-taberna-del-sin-puerto', 'player', 0, 7),
      piece('herida', BRAWLER, 'player', 3, 5, { currentHealth: 2 }), piece('sana', BRAWLER, 'player', 5, 5)]);
    const turn = nextOwnTurn(state);
    const decision = turn.pendingDecisions?.[0];
    expect(decision?.reason).toBe('ally-heal');
    expect(decisionOptions(turn, decision!).map((option) => option.pieceId)).toEqual(['herida']);
    expect(find(choose(turn, { pieceId: 'herida' }), 'herida').currentHealth).toBe(3);
  });

  it('Astillero de Niebla escuda a la primera aliada que entra en Niebla cada turno', () => {
    const state = table([], [piece('astillero', 'corsarios-astillero-de-niebla', 'player', 0, 7),
      piece('una', BRAWLER, 'player', 3, 5), piece('otra', BRAWLER, 'player', 5, 5)], { mist: mistAt({ x: 3, y: 4 }, { x: 5, y: 4 }) });
    const first = act(state, { type: 'move', playerId: 'player', pieceId: 'una', to: { x: 3, y: 4 } });
    expect(shield(first, 'una')).toBe(1);
    const second = act(first, { type: 'move', playerId: 'player', pieceId: 'otra', to: { x: 5, y: 4 } });
    expect(shield(second, 'otra')).toBe(0);
  });

  it('Observatorio de las Rocas escruta 1 y roba si tienes una unidad en Niebla', () => {
    const state = table([], [piece('observatorio', 'corsarios-observatorio-de-las-rocas', 'player', 0, 7), piece('aliada', BRAWLER, 'player', 3, 5)]);
    const dry = nextOwnTurn(state);
    // Niebla creada por el rival en su turno: sigue ahí cuando empieza el tuyo.
    const wet = nextOwnTurn(state, (rivalTurn) => ({ ...rivalTurn, mist: [{ position: { x: 3, y: 5 }, creator: 'ai' }] }));
    expect(scries(dry)).toBeGreaterThan(0);
    expect(settleHandChoices(wet).players.player.hand.length - settleHandChoices(dry).players.player.hand.length).toBe(1);
  });
});
