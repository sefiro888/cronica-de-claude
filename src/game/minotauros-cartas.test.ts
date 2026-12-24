import { describe, expect, it } from 'vitest';
import { currentAttack } from './attack';
import { act, byCard, cast, choose, deploy, endTurn, field, get, handIds, hit, options, pending, refusal, shieldOf, status, step, unit } from './cardTestKit';
import type { FieldOptions } from './cardTestKit';
import { CARD_BY_ID } from './cards';
import type { BoardPiece, MatchState, PlayerId } from './types';

/** Los Minotauros, carta a carta: cada prueba sale del TEXTO de la carta, no del código. */
const SPARE = 'minotauros-titan-de-los-pasajes';
const DHORAK = 'dhorak-rey-del-umbral-de-arena';
const minotauros = ({ hand = [], player, ...options }: Omit<FieldOptions, 'faction'>) => field({ faction: 'minotauros', ...options,
  player: { commanderId: 'kaela-voz-caldera', nexusHealth: 20, ...player }, hand: [...hand, SPARE] });
const mine = (id: string, cardId: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => unit(id, cardId, 'player', x, y, extra);
const foe = (id: string, cardId: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => unit(id, cardId, 'ai', x, y, extra);
const ally = (id: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => mine(id, 'oso-otso', x, y, extra);
const dummy = (id: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => foe(id, 'lancero-voluntario', x, y, { currentHealth: 30, ...extra });
const life = (state: MatchState, id: string) => get(state, id).currentHealth;
const nexus = (state: MatchState, id: PlayerId = 'player') => state.players[id].nexusHealth;
const nextTurn = (state: MatchState) => act(endTurn(state), { type: 'end-turn', playerId: 'ai' });
const extraMove = (state: MatchState, id: string) => 0 - (get(state, id).movementModifier ?? 0);
const dealt = (state: MatchState, attacker: string, defender: string) => life(state, defender) - life(hit(state, attacker, defender), defender);
const attackOf = (cardId: string) => CARD_BY_ID[cardId]!.attack!;
/** Corredor de dos casillas libres delante de `x`, con un blanco al final. */
const runway = (cardId: string, extra: readonly BoardPiece[] = [], rest: Partial<FieldOptions> = {}) =>
  minotauros({ ...rest, board: [mine('x', cardId, 3, 6, { currentHealth: 20 }), dummy('d', 3, 3), ...extra] });
const CHARGERS: readonly (readonly [string, number])[] = [
  ['minotauros-guerrero-del-umbral', 1], ['minotauros-campeon-de-bronce', 2], ['minotauros-lancero-del-corredor', 1],
  ['minotauros-senor-de-la-puerta', 1], ['minotauros-titan-de-los-pasajes', 2], ['dargun-el-asta-de-bronce', 2], ['escarabajo-de-bronce-rojo', 1],
];

describe('Minotauros · Carga', () => {
  it.each(CHARGERS)('%s: +%i al atacar tras avanzar dos casillas en línea recta', (id, bonus) => {
    const charged = step(runway(id), 'x', 3, 4);
    // Es del golpe, no de la ficha: su Ataque impreso no cambia al llegar.
    expect(currentAttack(charged, get(charged, 'x'))).toBe(attackOf(id));
    expect(dealt(charged, 'x', 'd')).toBe(attackOf(id) + bonus);
  });

  it('una sola casilla o quedarse quieta no son Carga; y al turno siguiente ya no vale', () => {
    const id = 'minotauros-guerrero-del-umbral';
    const one = step(minotauros({ board: [mine('x', id, 3, 5, { currentHealth: 20 }), dummy('d', 3, 3)] }), 'x', 3, 4);
    const still = minotauros({ board: [mine('x', id, 3, 4, { currentHealth: 20 }), dummy('d', 3, 3)] });
    const later = nextTurn(step(runway(id), 'x', 3, 4));
    for (const state of [one, still, later]) expect(dealt(state, 'x', 'd')).toBe(attackOf(id));
  });

  it('Titán de los Pasajes: Perforar', () => {
    const wounded = minotauros({ board: [mine('x', SPARE, 3, 4), dummy('d', 3, 3, { currentHealth: 2 })] });
    expect(nexus(wounded, 'ai') - nexus(hit(wounded, 'x', 'd'), 'ai')).toBe(attackOf(SPARE) - 2);
  });

  it.each([['minotauros-arena-de-los-reyes'], ['corredor-de-embestida'], ['cuerno-del-primer-acuerdo']])('%s: +1 hasta el final del turno a la primera que carga, a nadie más', (id) => {
    const start = minotauros({ board: [mine('s', id, 0, 7), ally('a', 3, 6), ally('b', 5, 6), ally('c', 7, 6)] });
    const short = step(start, 'c', 7, 5);
    const state = step(step(short, 'a', 3, 4), 'b', 5, 4);
    expect(['a', 'b', 'c'].map((who) => get(state, who).attackModifier)).toEqual([1, 0, 0]);
    expect(get(endTurn(state), 'a').attackModifier).toBe(0);
  });

  it('Dhorak: la primera que carga cada turno gana escudo 1; su poder, +1/+1 de Ataque y Movimiento y 2 de Vida', () => {
    const start = minotauros({ player: { commanderId: DHORAK, nexusHealth: 10 }, board: [ally('a', 3, 6), ally('b', 5, 6)] });
    const state = step(step(start, 'a', 3, 4), 'b', 5, 4);
    expect([shieldOf(state, 'a'), shieldOf(state, 'b')]).toEqual([1, 0]);
    const power = act(start, { type: 'commander-power', playerId: 'player' } as never);
    expect([get(power, 'a').attackModifier, extraMove(power, 'b'), nexus(power)]).toEqual([1, 1, 12]);
  });

  it('Desafío de Honor: 3 a una unidad enemiga, 4 si una aliada ha cargado este turno', () => {
    const start = minotauros({ hand: ['minotauros-desafio-de-honor'], board: [ally('a', 3, 6), dummy('d', 6, 2)] });
    const blow = (state: MatchState) => 30 - life(cast(state, 'minotauros-desafio-de-honor', 'd'), 'd');
    expect([blow(start), blow(step(start, 'a', 3, 5)), blow(step(start, 'a', 3, 4))]).toEqual([3, 3, 4]);
  });
});

describe('Minotauros · al entrar', () => {
  const board = [ally('junto', 3, 6), ally('lejos', 7, 6)];

  it('Heraldo (+1 de Ataque) y Bram (+1 de Movimiento): a otra elegida, hasta el final del turno', () => {
    const herald = deploy(minotauros({ hand: ['minotauros-heraldo-de-los-reyes'], board }), 'minotauros-heraldo-de-los-reyes', 3);
    expect([...options(herald)].sort()).toEqual(['junto', 'lejos']);
    const strong = choose(herald, { pieceId: 'lejos' });
    expect([get(strong, 'lejos').attackModifier, get(strong, 'junto').attackModifier, get(endTurn(strong), 'lejos').attackModifier]).toEqual([1, 0, 0]);
    const bram = choose(deploy(minotauros({ hand: ['bram-el-trompetero-del-umbral'], board }), 'bram-el-trompetero-del-umbral', 3), { pieceId: 'junto' });
    expect([extraMove(bram, 'junto'), extraMove(bram, 'lejos'), extraMove(endTurn(bram), 'junto')]).toEqual([1, 0, 0]);
  });

  it('Juez: escudo 2 a una aliada; Portador y Puerta: escudo 1, solo a una adyacente', () => {
    const judge = deploy(minotauros({ hand: ['minotauros-juez-de-los-desafios'], board }), 'minotauros-juez-de-los-desafios', 3);
    // «Una unidad aliada», sin «otra»: también puede quedárselo ella.
    expect(options(judge)).toHaveLength(3);
    expect(shieldOf(choose(judge, { pieceId: 'lejos' }), 'lejos')).toBe(2);
    for (const id of ['minotauros-portador-del-gran-escudo', 'minotauros-puerta-del-laberinto']) {
      const state = deploy(minotauros({ hand: [id], board }), id, 3);
      expect([id, options(state)]).toEqual([id, ['junto']]);
      expect([id, shieldOf(choose(state, { pieceId: 'junto' }), 'junto')]).toEqual([id, 1]);
    }
  });

  it('Arquitecto y Narek: 2 de Resistencia a la estructura más dañada, sin pasar del máximo', () => {
    const walls = [mine('mella', 'minotauros-puerta-del-laberinto', 0, 7, { currentHealth: 4 }), mine('rota', 'gradas-al-ocaso', 7, 7, { currentHealth: 2 })];
    for (const id of ['minotauros-arquitecto-del-laberinto', 'narek-el-agrimensor-de-pasajes']) {
      const state = deploy(minotauros({ hand: [id], board: walls }), id, 3);
      expect([id, life(state, 'mella'), life(state, 'rota')]).toEqual([id, 4, 4]);
      const tiny = deploy(minotauros({ hand: [id], board: [walls[0]!] }), id, 3);
      expect([id, life(tiny, 'mella')]).toEqual([id, 5]);
    }
  });

  it('Toro de las Columnas: +1/+1 si controlas una estructura; una del rival no cuenta', () => {
    const grown = (extra: readonly BoardPiece[]) => {
      const state = deploy(minotauros({ hand: ['toro-de-las-columnas'], board: extra }), 'toro-de-las-columnas', 3);
      const bull = byCard(state, 'toro-de-las-columnas');
      return [currentAttack(state, bull), bull.currentHealth];
    };
    expect([grown([mine('s', 'gradas-al-ocaso', 0, 7)]), grown([]), grown([foe('s', 'gradas-al-ocaso', 0, 0)])]).toEqual([[5, 7], [4, 6], [4, 6]]);
  });

  it('Varra: aturde a la enemiga con más Ataque', () => {
    const state = deploy(minotauros({ hand: ['varra-la-jueza-de-arenisca'], board: [dummy('floja', 1, 2), foe('fuerte', SPARE, 5, 2)] }), 'varra-la-jueza-de-arenisca', 3);
    expect([status(state, 'fuerte', 'stunned') !== undefined, status(state, 'floja', 'stunned')]).toEqual([true, undefined]);
  });

  it('Defensor gana escudo 1, Vigía escruta 1 y Caminante se mueve al llegar', () => {
    const guard = deploy(minotauros({ hand: ['minotauros-defensor-de-las-puertas'] }), 'minotauros-defensor-de-las-puertas', 3);
    expect(shieldOf(guard, byCard(guard, 'minotauros-defensor-de-las-puertas').instanceId)).toBe(1);
    expect(pending(deploy(minotauros({ hand: ['minotauros-vigia-de-la-arena'] }), 'minotauros-vigia-de-la-arena', 3))?.kind).toBe('scry');
    const walker = deploy(minotauros({ hand: ['minotauros-caminante-del-laberinto'] }), 'minotauros-caminante-del-laberinto', 3);
    const id = byCard(walker, 'minotauros-caminante-del-laberinto').instanceId;
    expect(get(step(walker, id, 3, 6), id).position).toEqual({ x: 3, y: 6 });
  });

  it('Cuerno: +1 de Movimiento a las demás; Pasaje: +1 de Vida permanente solo a la primera que entra', () => {
    const horn = deploy(minotauros({ hand: ['cuerno-del-primer-acuerdo'], board }), 'cuerno-del-primer-acuerdo', 1);
    expect([extraMove(horn, 'junto'), extraMove(horn, 'lejos')]).toEqual([1, 1]);
    const LANCER = 'minotauros-lancero-del-corredor';
    const passage = deploy(deploy(minotauros({ hand: [LANCER, LANCER], board: [mine('s', 'pasaje-de-los-dos-jueces', 0, 7)] }), LANCER, 3), LANCER, 5);
    expect(passage.board.filter((piece) => piece.cardId === LANCER).map((piece) => piece.currentHealth)).toEqual([CARD_BY_ID[LANCER]!.health! + 1, CARD_BY_ID[LANCER]!.health]);
  });
});

describe('Minotauros · turno a turno', () => {
  it('Heredero del Asta Rota: +1/+1 permanente la primera vez que sobrevive cada turno, no la segunda', () => {
    const heir = 'minotauros-heredero-del-asta-rota';
    const start = minotauros({ board: [mine('h', heir, 3, 4, { currentHealth: 20 }), foe('d', 'oso-otso', 3, 3, { currentHealth: 30 })] });
    const once = hit(start, 'h', 'd');
    expect([currentAttack(once, get(once, 'h')), get(once, 'h').permanentHealthBonus]).toEqual([4, 1]);
    const again = hit({ ...once, board: once.board.map((piece) => ({ ...piece, attackedThisTurn: false })) }, 'h', 'd');
    expect(get(again, 'h').permanentAttackBonus).toBe(1);
    expect(currentAttack(nextTurn(once), get(nextTurn(once), 'h'))).toBe(4);
  });

  it('Salón cura 1 a la dañada que elijas; Corazón da +1/+1 permanente a la que elijas', () => {
    const board = [ally('a', 3, 6, { currentHealth: 1 }), ally('sana', 5, 6)];
    const hall = nextTurn(minotauros({ board: [mine('s', 'minotauros-salon-de-los-escudos', 0, 7), ...board, ally('b', 7, 6, { currentHealth: 2 })] }));
    expect([...options(hall)].sort()).toEqual(['a', 'b']);
    expect(life(choose(hall, { pieceId: 'b' }), 'b')).toBe(3);
    const heart = nextTurn(minotauros({ board: [mine('s', 'minotauros-corazon-del-laberinto', 0, 7), ...board] }));
    const grown = choose(heart, { pieceId: 'sana' });
    expect([get(grown, 'sana').permanentAttackBonus, get(grown, 'sana').permanentHealthBonus]).toEqual([1, 1]);
  });

  it('Corredor de Bronce: +1 a la primera que mueves cada turno, aunque sea una casilla', () => {
    const start = minotauros({ board: [mine('s', 'minotauros-corredor-de-bronce', 0, 7), ally('a', 3, 6), ally('b', 5, 6)] });
    const state = step(step(start, 'a', 3, 5), 'b', 5, 5);
    expect([get(state, 'a').attackModifier, get(state, 'b').attackModifier, get(endTurn(state), 'a').attackModifier]).toEqual([1, 0, 0]);
  });

  it('Tumba de los Campeones: la primera aliada que muere cada turno cura 1 al Nexo', () => {
    const start = minotauros({ player: { nexusHealth: 10 }, board: [mine('s', 'minotauros-tumba-de-los-campeones', 0, 7),
      ally('a', 3, 4, { currentHealth: 1 }), ally('b', 5, 4, { currentHealth: 1 }), foe('d', 'oso-otso', 3, 3, { currentHealth: 30 }), foe('e', 'oso-otso', 5, 3, { currentHealth: 30 })] });
    const one = hit(start, 'a', 'd');
    expect([nexus(one), nexus(hit(one, 'b', 'e'))]).toEqual([11, 11]);
  });

  it('Gradas de los Clanes escruta 1; Arco del Regreso mueve 1 casilla, si quieres', () => {
    expect(pending(nextTurn(minotauros({ board: [mine('s', 'minotauros-gradas-de-los-clanes', 0, 7)] })))?.kind).toBe('scry');
    const arch = nextTurn(minotauros({ board: [mine('s', 'arco-del-regreso', 0, 7), ally('a', 3, 5)] }));
    expect(pending(arch)).toMatchObject({ kind: 'move', optional: true });
    expect(get(choose(arch, { pieceId: 'a', to: { x: 3, y: 6 } }), 'a').position).toEqual({ x: 3, y: 6 });
  });

  it('Columna y Escudo del Juez: escudo 1 a la de menos Vida sin escudo; Gradas al Ocaso cura 1 a la más herida', () => {
    const board = [ally('a', 3, 6, { currentHealth: 1, statuses: [{ kind: 'shielded', amount: 1 }] }), ally('b', 5, 6, { currentHealth: 2 }), ally('c', 7, 6)];
    for (const id of ['columna-del-asta-vendida', 'escudo-del-juez-viejo']) {
      const state = endTurn(minotauros({ board: [mine('s', id, 0, 7), ...board] }));
      expect([id, shieldOf(state, 'b'), shieldOf(state, 'c')]).toEqual([id, 1, 0]);
    }
    const steps = endTurn(minotauros({ board: [mine('s', 'gradas-al-ocaso', 0, 7), ...board] }));
    expect([life(steps, 'a'), life(steps, 'b')]).toEqual([2, 2]);
  });

  it('Hessa repara 1 a la estructura más dañada; Arena de los Testigos roba 1 y te pide descartar 1', () => {
    const hessa = nextTurn(minotauros({ board: [mine('h', 'hessa-la-canteria-del-laberinto', 3, 6), mine('rota', 'gradas-al-ocaso', 0, 7, { currentHealth: 2 })] }));
    expect(life(hessa, 'rota')).toBe(3);
    const arena = act(minotauros({ hand: ['oso-forestal'], board: [mine('s', 'arena-de-los-testigos', 0, 7)] }), { type: 'end-turn', playerId: 'player' });
    expect([pending(arena)?.kind, handIds(arena).length, arena.activePlayer]).toEqual(['discard', 3, 'player']);
  });
});

describe('Minotauros · hechizos', () => {
  const board = [ally('a', 3, 5), ally('b', 5, 5), dummy('d', 3, 2)];
  const play = (id: string, target?: string) => cast(minotauros({ hand: [id], board }), id, target);

  it('Último Desafío, Grito, Carga del Rey, Ruta Recta: a la aliada elegida y solo este turno', () => {
    const last = play('minotauros-el-ultimo-desafio', 'a');
    expect([get(last, 'a').attackModifier, shieldOf(last, 'a'), get(endTurn(last), 'a').attackModifier]).toEqual([3, 2, 0]);
    const cry = play('minotauros-grito-de-la-arena', 'a');
    expect([get(cry, 'a').attackModifier, get(cry, 'b').attackModifier, get(endTurn(cry), 'a').attackModifier]).toEqual([2, 0, 0]);
    for (const id of ['minotauros-carga-del-rey', 'ruta-recta-entre-muros']) expect([id, extraMove(play(id, 'a'), 'a'), extraMove(endTurn(play(id, 'a')), 'a')]).toEqual([id, 2, 0]);
  });

  it('Cerrar el Pasaje y Polvo del Desafío: la enemiga pierde 2 de Movimiento en su próximo turno', () => {
    for (const id of ['minotauros-cerrar-el-pasaje', 'polvo-del-desafio']) {
      const slow = play(id, 'd');
      const rival = endTurn(slow);
      expect([id, extraMove(rival, 'd'), extraMove(act(rival, { type: 'end-turn', playerId: 'ai' }), 'd')]).toEqual([id, -2, 0]);
      expect(refusal(minotauros({ hand: [id], board }), { type: 'play-card', playerId: 'player', cardInstanceId: 'mano-0', target: { kind: 'piece', pieceId: 'a' } })).toBeDefined();
    }
    expect(pending(play('polvo-del-desafio', 'd'))?.kind).toBe('scry');
  });

  it('Furia del Campeón: +2/+2 permanente', () => {
    const state = nextTurn(play('minotauros-furia-del-campeon', 'a'));
    expect([currentAttack(state, get(state, 'a')), life(state, 'a')]).toEqual([attackOf('oso-otso') + 2, CARD_BY_ID['oso-otso']!.health! + 2]);
  });

  it('Rugido (+2), Línea de Carga (+1/+1) y Gran Embestida (+2 y Perforar): a todas las tuyas, hasta el final del turno', () => {
    const roar = play('minotauros-rugido-del-laberinto');
    expect([get(roar, 'a').attackModifier, get(roar, 'b').attackModifier, get(roar, 'd').attackModifier, get(endTurn(roar), 'a').attackModifier]).toEqual([2, 2, 0, 0]);
    const line = play('linea-de-carga');
    expect([get(line, 'a').attackModifier, extraMove(line, 'b')]).toEqual([1, 1]);
    const rush = play('minotauros-la-gran-embestida');
    expect([extraMove(rush, 'a'), get(rush, 'b').grantedKeywords?.includes('pierce'), get(endTurn(rush), 'b').grantedKeywords ?? []]).toEqual([2, true, []]);
  });

  it('La Salida que se Abre: mueve hasta 2 casillas, escudo 1 y no recupera el ataque', () => {
    const start = minotauros({ hand: ['la-salida-que-se-abre'], board: [ally('a', 3, 4, { currentHealth: 20 }), dummy('d', 3, 3), dummy('e', 5, 3)] });
    const tired = cast(hit(start, 'a', 'd'), 'la-salida-que-se-abre', 'a');
    expect(shieldOf(tired, 'a')).toBe(1);
    const moved = pending(tired) ? choose(tired, { pieceId: 'a', to: { x: 5, y: 4 } }) : step(tired, 'a', 5, 4);
    expect(get(moved, 'a').position).toEqual({ x: 5, y: 4 });
    expect(refusal(moved, { type: 'attack-piece', playerId: 'player', attackerId: 'a', defenderId: 'e' })).toBeDefined();
  });

  it('Voto ante el Brasero: escudo 1 a dos aliadas elegidas', () => {
    const start = play('voto-ante-el-brasero');
    const both = choose(choose(start, { pieceId: 'a' }), { pieceId: 'b' });
    expect([shieldOf(both, 'a'), shieldOf(both, 'b'), pending(both)]).toEqual([1, 1, undefined]);
  });
});
