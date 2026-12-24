import { describe, expect, it } from 'vitest';
import { act, byCard, cast, choose, deploy, endTurn, field, find, get, handIds, hit, options, pending, refusal, shieldOf, skipAll, step, unit } from './cardTestKit';
import type { FieldOptions } from './cardTestKit';
import { settleHandChoices } from './aiChoices';
import { CARD_BY_ID } from './cards';
import { getValidMoves } from './engine';
import type { BoardPiece, MatchState, PlayerId } from './types';

/** Los Corsarios, carta a carta: cada prueba sale del TEXTO de la carta, no del código. */
const SPARE = 'corsarios-corsario-de-las-mil-tormentas';
const corsarios = ({ hand = [], player, ...options }: Omit<FieldOptions, 'faction'>) => field({ faction: 'corsarios', ...options,
  player: { commanderId: 'kaela-voz-caldera', nexusHealth: 20, ...player }, hand: [...hand, SPARE] });
const mine = (id: string, cardId: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => unit(id, cardId, 'player', x, y, extra);
const foe = (id: string, cardId: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => unit(id, cardId, 'ai', x, y, extra);
/** Aliada sin texto (4/4) y enemiga sin texto (3 de Ataque) que aguanta lo que le echen. */
const ally = (id: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => mine(id, 'oso-otso', x, y, extra);
const dummy = (id: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => foe(id, 'lancero-voluntario', x, y, { currentHealth: 30, ...extra });
const prey = (id: string, x: number, y: number) => dummy(id, x, y, { currentHealth: 1 });
const fog = (...cells: readonly (readonly [number, number])[]): Partial<MatchState> => ({ mist: cells.map(([x, y]) => ({ position: { x, y }, creator: 'player' as PlayerId })) });
const misty = (state: MatchState) => (state.mist ?? []).map(({ position }) => `${position.x},${position.y}`).sort();
const at = (state: MatchState, x: number, y: number) => choose(state, { to: { x, y } });
const life = (state: MatchState, id: string) => get(state, id).currentHealth;
const dealt = (state: MatchState, attacker: string, defender: string) => life(state, defender) - (find(settleHandChoices(hit(state, attacker, defender)), defender)?.currentHealth ?? 0);
const drawn = (state: MatchState) => handIds(state).length - 1;
const nexus = (state: MatchState, id: PlayerId = 'player') => state.players[id].nexusHealth;
/** Principio de tu siguiente turno, con lo pendiente aún por contestar. */
const nextTurn = (state: MatchState) => act(endTurn(state), { type: 'end-turn', playerId: 'ai' });

describe('Corsarios · Niebla', () => {
  it('quita 1 a los golpes de lejos, no a los de cerca, y dura hasta tu siguiente turno', () => {
    const board = [mine('lejos', 'minotauros-lancero-del-corredor', 3, 5), ally('cerca', 4, 3), dummy('d', 3, 3)];
    expect(dealt(corsarios({ board }), 'lejos', 'd')).toBe(3);
    expect(dealt(corsarios({ board, state: fog([3, 3]) }), 'lejos', 'd')).toBe(2);
    expect(dealt(corsarios({ board, state: fog([3, 3]) }), 'cerca', 'd')).toBe(4);
    const later = endTurn(corsarios({ board, state: fog([3, 3]) }));
    expect(misty(later)).toEqual(['3,3']);
    expect(misty(endTurn(later))).toEqual([]);
  });

  it('Vigía, Gaviota y Nora la crean en su casilla al entrar; Nora repara además la estructura más dañada', () => {
    expect(misty(deploy(corsarios({ hand: ['corsarios-vigia-de-la-niebla'] }), 'corsarios-vigia-de-la-niebla', 2))).toEqual(['2,7']);
    expect(misty(deploy(corsarios({ hand: ['gaviota-de-la-campana-oculta'] }), 'gaviota-de-la-campana-oculta', 2))).toEqual(['2,7']);
    // La que tiene 3 de 7 ha perdido más que la que tiene 2 de 3.
    const nora = deploy(corsarios({ hand: ['nora-la-calafate-del-refugio'], board: [mine('faro', 'corsarios-faro-del-puerto-oculto', 0, 7, { currentHealth: 2 }), mine('puerto', 'puerto-que-desaparece-al-alba', 6, 7, { currentHealth: 3 })] }), 'nora-la-calafate-del-refugio', 3);
    expect([life(nora, 'faro'), life(nora, 'puerto'), misty(nora)]).toEqual([2, 5, ['3,7']]);
  });

  it('Manto, Humo, Mapa y Botín: las casillas las eliges tú, hasta el número que dice la carta', () => {
    const cloak = cast(corsarios({ hand: ['corsarios-manto-de-niebla'] }), 'corsarios-manto-de-niebla');
    expect(misty(at(at(cloak, 1, 1), 5, 5))).toEqual(['1,1', '5,5']);
    expect(misty(skipAll(at(cloak, 1, 1)))).toEqual(['1,1']);
    const smoke = cast(corsarios({ hand: ['humo-sobre-el-canal-falso'] }), 'humo-sobre-el-canal-falso');
    const smoked = at(at(smoke, 0, 0), 0, 1);
    expect([misty(smoked), pending(smoked)?.kind]).toEqual([['0,0', '0,1'], 'scry']);
    const map = cast(corsarios({ hand: ['mapa-de-las-rutas-incompletas'] }), 'mapa-de-las-rutas-incompletas');
    expect([pending(map)?.kind, pending(map)?.amount]).toEqual(['scry', 2]);
    expect(misty(at(choose(map, { skip: true }), 4, 4))).toEqual(['4,4']);
    const loot = cast(corsarios({ hand: ['botin-que-cambia-de-muelle', 'pinche-de-polvora'] }), 'botin-que-cambia-de-muelle');
    const fogged = at(loot, 2, 2);
    expect([handIds(fogged).length, pending(fogged)?.kind, misty(fogged)]).toEqual([3, 'discard', ['2,2']]);
    expect(handIds(choose(fogged, { pieceId: options(fogged)[0] }))).toHaveLength(2);
  });

  it('Capitán (hasta dos), Campana y Farol (una) al entrar; Navío y Puerto (hasta dos) al empezar tu turno', () => {
    for (const [id, count] of [['corsarios-capitan-de-la-quilla-negra', 2], ['campana-del-bajio', 1], ['farol-de-la-ruta-falsa', 1]] as const) {
      const entered = deploy(corsarios({ hand: [id] }), id, 3);
      expect(pending(entered), id).toMatchObject({ kind: 'mist', remaining: count });
    }
    for (const id of ['corsarios-navio-de-la-quilla-negra', 'puerto-que-desaparece-al-alba']) {
      const turn = nextTurn(corsarios({ board: [mine('x', id, 3, 7)] }));
      expect(pending(turn), id).toMatchObject({ kind: 'mist', remaining: 2, optional: true });
      expect(misty(at(at(turn, 1, 1), 2, 2)), id).toEqual(['1,1', '2,2']);
    }
  });

  it('Faro del Puerto Oculto y La Cubierta la ponen al empezar tu turno bajo una pieza tuya, a tu elección', () => {
    for (const id of ['corsarios-faro-del-puerto-oculto', 'la-cubierta-de-los-seis-pasos']) {
      const turn = nextTurn(corsarios({ board: [mine('x', id, 3, 7), ally('a', 5, 5), dummy('d', 1, 1)] }));
      expect([...options(turn)].sort(), id).toEqual(['a', 'x']);
      expect(misty(choose(turn, { pieceId: 'a' })), id).toEqual(['5,5']);
    }
  });

  it('Señal de la Campana, Escape y Paso Lateral la dejan en la casilla de la unidad', () => {
    const signal = cast(corsarios({ hand: ['corsarios-senal-de-la-campana'], board: [ally('a', 3, 5)] }), 'corsarios-senal-de-la-campana', 'a');
    expect([get(signal, 'a').attackModifier, misty(signal)]).toEqual([2, ['3,5']]);
    expect(get(endTurn(signal), 'a').attackModifier).toBe(0);
    for (const id of ['corsarios-escape-entre-arrecifes', 'paso-lateral-bajo-la-bruma']) {
      const spent = corsarios({ hand: [id], board: [ally('a', 3, 5, { attackedThisTurn: true, movedThisTurn: true })] });
      const moved = choose(cast(spent, id, 'a'), { pieceId: 'a', to: { x: 3, y: 3 } });
      expect([get(moved, 'a').position, misty(moved), get(moved, 'a').attackedThisTurn], id).toEqual([{ x: 3, y: 3 }, ['3,3'], true]);
    }
  });

  it('La Última Travesía hiere a cada unidad enemiga y cubre a las tuyas', () => {
    const after = cast(corsarios({ hand: ['corsarios-la-ultima-travesia'], board: [ally('a', 3, 5), mine('s', 'campana-del-bajio', 0, 7), dummy('d', 1, 1), prey('p', 6, 1), foe('muro', 'torre-horizonte', 5, 0)] }), 'corsarios-la-ultima-travesia');
    expect([life(after, 'd'), find(after, 'p'), life(after, 'muro'), misty(after)]).toEqual([28, undefined, CARD_BY_ID['torre-horizonte']!.resistance, ['3,5']]);
  });

  it('Navegante y Gato la dejan atrás una vez por turno, también si los mueve un hechizo tuyo', () => {
    for (const id of ['corsarios-navegante-del-faro-roto', 'gato-del-panol-verde']) {
      const board = [mine('n', id, 3, 5)];
      const walked = step(corsarios({ hand: ['corsarios-escape-entre-arrecifes'], board }), 'n', 3, 4);
      expect(pending(walked), id).toMatchObject({ kind: 'mist', optional: true, anchor: { x: 3, y: 5 } });
      const left = at(walked, 3, 5);
      expect(misty(left), id).toEqual(['3,5']);
      const again = choose(cast(left, 'corsarios-escape-entre-arrecifes', 'n'), { pieceId: 'n', to: { x: 3, y: 2 } });
      expect(pending(again), id).toBeUndefined();
      const spell = choose(cast(corsarios({ hand: ['corsarios-escape-entre-arrecifes'], board }), 'corsarios-escape-entre-arrecifes', 'n'), { pieceId: 'n', to: { x: 3, y: 3 } });
      expect(misty(at(spell, 3, 5)), id).toEqual(['3,3', '3,5']);
    }
  });

  it('entrar en Niebla: el Astillero y la Cubierta dan escudo 1 y el Puerto 2, solo a la primera de cada turno', () => {
    const board = [ally('a', 3, 5), ally('b', 5, 5)];
    for (const [id, shield] of [['corsarios-astillero-de-niebla', 1], ['la-cubierta-de-los-seis-pasos', 1], ['puerto-que-desaparece-al-alba', 2]] as const) {
      const first = step(corsarios({ board: [...board, mine('s', id, 0, 7)], state: fog([3, 4], [5, 4]) }), 'a', 3, 4);
      const second = step(first, 'b', 5, 4);
      expect([shieldOf(second, 'a'), shieldOf(second, 'b')], id).toEqual([shield, 0]);
    }
    const both = step(step(corsarios({ board: [...board, mine('s', 'corsarios-astillero-de-niebla', 0, 7), mine('t', 'puerto-que-desaparece-al-alba', 7, 7)], state: fog([3, 4], [5, 4]) }), 'a', 3, 4), 'b', 5, 4);
    expect([shieldOf(both, 'a'), shieldOf(both, 'b')]).toEqual([2, 0]);
    expect(shieldOf(step(corsarios({ board: [...board, mine('s', 'corsarios-astillero-de-niebla', 0, 7)] }), 'a', 3, 4), 'a')).toBe(0);
  });
});

describe('Corsarios · atacar desde la Niebla', () => {
  it('Abordador, Tarek y Sira: +1 de Ataque solo si empiezan dentro', () => {
    for (const id of ['corsarios-abordador-del-velo', 'tarek-el-buzo-del-cobre', 'sira-la-piloto-de-canales']) {
      const board = [mine('x', id, 3, 4), dummy('d', 3, 3)];
      const base = CARD_BY_ID[id]!.attack!;
      expect([dealt(corsarios({ board }), 'x', 'd'), dealt(corsarios({ board, state: fog([3, 4]) }), 'x', 'd'), dealt(corsarios({ board, state: fog([3, 3]) }), 'x', 'd')], id).toEqual([base, base + 1, base]);
    }
  });

  it('Artillero: 1 de daño antes del golpe; si con eso basta, no hay contragolpe', () => {
    const board = [mine('x', 'corsarios-artillero-de-la-bruma', 3, 4), dummy('d', 3, 3), prey('p', 4, 4)];
    expect(dealt(corsarios({ board }), 'x', 'd')).toBe(2);
    expect(dealt(corsarios({ board, state: fog([3, 4]) }), 'x', 'd')).toBe(3);
    const shot = hit(corsarios({ board, state: fog([3, 4]) }), 'x', 'p');
    expect([find(shot, 'p'), life(shot, 'x')]).toEqual([undefined, 3]);
  });

  it('Corsario de las Mil Tormentas: 2 al Nexo enemigo, ataque a quien ataque', () => {
    const board = [mine('x', SPARE, 3, 4, { currentHealth: 30 }), dummy('d', 3, 3)];
    const start = nexus(corsarios({ board }), 'ai');
    expect(nexus(hit(corsarios({ board }), 'x', 'd'), 'ai')).toBe(start);
    expect(nexus(hit(corsarios({ board, state: fog([3, 4]) }), 'x', 'd'), 'ai')).toBe(start - 2);
  });

  it('Emboscada del Faro: 3 de daño, 4 si está en Niebla, y solo a unidades', () => {
    const board = [dummy('d', 3, 3), foe('muro', 'torre-horizonte', 5, 0)];
    const hand = ['corsarios-emboscada-del-faro'];
    expect(life(cast(corsarios({ hand, board }), hand[0]!, 'd'), 'd')).toBe(27);
    expect(life(cast(corsarios({ hand, board, state: fog([3, 3]) }), hand[0]!, 'd'), 'd')).toBe(26);
    expect(refusal(corsarios({ hand, board }), { type: 'play-card', playerId: 'player', cardInstanceId: 'mano-0', target: { kind: 'piece', pieceId: 'muro' } })).toBeDefined();
  });

  it('Abordaje entre Brumas: solo a quien está en Niebla; +2 de Ataque y una casilla si quieres', () => {
    const board = [ally('a', 3, 5, { movedThisTurn: true }), ally('b', 5, 5)];
    const state = corsarios({ hand: ['corsarios-abordaje-entre-brumas'], board, state: fog([3, 5]) });
    expect(refusal(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'mano-0', target: { kind: 'piece', pieceId: 'b' } })).toBeDefined();
    const boarded = cast(state, 'corsarios-abordaje-entre-brumas', 'a');
    expect([get(boarded, 'a').attackModifier, pending(boarded)?.optional]).toEqual([2, true]);
    expect(get(choose(boarded, { pieceId: 'a', to: { x: 3, y: 4 } }), 'a').position).toEqual({ x: 3, y: 4 });
    expect(get(endTurn(skipAll(boarded)), 'a').attackModifier).toBe(0);
  });
});

describe('Corsarios · Saqueo y presas', () => {
  const kill = (cardId: string, extra: readonly BoardPiece[] = [], more: Omit<FieldOptions, 'faction'> = {}) =>
    hit(corsarios({ ...more, board: [mine('x', cardId, 0, 7), ally('a', 3, 4), prey('p', 3, 3), prey('q', 4, 4), ...extra] }), 'a', 'p');

  it('Contramaestre, Guardián, Almacén, Capitán y Navío cobran una vez por turno', () => {
    const boss = kill('corsarios-contramaestre-del-puerto-oculto');
    expect(options(boss)).toEqual(['a']);
    expect(get(choose(boss, { pieceId: 'a' }), 'a').attackModifier).toBe(1);
    expect(shieldOf(kill('corsarios-guardian-del-botin'), 'x')).toBe(1);
    expect(pending(kill('corsarios-almacen-de-botin'))).toMatchObject({ kind: 'scry', amount: 1 });
    expect(drawn(kill('corsarios-capitan-de-la-quilla-negra'))).toBe(1);
    const ship = kill('corsarios-navio-de-la-quilla-negra', [ally('b', 4, 5)]);
    const start = nexus(corsarios({}), 'ai');
    expect(nexus(ship, 'ai')).toBe(start - 1);
    expect(nexus(hit(ship, 'b', 'q'), 'ai')).toBe(start - 1);
  });

  it('no hay Saqueo en el turno del rival', () => {
    const board = [mine('x', 'corsarios-capitan-de-la-quilla-negra', 0, 7), ally('a', 3, 4), prey('p', 3, 3)];
    expect(drawn(hit(endTurn(corsarios({ board })), 'p', 'a'))).toBe(0);
  });

  it('Cazador, Tarek y Bastian roban por su primera presa del turno, también al defenderse', () => {
    for (const id of ['corsarios-cazador-de-recompensas', 'tarek-el-buzo-del-cobre', 'bastian-el-cerrajero-del-muelle']) {
      const board = [mine('x', id, 3, 4, { currentHealth: 9 }), prey('p', 3, 3), foe('muro', 'torre-horizonte', 4, 4, { currentHealth: 1 })];
      expect(drawn(hit(corsarios({ board }), 'x', 'p')), id).toBe(1);
      expect(drawn(hit(corsarios({ board }), 'x', 'muro')), id).toBe(0);
      const defended = hit(endTurn(corsarios({ board })), 'p', 'x');
      expect([find(defended, 'p'), drawn(defended)], id).toEqual([undefined, 1]);
    }
  });

  it('Tesoro del Naufragio roba 2 y cura 2 solo si hubo Saqueo este turno', () => {
    const hand = ['corsarios-tesoro-del-naufragio'];
    const plain = cast(corsarios({ hand }), hand[0]!);
    expect([drawn(plain), nexus(plain)]).toEqual([2, 20]);
    const looted = cast(kill('corsarios-guardian-del-botin', [], { hand }), hand[0]!);
    expect([drawn(looted), nexus(looted)]).toEqual([2, 22]);
  });
});

describe('Corsarios · al entrar', () => {
  it('Timonel y Sira mueven una casilla a otra aliada adyacente, si quieres', () => {
    for (const id of ['corsarios-timonel-del-arrecife', 'sira-la-piloto-de-canales']) {
      const entered = deploy(corsarios({ hand: [id], board: [ally('a', 3, 6), ally('lejos', 6, 6)] }), id, 3);
      expect([options(entered), pending(entered)?.optional], id).toEqual([['a'], true]);
      expect(get(choose(entered, { pieceId: 'a', to: { x: 3, y: 5 } }), 'a').position, id).toEqual({ x: 3, y: 5 });
    }
  });

  it('Cartógrafo y Bram escrutan 2, Lina 1, y roban si entran en Niebla', () => {
    for (const [id, amount] of [['corsarios-cartografo-de-mareas-viejas', 2], ['bram-el-cartografo-de-bancos', 2], ['lina-la-vigia-de-los-faroles', 1]] as const) {
      const dry = deploy(corsarios({ hand: [id] }), id, 3);
      const wet = deploy(corsarios({ hand: [id], state: fog([3, 7]) }), id, 3);
      expect([pending(dry)?.amount, pending(dry)?.thenDraw, pending(wet)?.thenDraw], id).toEqual([amount, undefined, 1]);
      expect(drawn(choose(wet, { skip: true })), id).toBe(1);
    }
  });

  it('Buzo y Cormorán escrutan 1 si hay algo en tu descarte; Dara escruta 3 y roba 1', () => {
    for (const id of ['corsarios-buzo-del-naufragio', 'cormoran-de-la-bodega-oculta']) {
      expect(pending(deploy(corsarios({ hand: [id] }), id, 3)), id).toBeUndefined();
      expect(pending(deploy(corsarios({ hand: [id], player: { discard: [{ instanceId: 'z', cardId: 'oso-otso' }] } }), id, 3)), id).toMatchObject({ kind: 'scry', amount: 1 });
    }
    expect(pending(deploy(corsarios({ hand: ['dara-la-lectora-de-corrientes'] }), 'dara-la-lectora-de-corrientes', 3))).toMatchObject({ kind: 'scry', amount: 3, thenDraw: 1 });
  });

  it('Grumete da +1 de Ataque a una adyacente; Oriol, escudo 1 a cualquiera; Yelena roba y descarta', () => {
    const cabin = deploy(corsarios({ hand: ['corsarios-grumete-de-la-campana'], board: [ally('a', 3, 6), ally('lejos', 6, 6)] }), 'corsarios-grumete-de-la-campana', 3);
    expect(options(cabin)).toEqual(['a']);
    expect(get(choose(cabin, { pieceId: 'a' }), 'a').attackModifier).toBe(1);
    const rope = deploy(corsarios({ hand: ['oriol-el-cordelero-del-muelle'], board: [ally('lejos', 6, 6)] }), 'oriol-el-cordelero-del-muelle', 3);
    expect(options(rope)).toHaveLength(2);
    expect(shieldOf(choose(rope, { pieceId: 'lejos' }), 'lejos')).toBe(1);
    const rations = deploy(corsarios({ hand: ['yelena-la-guardiana-de-raciones'] }), 'yelena-la-guardiana-de-raciones', 3);
    expect([handIds(rations).length, pending(rations)?.kind]).toEqual([2, 'discard']);
  });

  it('Perro del Ancla: +1/+1 para siempre solo si controlas una estructura', () => {
    const id = 'perro-del-ancla-oxidada';
    const alone = byCard(deploy(corsarios({ hand: [id] }), id, 3), id);
    const housed = byCard(endTurn(deploy(corsarios({ hand: [id], board: [mine('s', 'corsarios-muelle-de-las-cadenas', 0, 7, { firstEntryUsedTurn: 5 })] }), id, 3)), id);
    expect([alone.attackModifier, alone.currentHealth, housed.attackModifier, housed.currentHealth]).toEqual([0, 3, 1, 4]);
  });

  it('Muelle de las Cadenas: +1 de Vida a la primera que entra cada turno; dos muelles, +2', () => {
    const dock = (id: string, x: number) => mine(id, 'corsarios-muelle-de-las-cadenas', x, 7);
    const hand = ['corsarios-espadachin-del-muelle', 'bastian-el-cerrajero-del-muelle'];
    const one = deploy(deploy(corsarios({ hand, board: [dock('m', 0)] }), hand[0]!, 3), hand[1]!, 5);
    expect([byCard(one, hand[0]!).currentHealth, byCard(one, hand[1]!).currentHealth]).toEqual([3, 2]);
    const two = deploy(deploy(corsarios({ hand, board: [dock('m', 0), dock('n', 1)] }), hand[0]!, 3), hand[1]!, 5);
    expect([byCard(two, hand[0]!).currentHealth, byCard(two, hand[1]!).currentHealth]).toEqual([4, 2]);
  });
});

describe('Corsarios · turno a turno', () => {
  it('Cocinero y Elías curan 1 a la vecina más herida, nunca a sí mismos', () => {
    for (const id of ['corsarios-cocinero-de-a-bordo', 'elias-el-cocinero-del-regreso']) {
      const turn = nextTurn(corsarios({ board: [mine('x', id, 3, 5, { currentHealth: 1 }), ally('a', 3, 6, { currentHealth: 3 }), ally('b', 4, 5, { currentHealth: 1 }), ally('lejos', 6, 6, { currentHealth: 1 })] }));
      expect(['x', 'a', 'b', 'lejos'].map((name) => life(turn, name)), id).toEqual([1, 3, 2, 1]);
    }
  });

  it('dos Tabernas del Sin Puerto y un solo herido: la segunda no pregunta por nadie', () => {
    const turn = nextTurn(corsarios({ board: [mine('t1', 'corsarios-taberna-del-sin-puerto', 0, 7), mine('t2', 'corsarios-taberna-del-sin-puerto', 1, 7),
      ally('a', 3, 6, { currentHealth: 3 })] }));
    expect(options(turn)).toEqual(['a']);
    const healed = choose(turn, { pieceId: 'a' });
    expect([life(healed, 'a'), pending(healed), healed.activePlayer]).toEqual([4, undefined, 'player']);
  });

  it('Taberna del Sin Puerto: eliges a qué unidad dañada curar 1', () => {
    const turn = nextTurn(corsarios({ board: [mine('t', 'corsarios-taberna-del-sin-puerto', 0, 7), ally('a', 3, 6, { currentHealth: 3 }), ally('b', 4, 5, { currentHealth: 1 }), ally('sana', 6, 6)] }));
    expect([...options(turn)].sort()).toEqual(['a', 'b']);
    expect(life(choose(turn, { pieceId: 'a' }), 'a')).toBe(4);
  });

  it('Observatorio: escruta 1, y roba si tienes una unidad en Niebla', () => {
    const board = [mine('o', 'corsarios-observatorio-de-las-rocas', 0, 7), ally('a', 3, 5)];
    expect(pending(nextTurn(corsarios({ board })))).toMatchObject({ kind: 'scry', amount: 1 });
    const enemyFog: Partial<MatchState> = { mist: [{ position: { x: 3, y: 5 }, creator: 'ai' }] };
    const rivalTurn = { ...endTurn(corsarios({ board })), ...enemyFog };
    expect(pending(act(rivalTurn, { type: 'end-turn', playerId: 'ai' }))?.thenDraw).toBe(1);
  });

  it('Cañón: 2 de daño a la unidad enemiga más cercana, y si empatan eliges tú; Campana escruta 1', () => {
    const cannon = mine('c', 'canon-bajo-la-lona', 3, 7);
    const near = nextTurn(corsarios({ board: [cannon, dummy('cerca', 3, 4), dummy('lejos', 3, 1), foe('muro', 'torre-horizonte', 3, 5)] }));
    expect([life(near, 'cerca'), life(near, 'lejos')]).toEqual([28, 30]);
    const tie = nextTurn(corsarios({ board: [cannon, dummy('i', 1, 5), dummy('j', 5, 5)] }));
    expect([...options(tie)].sort()).toEqual(['i', 'j']);
    expect(life(choose(tie, { pieceId: 'j' }), 'j')).toBe(28);
    expect(pending(nextTurn(corsarios({ board: [mine('b', 'campana-del-bajio', 3, 7)] })))).toMatchObject({ kind: 'scry', amount: 1 });
  });

  it('Farol de la Ruta Falsa: al acabar tu turno, escudo 1 a la de menos Vida que no tenga', () => {
    const board = [mine('f', 'farol-de-la-ruta-falsa', 0, 7), ally('a', 3, 5, { currentHealth: 1, statuses: [{ kind: 'shielded', amount: 1 }] }), ally('b', 4, 5, { currentHealth: 2 }), ally('c', 5, 5)];
    const passed = endTurn(corsarios({ board }));
    expect(['a', 'b', 'c'].map((id) => shieldOf(passed, id))).toEqual([1, 1, 0]);
  });

  it('Llave del Almacén: al acabar tu turno robas y eliges qué descartas', () => {
    const closing = act(corsarios({ hand: ['pinche-de-polvora'], board: [mine('l', 'llave-del-almacen-sumergido', 0, 7)] }), { type: 'end-turn', playerId: 'player' });
    expect([pending(closing)?.kind, options(closing).length]).toEqual(['discard', 3]);
  });
});

describe('Corsarios · hechizos y comandantes', () => {
  it('Descarga de Barriles: 2 de daño, empuja una casilla y, con una estructura, Niebla', () => {
    const id = 'descarga-de-barriles';
    const bare = cast(corsarios({ hand: [id], board: [dummy('d', 3, 3)] }), id, 'd');
    expect([life(bare, 'd'), get(bare, 'd').position, pending(bare)]).toEqual([28, { x: 3, y: 2 }, undefined]);
    const housed = cast(corsarios({ hand: [id], board: [dummy('d', 3, 3), mine('s', 'campana-del-bajio', 0, 7)] }), id, 'd');
    expect(pending(housed)).toMatchObject({ kind: 'mist', remaining: 1 });
  });

  it('Rumbo Desconocido escruta 2 y roba 1; Juramento da escudo 1 a tus unidades y roba 1', () => {
    expect(pending(cast(corsarios({ hand: ['corsarios-rumbo-desconocido'] }), 'corsarios-rumbo-desconocido'))).toMatchObject({ kind: 'scry', amount: 2, thenDraw: 1 });
    const oath = cast(corsarios({ hand: ['juramento-del-puerto-sin-mapa'], board: [ally('a', 3, 5), ally('b', 5, 5), mine('s', 'campana-del-bajio', 0, 7), dummy('d', 1, 1)] }), 'juramento-del-puerto-sin-mapa');
    expect([['a', 'b', 's', 'd'].map((id) => shieldOf(oath, id)), drawn(oath)]).toEqual([[1, 1, 0, 0], 1]);
  });

  it('Marek: +1 de Ataque a la primera que entra en Niebla cada turno; su poder, hasta tres casillas y una carta', () => {
    const marek = corsarios({ player: { commanderId: 'marek-el-sin-puerto' }, board: [ally('a', 3, 5), ally('b', 5, 5), dummy('d', 3, 3), dummy('e', 5, 3)], state: fog([3, 4], [5, 4]) });
    const inside = step(step(marek, 'a', 3, 4), 'b', 5, 4);
    expect([dealt(inside, 'a', 'd'), dealt(inside, 'b', 'e')]).toEqual([5, 4]);
    const power = act(marek, { type: 'commander-power', playerId: 'player' });
    expect([pending(power)?.remaining, drawn(power)]).toEqual([3, 1]);
  });

  it('Maera: la primera presa de tu turno deja Niebla y cura 2; su poder cubre a tus unidades', () => {
    const maera = corsarios({ player: { commanderId: 'maera-la-del-farol' }, board: [ally('a', 3, 4), ally('b', 5, 4), prey('p', 3, 3), prey('q', 5, 3)] });
    const one = hit(maera, 'a', 'p');
    expect([misty(one), nexus(one)]).toEqual([['3,3'], 22]);
    const two = hit(one, 'b', 'q');
    expect([misty(two), nexus(two)]).toEqual([['3,3'], 22]);
    const power = act(maera, { type: 'commander-power', playerId: 'player' });
    expect([misty(power), drawn(power), nexus(power)]).toEqual([['3,4', '5,4'], 1, 22]);
  });

  it('las palabras clave de siempre: Impulso, Golpe veloz, Guardia y Volador', () => {
    for (const card of Object.values(CARD_BY_ID).filter(({ faction, type }) => faction === 'corsarios' && type === 'unit')) {
      const words = { Impulso: 'impulse', 'Golpe veloz': 'swift-strike', Guardia: 'guard', Volador: 'flying', Perforar: 'pierce' } as const;
      for (const [word, keyword] of Object.entries(words)) expect(card.keywords.includes(keyword), `${card.name}: ${word}`).toBe(card.rules.includes(word));
    }
    expect(getValidMoves(deploy(corsarios({ hand: [SPARE] }), SPARE, 3), 'mano-0').length).toBeGreaterThan(0);
  });
});
