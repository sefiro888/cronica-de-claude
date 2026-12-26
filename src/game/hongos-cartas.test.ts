import { describe, expect, it } from 'vitest';
import { currentAttack } from './attack';
import { act, byCard, cast, choose, deploy, endTurn, field, find, get, handIds, hit, options, pending, shieldOf, step, unit } from './cardTestKit';
import type { FieldOptions } from './cardTestKit';
import { CARD_BY_ID } from './cards';
import { getValidAttacks } from './engine';
import type { BoardPiece, MatchState, PlayerId } from './types';

/** Los Hongos, carta a carta: cada prueba sale del TEXTO de la carta, no del código. */
const SPARE = 'titan-de-los-tres-caminos';
const hongos = ({ hand = [], player, ...options }: Omit<FieldOptions, 'faction'>) => field({ faction: 'hongos', ...options,
  player: { commanderId: 'kaela-voz-caldera', nexusHealth: 20, ...player }, hand: [...hand, SPARE] });
const mine = (id: string, cardId: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => unit(id, cardId, 'player', x, y, extra);
const foe = (id: string, cardId: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => unit(id, cardId, 'ai', x, y, extra);
/** Una unidad de Hongos sin texto que estorbe, y un puente de piedra para alargar la red. */
const node = (id: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => mine(id, 'hongos-caminante-de-raices', x, y, extra);
const bridge = (id: string, x: number, y: number) => mine(id, 'hongos-puente-de-filamentos', x, y);
const stranger = (id: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => mine(id, 'oso-otso', x, y, extra);
const dummy = (id: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => foe(id, 'rodelero', x, y, { currentHealth: 30, ...extra });
const life = (state: MatchState, id: string) => get(state, id).currentHealth;
const drawn = (state: MatchState) => handIds(state).length - 1;
const nexus = (state: MatchState, id: PlayerId = 'player') => state.players[id].nexusHealth;
const nextTurn = (state: MatchState) => act(endTurn(state), { type: 'end-turn', playerId: 'ai' });
const NODE = CARD_BY_ID['hongos-caminante-de-raices']!;

describe('Hongos · la red', () => {
  it.each([['hongos-santuario-de-esporas', 0, 1], ['jardin-de-esporas-dormidas', 0, 1], ['hongos-nido-de-luz', 1, 0], ['puente-de-la-confianza', 1, 0]])(
    '%s: la primera unidad que entra en su red cada turno, desplegada o andando', (home, health, shield) => {
      const entered = deploy(hongos({ hand: ['babosa-de-los-filamentos', 'babosa-de-los-filamentos'], board: [mine('casa', home, 3, 6)] }), 'babosa-de-los-filamentos', 3);
      const babosa = CARD_BY_ID['babosa-de-los-filamentos']!.health!;
      expect([byCard(entered, 'babosa-de-los-filamentos').currentHealth, shieldOf(entered, byCard(entered, 'babosa-de-los-filamentos').instanceId)]).toEqual([babosa + 1 + health, shield]);
      const board = [mine('casa', home, 3, 4), node('a', 5, 4), node('b', 3, 6), stranger('s', 1, 4)];
      const walked = step(hongos({ board }), 'a', 4, 4);
      expect([life(walked, 'a'), shieldOf(walked, 'a')]).toEqual([NODE.health! + health, shield]);
      const second = step(walked, 'b', 3, 5);
      expect([life(second, 'b'), shieldOf(second, 'b')]).toEqual([NODE.health!, 0]);
      const outsider = step(hongos({ board }), 's', 2, 4);
      expect([life(outsider, 's'), shieldOf(outsider, 's')]).toEqual([CARD_BY_ID['oso-otso']!.health!, 0]);
    });

  it('moverse dentro de la red en la que ya estabas no es entrar en ella', () => {
    const state = hongos({ board: [mine('casa', 'hongos-santuario-de-esporas', 3, 4), bridge('p', 3, 5), node('a', 2, 4)] });
    expect(shieldOf(step(state, 'a', 2, 5), 'a')).toBe(0);
  });

  it.each([['hongos-coloso-de-la-caverna'], ['titan-de-los-tres-caminos']])('%s: +2 de Ataque con otras dos piezas de su red, también al defenderse', (id) => {
    const attack = (others: readonly BoardPiece[]) => {
      const state = hongos({ board: [mine('x', id, 3, 4), ...others] });
      return currentAttack(state, get(state, 'x')) - CARD_BY_ID[id]!.attack!;
    };
    expect([attack([]), attack([node('a', 4, 4)]), attack([node('a', 4, 4), bridge('b', 5, 4)]), attack([node('a', 4, 4), node('b', 0, 0)])]).toEqual([0, 0, 2, 0]);
  });

  it.each([['duelista-de-las-esporas'], ['centinela-de-las-laminas-negras'], ['hongos-corredor-del-estanque']])('%s: +1 solo al atacar y solo conectada', (id) => {
    const dealt = (others: readonly BoardPiece[]) => {
      const state = hongos({ board: [mine('x', id, 3, 4, { currentHealth: 20 }), dummy('d', 3, 3), ...others] });
      expect(currentAttack(state, get(state, 'x'))).toBe(CARD_BY_ID[id]!.attack);
      return 30 - life(hit(state, 'x', 'd'), 'd') - CARD_BY_ID[id]!.attack!;
    };
    expect([dealt([]), dealt([stranger('s', 4, 4)]), dealt([node('a', 4, 4)])]).toEqual([0, 0, 1]);
  });

  it('Tejedor del Vacío y Vigía del Puente: +1 de Alcance conectados', () => {
    for (const id of ['tejedor-del-vacio-entre-puentes', 'hongos-vigia-del-puente-vivo']) {
      const range = CARD_BY_ID[id]!.range ?? 1;
      const reach = (others: readonly BoardPiece[]) => {
        const state = hongos({ board: [mine('x', id, 3, 7), dummy('d', 3, 7 - range - 1), ...others] });
        return getValidAttacks(state, 'x').pieceIds.length;
      };
      expect([id, reach([]), reach([node('a', 4, 7)])]).toEqual([id, 0, 1]);
    }
  });

  it('Babosa y Guardián: +1 de Vida máxima mientras sigan conectados', () => {
    const state = hongos({ hand: ['babosa-de-los-filamentos'], board: [node('a', 3, 6)] });
    const joined = deploy(state, 'babosa-de-los-filamentos', 3);
    const id = byCard(joined, 'babosa-de-los-filamentos').instanceId;
    expect(life(joined, id)).toBe(4);
    expect(life(step(joined, 'a', 3, 5), id)).toBe(3);
  });
});

describe('Hongos · al entrar', () => {
  it('Sanador cura 2 y Tejedor de Filamentos da +1/+1 para siempre, solo dentro de su red', () => {
    const board = [node('a', 3, 6, { currentHealth: 1 }), node('b', 3, 5), node('lejos', 0, 0), stranger('s', 2, 7)];
    const healer = deploy(hongos({ hand: ['hongos-sanador-de-la-comunidad'], board }), 'hongos-sanador-de-la-comunidad', 3);
    expect(options(healer)).not.toContain('lejos');
    expect(options(healer)).not.toContain('s');
    expect(life(choose(healer, { pieceId: 'a' }), 'a')).toBe(Math.min(3, NODE.health!));
    const weaver = deploy(hongos({ hand: ['hongos-tejedor-de-filamentos'], board }), 'hongos-tejedor-de-filamentos', 3);
    expect([...options(weaver)].sort()).toEqual(['a', 'b']);
    const grown = nextTurn(choose(weaver, { pieceId: 'b' }));
    expect([currentAttack(grown, get(grown, 'b')), life(grown, 'b')]).toEqual([NODE.attack! + 1, NODE.health! + 1]);
  });

  it('Barquero, Reina y Tejedor ofrecen solo otras unidades de su red', () => {
    const board = [node('a', 3, 6), node('b', 3, 5), bridge('p', 4, 6), node('lejos', 0, 0), stranger('s', 2, 7)];
    const ferry = deploy(hongos({ hand: ['barquero-del-rio-ciego'], board }), 'barquero-del-rio-ciego', 3);
    expect([...options(ferry)].sort()).toEqual(['a', 'b']);
    const moved = choose(ferry, { pieceId: 'a' });
    expect(get(moved, 'a').movementModifier).toBe(-1);
    expect(get(endTurn(moved), 'a').movementModifier ?? 0).toBe(0);
    const queen = deploy(hongos({ hand: ['reina-de-las-campanas-coral'], board }), 'reina-de-las-campanas-coral', 3);
    expect(shieldOf(queen, byCard(queen, 'reina-de-las-campanas-coral').instanceId)).toBe(2);
    const crowned = nextTurn(choose(queen, { pieceId: 'b' }));
    expect([currentAttack(crowned, get(crowned, 'b')), life(crowned, 'b')]).toEqual([NODE.attack! + 2, NODE.health! + 2]);
  });

  it('Reina y Manada: sin red, ni escudo ni elección', () => {
    for (const id of ['reina-de-las-campanas-coral', 'manada-de-linternas']) {
      const alone = deploy(hongos({ hand: [id], board: [node('lejos', 0, 0), stranger('s', 4, 7)] }), id, 3);
      expect([id, shieldOf(alone, byCard(alone, id).instanceId), pending(alone)]).toEqual([id, 0, undefined]);
    }
    const pack = deploy(hongos({ hand: ['manada-de-linternas'], board: [bridge('p', 3, 6)] }), 'manada-de-linternas', 3);
    expect(shieldOf(pack, byCard(pack, 'manada-de-linternas').instanceId)).toBe(1);
  });

  it('Cartógrafa roba una estructura; Restauradora, la de arriba', () => {
    const deck = ['oso-forestal', 'hongos-puente-de-filamentos', 'oso-forestal'];
    expect(handIds(deploy(hongos({ hand: ['cartografa-de-hilos'], deck }), 'cartografa-de-hilos', 3))).toContain('hongos-puente-de-filamentos');
    expect(drawn(deploy(hongos({ hand: ['cartografa-de-hilos'], deck: ['oso-forestal'] }), 'cartografa-de-hilos', 3))).toBe(0);
    expect(drawn(deploy(hongos({ hand: ['restauradora-de-memorias'], deck }), 'restauradora-de-memorias', 3))).toBe(1);
  });

  it('Lumino: la primera unidad que entra conectada en tu turno gana escudo 1 y cura 1 al Nexo, una vez', () => {
    const state = hongos({ hand: ['babosa-de-los-filamentos', 'babosa-de-los-filamentos'], player: { commanderId: 'lumino-voz-de-la-red', nexusHealth: 15 }, board: [bridge('p', 3, 6)] });
    expect(nexus(deploy(state, 'babosa-de-los-filamentos', 6))).toBe(15);
    const first = deploy(state, 'babosa-de-los-filamentos', 3);
    const second = deploy(first, 'babosa-de-los-filamentos', 4);
    expect([nexus(first), nexus(second)]).toEqual([16, 16]);
    expect(second.board.filter((piece) => piece.cardId === 'babosa-de-los-filamentos').map((piece) => shieldOf(second, piece.instanceId))).toEqual([1, 0]);
  });
});

describe('Hongos · al comienzo del turno', () => {
  const wounded = (id: string, x: number, y: number, health: number) => node(id, x, y, { currentHealth: health });

  it('Torre, Cultivador y Corazón de la Marea curan 1 a la más herida de su red', () => {
    for (const id of ['hongos-torre-de-las-raices', 'hongos-maestro-cultivador', 'corazon-de-la-marea-subterranea']) {
      const state = nextTurn(hongos({ player: { nexusHealth: 10 }, board: [mine('x', id, 3, 6, { currentHealth: 1 }), wounded('a', 4, 6, 2), wounded('b', 2, 6, 1), wounded('lejos', 0, 0, 1)] }));
      expect([id, life(state, 'a'), life(state, 'b'), life(state, 'lejos'), life(state, 'x')]).toEqual([id, 2, 2, 1, 1]);
      expect(nexus(state)).toBe(id === 'corazon-de-la-marea-subterranea' ? 11 : 10);
    }
  });

  it('Ciudad y Corazón del Micelio: eliges otra unidad de su red para +1/+1 permanente', () => {
    for (const id of ['ciudad-de-las-cupulas', 'hongos-corazon-del-micelio']) {
      const state = nextTurn(hongos({ board: [mine('x', id, 3, 6), node('a', 4, 6), node('b', 5, 6), node('lejos', 0, 0)] }));
      expect([...options(state)].sort()).toEqual(['a', 'b']);
      const grown = nextTurn(choose(state, { pieceId: 'b' }));
      expect([id, currentAttack(grown, get(grown, 'b')), life(grown, 'b')]).toEqual([id, NODE.attack! + 1, NODE.health! + 1]);
    }
  });

  it('Oráculo y Umbral solo si comparten red', () => {
    const quiet = drawn(nextTurn(hongos({})));
    const threshold = (others: readonly BoardPiece[]) => drawn(nextTurn(hongos({ board: [mine('x', 'umbral-de-los-susurros', 3, 6), ...others] }))) - quiet;
    expect([threshold([]), threshold([node('a', 4, 6)])]).toEqual([0, 1]);
    const oracle = (others: readonly BoardPiece[]) => pending(nextTurn(hongos({ board: [mine('x', 'oraculo-de-las-geodas', 3, 6), ...others] })))?.kind;
    expect([oracle([]), oracle([node('a', 4, 6)])]).toEqual([undefined, 'scry']);
  });
});

describe('Hongos · hechizos', () => {
  it('Nudo de Micelio y Enlace Vivo mueven 1 casilla; +1/+1 solo si queda conectada', () => {
    for (const id of ['nudo-de-micelio', 'hongos-enlace-vivo']) {
      const state = cast(hongos({ hand: [id], board: [node('a', 3, 4), bridge('p', 5, 4)] }), id, 'a');
      const joined = choose(state, { pieceId: 'a', to: { x: 4, y: 4 } });
      expect([id, currentAttack(joined, get(joined, 'a')), life(joined, 'a')]).toEqual([id, NODE.attack! + 1, NODE.health! + 1]);
      const apart = choose(state, { pieceId: 'a', to: { x: 2, y: 4 } });
      expect([currentAttack(apart, get(apart, 'a')), life(apart, 'a')]).toEqual([NODE.attack, NODE.health]);
    }
  });

  it('Fractura: 3 a la elegida y 1 a otra enemiga, la de menos Vida', () => {
    const state = cast(hongos({ hand: ['fractura-de-la-red'], board: [dummy('a', 3, 3), dummy('b', 5, 3, { currentHealth: 5 }), dummy('c', 6, 3, { currentHealth: 9 })] }), 'fractura-de-la-red', 'a');
    expect([life(state, 'a'), life(state, 'b'), life(state, 'c')]).toEqual([27, 4, 9]);
  });

  it('Vigilia: +2 a la elegida y a otra de su red hasta el final del turno, y roba 1', () => {
    const state = cast(hongos({ hand: ['vigilia-de-los-cien-ojos'], board: [node('a', 3, 4), node('b', 4, 4), node('lejos', 0, 0)] }), 'vigilia-de-los-cien-ojos', 'a');
    expect(options(state)).toEqual(['b']);
    const both = choose(state, { pieceId: 'b' });
    expect([get(both, 'a').attackModifier, get(both, 'b').attackModifier, drawn(both)]).toEqual([2, 2, 1]);
    const over = endTurn(both);
    expect([get(over, 'a').attackModifier, get(over, 'b').attackModifier]).toEqual([0, 0]);
  });

  it('La Gran Conexión: cualquier unidad aliada; la que no es de Hongos la recibe sola', () => {
    const state = cast(hongos({ hand: ['hongos-la-gran-conexion'], board: [node('a', 3, 4), node('b', 4, 4), stranger('s', 5, 4)] }), 'hongos-la-gran-conexion');
    expect([...options(state)].sort()).toEqual(['a', 'b', 's']);
    const net = choose(state, { pieceId: 'a' });
    expect(['a', 'b', 's'].map((id) => get(net, id).attackModifier)).toEqual([2, 2, 0]);
    const alone = choose(state, { pieceId: 's' });
    expect(['a', 'b', 's'].map((id) => get(alone, id).attackModifier)).toEqual([0, 0, 2]);
    expect(find(alone, 's')?.permanentHealthBonus).toBe(2);
  });
});
