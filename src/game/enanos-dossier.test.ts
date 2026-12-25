import { describe, expect, it } from 'vitest';
import { CARD_BY_ID } from './cards';
import { STARTER_DECKS } from './decks';
import { applyAction, createMatch, decisionOptions, getValidDeploymentPositions } from './engine';
import type { BoardPiece, GameAction, MatchState, Position, ResourceState, SpellTarget } from './types';

/**
 * Mejora 41 · Enanos: cada carta hace lo que dice su dosier, no la
 * adaptación con la que entró (puertas y bonos de puerta repartidos casi al
 * azar). Las puertas viven en `state.gates`.
 */

const enanos = STARTER_DECKS.find((deck) => deck.faction === 'enanos')!;
const rival = STARTER_DECKS.find((deck) => deck.faction === 'fury')!;
const BRAWLER = 'oso-forestal';
const SOURCE = CARD_BY_ID['enanos-fuente-de-piedra'] ? 'enanos-fuente-de-piedra' : Object.values(CARD_BY_ID).find((card) => card.type === 'mana' && card.faction === 'enanos')!.id;
const WALL = 'enanos-muralla-del-salon';
const gate = (id: string, x: number, y: number, open = false) => ({ id, owner: 'player' as const, position: { x, y }, open });

const piece = (id: string, cardId: string, owner: 'player' | 'ai', x: number, y: number, extra: Partial<BoardPiece> = {}): BoardPiece => ({
  instanceId: id, cardId, owner, position: { x, y }, currentHealth: CARD_BY_ID[cardId]?.health ?? CARD_BY_ID[cardId]?.resistance ?? 1,
  attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [], ...extra,
});


const table = (cardIds: string | readonly string[], board: readonly BoardPiece[], extra: Partial<MatchState> = {}): MatchState => {
  const base = createMatch(enanos, rival, 41);
  const resources: ResourceState[] = Array.from({ length: 10 }, (_, index) => ({ instanceId: `src-${index}`, cardId: SOURCE, faction: 'enanos', exhausted: false }));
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

describe('Mejora 41 · Enanos según su dosier', () => {
  it('Explorador del Umbral escruta 1 al entrar', () => {
    const state = table('enanos-explorador-del-umbral', []);
    expect(scries(deployAt(state, deployCell(state)))).toBeGreaterThan(scries(state));
  });

  it('Heraldo del Portón da +1 de Ataque a otra aliada adyacente', () => {
    const state = table('enanos-heraldo-del-porton', [piece('aliada', BRAWLER, 'player', 3, 6)]);
    const entered = deployAt(state, deployCell(state, { x: 3, y: 6 }));
    expect(find(choose(entered, { pieceId: 'aliada' }), 'aliada').attackModifier).toBe(1);
  });

  it('Veterano de las Profundidades es solo Guardia', () => {
    const card = CARD_BY_ID['enanos-veterano-de-las-profundidades']!;
    expect(card.rules).toBe('Guardia.');
    expect(card.keywords).toContain('guard');
    expect(card.effects).toEqual([]);
  });

  it('Tallador de Runas de Piedra repara 2 a una estructura aliada', () => {
    const state = table('enanos-tallador-de-runas-de-piedra', [piece('muro', WALL, 'player', 0, 7, { currentHealth: 1 })]);
    expect(find(deployAt(state, deployCell(state)), 'muro').currentHealth).toBe(3);
  });

  it('Constructor de Murallas crea una puerta cerrada adyacente', () => {
    const state = table('enanos-constructor-de-murallas', []);
    const cell = deployCell(state);
    const entered = deployAt(state, cell);
    const decision = entered.pendingDecisions![0]!;
    expect(decision.kind).toBe('gate');
    const option = decisionOptions(entered, decision)[0]!;
    expect(Math.abs(option.to!.x - cell.x) + Math.abs(option.to!.y - cell.y)).toBe(1);
    const after = choose(entered, option);
    expect(after.gates?.some((entry) => entry.owner === 'player' && !entry.open)).toBe(true);
  });

  it('Centinela del Salón gana escudo 1 al entrar', () => {
    const state = table('enanos-centinela-del-salon', []);
    const after = deployAt(state, deployCell(state));
    const centinela = after.board.find((unit) => unit.cardId === 'enanos-centinela-del-salon')!;
    expect(shield(after, centinela.instanceId)).toBe(1);
  });

  it('Portador del Gran Escudo da escudo 1 a otra aliada adyacente', () => {
    const state = table('enanos-portador-del-gran-escudo', [piece('aliada', BRAWLER, 'player', 3, 6)]);
    const entered = deployAt(state, deployCell(state, { x: 3, y: 6 }));
    expect(entered.pendingDecisions?.[0]?.reason).toBe('ally-shield');
    expect(shield(choose(entered, { pieceId: 'aliada' }), 'aliada')).toBe(1);
  });

  it('Defensor de los Ancestros tiene +1 de Ataque mientras controles una puerta cerrada', () => {
    const board = [piece('defensor', 'enanos-defensor-de-los-ancestros', 'player', 3, 4), piece('blanco', BRAWLER, 'ai', 3, 3, { currentHealth: 9 })];
    const plain = attack(table([], board), 'defensor', 'blanco');
    const gated = attack(table([], board, { gates: [gate('g', 0, 6)] }), 'defensor', 'blanco');
    expect(find(plain, 'blanco').currentHealth - find(gated, 'blanco').currentHealth).toBe(1);
  });

  it('Abrir las Puertas abre hasta dos puertas propias y da +1 de Movimiento', () => {
    const state = table('enanos-abrir-las-puertas', [piece('aliada', BRAWLER, 'player', 3, 5)],
      { gates: [gate('a', 3, 6), gate('b', 4, 5), gate('c', 0, 0)] });
    const after = cast(state, { kind: 'piece', pieceId: 'aliada' });
    expect(after.gates!.filter((entry) => entry.open).map((entry) => entry.id).sort()).toEqual(['a', 'b']);
    expect(find(after, 'aliada').movementModifier).toBe(-1);
  });

  it('Alarma del Baluarte da escudo 1 a tus unidades', () => {
    const after = cast(table('enanos-alarma-del-baluarte', [piece('una', BRAWLER, 'player', 3, 5), piece('otra', BRAWLER, 'player', 5, 5)]));
    expect([shield(after, 'una'), shield(after, 'otra')]).toEqual([1, 1]);
  });

  it('Cerco de Escudos da escudo 2 a dos aliadas elegidas', () => {
    const state = table('enanos-cerco-de-escudos', [piece('una', BRAWLER, 'player', 3, 5), piece('otra', BRAWLER, 'player', 5, 5), piece('tercera', BRAWLER, 'player', 1, 5)]);
    const first = choose(cast(state), { pieceId: 'una' });
    expect(decisionOptions(first, first.pendingDecisions![0]!).map((option) => option.pieceId)).not.toContain('una');
    const after = choose(first, { pieceId: 'otra' });
    expect([shield(after, 'una'), shield(after, 'otra'), shield(after, 'tercera')]).toEqual([2, 2, 0]);
  });

  it('Última Línea da +2/+2 permanente y Guardián', () => {
    const after = cast(table('enanos-ultima-linea', [piece('aliada', BRAWLER, 'player', 3, 5)]), { kind: 'piece', pieceId: 'aliada' });
    const unit = find(after, 'aliada');
    expect([unit.permanentAttackBonus, unit.permanentHealthBonus]).toEqual([2, 2]);
    // Para siempre: la Guardia que solo dura el turno propio no protege de nadie.
    expect(unit.grantedGuard).toBe('permanent');
  });

  it('Camino Seguro mueve una casilla y da escudo 1', () => {
    const cast_ = cast(table('enanos-camino-seguro', [piece('aliada', BRAWLER, 'player', 3, 5)]), { kind: 'piece', pieceId: 'aliada' });
    expect(shield(cast_, 'aliada')).toBe(1);
    expect(find(choose(cast_, { pieceId: 'aliada', to: { x: 3, y: 4 } }), 'aliada').position).toEqual({ x: 3, y: 4 });
  });

  it('Juramento del Portero da +1/+2 permanente y roba si la aliada está junto a una puerta propia', () => {
    const board = [piece('aliada', BRAWLER, 'player', 3, 5)];
    const target = { kind: 'piece', pieceId: 'aliada' } as const;
    const lone = cast(table('enanos-juramento-del-portero', board), target);
    expect([find(lone, 'aliada').permanentAttackBonus, find(lone, 'aliada').permanentHealthBonus]).toEqual([1, 2]);
    // Se cuentan los robos y no la mano: al vaciarse entran las cinco de la regla.
    const draws = (state: MatchState) => state.animations.filter((event) => event.effectId === 'draw-card').length;
    expect(draws(lone)).toBe(0);
    expect(draws(cast(table('enanos-juramento-del-portero', board, { gates: [gate('g', 3, 6)] }), target))).toBe(1);
  });

  it('La Puerta Resiste repara 3 a una estructura aliada y cura 3 al Nexo', () => {
    const after = cast(table('enanos-la-puerta-resiste', [piece('muro', WALL, 'player', 0, 7, { currentHealth: 1 })]), { kind: 'piece', pieceId: 'muro' });
    expect(find(after, 'muro').currentHealth).toBe(4);
    expect(after.players.player.nexusHealth).toBe(23);
  });

  it('Puerta de los Ancestros crea una puerta cerrada adyacente al entrar', () => {
    const state = table('enanos-puerta-de-los-ancestros', []);
    expect(deployAt(state, deployCell(state)).pendingDecisions?.[0]?.kind).toBe('gate');
  });

  it('Sala de las Llaves escruta 1 al comenzar tu turno si controlas una puerta cerrada', () => {
    const board = [piece('sala', 'enanos-sala-de-las-llaves', 'player', 0, 7)];
    expect(scries(nextOwnTurn(table([], board)))).toBe(0);
    expect(scries(nextOwnTurn(table([], board, { gates: [gate('g', 3, 6)] })))).toBeGreaterThan(0);
  });

  it('Muralla del Salón da escudo 1 a una aliada adyacente al entrar', () => {
    const state = table(WALL, [piece('aliada', BRAWLER, 'player', 3, 6)]);
    const entered = deployAt(state, deployCell(state, { x: 3, y: 6 }));
    expect(shield(choose(entered, { pieceId: 'aliada' }), 'aliada')).toBe(1);
  });

  it('Atalaya de Piedra daña 1 a la enemiga más cercana; en empate, eliges', () => {
    const tower = piece('atalaya', 'enanos-atalaya-de-piedra', 'player', 3, 6);
    const single = nextOwnTurn(table([], [tower, piece('cerca', BRAWLER, 'ai', 3, 3, { currentHealth: 5 }), piece('lejos', BRAWLER, 'ai', 0, 0, { currentHealth: 5 })]));
    expect([find(single, 'cerca').currentHealth, find(single, 'lejos').currentHealth]).toEqual([4, 5]);
    const tied = nextOwnTurn(table([], [tower, piece('izq', BRAWLER, 'ai', 2, 3, { currentHealth: 5 }), piece('der', BRAWLER, 'ai', 4, 3, { currentHealth: 5 })]));
    expect(tied.pendingDecisions?.[0]?.reason).toBe('tower-strike');
    expect(find(choose(tied, { pieceId: 'der' }), 'der').currentHealth).toBe(4);
  });

  it('Gran Puerta Profunda crea hasta dos puertas al entrar y se repara 1 al comenzar tu turno', () => {
    const state = table('enanos-gran-puerta-profunda', []);
    expect(deployAt(state, deployCell(state)).pendingDecisions?.[0]).toMatchObject({ kind: 'gate', remaining: 2 });
    const after = nextOwnTurn(table([], [piece('gran', 'enanos-gran-puerta-profunda', 'player', 0, 7, { currentHealth: 2 })]));
    expect(find(after, 'gran').currentHealth).toBe(3);
  });
});
