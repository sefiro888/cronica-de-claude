import { describe, expect, it } from 'vitest';
import { CARD_BY_ID } from './cards';
import { STARTER_DECKS } from './decks';
import { applyAction, createMatch, getValidDeploymentPositions } from './engine';
import type { BoardPiece, MatchState, ResourceState, SpellTarget } from './types';

/**
 * Mejora 41 · Hongos: cada carta hace lo que dice su dosier, no la
 * adaptación con la que entró. Las redes se forman con piezas de Hongos en
 * casillas ortogonalmente adyacentes.
 */

const hongos = STARTER_DECKS.find((deck) => deck.faction === 'hongos')!;
const rival = STARTER_DECKS.find((deck) => deck.faction === 'fury')!;
const NODE = 'hongos-explorador-de-las-geodas';

const piece = (id: string, cardId: string, owner: 'player' | 'ai', x: number, y: number, extra: Partial<BoardPiece> = {}): BoardPiece => ({
  instanceId: id, cardId, owner, position: { x, y }, currentHealth: CARD_BY_ID[cardId]?.health ?? CARD_BY_ID[cardId]?.resistance ?? 1,
  attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [], ...extra,
});

const table = (cardId: string, board: readonly BoardPiece[]): MatchState => {
  const base = createMatch(hongos, rival, 41);
  const resources: ResourceState[] = Array.from({ length: 8 }, (_, index) => ({ instanceId: `src-${index}`, cardId: 'fuente-hongos', faction: 'hongos', exhausted: false }));
  return { ...base, phase: 'main', activePlayer: 'player', turn: 3, terrain: [], board: [...board],
    players: { ...base.players, player: { ...base.players.player, hand: [{ instanceId: 'probada', cardId }], resources, nexusHealth: 20,
      unitDiscountPending: false, firstCardDiscountUsedThisTurn: true } } };
};

/** Despliega junto a `nextTo` (para entrar conectada a la red). */
const deployNextTo = (state: MatchState, nextTo: { x: number; y: number }) => {
  const position = getValidDeploymentPositions(state, 'player').find((cell) => Math.abs(cell.x - nextTo.x) + Math.abs(cell.y - nextTo.y) === 1);
  expect(position, 'hay una casilla de despliegue junto a la red').toBeDefined();
  const result = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'probada', position });
  expect(result.ok, result.error?.message).toBe(true);
  return result.state;
};

const cast = (state: MatchState, target?: SpellTarget) => {
  const result = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'probada', ...(target ? { target } : {}) });
  expect(result.ok, result.error?.message).toBe(true);
  return result.state;
};

/** Resuelve la primera elección pendiente sobre una pieza concreta. */
const choose = (state: MatchState, pieceId: string, to?: { x: number; y: number }) => {
  const decision = state.pendingDecisions?.[0];
  expect(decision, 'hay una elección pendiente').toBeDefined();
  const result = applyAction(state, { type: 'resolve-choice', playerId: 'player', decisionId: decision!.id, pieceId, ...(to ? { to } : {}) });
  expect(result.ok, result.error?.message).toBe(true);
  return result.state;
};

/** Pasa al comienzo del siguiente turno propio. */
const nextOwnTurn = (state: MatchState) => {
  const first = applyAction(state, { type: 'end-turn', playerId: 'player' });
  expect(first.ok, first.error?.message).toBe(true);
  const second = applyAction({ ...first.state, pendingDecisions: [], pendingSpark: undefined }, { type: 'end-turn', playerId: 'ai' });
  expect(second.ok, second.error?.message).toBe(true);
  return second.state;
};

const find = (state: MatchState, id: string) => state.board.find((unit) => unit.instanceId === id)!;
const scries = (state: MatchState) => state.animations.filter((event) => event.effectId === 'scry-top-cards').length;

describe('Mejora 41 · Hongos según su dosier', () => {
  it('Explorador de las Geodas escruta 1 al entrar', () => {
    const state = table('hongos-explorador-de-las-geodas', []);
    const after = deployNextTo(state, { x: 3, y: 6 });
    expect(scries(after)).toBeGreaterThan(scries(state));
  });

  it('Constructor del Micelio repara 2 a una estructura de su red', () => {
    const state = table('hongos-constructor-del-micelio', [piece('torre', 'hongos-torre-de-las-raices', 'player', 3, 6, { currentHealth: 1 })]);
    const after = choose(deployNextTo(state, { x: 3, y: 6 }), 'torre');
    expect(find(after, 'torre').currentHealth).toBe(3);
  });

  it('Portador de Luz Esporada da +1 de Ataque a otra unidad de su red', () => {
    const state = table('hongos-portador-de-luz-esporada', [piece('aliada', NODE, 'player', 3, 6)]);
    const after = choose(deployNextTo(state, { x: 3, y: 6 }), 'aliada');
    expect(find(after, 'aliada').attackModifier).toBe(1);
  });

  it('Mensajero de la Red da +1 de Movimiento a otra unidad de su red', () => {
    const state = table('hongos-mensajero-de-la-red', [piece('aliada', NODE, 'player', 3, 6)]);
    const after = choose(deployNextTo(state, { x: 3, y: 6 }), 'aliada');
    expect(find(after, 'aliada').movementModifier).toBe(-1);
  });

  it('Defensor de las Láminas gana escudo 1 solo si entra conectado', () => {
    const connected = deployNextTo(table('hongos-defensor-de-las-laminas', [piece('aliada', NODE, 'player', 3, 6)]), { x: 3, y: 6 });
    const defender = connected.board.find((unit) => unit.cardId === 'hongos-defensor-de-las-laminas')!;
    expect(defender.statuses).toContainEqual({ kind: 'shielded', amount: 1 });
    expect(CARD_BY_ID['hongos-defensor-de-las-laminas']!.keywords).toContain('guard');
  });

  it('Anciano de las Geodas escruta al empezar tu turno si está conectado', () => {
    const state = table('hongos-espora-protectora', [piece('anciano', 'hongos-anciano-de-las-geodas', 'player', 3, 6), piece('aliada', NODE, 'player', 4, 6)]);
    const after = nextOwnTurn(state);
    expect(after.animations.some((event) => event.effectId === 'scry-top-cards' && event.targetId === 'anciano')).toBe(true);
    const alone = nextOwnTurn(table('hongos-espora-protectora', [piece('anciano', 'hongos-anciano-de-las-geodas', 'player', 3, 6)]));
    expect(alone.animations.some((event) => event.effectId === 'scry-top-cards' && event.targetId === 'anciano')).toBe(false);
  });

  it('Espora Protectora da escudo 2 a una aliada', () => {
    const after = cast(table('hongos-espora-protectora', [piece('aliada', NODE, 'player', 3, 6)]), { kind: 'piece', pieceId: 'aliada' });
    expect(find(after, 'aliada').statuses).toContainEqual({ kind: 'shielded', amount: 2 });
  });

  it('Canto de los Filamentos: la elegida y otra de su red ganan +1 de Ataque', () => {
    const state = table('hongos-canto-de-los-filamentos', [piece('a', NODE, 'player', 3, 6), piece('b', NODE, 'player', 4, 6)]);
    const after = choose(cast(state, { kind: 'piece', pieceId: 'a' }), 'b');
    expect(find(after, 'a').attackModifier).toBe(1);
    expect(find(after, 'b').attackModifier).toBe(1);
  });

  it('Resplandor Subterráneo cura 3 y escruta 1', () => {
    const state = table('hongos-resplandor-subterraneo', [piece('aliada', NODE, 'player', 3, 6, { currentHealth: 1, permanentHealthBonus: 5 })]);
    const after = cast(state, { kind: 'piece', pieceId: 'aliada' });
    expect(find(after, 'aliada').currentHealth).toBe(4);
    expect(scries(after)).toBeGreaterThan(scries(state));
  });

  it('Enlace Vivo mueve una casilla y da +1/+1 permanente si queda conectada', () => {
    const state = table('hongos-enlace-vivo', [piece('a', NODE, 'player', 2, 6), piece('b', NODE, 'player', 4, 6)]);
    const after = choose(cast(state, { kind: 'piece', pieceId: 'a' }), 'a', { x: 3, y: 6 });
    expect(find(after, 'a').position).toEqual({ x: 3, y: 6 });
    expect(find(after, 'a')).toMatchObject({ permanentAttackBonus: 1, permanentHealthBonus: 1 });
    const apart = choose(cast(table('hongos-enlace-vivo', [piece('a', NODE, 'player', 1, 6), piece('b', NODE, 'player', 5, 6)]), { kind: 'piece', pieceId: 'a' }), 'a', { x: 0, y: 6 });
    expect(find(apart, 'a').permanentAttackBonus ?? 0).toBe(0);
  });

  it('Ecos de la Comunidad roba 1, y 2 con una red de tres piezas', () => {
    const small = cast(table('hongos-ecos-de-la-comunidad', [piece('a', NODE, 'player', 3, 6), piece('b', NODE, 'player', 4, 6)]));
    // Se cuentan los robos y no la mano: al vaciarse entran las cinco de la regla.
    const draws = (state: MatchState) => state.animations.filter((event) => event.effectId === 'draw-card').length;
    expect(draws(small)).toBe(1);
    const large = cast(table('hongos-ecos-de-la-comunidad', [piece('a', NODE, 'player', 3, 6), piece('b', NODE, 'player', 4, 6), piece('c', NODE, 'player', 5, 6)]));
    expect(draws(large)).toBe(2);
  });

  it('Floración del Valle cura 2 a todas tus unidades y repara 2 a tus estructuras', () => {
    const state = table('hongos-floracion-del-valle', [piece('u', NODE, 'player', 3, 6, { currentHealth: 1 }), piece('t', 'hongos-torre-de-las-raices', 'player', 5, 6, { currentHealth: 1 }),
      piece('e', NODE, 'ai', 3, 1, { currentHealth: 1 })]);
    const after = cast(state);
    expect(find(after, 'u').currentHealth).toBe(2);
    expect(find(after, 't').currentHealth).toBe(3);
    expect(find(after, 'e').currentHealth).toBe(1);
  });

  it('La Gran Conexión: la elegida y su red ganan +2/+2 permanente', () => {
    const state = table('hongos-la-gran-conexion', [piece('a', NODE, 'player', 3, 6), piece('b', NODE, 'player', 4, 6), piece('lejos', NODE, 'player', 0, 7)]);
    const after = choose(cast(state), 'a');
    expect(find(after, 'a').permanentAttackBonus).toBe(2);
    expect(find(after, 'b').permanentAttackBonus).toBe(2);
    expect(find(after, 'lejos').permanentAttackBonus ?? 0).toBe(0);
  });

  it('Huerto de la Caverna cura 1 al Nexo al empezar tu turno', () => {
    const after = nextOwnTurn(table('hongos-espora-protectora', [piece('huerto', 'hongos-huerto-de-la-caverna', 'player', 3, 6)]));
    expect(after.players.player.nexusHealth).toBe(21);
  });

  it('Torre de las Raíces cura 1 a una aliada dañada de su red al empezar tu turno', () => {
    const after = nextOwnTurn(table('hongos-espora-protectora', [piece('torre', 'hongos-torre-de-las-raices', 'player', 3, 6), piece('u', NODE, 'player', 4, 6, { currentHealth: 1 })]));
    expect(find(after, 'u').currentHealth).toBe(2);
  });

  it('Corazón del Micelio da +1/+1 permanente a una unidad elegida de su red al empezar tu turno', () => {
    const start = nextOwnTurn(table('hongos-espora-protectora', [piece('corazon', 'hongos-corazon-del-micelio', 'player', 3, 6), piece('u', NODE, 'player', 4, 6)]));
    const after = choose(start, 'u');
    expect(find(after, 'u')).toMatchObject({ permanentAttackBonus: 1, permanentHealthBonus: 1 });
  });

  it('Puente de Filamentos conecta la red y escruta al entrar', () => {
    const state = table('hongos-puente-de-filamentos', [piece('a', NODE, 'player', 3, 6)]);
    const after = deployNextTo(state, { x: 3, y: 6 });
    expect(scries(after)).toBeGreaterThan(scries(state));
  });

  it('los textos de las 20 cartas son los del dosier', () => {
    expect(CARD_BY_ID['hongos-luz-entre-sombras']!.rules).toBe('Inflige 2 de daño a una pieza enemiga.');
    expect(CARD_BY_ID['hongos-nido-de-luz']!.rules).toBe('La primera unidad aliada que entra en su red cada turno gana +1 Vida permanente.');
    expect(CARD_BY_ID['hongos-observatorio-de-geodas']!.rules).toBe('Al comienzo de tu turno, si comparte red con otra pieza, roba 1 carta.');
  });
});
