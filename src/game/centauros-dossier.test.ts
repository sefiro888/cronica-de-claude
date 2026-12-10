import { describe, expect, it } from 'vitest';
import { CARD_BY_ID } from './cards';
import { STARTER_DECKS } from './decks';
import { applyAction, createMatch, getValidDeploymentPositions } from './engine';
import type { BoardPiece, GameAction, MatchState, Position, ResourceState, SpellTarget } from './types';

/**
 * Mejora 41 · Centauros: cada carta hace lo que dice su dosier, no la
 * adaptación con la que entró. «En marcha» = la unidad se ha movido por sí
 * misma este turno; el Movimiento extra se guarda como `movementModifier`
 * negativo y se borra al cerrar el turno.
 */

const centauros = STARTER_DECKS.find((deck) => deck.faction === 'centauros')!;
const rival = STARTER_DECKS.find((deck) => deck.faction === 'fury')!;
const BRAWLER = 'oso-forestal';
const SOURCE = Object.values(CARD_BY_ID).find((card) => card.type === 'mana' && card.faction === 'centauros')!.id;

const piece = (id: string, cardId: string, owner: 'player' | 'ai', x: number, y: number, extra: Partial<BoardPiece> = {}): BoardPiece => ({
  instanceId: id, cardId, owner, position: { x, y }, currentHealth: CARD_BY_ID[cardId]?.health ?? CARD_BY_ID[cardId]?.resistance ?? 1,
  attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [], ...extra,
});


const table = (cardIds: string | readonly string[], board: readonly BoardPiece[], extra: Partial<MatchState> = {}): MatchState => {
  const base = createMatch(centauros, rival, 41);
  const resources: ResourceState[] = Array.from({ length: 10 }, (_, index) => ({ instanceId: `src-${index}`, cardId: SOURCE, faction: 'centauros', exhausted: false }));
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
const shield = (state: MatchState, id: string) => find(state, id).statuses.find((status) => status.kind === 'shielded')?.amount ?? 0;

describe('Mejora 41 · Centauros según su dosier', () => {
  it('Rastreador de las Hierbas y Vigía del Horizonte escrutan 1 al entrar', () => {
    for (const id of ['centauros-rastreador-de-las-hierbas', 'centauros-vigia-del-horizonte']) {
      const state = table(id, []);
      expect(scries(deployAt(state, deployCell(state))), id).toBeGreaterThan(scries(state));
    }
  });

  it('Guardián de las Tiendas da escudo 1 a otra aliada adyacente', () => {
    const state = table('centauros-guardian-de-las-tiendas', [piece('aliada', BRAWLER, 'player', 3, 6)]);
    expect(shield(choose(deployAt(state, deployCell(state, { x: 3, y: 6 })), { pieceId: 'aliada' }), 'aliada')).toBe(1);
  });

  it('Sanador del Rebaño cura 3 a otra unidad aliada', () => {
    const state = table('centauros-sanador-del-rebano', [piece('herida', BRAWLER, 'player', 0, 5, { currentHealth: 1 })]);
    expect(find(choose(deployAt(state, deployCell(state)), { pieceId: 'herida' }), 'herida').currentHealth).toBe(4);
  });

  it('Constructor de Estandartes da +1 de Movimiento a otra aliada', () => {
    const state = table('centauros-constructor-de-estandartes', [piece('aliada', BRAWLER, 'player', 0, 5)]);
    expect(find(choose(deployAt(state, deployCell(state)), { pieceId: 'aliada' }), 'aliada').movementModifier).toBe(-1);
  });

  it('Heraldo de las Tribus da +1 de Movimiento a tus otras unidades', () => {
    const state = table('centauros-heraldo-de-las-tribus', [piece('una', BRAWLER, 'player', 0, 5), piece('rival', BRAWLER, 'ai', 0, 1)]);
    const after = deployAt(state, deployCell(state));
    const heraldo = after.board.find((unit) => unit.cardId === 'centauros-heraldo-de-las-tribus')!;
    expect([find(after, 'una').movementModifier, heraldo.movementModifier ?? 0, find(after, 'rival').movementModifier ?? 0]).toEqual([-1, 0, 0]);
  });

  it('Veterano del Alba tiene Retirada y +1 de Ataque en marcha', () => {
    // Ganancia por moverse antes de atacar, descontando la que ya da el comandante o la facción a cualquier unidad.
    const marchGain = (cardId: string) => {
      const board = [piece('atacante', cardId, 'player', 3, 5, { currentHealth: 9 }), piece('blanco', BRAWLER, 'ai', 3, 3, { currentHealth: 20 })];
      const still = find(attack(table([], board), 'atacante', 'blanco'), 'blanco').currentHealth;
      const marched = act(table([], board), { type: 'move', playerId: 'player', pieceId: 'atacante', to: { x: 3, y: 4 } });
      return { gain: still - find(attack(marched, 'atacante', 'blanco'), 'blanco').currentHealth, after: attack(marched, 'atacante', 'blanco') };
    };
    const veteran = marchGain('centauros-veterano-del-alba');
    expect(veteran.gain - marchGain('corsarios-cazador-de-recompensas').gain).toBe(1);
    expect(veteran.after.pendingDecisions?.[0]?.reason).toBe('centaur-retreat');
  });

  it('Carga de las Llanuras da +2 de Ataque a una aliada', () => {
    expect(find(cast(table('centauros-carga-de-las-llanuras', [piece('aliada', BRAWLER, 'player', 3, 5)]), { kind: 'piece', pieceId: 'aliada' }), 'aliada').attackModifier).toBe(2);
  });

  it('Flecha en Movimiento hace 3 a una unidad enemiga, o 4 si tienes una unidad en marcha', () => {
    const board = [piece('aliada', BRAWLER, 'player', 3, 5), piece('blanco', BRAWLER, 'ai', 3, 2, { currentHealth: 9 })];
    const target = { kind: 'piece', pieceId: 'blanco' } as const;
    expect(find(cast(table('centauros-flecha-en-movimiento', board), target), 'blanco').currentHealth).toBe(6);
    const moved = act(table('centauros-flecha-en-movimiento', board), { type: 'move', playerId: 'player', pieceId: 'aliada', to: { x: 3, y: 4 } });
    expect(find(cast(moved, target), 'blanco').currentHealth).toBe(5);
  });

  it('Rumbo al Horizonte da +2 de Movimiento a una aliada', () => {
    expect(find(cast(table('centauros-rumbo-al-horizonte', [piece('aliada', BRAWLER, 'player', 3, 5)]), { kind: 'piece', pieceId: 'aliada' }), 'aliada').movementModifier).toBe(-2);
  });

  it('Vuelta entre Hierbas mueve una aliada hasta dos casillas sin devolverle el ataque', () => {
    const cast_ = cast(table('centauros-vuelta-entre-hierbas', [piece('aliada', BRAWLER, 'player', 3, 5, { attackedThisTurn: true })]), { kind: 'piece', pieceId: 'aliada' });
    const after = choose(cast_, { pieceId: 'aliada', to: { x: 3, y: 3 } });
    expect(find(after, 'aliada').position).toEqual({ x: 3, y: 3 });
    expect(find(after, 'aliada').attackedThisTurn).toBe(true);
  });

  it('Lluvia de Flechas hace 2 a todas las unidades enemigas', () => {
    const after = cast(table('centauros-lluvia-de-flechas', [piece('a', BRAWLER, 'ai', 1, 2, { currentHealth: 5 }), piece('b', BRAWLER, 'ai', 5, 2, { currentHealth: 5 })]));
    expect([find(after, 'a').currentHealth, find(after, 'b').currentHealth]).toEqual([3, 3]);
  });

  it('Retirada Fingida da +1 de Ataque y Retirada hasta el final del turno', () => {
    const state = table('centauros-retirada-fingida', [piece('aliada', BRAWLER, 'player', 3, 4, { currentHealth: 9 }), piece('blanco', BRAWLER, 'ai', 3, 3, { currentHealth: 9 })]);
    const buffed = cast(state, { kind: 'piece', pieceId: 'aliada' });
    expect(find(buffed, 'aliada').attackModifier).toBe(1);
    expect(attack(buffed, 'aliada', 'blanco').pendingDecisions?.[0]?.reason).toBe('centaur-retreat');
  });

  it('El Gran Galope da +2 de Ataque y +1 de Movimiento a tus unidades', () => {
    const after = cast(table('centauros-el-gran-galope', [piece('una', BRAWLER, 'player', 3, 5), piece('otra', BRAWLER, 'player', 5, 5)]));
    expect([find(after, 'una').attackModifier, find(after, 'otra').movementModifier]).toEqual([2, -1]);
  });

  it('Campamento de las Tribus cura 1 a tu Nexo al comenzar tu turno', () => {
    const after = nextOwnTurn(table([], [piece('campamento', 'centauros-campamento-de-las-tribus', 'player', 0, 7)]));
    expect(after.players.player.nexusHealth).toBe(21);
  });

  it('Tienda del Sanador cura 1 a una aliada dañada elegida al comenzar tu turno', () => {
    const turn = nextOwnTurn(table([], [piece('tienda', 'centauros-tienda-del-sanador', 'player', 0, 7), piece('herida', BRAWLER, 'player', 3, 5, { currentHealth: 2 })]));
    expect(find(choose(turn, { pieceId: 'herida' }), 'herida').currentHealth).toBe(3);
  });

  it('Mirador de la Llanura escruta 1 al comenzar tu turno', () => {
    expect(scries(nextOwnTurn(table([], [piece('mirador', 'centauros-mirador-de-la-llanura', 'player', 0, 7)])))).toBeGreaterThan(0);
  });

  it('Corral de la Caravana da +1 de Vida permanente a la primera unidad que entra', () => {
    const state = table('centauros-rastreador-de-las-hierbas', [piece('corral', 'centauros-corral-de-la-caravana', 'player', 0, 7)]);
    const after = deployAt(state, deployCell(state));
    const unit = after.board.find((entry) => entry.cardId === 'centauros-rastreador-de-las-hierbas')!;
    expect(unit.currentHealth).toBe(CARD_BY_ID['centauros-rastreador-de-las-hierbas']!.health! + 1);
  });

  it('Círculo de los Ancianos roba 1 al comenzar tu turno si controlas tres unidades', () => {
    const circle = piece('circulo', 'centauros-circulo-de-los-ancianos', 'player', 0, 7);
    const two = nextOwnTurn(table([], [circle, piece('a', BRAWLER, 'player', 1, 5), piece('b', BRAWLER, 'player', 3, 5)]));
    const three = nextOwnTurn(table([], [circle, piece('a', BRAWLER, 'player', 1, 5), piece('b', BRAWLER, 'player', 3, 5), piece('c', BRAWLER, 'player', 5, 5)]));
    expect(three.players.player.hand.length - two.players.player.hand.length).toBe(1);
  });

  it('Refugio del Horizonte da +1 de Movimiento a tus unidades al comenzar tu turno', () => {
    const after = nextOwnTurn(table([], [piece('refugio', 'centauros-refugio-del-horizonte', 'player', 0, 7), piece('aliada', BRAWLER, 'player', 3, 5)]));
    expect(find(after, 'aliada').movementModifier).toBe(-1);
  });
});
