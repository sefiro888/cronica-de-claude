import { describe, expect, it } from 'vitest';
import { act, byCard, cast, castAction, choose, deploy, endTurn, field, find, get, handIds, hit, options, pending, refusal, shieldOf, skipAll, status, unit } from './cardTestKit';
import type { FieldOptions } from './cardTestKit';
import { CARD_BY_ID } from './cards';
import { getValidAttacks, getValidMoves } from './engine';
import type { BoardPiece, MatchState, PlayerId } from './types';

/** Kalevala, carta a carta: cada prueba sale del TEXTO de la carta, no del código. */
const SPARE = 'vieja-madre-del-agua';
const kalevala = ({ hand = [], player, ...options }: Omit<FieldOptions, 'faction'>) => field({ faction: 'kalevala', ...options,
  player: { commanderId: 'kaela-voz-caldera', nexusHealth: 20, runo: 0, ...player }, hand: [...hand, SPARE] });
const mine = (id: string, cardId: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => unit(id, cardId, 'player', x, y, extra);
const foe = (id: string, cardId: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => unit(id, cardId, 'ai', x, y, extra);
const ally = (id: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => mine(id, 'oso-otso', x, y, extra);
const dummy = (id: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => foe(id, 'lancero-voluntario', x, y, { currentHealth: 30, ...extra });
const life = (state: MatchState, id: string) => get(state, id).currentHealth;
const drawn = (state: MatchState) => handIds(state).length - 1;
const runo = (state: MatchState) => state.players.player.runo ?? 0;
const nexus = (state: MatchState, id: PlayerId = 'player') => state.players[id].nexusHealth;
const nextTurn = (state: MatchState) => act(endTurn(state), { type: 'end-turn', playerId: 'ai' });
const sunk = (state: MatchState) => (state.sunkenUnits ?? []).map(({ instanceId }) => instanceId).sort();
const targeted = (state: MatchState, cardId: string, pieceId: string) => refusal(state, castAction(state, cardId, pieceId));
const HEALTH = CARD_BY_ID['lancero-voluntario']!.health!;

describe('Kalevala · Runo', () => {
  it('cada hechizo suma 1, y cada 3 dan +1 de Ataque a todas tus unidades', () => {
    const board = [ally('a', 3, 4, { currentHealth: 9 }), dummy('d', 3, 3)];
    expect(['0', '2', '3', '7'].map((count) => 30 - life(hit(kalevala({ board, player: { runo: Number(count) } }), 'a', 'd'), 'd'))).toEqual([4, 4, 5, 6]);
    const healed = cast(kalevala({ hand: ['verso-bajo-la-corteza'], board: [ally('a', 3, 4, { currentHealth: 1 })] }), 'verso-bajo-la-corteza', 'a');
    expect([life(healed, 'a'), runo(healed)]).toEqual([4, 2]);
  });

  it('Väinämöinen: un contador más solo con el primer hechizo del turno', () => {
    const first = cast(kalevala({ hand: ['verso-de-apertura', 'verso-de-apertura'], player: { commanderId: 'vainamoinen-el-cantor-eterno' } }), 'verso-de-apertura');
    expect([runo(first), drawn(first)]).toEqual([4, 2]);
    expect(runo(cast(first, 'verso-de-apertura'))).toBe(7);
  });

  it('las cartas que dan Runo dan justo lo que dicen: al entrar, al empezar el turno y al caer', () => {
    for (const id of ['cantor-de-aldea', 'alce-de-las-runas-sumergidas']) expect(runo(deploy(kalevala({ hand: [id] }), id, 3)), id).toBe(1);
    for (const [id, amount] of [['antero-vipunen', 2], ['vieja-madre-del-agua', 2], ['piedra-de-ofrendas', 1], ['jari-el-guardian-del-pino-rojo', 1], ['lago-de-los-acordes-de-ambar', 1], ['vaino-el-cantor-del-pantano', 1], ['santuario-del-sampo-nocturno', 1], ['el-sampo', 1]] as const) {
      expect(runo(nextTurn(kalevala({ board: [mine('x', id, 3, 6)] }))), id).toBe(amount);
    }
    for (const [id, amount] of [['lemminkainen', 2], ['cisne-del-lago-de-cobre', 1], ['zorro-del-sol-de-medianoche', 1]] as const) {
      expect(runo(hit(kalevala({ board: [mine('x', id, 3, 4, { currentHealth: 1 }), dummy('d', 3, 3)], state: { activePlayer: 'ai' } }), 'd', 'x')), id).toBe(amount);
    }
  });

  it('Duelo de Versos cuenta los hechizos del turno, incluido él mismo, y roba 2', () => {
    const duel = cast(kalevala({ hand: ['el-duelo-de-versos'], player: { spellsCastThisTurn: 2 } }), 'el-duelo-de-versos');
    expect([runo(duel), drawn(duel)]).toEqual([4, 2]);
  });
});

describe('Kalevala · Canto', () => {
  it('hunde sin destruir: vuelve al final del siguiente turno de su dueño, entera y sin mejoras', () => {
    const start = kalevala({ hand: ['hundirlo-en-la-cienaga'], board: [dummy('d', 3, 3, { attackModifier: 5 }), ally('a', 1, 6), foe('muro', 'torre-horizonte', 5, 0)] });
    expect([targeted(start, 'hundirlo-en-la-cienaga', 'a'), targeted(start, 'hundirlo-en-la-cienaga', 'muro')].every(Boolean)).toBe(true);
    const gone = cast(start, 'hundirlo-en-la-cienaga', 'd');
    expect([find(gone, 'd'), sunk(gone), gone.players.ai.discard]).toEqual([undefined, ['d'], []]);
    const back = nextTurn(gone);
    expect([life(back, 'd'), get(back, 'd').attackModifier, get(back, 'd').position]).toEqual([HEALTH, 0, { x: 3, y: 3 }]);
  });

  it('Canto de la Helada: hasta dos enemigas que estén juntas; el poder, dos cualesquiera y 3 de Runo', () => {
    const board = [dummy('a', 3, 3), dummy('b', 4, 3), dummy('c', 6, 1)];
    const frost = cast(kalevala({ hand: ['canto-de-la-helada'], board }), 'canto-de-la-helada');
    const first = choose(frost, { pieceId: 'a' });
    expect(options(first)).toEqual(['b']);
    expect([sunk(choose(first, { pieceId: 'b' })), sunk(choose(first, { skip: true }))]).toEqual([['a', 'b'], ['a']]);
    expect(runo(frost)).toBe(2);
    const power = act(kalevala({ player: { commanderId: 'vainamoinen-el-cantor-eterno' }, board }), { type: 'commander-power', playerId: 'player' });
    expect(sunk(choose(choose(power, { pieceId: 'a' }), { pieceId: 'c' }))).toEqual(['a', 'c']);
    expect(runo(power)).toBe(3);
  });

  it('El Robo del Sampo hunde a todas las unidades enemigas con 4 o menos de Vida y da 3 de Runo', () => {
    const heist = cast(kalevala({ hand: ['el-robo-del-sampo'], board: [dummy('a', 1, 3, { currentHealth: 4 }), dummy('b', 3, 3, { currentHealth: 5 }), dummy('c', 5, 3, { currentHealth: 1 }), ally('x', 3, 6, { currentHealth: 1 }), foe('muro', 'torre-horizonte', 0, 0, { currentHealth: 2 })] }), 'el-robo-del-sampo');
    expect([sunk(heist), runo(heist), find(heist, 'x') !== undefined, find(heist, 'muro') !== undefined]).toEqual([['a', 'c'], 4, true, true]);
  });

  it('Louhi: con 6 de Runo, al empezar tu turno, hunde a una adyacente; no es un hechizo y no respeta a quien los evita', () => {
    const board = [mine('l', 'louhi-senora-de-pohjola', 3, 4), foe('s', 'serpiente-del-cobre-hundido', 3, 3), dummy('d', 4, 4), dummy('lejos', 6, 1)];
    expect(pending(nextTurn(kalevala({ board, player: { runo: 5 } })))).toBeUndefined();
    const song = nextTurn(kalevala({ board, player: { runo: 6 } }));
    expect([...options(song)].sort()).toEqual(['d', 's']);
    expect(sunk(choose(song, { pieceId: 's' }))).toEqual(['s']);
  });

  it('Águila: con 9 de Runo hunde al objetivo en vez de herirlo', () => {
    const board = [mine('x', 'aguila-de-pohjola', 3, 4), dummy('d', 3, 3)];
    expect(life(hit(kalevala({ board, player: { runo: 8 } }), 'x', 'd'), 'd')).toBe(30 - 5 - 2);
    const sung = hit(kalevala({ board, player: { runo: 9 } }), 'x', 'd');
    expect([sunk(sung), life(sung, 'x')]).toEqual([['d'], 6]);
  });

  it('Cisne de Tuonela: las hundidas tardan un turno más, si sigue en juego', () => {
    const start = (extra: Partial<BoardPiece> = {}) => cast(kalevala({ hand: ['hundirlo-en-la-cienaga'], board: [dummy('d', 3, 3), mine('c', 'cisne-de-tuonela', 6, 6, extra)] }), 'hundirlo-en-la-cienaga', 'd');
    const once = nextTurn(start());
    expect([find(once, 'd'), find(nextTurn(once), 'd') !== undefined]).toEqual([undefined, true]);
    expect(find(nextTurn(start({ statuses: [{ kind: 'silenced', expiresOnTurn: 9 }] })), 'd')).toBeDefined();
  });

  it('Río de Tuonela: vuelven con 1 de Vida menos para siempre; sin Vida, no vuelven', () => {
    const river = (cardId: string, extra: Partial<BoardPiece> = {}) => nextTurn(cast(kalevala({ hand: ['hundirlo-en-la-cienaga'], board: [foe('d', cardId, 3, 3), mine('r', 'el-rio-de-tuonela', 0, 7, extra)] }), 'hundirlo-en-la-cienaga', 'd'));
    expect(life(river('lancero-voluntario'), 'd')).toBe(HEALTH - 1);
    expect(life(river('lancero-voluntario', { statuses: [{ kind: 'silenced', expiresOnTurn: 9 }] }), 'd')).toBe(HEALTH);
    const frail = Object.values(CARD_BY_ID).find((card) => card.type === 'unit' && card.health === 1)!;
    const lost = river(frail.id);
    expect([find(lost, 'd'), sunk(lost), lost.players.ai.discard.map(({ instanceId }) => instanceId)]).toEqual([undefined, [], ['d']]);
  });
});

describe('Kalevala · unidades', () => {
  it('Doncella y Serpiente no pueden ser objetivo de hechizos del rival, sí de los tuyos', () => {
    for (const id of ['doncella-del-arcoiris', 'serpiente-del-cobre-hundido']) {
      expect(targeted(kalevala({ hand: ['hundirlo-en-la-cienaga'], board: [foe('x', id, 3, 3)] }), 'hundirlo-en-la-cienaga', 'x'), id).toBeDefined();
      expect(targeted(kalevala({ hand: ['verso-bajo-la-corteza'], board: [mine('x', id, 3, 3, { currentHealth: 1 })] }), 'verso-bajo-la-corteza', 'x'), id).toBeUndefined();
    }
  });

  it('Kullervo: al destruir una unidad, ataque o se defienda, 2 de daño a una aliada al azar', () => {
    const board = [mine('k', 'kullervo', 3, 4, { currentHealth: 20 }), dummy('p', 3, 3, { currentHealth: 1 }), foe('muro', 'torre-horizonte', 4, 4, { currentHealth: 1 })];
    expect(life(hit(kalevala({ board }), 'k', 'p'), 'k')).toBe(20 - 3 - 2);
    expect(life(hit(kalevala({ board }), 'k', 'muro'), 'k')).toBe(20);
    expect(life(hit(kalevala({ board, state: { activePlayer: 'ai' } }), 'p', 'k'), 'k')).toBe(20 - 3 - 2);
  });

  it('Antero Vipunen no se mueve; la Vieja Madre quita 1 de Ataque a las enemigas de al lado', () => {
    expect(getValidMoves(kalevala({ board: [mine('x', 'antero-vipunen', 3, 5)] }), 'x')).toEqual([]);
    const board = [ally('a', 3, 4, { currentHealth: 20 }), dummy('d', 3, 3)];
    expect(life(hit(kalevala({ board, state: { activePlayer: 'ai' } }), 'd', 'a'), 'a')).toBe(17);
    expect(life(hit(kalevala({ board: [...board, mine('v', 'vieja-madre-del-agua', 4, 3)], state: { activePlayer: 'ai' } }), 'd', 'a'), 'a')).toBe(18);
  });

  it('Lucio roba 2 al caer; Ilmarinen y el Tallador buscan una estructura; el Castor repara 2; Ilmar da Movimiento a otra', () => {
    expect(drawn(hit(kalevala({ board: [mine('x', 'lucio-de-tuonela', 3, 4, { currentHealth: 1 }), dummy('d', 3, 3)], state: { activePlayer: 'ai' } }), 'd', 'x'))).toBe(2);
    for (const id of ['ilmarinen-el-herrero', 'tallador-de-ecos-en-corteza']) {
      expect(handIds(deploy(kalevala({ hand: [id], deck: ['oso-otso', 'sauna-de-humo', 'oso-otso'] }), id, 3)), id).toContain('sauna-de-humo');
    }
    const beaver = deploy(kalevala({ hand: ['castor-del-runo-sumergido'], board: [mine('s', 'el-sampo', 0, 7, { currentHealth: 3 }), mine('c', 'sauna-de-humo', 1, 7, { currentHealth: 2 })] }), 'castor-del-runo-sumergido', 3);
    expect([life(beaver, 's'), life(beaver, 'c')]).toEqual([5, 2]);
    const canoe = deploy(kalevala({ hand: ['ilmar-el-canoero-de-abedul'], board: [ally('a', 3, 5)] }), 'ilmar-el-canoero-de-abedul', 3);
    expect(options(canoe)).toEqual(['a']);
    expect(getValidMoves(choose(canoe, { pieceId: 'a' }), 'a').length).toBeGreaterThan(getValidMoves(canoe, 'a').length);
  });

  it('las palabras clave impresas coinciden con el texto', () => {
    for (const card of Object.values(CARD_BY_ID).filter(({ faction, type }) => ['kalevala', 'goblins'].includes(faction) && (type === 'unit' || type === 'structure'))) {
      const words = { Impulso: 'impulse', 'Golpe veloz': 'swift-strike', Guardia: 'guard', Volador: 'flying', Perforar: 'pierce' } as const;
      const own = card.rules.replace('Tus unidades Volador', '');
      for (const [word, keyword] of Object.entries(words)) expect(card.keywords.includes(keyword), `${card.name}: ${word}`).toBe(own.includes(word));
    }
  });
});

describe('Kalevala · estructuras', () => {
  it('Fragua: +1 de Vida a tus unidades mientras esté; Pino: +1/+1 a las tuyas con Volador', () => {
    const forge = deploy(kalevala({ hand: ['fragua-de-ilmarinen'], board: [ally('a', 3, 5), dummy('d', 1, 1)] }), 'fragua-de-ilmarinen', 6);
    expect([life(forge, 'a'), life(forge, 'd')]).toEqual([5, 30]);
    const razed = hit({ ...forge, activePlayer: 'ai', board: [...forge.board.map((piece) => piece.cardId === 'fragua-de-ilmarinen' ? { ...piece, currentHealth: 1 } : piece), dummy('r', 6, 6)] }, 'r', byCard(forge, 'fragua-de-ilmarinen').instanceId);
    expect(life(razed, 'a')).toBe(4);
    const pine = deploy(kalevala({ hand: ['el-pino-que-llega-al-cielo'], board: [ally('a', 3, 5), mine('v', 'doncella-del-arcoiris', 3, 4), dummy('d', 3, 3)] }), 'el-pino-que-llega-al-cielo', 6);
    expect([life(pine, 'a'), life(pine, 'v'), 30 - life(hit(pine, 'v', 'd'), 'd')]).toEqual([4, 4, 3]);
  });

  it('El Sampo: 1 de Esencia y 1 de Runo por turno; al caer, 3 cartas y 3 de Runo', () => {
    const board = [mine('s', 'el-sampo', 3, 4)];
    const turn = nextTurn(kalevala({ board }));
    expect(turn.players.player.resources.filter(({ exhausted }) => !exhausted)).toHaveLength(13);
    const fallen = hit(kalevala({ board: [mine('s', 'el-sampo', 3, 4, { currentHealth: 1 }), dummy('d', 3, 3)], state: { activePlayer: 'ai' } }), 'd', 's');
    expect([drawn(fallen), runo(fallen)]).toEqual([3, 3]);
  });

  it('Sauna y Trono: eliges a quién alivias y se va lo que más estorba', () => {
    const ill = { statuses: [{ kind: 'cursed', amount: 1 }, { kind: 'frozen', expiresOnTurn: 9 }] } as const;
    for (const id of ['sauna-de-humo', 'trono-de-turba-y-abedules']) {
      const turn = nextTurn(kalevala({ board: [mine('s', id, 0, 7), ally('a', 3, 5, ill), ally('b', 5, 5, { statuses: [{ kind: 'stunned', expiresOnTurn: 9 }] }), ally('sana', 6, 6)] }));
      expect([...options(turn)].sort(), id).toEqual(['a', 'b']);
      const eased = choose(turn, { pieceId: 'a' });
      expect([status(eased, 'a', 'frozen'), status(eased, 'a', 'cursed') !== undefined, status(eased, 'b', 'stunned') !== undefined], id).toEqual([undefined, true, true]);
    }
    const passed = endTurn(kalevala({ board: [mine('s', 'trono-de-turba-y-abedules', 0, 7), ally('a', 3, 5, { currentHealth: 1 }), ally('b', 5, 5)] }));
    expect([shieldOf(passed, 'a'), shieldOf(passed, 'b')]).toEqual([1, 0]);
  });

  it('Casa de Troncos cura a la más herida; Tejedora escruta; Puente mueve 2 casillas; Santuario cura 1 al Nexo', () => {
    const cabin = nextTurn(kalevala({ board: [mine('c', 'casa-de-troncos', 0, 7), ally('a', 3, 5, { currentHealth: 3 }), ally('b', 5, 5, { currentHealth: 1 })] }));
    expect([life(cabin, 'a'), life(cabin, 'b')]).toEqual([3, 2]);
    expect(pending(nextTurn(kalevala({ board: [mine('t', 'tejedora-de-patrones', 3, 6)] })))).toMatchObject({ kind: 'scry', amount: 1 });
    const bridge = nextTurn(kalevala({ board: [mine('p', 'puente-de-raices-y-aurora', 0, 7), ally('a', 3, 5)] }));
    expect([pending(bridge)?.optional, get(choose(bridge, { pieceId: 'a', to: { x: 3, y: 3 } }), 'a').position]).toEqual([true, { x: 3, y: 3 }]);
    expect(nexus(nextTurn(kalevala({ board: [mine('s', 'santuario-del-sampo-nocturno', 0, 7)] })))).toBe(21);
  });
});

describe('Kalevala · hechizos', () => {
  it('La Herida de Hierro cura 3 y, con 6 de Runo contando los suyos, también al Nexo', () => {
    const board = [ally('a', 3, 5, { currentHealth: 1 })];
    const low = cast(kalevala({ hand: ['la-herida-de-hierro'], board, player: { runo: 3 } }), 'la-herida-de-hierro', 'a');
    const high = cast(kalevala({ hand: ['la-herida-de-hierro'], board, player: { runo: 4 } }), 'la-herida-de-hierro', 'a');
    expect([life(low, 'a'), runo(low), nexus(low), runo(high), nexus(high)]).toEqual([4, 5, 20, 6, 23]);
  });

  it('Saber el Nombre y el Viento: pierde sus habilidades solo este turno', () => {
    const guard = [ally('a', 3, 4), foe('g', 'acorazado-de-latas', 3, 3), dummy('d', 3, 2)];
    for (const [id, cards, runes] of [['saber-el-nombre', 0, 2], ['viento-que-ata-los-versos', 1, 1]] as const) {
      const quiet = cast(kalevala({ hand: [id], board: guard }), id, 'g');
      expect([status(quiet, 'g', 'silenced') !== undefined, drawn(quiet), runo(quiet), status(endTurn(quiet), 'g', 'silenced')], id).toEqual([true, cards, runes, undefined]);
    }
    const watch = [ally('a', 3, 4), foe('g', 'acorazado-de-latas', 2, 4), dummy('d', 3, 3)];
    expect(getValidAttacks(kalevala({ board: watch }), 'a').pieceIds).toEqual(['g']);
    expect([...getValidAttacks(cast(kalevala({ hand: ['saber-el-nombre'], board: watch }), 'saber-el-nombre', 'g'), 'a').pieceIds].sort()).toEqual(['d', 'g']);
  });

  it('La Barca mueve a dos aliadas hasta 3 casillas; el Despertar, a una', () => {
    const board = [ally('a', 1, 6), ally('b', 5, 6)];
    const boat = cast(kalevala({ hand: ['la-barca-de-un-tronco'], board }), 'la-barca-de-un-tronco');
    const both = choose(choose(boat, { pieceId: 'a', to: { x: 1, y: 3 } }), { pieceId: 'b', to: { x: 5, y: 3 } });
    expect([get(both, 'a').position.y, get(both, 'b').position.y, pending(both), runo(both)]).toEqual([3, 3, undefined, 2]);
    expect(pending(choose(boat, { pieceId: 'a', to: { x: 1, y: 3 } }))?.optional).toBe(true);
    const wake = choose(cast(kalevala({ hand: ['despertar-de-la-barca-hueca'], board }), 'despertar-de-la-barca-hueca'), { pieceId: 'b', to: { x: 5, y: 3 } });
    expect([get(wake, 'b').position.y, pending(wake)]).toEqual([3, undefined]);
  });

  it('Turba da +1/+1 para siempre; Kantele roba 2; el Remo Lento quita 2 de Movimiento en su próximo turno', () => {
    const peat = endTurn(cast(kalevala({ hand: ['canto-que-despierta-la-turba'], board: [ally('a', 3, 5)] }), 'canto-que-despierta-la-turba', 'a'));
    expect([get(peat, 'a').attackModifier, life(peat, 'a'), runo(peat)]).toEqual([1, 5, 2]);
    expect(drawn(cast(kalevala({ hand: ['la-ultima-cuerda-del-kantele'] }), 'la-ultima-cuerda-del-kantele'))).toBe(2);
    const board = [foe('r', 'raptor-emplumado', 3, 2)];
    const slowed = endTurn(cast(kalevala({ hand: ['la-cancion-del-remo-lento'], board }), 'la-cancion-del-remo-lento', 'r'));
    const reach = (state: MatchState) => Math.max(0, ...getValidMoves(state, 'r').map(({ y }) => y - 2));
    expect(reach(endTurn(kalevala({ board }))) - reach(slowed)).toBe(2);
    expect(reach(endTurn(nextTurn(cast(kalevala({ hand: ['la-cancion-del-remo-lento'], board }), 'la-cancion-del-remo-lento', 'r'))))).toBe(reach(endTurn(kalevala({ board }))));
  });

  it('se puede renunciar a lo que dice «puedes» y a lo que dice «hasta»', () => {
    expect(pending(skipAll(cast(kalevala({ hand: ['canto-de-la-helada'], board: [dummy('a', 3, 3)] }), 'canto-de-la-helada')))).toBeUndefined();
  });
});
