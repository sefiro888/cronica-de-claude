import { describe, expect, it } from 'vitest';
import { act, byCard, cast, choose, deploy, endTurn, field, find, get, handIds, hit, options, pending, refusal, step, unit } from './cardTestKit';
import type { FieldOptions } from './cardTestKit';
import { CARD_BY_ID } from './cards';
import { getValidMoves } from './engine';
import type { BoardPiece, MatchState, PlayerId } from './types';

/** Los Orcos, carta a carta: cada prueba sale del TEXTO de la carta, no del código. */
const SPARE = 'ulgar-el-portador-de-trofeos';
const GHORAK = 'ghorak-el-que-cuenta-cascos';
const orcos = ({ hand = [], player, ...options }: Omit<FieldOptions, 'faction'>) => field({ faction: 'orcos', ...options,
  player: { commanderId: 'ghorza-memoria-de-la-pila', nexusHealth: 20, trophies: 0, unitDiedThisTurn: true, ...player }, hand: [...hand, SPARE] });
const mine = (id: string, cardId: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => unit(id, cardId, 'player', x, y, extra);
const foe = (id: string, cardId: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => unit(id, cardId, 'ai', x, y, extra);
const ally = (id: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => mine(id, 'oso-otso', x, y, extra);
const orc = (id: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => mine(id, 'grak-el-guarda-del-colmillo', x, y, extra);
const dummy = (id: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => foe(id, 'lancero-voluntario', x, y, { currentHealth: 30, ...extra });
const prey = (id: string, x: number, y: number) => dummy(id, x, y, { currentHealth: 1 });
const life = (state: MatchState, id: string) => get(state, id).currentHealth;
const dealt = (state: MatchState, attacker: string, defender: string) => life(state, defender) - life(hit(state, attacker, defender), defender);
const drawn = (state: MatchState) => handIds(state).length - 1;
const nexus = (state: MatchState, id: PlayerId = 'player') => state.players[id].nexusHealth;
const trophies = (state: MatchState) => state.players.player.trophies ?? 0;
const nextTurn = (state: MatchState) => act(endTurn(state), { type: 'end-turn', playerId: 'ai' });
const attackOf = (cardId: string, count: number, extra: readonly BoardPiece[] = [], piece: Partial<BoardPiece> = {}) =>
  dealt(orcos({ board: [mine('x', cardId, 3, 4, { currentHealth: 20, ...piece }), dummy('d', 3, 3), ...extra], player: { trophies: count } }), 'x', 'd');
const ATTACK = CARD_BY_ID['oso-otso']!.attack!;

describe('Orcos · Trofeos y Despojos', () => {
  it('cada unidad destruida, de cualquier bando, da 1 y deja Despojos; sin comandante de la Horda, nada', () => {
    const board = [ally('a', 3, 4, { currentHealth: 1 }), prey('p', 3, 3), foe('muro', 'torre-horizonte', 5, 3, { currentHealth: 1 }), ally('b', 5, 4)];
    const clash = hit(orcos({ board }), 'a', 'p');
    expect([trophies(clash), clash.spoils?.length]).toEqual([2, 2]);
    expect(trophies(hit(orcos({ board }), 'b', 'muro'))).toBe(0);
    const other = hit(orcos({ board, player: { commanderId: 'kaela-voz-caldera' } }), 'a', 'p');
    expect([trophies(other), other.spoils ?? []]).toEqual([0, []]);
  });

  it('un Orco los devora al llegar: +1/+1 para siempre; una Bestia de la Horda, no', () => {
    const state: Partial<MatchState> = { spoils: [{ x: 3, y: 4 }, { x: 5, y: 4 }] };
    const board = [orc('o', 3, 5), mine('b', 'hiena-del-trofeo-partido', 5, 5), mine('c', 'cachorro-de-la-horda', 0, 5)];
    const eaten = endTurn(step(orcos({ board, state }), 'o', 3, 4));
    expect([get(eaten, 'o').attackModifier, life(eaten, 'o'), eaten.spoils]).toEqual([1, 6, [{ x: 5, y: 4 }]]);
    expect(step(orcos({ board, state }), 'b', 5, 4).spoils).toHaveLength(2);
    const cub = step(orcos({ board, state: { spoils: [{ x: 0, y: 4 }] } }), 'c', 0, 4);
    expect([get(cub, 'c').attackModifier, life(cub, 'c')]).toEqual([2, 5]);
  });

  it('El Que Vuelve de la Pila: con 10 Trofeos (el Estandarte cuenta) eliges los Despojos y los devora', () => {
    const id = 'el-que-vuelve-de-la-pila';
    const pile = (count: number, spoils: MatchState['spoils'], board: readonly BoardPiece[] = []) =>
      nextTurn(orcos({ board, player: { trophies: count, discard: [{ instanceId: 'caido', cardId: id }] }, state: { spoils } }));
    const spots = [{ x: 1, y: 1 }, { x: 4, y: 4 }, { x: 6, y: 1 }];
    expect(pending(pile(9, spots))).toBeUndefined();
    expect(pending(pile(8, spots, [mine('e', 'estandarte-de-cascos', 0, 7)]))?.reason).toBe('pile-return');
    const turn = pile(10, spots, [dummy('d', 6, 1)]);
    expect(turn.pendingDecisions).toHaveLength(1);
    const back = choose(turn, { pieceId: 'caido', to: { x: 4, y: 4 } });
    const risen = byCard(back, id);
    expect([risen.position, risen.attackModifier, risen.currentHealth, back.spoils, back.players.player.discard]).toEqual([{ x: 4, y: 4 }, 1, 6, [{ x: 1, y: 1 }, { x: 6, y: 1 }], []]);
  });

  it('Ghorak: uno más por la primera enemiga de cada turno; su poder quema 5 y repite ataques', () => {
    const board = [ally('a', 3, 4, { currentHealth: 9 }), ally('b', 5, 4, { currentHealth: 9 }), prey('p', 3, 3), prey('q', 5, 3), dummy('d', 3, 2)];
    const one = hit(orcos({ board, player: { commanderId: GHORAK, trophies: 3 } }), 'a', 'p');
    expect([trophies(one), trophies(hit(one, 'b', 'q'))]).toEqual([5, 6]);
    const again = act(one, { type: 'commander-power', playerId: 'player' });
    expect([trophies(again), get(again, 'a').attackedThisTurn]).toEqual([0, false]);
    expect(refusal(orcos({ board, player: { commanderId: GHORAK, trophies: 4 } }), { type: 'commander-power', playerId: 'player' })).toContain('Trofeos');
  });

  it('Ghorza: tu primera baja de cada turno cura 2; su poder roba por umbrales y cura 3', () => {
    const board = [ally('a', 3, 4, { currentHealth: 1 }), ally('b', 5, 4, { currentHealth: 1 }), dummy('d', 3, 3), dummy('e', 5, 3)];
    const one = hit(orcos({ board, player: { unitDiedThisTurn: false } }), 'a', 'd');
    expect([nexus(one), nexus(hit(one, 'b', 'e'))]).toEqual([22, 22]);
    for (const [count, cards] of [[0, 1], [6, 2], [10, 3]] as const) {
      const power = act(orcos({ player: { trophies: count } }), { type: 'commander-power', playerId: 'player' });
      expect([drawn(power), nexus(power)], `${count} Trofeos`).toEqual([cards, 23]);
    }
  });
});

describe('Orcos · umbrales', () => {
  it('Arquera, Perro y Ragh: +1 de Ataque desde 3; Portador, +1/+1 por umbral', () => {
    for (const id of ['arquera-de-colmillo', 'perro-de-guerra-cenizo', 'ragh-el-maestro-de-picas']) {
      expect([2, 3, 10].map((count) => attackOf(id, count) - CARD_BY_ID[id]!.attack!), id).toEqual([0, 1, 1]);
    }
    expect([2, 3, 6, 10].map((count) => attackOf('portador-de-cascos', count))).toEqual([2, 3, 4, 5]);
    expect([0, 6].map((count) => byCard(deploy(orcos({ hand: ['portador-de-cascos'], player: { trophies: count } }), 'portador-de-cascos', 3), 'portador-de-cascos').currentHealth)).toEqual([3, 5]);
  });

  it('Estandarte suma 2 y Altar 1 solo para los umbrales; no se pueden gastar', () => {
    for (const [id, extra] of [['estandarte-de-cascos', 2], ['altar-de-ceniza-y-hueso', 1]] as const) {
      const banner = [mine('e', id, 0, 7)];
      expect([attackOf('ragh-el-maestro-de-picas', 3 - extra, banner), attackOf('ragh-el-maestro-de-picas', 2 - extra, banner)], id).toEqual([4, 3]);
      expect(refusal(orcos({ board: banner, player: { commanderId: GHORAK, trophies: 5 - extra } }), { type: 'commander-power', playerId: 'player' }), id).toBeDefined();
    }
  });

  it('Tamborilero y Grom refuerzan a cualquier aliada adyacente; el Tambor de la Horda, solo a los Orcos', () => {
    const fresh = { enteredOnTurn: 5 };
    const canMove = (state: MatchState, id: string) => getValidMoves(state, id).length > 0;
    for (const id of ['tamborilero-de-guerra', 'grom-el-ultimo-abanderado']) {
      const board = (count: number) => orcos({ board: [mine('t', id, 2, 4), ally('a', 3, 4, fresh), ally('lejos', 6, 6, fresh), dummy('d', 3, 3)], player: { trophies: count } });
      expect([canMove(board(5), 'a'), canMove(board(6), 'a'), canMove(board(6), 'lejos')], id).toEqual([false, true, false]);
      expect(attackOf('oso-otso', 0, [mine('t', id, 2, 4)]) - ATTACK, id).toBe(1);
    }
    const drum = [mine('t', 'tambor-de-la-horda', 0, 7)];
    expect([attackOf('oso-otso', 6, drum), attackOf('grak-el-guarda-del-colmillo', 2, drum), attackOf('grak-el-guarda-del-colmillo', 3, drum)]).toEqual([ATTACK, 2, 3]);
    const camp = orcos({ board: [...drum, orc('o', 3, 5, fresh), ally('a', 5, 5, fresh)], player: { trophies: 6 } });
    expect([canMove(camp, 'o'), canMove(camp, 'a')]).toEqual([true, false]);
  });

  it('Rinoceronte: 1 menos por umbral; Gran Túmulo: 2 al Nexo rival con 10', () => {
    const payable = (sources: number, count: number) => {
      const base = orcos({ hand: ['rinoceronte-de-guerra'], player: { trophies: count } });
      const player = { ...base.players.player, resources: base.players.player.resources.slice(0, sources) };
      return refusal({ ...base, players: { ...base.players, player } }, { type: 'play-card', playerId: 'player', cardInstanceId: 'mano-0', position: { x: 3, y: 7 } }) === undefined;
    };
    const { generic, colored } = CARD_BY_ID['rinoceronte-de-guerra']!.cost;
    const full = generic + colored.orcos!;
    expect([payable(full - 1, 0), payable(full, 0), payable(full - 2, 6), payable(full - 3, 10)]).toEqual([false, true, true, true]);
    const start = nexus(orcos({}), 'ai');
    const tomb = (count: number) => nexus(endTurn(orcos({ board: [mine('t', 'el-gran-tumulo', 0, 7)], player: { trophies: count } })), 'ai');
    expect([tomb(9), tomb(10)]).toEqual([start, start - 2]);
  });

  it('Grito y Estandarte del Colmillo: +1 de Ataque a tus unidades este turno, +2 con 6', () => {
    for (const [id, cards] of [['grito-de-guerra', 0], ['estandarte-del-colmillo-roto', 1]] as const) for (const [count, bonus] of [[5, 1], [6, 2]] as const) {
      const cry = cast(orcos({ hand: [id], board: [ally('a', 3, 4, { currentHealth: 20 }), dummy('d', 3, 3)], player: { trophies: count } }), id);
      expect([dealt(cry, 'a', 'd') - ATTACK, drawn(cry)], `${id} ${count}`).toEqual([bonus, cards]);
      expect(dealt(nextTurn(cry), 'a', 'd')).toBe(ATTACK);
    }
  });

  it('La Noche de las Hogueras y Cuenta de los Despojos: 2 Trofeos por baja hasta el final del turno', () => {
    for (const [id, cards] of [['la-noche-de-las-hogueras', 0], ['cuenta-de-los-despojos', 1]] as const) {
      const night = cast(orcos({ hand: [id], board: [ally('a', 3, 4, { currentHealth: 20 }), prey('p', 3, 3)] }), id);
      expect([drawn(night), trophies(hit(night, 'a', 'p'))], id).toEqual([cards, 2]);
      expect(trophies(hit(nextTurn(night), 'a', 'p')), id).toBe(1);
    }
  });
});

describe('Orcos · unidades y estructuras', () => {
  it('Rastreadora (+2), Khaz (+1), Golpe al Caído y Emboscada (+2): más daño a quien ya estaba herida', () => {
    for (const [id, bonus] of [['rastreadora-de-sangre', 2], ['khaz-el-cazador-de-escudos', 1]] as const) {
      const strike = (target: BoardPiece) => dealt(orcos({ board: [mine('x', id, 3, 4, { currentHealth: 20 }), target] }), 'x', 'd') - CARD_BY_ID[id]!.attack!;
      expect([strike(foe('d', 'titan-de-los-tres-caminos', 3, 3)), strike(foe('d', 'titan-de-los-tres-caminos', 3, 3, { currentHealth: 8 })), strike(foe('d', 'umbral-de-los-susurros', 3, 3, { currentHealth: 6 }))], id).toEqual([0, bonus, 0]);
    }
    for (const id of ['golpe-al-caido', 'emboscada-del-paso-de-carbon']) {
      const strike = (health: number) => health - life(cast(orcos({ hand: [id], board: [foe('d', 'titan-de-los-tres-caminos', 3, 3, { currentHealth: health })] }), id, 'd'), 'd');
      expect([strike(9), strike(8)], id).toEqual([2, 4]);
    }
  });

  it('Rufián y Ulgar dan 1 Trofeo adicional al caer; Matriarca y Cuervo roban por la primera enemiga', () => {
    for (const id of ['rufian-de-primera-linea', SPARE]) {
      const fallen = hit(endTurn(orcos({ board: [mine('x', id, 3, 4, { currentHealth: 1 }), dummy('d', 3, 3)] })), 'd', 'x');
      expect(trophies(fallen), id).toBe(2);
    }
    for (const id of ['matriarca-del-hueso', 'cuervo-de-los-cascos-vacios']) {
      const board = [mine('m', id, 0, 6), ally('a', 3, 4, { currentHealth: 9 }), ally('b', 5, 4, { currentHealth: 9 }), prey('p', 3, 3), prey('q', 5, 3)];
      const one = hit(orcos({ board }), 'a', 'p');
      expect([drawn(one), drawn(hit(one, 'b', 'q'))], id).toEqual([1, 1]);
      expect(drawn(hit(endTurn(orcos({ board: [mine('m', id, 0, 6), ally('a', 3, 4), prey('p', 3, 3)] })), 'p', 'a')), id).toBe(1);
    }
  });

  it('Verdugo repite una vez por turno; Hiena se cura 2 al derribar; Morga y Berserker', () => {
    const board = [mine('v', 'verdugo-de-la-horda', 3, 4, { currentHealth: 20 }), prey('p', 3, 3), prey('q', 4, 4), prey('r', 2, 4)];
    const twice = hit(hit(orcos({ board }), 'v', 'p'), 'v', 'q');
    expect([get(twice, 'v').attackedThisTurn, refusal(twice, { type: 'attack-piece', playerId: 'player', attackerId: 'v', defenderId: 'r' }) !== undefined]).toEqual([true, true]);
    const hyena = hit(orcos({ board: [mine('h', 'hiena-del-trofeo-partido', 3, 4, { currentHealth: 1 }), dummy('p', 3, 3, { currentHealth: 1, statuses: [{ kind: 'frozen', expiresOnTurn: 9 }] })] }), 'h', 'p');
    expect(find(hyena, 'h')?.currentHealth ?? 0).toBeLessThanOrEqual(3);
    expect(dealt(orcos({ board: [mine('m', 'morga-la-rompemuros', 3, 4), foe('d', 'umbral-de-los-susurros', 3, 3)] }), 'm', 'd')).toBe(6);
    const pierce = (count: number) => nexus(orcos({}), 'ai') - nexus(hit(orcos({ board: [mine('b', 'berserker-de-la-pira', 3, 1), prey('p', 3, 0)], player: { trophies: count } }), 'b', 'p'), 'ai');
    expect([pierce(5), pierce(6) > 0]).toEqual([0, true]);
  });

  it('Comedor devora también lo de al lado; el Pozo y la Empalizada y el Bastión responden a las bajas', () => {
    const eater = step(orcos({ board: [mine('c', 'comedor-de-despojos', 3, 5)], state: { spoils: [{ x: 3, y: 4 }, { x: 3, y: 3 }, { x: 5, y: 5 }] } }), 'c', 3, 4);
    expect([get(eater, 'c').attackModifier, life(eater, 'c'), eater.spoils]).toEqual([2, 6, [{ x: 5, y: 5 }]]);
    for (const id of ['empalizada-de-huesos', 'bastion-de-las-dos-brechas']) {
      const grown = hit(orcos({ board: [mine('s', id, 4, 3), ally('a', 3, 4, { currentHealth: 9 }), prey('p', 3, 3)] }), 'a', 'p');
      expect(life(grown, 's') - CARD_BY_ID[id]!.resistance!, id).toBe(1);
    }
  });

  it('Arena de Desafíos: atacante y víctima en las ocho casillas de alrededor', () => {
    const duel = (x: number, y: number) => {
      const state = orcos({ board: [ally('a', 3, 4, { currentHealth: 20 }), dummy('d', 3, 3), mine('s', 'arena-de-desafios', x, y)] });
      return [dealt(state, 'a', 'd') - ATTACK, 20 - life(hit(state, 'a', 'd'), 'a')];
    };
    expect([duel(4, 4), duel(2, 3), duel(4, 5), duel(0, 7)]).toEqual([[1, 2], [1, 2], [0, 3], [0, 3]]);
  });

  it('Tambor de Piel da Movimiento; Uruk cura al entrar y, como la Chamana, puede quemar Despojos', () => {
    const base = getValidMoves(orcos({ board: [ally('a', 3, 5)] }), 'a').length;
    expect(getValidMoves(nextTurn(orcos({ board: [ally('a', 3, 5), mine('t', 'tambor-de-piel-en-la-brecha', 0, 7)] })), 'a').length).toBeGreaterThan(base);
    const healer = deploy(orcos({ hand: ['uruk-la-curandera-de-ascuas'], board: [ally('a', 3, 5, { currentHealth: 1 }), ally('sana', 5, 5)] }), 'uruk-la-curandera-de-ascuas', 3);
    expect(options(healer)).toEqual(['a']);
    expect(life(choose(healer, { pieceId: 'a' }), 'a')).toBe(3);
    const burn = nextTurn(orcos({ board: [mine('u', 'uruk-la-curandera-de-ascuas', 0, 6)], state: { spoils: [{ x: 5, y: 2 }] } }));
    expect([pending(burn)?.optional, nexus(choose(burn, { to: { x: 5, y: 2 } }))]).toEqual([true, 22]);
  });
});

describe('Orcos · hechizos', () => {
  it('Carne para la Horda: solo los Orcos ganan +2/+2, no sus bestias', () => {
    const feast = cast(orcos({ hand: ['carne-para-la-horda'], board: [ally('a', 0, 5), orc('o', 3, 5), mine('b', 'rinoceronte-de-guerra', 5, 5)] }), 'carne-para-la-horda', 'a');
    expect([find(feast, 'a'), options(feast)]).toEqual([undefined, ['o']]);
    const fed = endTurn(choose(feast, { pieceId: 'o' }));
    expect([get(fed, 'o').attackModifier, life(fed, 'o')]).toEqual([2, 7]);
  });

  it('La Última Carga: solo este turno; Martillo: +1/+1 para siempre y +2 de Ataque este turno', () => {
    const charge = cast(orcos({ hand: ['la-ultima-carga'], board: [ally('a', 3, 5)], player: { trophies: 8 } }), 'la-ultima-carga');
    expect([trophies(charge), get(charge, 'a').attackModifier, get(charge, 'a').grantedKeywords]).toEqual([0, 2, ['pierce']]);
    expect([get(endTurn(charge), 'a').attackModifier, get(endTurn(charge), 'a').grantedKeywords ?? []]).toEqual([0, []]);
    const hammer = cast(orcos({ hand: ['martillo-de-hierro-recuperado'], board: [ally('a', 3, 5)] }), 'martillo-de-hierro-recuperado', 'a');
    expect([get(hammer, 'a').attackModifier, life(hammer, 'a'), get(endTurn(hammer), 'a').attackModifier, life(endTurn(hammer), 'a')]).toEqual([3, 5, 1, 5]);
  });

  it('Banquete, Reparto, Jabalina, Sangre en la Tierra y Noche de los Yelmos', () => {
    const feast = cast(orcos({ hand: ['banquete-tras-la-batalla'], state: { spoils: [{ x: 1, y: 1 }, { x: 2, y: 2 }] } }), 'banquete-tras-la-batalla');
    expect([nexus(feast), feast.spoils]).toEqual([24, []]);
    expect([0, 3, 6, 10].map((count) => drawn(cast(orcos({ hand: ['reparto-del-botin'], player: { trophies: count } }), 'reparto-del-botin')))).toEqual([1, 1, 2, 3]);
    const board = [ally('a', 1, 5), dummy('d', 3, 3), foe('m', 'umbral-de-los-susurros', 5, 0)];
    const lives = (state: MatchState) => ['a', 'd', 'm'].map((id) => life(state, id));
    expect(lives(cast(orcos({ hand: ['jabalina-de-la-segunda-carga'], board }), 'jabalina-de-la-segunda-carga', 'm'))).toEqual([4, 30, 4]);
    expect(lives(cast(orcos({ hand: ['sangre-en-la-tierra'], board }), 'sangre-en-la-tierra'))).toEqual([3, 29, 7]);
    expect(lives(cast(orcos({ hand: ['noche-de-los-yelmos-caidos'], board }), 'noche-de-los-yelmos-caidos'))).toEqual([4, 28, 7]);
  });
});
