import { describe, expect, it } from 'vitest';
import { currentAttack } from './attack';
import { act, byCard, cast, choose, deploy, endTurn, field, get, handIds, hit, options, pending, refusal, shieldOf, skipAll, step, unit } from './cardTestKit';
import type { FieldOptions } from './cardTestKit';
import { CARD_BY_ID } from './cards';
import type { BoardPiece, MatchState, PlayerId } from './types';

/** Los Centauros, carta a carta: cada prueba sale del TEXTO de la carta, no del código. */
const SPARE = 'centauros-senor-de-las-grandes-llanuras';
const centauros = ({ hand = [], player, ...options }: Omit<FieldOptions, 'faction'>) => field({ faction: 'centauros', ...options,
  player: { commanderId: 'kaela-voz-caldera', nexusHealth: 20, ...player }, hand: [...hand, SPARE] });
const mine = (id: string, cardId: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => unit(id, cardId, 'player', x, y, extra);
const foe = (id: string, cardId: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => unit(id, cardId, 'ai', x, y, extra);
const ally = (id: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => mine(id, 'oso-otso', x, y, extra);
const dummy = (id: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => foe(id, 'rodelero', x, y, { currentHealth: 30, ...extra });
const life = (state: MatchState, id: string) => get(state, id).currentHealth;
const drawn = (state: MatchState) => handIds(state).length - 1;
const nexus = (state: MatchState, id: PlayerId = 'player') => state.players[id].nexusHealth;
const nextTurn = (state: MatchState) => act(endTurn(state), { type: 'end-turn', playerId: 'ai' });
const extraMove = (state: MatchState, id: string) => 0 - (get(state, id).movementModifier ?? 0);
const OTSO = CARD_BY_ID['oso-otso']!;

describe('Centauros · En marcha y Retirada', () => {
  it.each([['yegua-de-los-siete-riachuelos', 1], ['centauros-arquero-de-la-colina', 1], ['centauros-veterano-del-alba', 1], ['centauros-jinete-de-la-tormenta', 2]])(
    '%s: +%i solo durante su ataque y solo si se ha movido este turno', (id, bonus) => {
      const start = centauros({ board: [mine('x', id, 3, 5, { currentHealth: 20 }), dummy('d', 3, 3)] });
      const moved = step(start, 'x', 3, 4);
      expect(currentAttack(moved, get(moved, 'x'))).toBe(CARD_BY_ID[id]!.attack);
      const still = centauros({ board: [mine('x', id, 3, 4, { currentHealth: 20 }), dummy('d', 3, 3)] });
      expect([30 - life(hit(moved, 'x', 'd'), 'd'), 30 - life(hit(still, 'x', 'd'), 'd')]).toEqual([CARD_BY_ID[id]!.attack! + bonus, CARD_BY_ID[id]!.attack!]);
    });

  it('Estandarte del Viento: +1 de Ataque este turno a la primera que mueves, y solo a esa', () => {
    const start = centauros({ board: [mine('s', 'centauros-estandarte-del-viento', 7, 7), ally('a', 3, 5), ally('b', 5, 5)] });
    const both = step(step(start, 'a', 3, 4), 'b', 5, 4);
    expect([currentAttack(both, get(both, 'a')), currentAttack(both, get(both, 'b'))]).toEqual([OTSO.attack! + 1, OTSO.attack!]);
    expect(currentAttack(endTurn(both), get(endTurn(both), 'a'))).toBe(OTSO.attack!);
  });

  it('Alarma de la Caravana: escudo 1 a todas tus unidades', () => {
    const id = 'centauros-alarma-de-la-caravana';
    const after = cast(centauros({ hand: [id], board: [ally('a', 3, 5), ally('b', 6, 6), dummy('d', 3, 2)] }), id);
    expect([shieldOf(after, 'a'), shieldOf(after, 'b'), shieldOf(after, 'd')]).toEqual([1, 1, 0]);
  });

  it('Señor de las Grandes Llanuras: +1 a tus OTRAS unidades en marcha', () => {
    const start = centauros({ board: [mine('s', 'centauros-senor-de-las-grandes-llanuras', 0, 5), ally('a', 3, 5, { currentHealth: 20 }), dummy('d', 3, 3), dummy('e', 0, 3)] });
    const moved = step(step(start, 'a', 3, 4), 's', 0, 4);
    expect([30 - life(hit(moved, 'a', 'd'), 'd'), 30 - life(hit(moved, 's', 'e'), 'e')]).toEqual([OTSO.attack! + 1, CARD_BY_ID['centauros-senor-de-las-grandes-llanuras']!.attack]);
  });

  it.each([['iren-el-rastreador-de-tormentas'], ['onar-el-guardian-del-rebano'], ['centauros-defensor-de-la-caravana']])('%s: escudo 1 tras moverse', (id) => {
    const start = centauros({ board: [mine('x', id, 3, 5)] });
    expect([shieldOf(start, 'x'), shieldOf(step(start, 'x', 3, 4), 'x')]).toEqual([0, 1]);
  });

  it.each([['tirsa-arquera-del-vado'], ['centauros-arquero-de-la-luna'], ['centauros-veterano-del-alba']])('%s: después de atacar puede moverse 1 casilla, aunque ya se hubiera movido', (id) => {
    const struck = hit(step(centauros({ board: [mine('x', id, 3, 5, { currentHealth: 20 }), dummy('d', 3, 3)] }), 'x', 3, 4), 'x', 'd');
    expect(pending(struck)?.optional).toBe(true);
    const back = choose(struck, { pieceId: 'x', to: { x: 3, y: 5 } });
    expect([get(back, 'x').position, pending(back)]).toEqual([{ x: 3, y: 5 }, undefined]);
    expect(pending(skipAll(struck))).toBeUndefined();
  });

  it('Finta en el Barranco: +1 de Ataque y Retirada, solo este turno', () => {
    const start = cast(centauros({ hand: ['finta-en-el-barranco'], board: [ally('a', 3, 4, { currentHealth: 20 }), dummy('d', 3, 3)] }), 'finta-en-el-barranco', 'a');
    const struck = hit(start, 'a', 'd');
    expect([30 - life(struck, 'd'), pending(struck)?.kind]).toEqual([OTSO.attack! + 1, 'move']);
    const later = nextTurn(start);
    expect([currentAttack(later, get(later, 'a')), pending(hit(later, 'a', 'd'))]).toEqual([OTSO.attack, undefined]);
  });

  it('Estandarte bajo la Lluvia y Sairon: la primera que mueves cada turno, +1 hasta el final', () => {
    const banner = (options: Partial<FieldOptions>, id?: string) => {
      const start = centauros({ ...options, board: [...(id ? [mine('e', id, 0, 7)] : []), ally('a', 3, 5), ally('b', 5, 5)] });
      const moved = step(step(start, 'a', 3, 4), 'b', 5, 4);
      const after = endTurn(moved);
      return [get(moved, 'a').attackModifier, get(moved, 'b').attackModifier, get(after, 'a').attackModifier];
    };
    expect(banner({}, 'estandarte-bajo-la-lluvia')).toEqual([1, 0, 0]);
    expect(banner({ player: { commanderId: 'sairon-explorador-del-horizonte' } })).toEqual([1, 0, 0]);
  });

  it('Saira: solo la primera que mueves gana escudo 1 y Retirada', () => {
    const start = centauros({ player: { commanderId: 'saira-flecha-del-ocaso' }, board: [ally('a', 3, 5, { currentHealth: 20 }), ally('b', 5, 5, { currentHealth: 20 }), dummy('d', 3, 3), dummy('e', 5, 3)] });
    const moved = step(step(start, 'a', 3, 4), 'b', 5, 4);
    expect([shieldOf(moved, 'a'), shieldOf(moved, 'b')]).toEqual([1, 0]);
    expect([pending(hit(moved, 'a', 'd'))?.kind, pending(hit(moved, 'b', 'e'))]).toEqual(['move', undefined]);
  });
});

describe('Centauros · al entrar', () => {
  it('Ave de la Ruta Perdida da +1 de Movimiento; Niala cura 2; las dos, a otra elegida', () => {
    const board = [ally('a', 0, 5, { currentHealth: 1 }), ally('b', 6, 5, { currentHealth: 1 })];
    const bird = deploy(centauros({ hand: ['ave-de-la-ruta-perdida'], board }), 'ave-de-la-ruta-perdida', 3);
    expect([...options(bird)].sort()).toEqual(['a', 'b']);
    const swift = choose(bird, { pieceId: 'b' });
    expect([extraMove(swift, 'a'), extraMove(swift, 'b'), extraMove(endTurn(swift), 'b')]).toEqual([0, 1, 0]);
    const healer = choose(deploy(centauros({ hand: ['niala-la-herbolaria-de-tienda'], board }), 'niala-la-herbolaria-de-tienda', 3), { pieceId: 'a' });
    expect([life(healer, 'a'), life(healer, 'b')]).toEqual([3, 1]);
  });

  it('Lora: escudo 1 para ella y para otra aliada adyacente', () => {
    const lora = deploy(centauros({ hand: ['lora-la-guardiana-de-los-acuerdos'], board: [ally('a', 2, 7), ally('lejos', 6, 7)] }), 'lora-la-guardiana-de-los-acuerdos', 3);
    expect(options(lora)).toEqual(['a']);
    const both = choose(lora, { pieceId: 'a' });
    expect([shieldOf(both, 'a'), shieldOf(both, byCard(both, 'lora-la-guardiana-de-los-acuerdos').instanceId)]).toEqual([1, 1]);
  });

  it('Maela: roba una estructura y escruta 1', () => {
    const maela = deploy(centauros({ hand: ['maela-la-tejedora-de-rutas'], deck: ['oso-forestal', 'oso-forestal', 'mapa-de-las-estaciones'] }), 'maela-la-tejedora-de-rutas', 3);
    expect([handIds(maela).includes('mapa-de-las-estaciones'), pending(maela)?.kind]).toEqual([true, 'scry']);
  });
});

describe('Centauros · turno a turno', () => {
  it('Caravana de las Pieles Azules y Círculo: roba 1 más con tres unidades; las estructuras no cuentan', () => {
    const quiet = drawn(nextTurn(centauros({})));
    for (const id of ['caravana-de-las-pieles-azules', 'centauros-circulo-de-los-ancianos']) {
      const extra = (count: number) => drawn(nextTurn(centauros({ board: [mine('x', id, 0, 7), ...[1, 2, 3].slice(0, count).map((x) => ally(`a${x}`, x, 6))] }))) - quiet;
      expect([id, extra(2), extra(3)]).toEqual([id, 0, 1]);
    }
  });

  it('Cauce y Refugio: +1 de Movimiento a tus unidades; Mapa y Mirador escrutan 1', () => {
    for (const id of ['cauce-de-los-dos-vados', 'centauros-refugio-del-horizonte']) {
      const state = nextTurn(centauros({ board: [mine('x', id, 0, 7), ally('a', 3, 6), ally('b', 5, 6)] }));
      expect([id, extraMove(state, 'a'), extraMove(state, 'b')]).toEqual([id, 1, 1]);
    }
    for (const id of ['mapa-de-las-estaciones', 'centauros-mirador-de-la-llanura']) expect([id, pending(nextTurn(centauros({ board: [mine('x', id, 0, 7)] })))?.kind]).toEqual([id, 'scry']);
  });

  it('Hoguera: al final del turno cura 2 a la más herida y da escudo 1 a la de menos Vida sin escudo; Piedras cura 1', () => {
    const board = [ally('a', 3, 6, { currentHealth: 1, statuses: [{ kind: 'shielded', amount: 1 }] }), ally('b', 5, 6, { currentHealth: 3 })];
    const fire = endTurn(centauros({ board: [mine('x', 'hoguera-que-no-se-apaga', 0, 7), ...board] }));
    expect([life(fire, 'a'), life(fire, 'b'), shieldOf(fire, 'b')]).toEqual([3, 3, 1]);
    const stones = endTurn(centauros({ board: [mine('x', 'piedras-del-antiguo-pacto', 0, 7), ...board] }));
    expect([life(stones, 'a'), life(stones, 'b')]).toEqual([2, 3]);
  });

  it('Solana: puedes mover 1 casilla a una aliada, y ese movimiento la pone En marcha', () => {
    const state = nextTurn(centauros({ board: [mine('x', 'solana-la-que-escucha-el-viento', 0, 7), mine('a', 'yegua-de-los-siete-riachuelos', 3, 5, { currentHealth: 20 }), dummy('d', 3, 3)] }));
    expect(pending(state)).toMatchObject({ kind: 'move', optional: true });
    const moved = choose(state, { pieceId: 'a', to: { x: 3, y: 4 } });
    expect(30 - life(hit(moved, 'a', 'd'), 'd')).toBe(CARD_BY_ID['yegua-de-los-siete-riachuelos']!.attack! + 1);
    expect(step(moved, 'a', 2, 4)).toBeDefined();
  });

  it('Campamento, Tienda y Corral', () => {
    expect(nexus(nextTurn(centauros({ player: { nexusHealth: 10 }, board: [mine('x', 'centauros-campamento-de-las-tribus', 0, 7)] })))).toBe(11);
    const tent = nextTurn(centauros({ board: [mine('x', 'centauros-tienda-del-sanador', 0, 7), ally('a', 3, 6, { currentHealth: 1 }), ally('b', 5, 6, { currentHealth: 2 }), ally('sana', 6, 6)] }));
    expect([...options(tent)].sort()).toEqual(['a', 'b']);
    expect(life(choose(tent, { pieceId: 'b' }), 'b')).toBe(3);
    const LANCER = 'centauros-lancero-del-campamento';
    const corral = deploy(deploy(centauros({ hand: [LANCER, LANCER], board: [mine('x', 'centauros-corral-de-la-caravana', 0, 7)] }), LANCER, 3), LANCER, 5);
    expect(corral.board.filter((piece) => piece.cardId === LANCER).map((piece) => piece.currentHealth)).toEqual([CARD_BY_ID[LANCER]!.health! + 1, CARD_BY_ID[LANCER]!.health]);
  });
});

describe('Centauros · hechizos', () => {
  it('Flecha desde el Ocaso: 2 a una pieza enemiga, 3 si tienes una unidad en marcha', () => {
    const board = [ally('a', 0, 6), foe('muro', 'boveda-de-las-siete-llaves', 3, 3)];
    const wall = CARD_BY_ID['boveda-de-las-siete-llaves']!.resistance!;
    const start = centauros({ hand: ['flecha-desde-el-ocaso'], board });
    expect([wall - life(cast(start, 'flecha-desde-el-ocaso', 'muro'), 'muro'), wall - life(cast(step(start, 'a', 0, 5), 'flecha-desde-el-ocaso', 'muro'), 'muro')]).toEqual([2, 3]);
  });

  it('Flecha en Movimiento: 3 o 4, y solo a unidades', () => {
    const start = centauros({ hand: ['centauros-flecha-en-movimiento'], board: [ally('a', 0, 6), dummy('d', 3, 3), foe('muro', 'torre-horizonte', 5, 3)] });
    expect([30 - life(cast(start, 'centauros-flecha-en-movimiento', 'd'), 'd'), 30 - life(cast(step(start, 'a', 0, 5), 'centauros-flecha-en-movimiento', 'd'), 'd')]).toEqual([3, 4]);
    expect(refusal(start, { type: 'play-card', playerId: 'player', cardInstanceId: 'mano-0', target: { kind: 'piece', pieceId: 'muro' } })).toBeDefined();
  });

  it('Relevo y Tormenta: hasta dos unidades, 1 casilla cada una; +1 de Ataque o escudo 1 para todas', () => {
    for (const id of ['relevo-entre-tribus', 'tormenta-sobre-las-tiendas']) {
      const start = cast(centauros({ hand: [id], board: [ally('a', 1, 5), ally('b', 3, 5), ally('c', 5, 5)] }), id);
      const moved = choose(choose(start, { pieceId: 'a', to: { x: 1, y: 4 } }), { pieceId: 'b', to: { x: 3, y: 4 } });
      expect([id, pending(moved), get(moved, 'a').position.y, get(moved, 'b').position.y]).toEqual([id, undefined, 4, 4]);
      const [attack, shield] = id === 'relevo-entre-tribus' ? [1, 0] : [0, 1];
      expect(['a', 'b', 'c'].map((piece) => [get(moved, piece).attackModifier, shieldOf(moved, piece)])).toEqual(Array.from({ length: 3 }, () => [attack, shield]));
      expect(pending(choose(start, { skip: true }))).toBeUndefined();
    }
  });

  it('Sendero que se Mueve y Vuelta entre Hierbas mueven hasta 1 y 2 casillas, sin devolver el ataque', () => {
    for (const [id, reach] of [['sendero-que-se-mueve', 1], ['centauros-vuelta-entre-hierbas', 2]] as const) {
      const spent = centauros({ hand: [id], board: [ally('a', 3, 6, { attackedThisTurn: true, lastAttackTurn: 5, attackCount: 1 } as Partial<BoardPiece>), dummy('d', 3, 6 - reach - 1)] });
      const start = cast(spent, id, 'a');
      expect([id, options(start).length > 0]).toEqual([id, true]);
      const moved = choose(start, { pieceId: 'a', to: { x: 3, y: 6 - reach } });
      expect(get(moved, 'a').position.y).toBe(6 - reach);
      expect(refusal(moved, { type: 'attack-piece', playerId: 'player', attackerId: 'a', defenderId: 'd' })).toBeDefined();
      expect(pending(moved)?.kind).toBe(id === 'sendero-que-se-mueve' ? 'scry' : undefined);
    }
  });
});
