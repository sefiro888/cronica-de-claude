import { describe, expect, it } from 'vitest';
import { CARD_BY_ID } from './cards';
import { STARTER_DECKS } from './decks';
import { applyAction, createMatch, getValidDeploymentPositions } from './engine';
import type { BoardPiece, GameAction, MatchState, Position, ResourceState, SpellTarget } from './types';

/**
 * Mejora 41 · Minotauros: cada carta hace lo que dice su dosier, no la
 * adaptación con la que entró (Carga repartida casi al azar). El Movimiento
 * extra es `movementModifier` negativo; la ralentización, positivo.
 */

const minotauros = STARTER_DECKS.find((deck) => deck.faction === 'minotauros')!;
const rival = STARTER_DECKS.find((deck) => deck.faction === 'fury')!;
const BRAWLER = 'oso-forestal';
const SOURCE = Object.values(CARD_BY_ID).find((card) => card.type === 'mana' && card.faction === 'minotauros')!.id;

const piece = (id: string, cardId: string, owner: 'player' | 'ai', x: number, y: number, extra: Partial<BoardPiece> = {}): BoardPiece => ({
  instanceId: id, cardId, owner, position: { x, y }, currentHealth: CARD_BY_ID[cardId]?.health ?? CARD_BY_ID[cardId]?.resistance ?? 1,
  attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [], ...extra,
});


const table = (cardIds: string | readonly string[], board: readonly BoardPiece[], extra: Partial<MatchState> = {}): MatchState => {
  const base = createMatch(minotauros, rival, 41);
  const resources: ResourceState[] = Array.from({ length: 10 }, (_, index) => ({ instanceId: `src-${index}`, cardId: SOURCE, faction: 'minotauros', exhausted: false }));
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

const WALL = 'minotauros-puerta-del-laberinto';

describe('Mejora 41 · Minotauros según su dosier', () => {
  it('Heraldo de los Reyes da +1 de Ataque a otra aliada', () => {
    const state = table('minotauros-heraldo-de-los-reyes', [piece('aliada', BRAWLER, 'player', 0, 5)]);
    expect(find(choose(deployAt(state, deployCell(state)), { pieceId: 'aliada' }), 'aliada').attackModifier).toBe(1);
  });

  it('Arquitecto del Laberinto repara 2 a una estructura aliada', () => {
    const state = table('minotauros-arquitecto-del-laberinto', [piece('muro', WALL, 'player', 0, 7, { currentHealth: 1 })]);
    expect(find(deployAt(state, deployCell(state)), 'muro').currentHealth).toBe(3);
  });

  it('Juez de los Desafíos da escudo 2 a una aliada', () => {
    const state = table('minotauros-juez-de-los-desafios', [piece('aliada', BRAWLER, 'player', 0, 5)]);
    expect(shield(choose(deployAt(state, deployCell(state)), { pieceId: 'aliada' }), 'aliada')).toBe(2);
  });

  it('Defensor de las Puertas gana escudo 1 al entrar', () => {
    const state = table('minotauros-defensor-de-las-puertas', []);
    const after = deployAt(state, deployCell(state));
    expect(shield(after, after.board.find((unit) => unit.cardId === 'minotauros-defensor-de-las-puertas')!.instanceId)).toBe(1);
  });

  it('Portaescudo del Laberinto da escudo 1 a otra aliada adyacente', () => {
    const state = table('minotauros-portador-del-gran-escudo', [piece('aliada', BRAWLER, 'player', 3, 6)]);
    expect(shield(choose(deployAt(state, deployCell(state, { x: 3, y: 6 })), { pieceId: 'aliada' }), 'aliada')).toBe(1);
  });

  it('Heredero del Asta Rota gana +1/+1 permanente la primera vez que sobrevive a un golpe cada turno', () => {
    const state = table([], [piece('atacante', BRAWLER, 'player', 3, 4, { currentHealth: 9 }), piece('heredero', 'minotauros-heredero-del-asta-rota', 'ai', 3, 3, { currentHealth: 9 })]);
    const after = attack(state, 'atacante', 'heredero');
    const heir = find(after, 'heredero');
    expect([heir.permanentAttackBonus, heir.permanentHealthBonus, heir.growUsedTurn]).toEqual([1, 1, after.turn]);
  });

  it('Vigía de la Arena escruta 1 al entrar', () => {
    const state = table('minotauros-vigia-de-la-arena', []);
    expect(scries(deployAt(state, deployCell(state)))).toBeGreaterThan(scries(state));
  });

  it('El Último Desafío da +3 de Ataque y escudo 2', () => {
    const after = cast(table('minotauros-el-ultimo-desafio', [piece('aliada', BRAWLER, 'player', 3, 5)]), { kind: 'piece', pieceId: 'aliada' });
    expect([find(after, 'aliada').attackModifier, shield(after, 'aliada')]).toEqual([3, 2]);
  });

  it('Carga del Rey da +2 de Movimiento a una aliada', () => {
    expect(find(cast(table('minotauros-carga-del-rey', [piece('aliada', BRAWLER, 'player', 3, 5)]), { kind: 'piece', pieceId: 'aliada' }), 'aliada').movementModifier).toBe(-2);
  });

  it('Grito de la Arena da +2 de Ataque a una aliada', () => {
    expect(find(cast(table('minotauros-grito-de-la-arena', [piece('aliada', BRAWLER, 'player', 3, 5)]), { kind: 'piece', pieceId: 'aliada' }), 'aliada').attackModifier).toBe(2);
  });

  it('Cerrar el Pasaje quita 2 de Movimiento a una unidad enemiga', () => {
    const board = [piece('aliada', BRAWLER, 'player', 3, 5), piece('rival', BRAWLER, 'ai', 3, 2)];
    expect(applyAction(table('minotauros-cerrar-el-pasaje', board), { type: 'play-card', playerId: 'player', cardInstanceId: 'probada', target: { kind: 'piece', pieceId: 'aliada' } }).ok).toBe(false);
    expect(find(cast(table('minotauros-cerrar-el-pasaje', board), { kind: 'piece', pieceId: 'rival' }), 'rival').movementModifier).toBe(2);
  });

  it('Furia del Campeón da +2/+2 permanente', () => {
    const unit = find(cast(table('minotauros-furia-del-campeon', [piece('aliada', BRAWLER, 'player', 3, 5)]), { kind: 'piece', pieceId: 'aliada' }), 'aliada');
    expect([unit.permanentAttackBonus, unit.permanentHealthBonus]).toEqual([2, 2]);
  });

  it('Rugido del Laberinto da +2 de Ataque a tus unidades', () => {
    const after = cast(table('minotauros-rugido-del-laberinto', [piece('una', BRAWLER, 'player', 3, 5), piece('otra', BRAWLER, 'player', 5, 5)]));
    expect([find(after, 'una').attackModifier, find(after, 'otra').attackModifier]).toEqual([2, 2]);
  });

  it('La Gran Embestida da +2 de Movimiento y Perforar a tus unidades', () => {
    const after = cast(table('minotauros-la-gran-embestida', [piece('una', BRAWLER, 'player', 3, 5)]));
    expect(find(after, 'una').movementModifier).toBe(-2);
    expect(find(after, 'una').grantedKeywords).toContain('pierce');
  });

  it('Puerta del Laberinto da escudo 1 a una aliada adyacente al entrar', () => {
    const state = table(WALL, [piece('aliada', BRAWLER, 'player', 3, 6)]);
    expect(shield(choose(deployAt(state, deployCell(state, { x: 3, y: 6 })), { pieceId: 'aliada' }), 'aliada')).toBe(1);
  });

  it('Salón de los Escudos cura 1 a una aliada dañada elegida al comenzar tu turno', () => {
    const turn = nextOwnTurn(table([], [piece('salon', 'minotauros-salon-de-los-escudos', 'player', 0, 7), piece('herida', BRAWLER, 'player', 3, 5, { currentHealth: 2 })]));
    expect(find(choose(turn, { pieceId: 'herida' }), 'herida').currentHealth).toBe(3);
  });

  it('Corredor de Bronce da +1 de Ataque a la primera unidad que mueves cada turno', () => {
    const state = table([], [piece('corredor', 'minotauros-corredor-de-bronce', 'player', 0, 7), piece('una', BRAWLER, 'player', 3, 5), piece('otra', BRAWLER, 'player', 5, 5)]);
    const first = act(state, { type: 'move', playerId: 'player', pieceId: 'una', to: { x: 3, y: 4 } });
    const second = act(first, { type: 'move', playerId: 'player', pieceId: 'otra', to: { x: 5, y: 4 } });
    expect([find(second, 'una').attackModifier, find(second, 'otra').attackModifier]).toEqual([1, 0]);
  });

  it('Gradas de los Clanes escruta 1 al comenzar tu turno', () => {
    expect(scries(nextOwnTurn(table([], [piece('gradas', 'minotauros-gradas-de-los-clanes', 'player', 0, 7)])))).toBeGreaterThan(0);
  });

  it('Tumba de los Campeones cura 1 al Nexo con la primera unidad propia que muere cada turno', () => {
    const state = table([], [piece('tumba', 'minotauros-tumba-de-los-campeones', 'player', 0, 7),
      piece('una', BRAWLER, 'player', 3, 4, { currentHealth: 1 }), piece('otra', BRAWLER, 'player', 4, 3, { currentHealth: 1 }),
      piece('verdugo', BRAWLER, 'ai', 3, 3, { currentHealth: 20 })]);
    const first = attack(state, 'una', 'verdugo');
    const second = attack(first, 'otra', 'verdugo');
    expect(first.players.player.nexusHealth).toBe(21);
    expect(second.players.player.nexusHealth).toBe(21);
  });

  it('Corazón del Laberinto da +1/+1 permanente a una aliada elegida al comenzar tu turno', () => {
    const turn = nextOwnTurn(table([], [piece('corazon', 'minotauros-corazon-del-laberinto', 'player', 0, 7), piece('aliada', BRAWLER, 'player', 3, 5)]));
    const unit = find(choose(turn, { pieceId: 'aliada' }), 'aliada');
    expect([unit.permanentAttackBonus, unit.permanentHealthBonus]).toEqual([1, 1]);
  });
});
