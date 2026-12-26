import { describe, expect, it } from 'vitest';
import { act, byCard, cast, choose, deploy, endTurn, field, find, get, handIds, hit, options, pending, refusal, shieldOf, unit } from './cardTestKit';
import type { FieldOptions } from './cardTestKit';
import { CARD_BY_ID } from './cards';
import { getValidMoves } from './engine';
import type { SparkFace } from './goblins';
import type { BoardPiece, MatchState, PlayerId } from './types';

/** Los Goblins, carta a carta: cada prueba sale del TEXTO de la carta, no del código. */
const SPARE = 'el-gran-petardo';
const goblins = ({ hand = [], player, ...options }: Omit<FieldOptions, 'faction'>) => field({ faction: 'goblins', ...options,
  player: { commanderId: 'kaela-voz-caldera', nexusHealth: 20, ...player }, hand: [...hand, SPARE] });
const mine = (id: string, cardId: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => unit(id, cardId, 'player', x, y, extra);
const foe = (id: string, cardId: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => unit(id, cardId, 'ai', x, y, extra);
const ally = (id: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => mine(id, 'oso-otso', x, y, extra);
const dummy = (id: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => foe(id, 'rodelero', x, y, { currentHealth: 30, ...extra });
const life = (state: MatchState, id: string) => get(state, id).currentHealth;
const lives = (state: MatchState, ...ids: string[]) => ids.map((id) => find(state, id)?.currentHealth ?? 0);
const drawn = (state: MatchState) => handIds(state).length - 1;
const nexus = (state: MatchState, id: PlayerId = 'ai') => state.players[id].nexusHealth;
const START = goblins({}).players.ai.nexusHealth;
const nextTurn = (state: MatchState) => act(endTurn(state), { type: 'end-turn', playerId: 'ai' });

/** Juega la carta y sigue la moneda que salga: prueba semillas hasta dar con la cara pedida. */
const flip = (state: MatchState, face: SparkFace, play: (state: MatchState) => MatchState, target?: string): MatchState => {
  for (let seed = 1; seed < 60; seed += 1) {
    const rolled = play({ ...state, sparkRandomState: seed });
    if (rolled.pendingSpark?.faces[0] !== face) continue;
    return act(rolled, { type: 'choose-spark', playerId: 'player', face, ...(target ? { target: { kind: 'piece' as const, pieceId: target } } : {}) });
  }
  throw new Error(`No sale ${face}`);
};
const spark = (cardId: string, face: SparkFace, board: readonly BoardPiece[], target?: string) =>
  flip(goblins({ hand: [cardId], board }), face, (state) => cast(state, cardId, target), target);

describe('Goblins · Chispa', () => {
  const board = [ally('a', 3, 6), dummy('d', 3, 3), dummy('e', 5, 3, { attackModifier: 2, currentHealth: 9 }), foe('muro', 'torre-horizonte', 0, 0)];
  const tower = CARD_BY_ID['torre-horizonte']!.resistance!;

  it('Chispazo: 3 a una unidad, o 1 a todas las unidades enemigas', () => {
    expect(lives(spark('chispazo', 'cara', board, 'd'), 'd', 'e', 'muro', 'a')).toEqual([27, 9, tower, 4]);
    expect(lives(spark('chispazo', 'cruz', board, 'd'), 'd', 'e', 'muro', 'a')).toEqual([29, 8, tower, 4]);
  });

  it('A ver qué pasa: roba 2, o roba 1 y +2 de Ataque a una aliada hasta el final del turno', () => {
    expect(drawn(spark('a-ver-que-pasa', 'cara', board, 'a'))).toBe(2);
    const tails = spark('a-ver-que-pasa', 'cruz', board, 'a');
    expect([drawn(tails), get(tails, 'a').attackModifier, get(endTurn(tails), 'a').attackModifier]).toEqual([1, 2, 0]);
  });

  it('Doble o Nada: +3/+3 para siempre, o +1/+1 y Petardazo', () => {
    const heads = endTurn(spark('doble-o-nada', 'cara', board, 'a'));
    expect([get(heads, 'a').attackModifier, life(heads, 'a'), get(heads, 'a').grantedPetardazo]).toEqual([3, 7, undefined]);
    const tails = endTurn(spark('doble-o-nada', 'cruz', board, 'a'));
    expect([get(tails, 'a').attackModifier, life(tails, 'a'), get(tails, 'a').grantedPetardazo]).toEqual([1, 5, 'permanent']);
  });

  it('Invento sin Probar: 5 a una unidad, o 3 a esa unidad y 3 al Nexo', () => {
    const heads = spark('invento-sin-probar', 'cara', board, 'd');
    const tails = spark('invento-sin-probar', 'cruz', board, 'd');
    expect([life(heads, 'd'), nexus(heads), life(tails, 'd'), nexus(tails)]).toEqual([25, START, 27, START - 3]);
  });

  it('Bomba que Vuelve al Dueño: el punto al Nexo cae salga lo que salga', () => {
    const heads = spark('bomba-que-vuelve-al-dueno', 'cara', board);
    const tails = spark('bomba-que-vuelve-al-dueno', 'cruz', board);
    expect([lives(heads, 'd', 'e'), nexus(heads)]).toEqual([[30, 6], START - 1]);
    expect([lives(tails, 'd', 'e'), nexus(tails)]).toEqual([[29, 8], START - 1]);
  });

  it('Chispazo del Último Segundo: 3 a la de más Ataque, o 1 a la de menos Vida', () => {
    const weak = [dummy('fuerte', 3, 3, { attackModifier: 2 }), dummy('floja', 5, 3, { currentHealth: 4 })];
    expect(lives(spark('chispazo-del-ultimo-segundo', 'cara', weak), 'fuerte', 'floja')).toEqual([27, 4]);
    expect(lives(spark('chispazo-del-ultimo-segundo', 'cruz', weak), 'fuerte', 'floja')).toEqual([30, 3]);
  });

  /** La unidad con la moneda ya echada, lista para atacar. */
  const armed = (cardId: string, sparkFace: SparkFace, extra: readonly BoardPiece[]) =>
    hit(goblins({ board: [mine('x', cardId, 3, 4, { sparkFace, currentHealth: 20 }), dummy('d', 3, 3), ...extra] }), 'x', 'd');

  it('Artillero Chapucero: +1 de daño, o 1 a tu vecina con más Vida', () => {
    const near = [ally('a', 3, 5), ally('b', 4, 4, { currentHealth: 9 })];
    expect(lives(armed('artillero-chapucero', 'cara', near), 'd', 'a', 'b')).toEqual([27, 4, 9]);
    expect(lives(armed('artillero-chapucero', 'cruz', near), 'd', 'a', 'b')).toEqual([28, 4, 8]);
  });

  it('Lanzabombas: 1 alrededor del objetivo, o 1 alrededor de sí mismo', () => {
    const near = [ally('a', 3, 5), dummy('v', 4, 3), dummy('lejos', 6, 3)];
    const heads = armed('lanzabombas', 'cara', near);
    const tails = armed('lanzabombas', 'cruz', near);
    expect(lives(heads, 'd', 'v', 'a', 'lejos')).toEqual([28, 29, 4, 30]);
    expect(lives(tails, 'd', 'v', 'a', 'lejos')).toEqual([27, 30, 3, 30]);
  });

  it('la moneda de una unidad se echa al jugarla y se queda con ella', () => {
    const placed = flip(goblins({ hand: ['lanzabombas'] }), 'cruz', (state) => deploy(state, 'lanzabombas', 3));
    expect(byCard(placed, 'lanzabombas').sparkFace).toBe('cruz');
  });

  it('Ingeniera Jefa, Máquina de la Suerte y Bromuro: dos monedas y eliges; Bromuro, solo la primera del turno', () => {
    const faces = (state: MatchState) => cast(state, 'chispazo', 'd').pendingSpark?.faces.length;
    const target = dummy('d', 3, 3);
    expect(faces(goblins({ hand: ['chispazo'], board: [target] }))).toBe(1);
    for (const id of ['ingeniera-jefa', 'maquina-de-la-suerte']) {
      expect(faces(goblins({ hand: ['chispazo'], board: [target, mine('x', id, 0, 7)] })), id).toBe(2);
      expect(faces(goblins({ hand: ['chispazo'], board: [target, mine('x', id, 0, 7, { statuses: [{ kind: 'silenced', expiresOnTurn: 9 }] })] })), id).toBe(1);
    }
    const bromuro = cast(goblins({ hand: ['chispazo', 'chispazo'], player: { commanderId: 'bromuro-el-afortunado' }, board: [target] }), 'chispazo', 'd');
    expect(bromuro.pendingSpark?.faces).toHaveLength(2);
    const second = act(bromuro, { type: 'choose-spark', playerId: 'player', face: bromuro.pendingSpark!.faces[0]!, target: { kind: 'piece', pieceId: 'd' } });
    expect(faces(second)).toBe(1);
  });
});

describe('Goblins · Petardazo', () => {
  it.each([['probador-voluntario', 2], ['chispa-rata-del-taller', 1], ['gordo-maestro-del-barril-cohete', 2], ['jabali-cohete-desbocado', 1], ['murcielago-del-taller-roto', 1], ['tuk-cocinero-de-explosiones', 2]] as const)(
    '%s estalla por %i, también contra los suyos', (id, amount) => {
      const blown = hit(goblins({ board: [mine('x', id, 3, 4, { currentHealth: 1 }), ally('a', 3, 5, { currentHealth: 9 }), dummy('v', 4, 4), dummy('d', 3, 3)], state: { activePlayer: 'ai' } }), 'd', 'x');
      expect([find(blown, 'x'), ...lives(blown, 'a', 'v')]).toEqual([undefined, 9 - amount, 30 - amount]);
    });

  it('al caer hiere a todas las unidades de al lado, tuyas y del rival, con la cifra de su carta', () => {
    for (const card of Object.values(CARD_BY_ID).filter(({ faction, rules, type }) => faction === 'goblins' && type !== 'instant' && rules.includes('Petardazo') && !rules.includes('gana Petardazo'))) {
      const amount = Number(/inflige (\d) de daño (?:a todas|en vez)/.exec(card.rules)?.[1] ?? 2);
      const blown = hit(goblins({ board: [mine('x', card.id, 3, 4, { currentHealth: 1 }), ally('a', 3, 5, { currentHealth: 9 }), dummy('v', 4, 4), dummy('lejos', 6, 6), mine('m', 'montana-de-chatarra', 2, 4), dummy('d', 3, 3)], state: { activePlayer: 'ai' } }), 'd', 'x');
      expect([find(blown, 'x'), ...lives(blown, 'a', 'v', 'lejos', 'm', 'd')], card.name).toEqual([undefined, 9 - amount, 30 - amount, 30, 6, 30 - amount - (card.attack ?? 0)]);
      if (card.id === 'el-gran-petardo') expect(nexus(blown)).toBe(START - 3);
    }
  });

  it('La Fábrica y la Trampa: al empezar tu turno eliges quién lo gana, entre las que no lo tienen', () => {
    for (const id of ['la-fabrica', 'trampa-de-tres-palancas']) {
      const turn = nextTurn(goblins({ board: [mine('f', id, 0, 7), ally('a', 3, 5), ally('b', 5, 5), mine('ya', 'maquina-andante', 6, 6), dummy('d', 1, 1)] }));
      expect([...options(turn)].sort(), id).toEqual(['a', 'b']);
      const loaded = choose(turn, { pieceId: 'b' });
      expect([get(loaded, 'a').grantedPetardazo, get(endTurn(loaded), 'b').grantedPetardazo], id).toEqual([undefined, 'permanent']);
    }
  });

  it('Plan B lo da a una aliada y roba 1; el poder de Bromuro, a todas hasta su próximo turno y con +2 de Ataque este', () => {
    const plan = cast(goblins({ hand: ['plan-b-escrito-con-humo'], board: [ally('a', 3, 5)] }), 'plan-b-escrito-con-humo', 'a');
    expect([get(plan, 'a').grantedPetardazo, drawn(plan)]).toEqual(['permanent', 1]);
    const power = act(goblins({ player: { commanderId: 'bromuro-el-afortunado' }, board: [ally('a', 3, 5), dummy('d', 1, 1)] }), { type: 'commander-power', playerId: 'player' });
    expect([get(power, 'a').grantedPetardazo, get(power, 'd').grantedPetardazo]).toEqual(['turn', undefined]);
    expect([get(power, 'a').attackModifier, get(power, 'd').attackModifier]).toEqual([2, 0]);
    // En el turno del rival, que es cuando caen los tuyos, sigue puesto.
    const rival = endTurn(power);
    expect([get(rival, 'a').grantedPetardazo, get(endTurn(rival), 'a').grantedPetardazo]).toEqual(['turn', undefined]);
    expect(get(rival, 'a').attackModifier).toBe(0);
  });
});

describe('Goblins · unidades', () => {
  it('Cuadrilla de Sabotaje y Brakka pegan más a las estructuras', () => {
    for (const [id, bonus] of [['cuadrilla-de-sabotaje', 3], ['brakka-jefe-de-la-catapulta', 2]] as const) {
      const board = [mine('x', id, 3, 4, { currentHealth: 9 }), foe('muro', 'torre-horizonte', 3, 3, { currentHealth: 20 }), dummy('d', 4, 4)];
      const base = CARD_BY_ID[id]!.attack!;
      expect([life(hit(goblins({ board }), 'x', 'muro'), 'muro'), life(hit(goblins({ board }), 'x', 'd'), 'd')], id).toEqual([20 - base - bonus, 30 - base]);
    }
  });

  it('Capataz: al atacar, sus vecinas ganan +1 de Ataque ese turno; el Jabalí, para sí mismo', () => {
    const led = hit(goblins({ board: [mine('x', 'capataz-griton', 3, 4, { currentHealth: 9 }), ally('a', 3, 5), ally('lejos', 6, 6), dummy('d', 3, 3)] }), 'x', 'd');
    expect(['a', 'lejos', 'x'].map((id) => get(led, id).attackModifier)).toEqual([1, 0, 0]);
    expect(get(endTurn(led), 'a').attackModifier).toBe(0);
    const boar = hit(goblins({ board: [mine('x', 'jabali-del-carro-chirriante', 3, 4, { currentHealth: 9 }), dummy('d', 3, 3)] }), 'x', 'd');
    expect([life(boar, 'd'), get(boar, 'x').attackModifier]).toEqual([26, 0]);
  });

  it('Mog da +2 de Ataque a otra unidad que elijas; Snik roba por su primera presa', () => {
    const mog = deploy(goblins({ hand: ['mog-domador-del-jabali'], board: [ally('a', 6, 2)] }), 'mog-domador-del-jabali', 3);
    expect(options(mog)).toEqual(['a']);
    expect(get(choose(mog, { pieceId: 'a' }), 'a').attackModifier).toBe(2);
    const board = [mine('x', 'snik-ladron-de-tuercas', 3, 4, { currentHealth: 9 }), dummy('p', 3, 3, { currentHealth: 1 })];
    expect(drawn(hit(goblins({ board }), 'x', 'p'))).toBe(1);
  });

  it('Buscachatarra y Zapo escrutan 1 al entrar; Tobogán y Puente dan +1 de Movimiento', () => {
    for (const id of ['buscachatarra', 'zapo-vigia-del-tejado']) expect(pending(deploy(goblins({ hand: [id] }), id, 3)), id).toMatchObject({ kind: 'scry', amount: 1 });
    const reach = (state: MatchState) => Math.max(...getValidMoves(state, 'a').map(({ y }) => 6 - y));
    const base = reach(goblins({ board: [ally('a', 3, 6)] }));
    expect(reach(goblins({ board: [ally('a', 3, 6), mine('t', 'tobogan-de-tubos', 0, 7)] }))).toBe(base + 1);
    expect(reach(nextTurn(goblins({ board: [ally('a', 3, 6), mine('t', 'puente-de-tablas-dudosas', 0, 7)] })))).toBe(base + 1);
  });

  it('Mecánico repara 2 a la estructura más dañada; el Taller cura 1 a la unidad más herida', () => {
    const board = [mine('m', 'mecanico-de-urgencia', 0, 6), mine('t', 'taller-de-remiendos', 0, 7, { currentHealth: 3 }), mine('g', 'montana-de-chatarra', 1, 7, { currentHealth: 1 }), ally('a', 3, 5, { currentHealth: 3 }), ally('b', 5, 5, { currentHealth: 1 })];
    expect(lives(nextTurn(goblins({ board })), 't', 'g', 'a', 'b')).toEqual([3, 3, 3, 2]);
  });

  it('Torreta y Torre del Ingenio: 1 a la enemiga más cercana; en empate, eliges', () => {
    for (const id of ['torreta-de-chatarra', 'torre-del-ingenio-torcido']) {
      expect(lives(nextTurn(goblins({ board: [mine('t', id, 3, 7), dummy('cerca', 3, 4), dummy('lejos', 3, 1)] })), 'cerca', 'lejos'), id).toEqual([29, 30]);
      expect(options(nextTurn(goblins({ board: [mine('t', id, 3, 7), dummy('i', 1, 5), dummy('j', 5, 5)] }))), id).toHaveLength(2);
    }
  });
});

describe('Goblins · hechizos', () => {
  it('Remiendo da escudo 3; Mecha Corta hiere 2 y aturde; La Gran Fuga da +1 de Movimiento y roba', () => {
    expect(shieldOf(cast(goblins({ hand: ['remiendo-rapido'], board: [ally('a', 3, 5)] }), 'remiendo-rapido', 'a'), 'a')).toBe(3);
    const stunned = cast(goblins({ hand: ['mecha-corta'], board: [dummy('d', 3, 3), ally('a', 3, 4)] }), 'mecha-corta', 'd');
    expect(life(stunned, 'd')).toBe(28);
    expect(refusal(endTurn(stunned), { type: 'attack-piece', playerId: 'ai', attackerId: 'd', defenderId: 'a' })).toBeDefined();
    const base = getValidMoves(goblins({ board: [ally('a', 3, 5)] }), 'a').length;
    const escape = cast(goblins({ hand: ['la-gran-fuga-de-resortes'], board: [ally('a', 3, 5)] }), 'la-gran-fuga-de-resortes');
    expect([getValidMoves(escape, 'a').length > base, drawn(escape)]).toEqual([true, 1]);
  });

  it('Sabotaje destruye las estructuras enemigas y ninguna tuya; Chispazo por la Puerta de Atrás, 2 al Nexo', () => {
    const razed = cast(goblins({ hand: ['sabotaje'], board: [foe('m', 'torre-horizonte', 0, 0), foe('n', 'torre-horizonte', 5, 0), mine('t', 'montana-de-chatarra', 0, 7), dummy('d', 3, 3)] }), 'sabotaje');
    expect(razed.board.map(({ instanceId }) => instanceId).sort()).toEqual(['d', 't']);
    expect(nexus(cast(goblins({ hand: ['chispazo-por-la-puerta-de-atras'] }), 'chispazo-por-la-puerta-de-atras'))).toBe(START - 2);
  });

  it('Fiesta de la Pólvora: 3 a todas las unidades y una carta por cada aliada que caiga', () => {
    const party = cast(goblins({ hand: ['fiesta-de-la-polvora'], board: [ally('a', 1, 5, { currentHealth: 2 }), ally('b', 3, 5, { currentHealth: 3 }), ally('c', 6, 6), dummy('d', 3, 1), dummy('p', 6, 1, { currentHealth: 1 }), mine('t', 'montana-de-chatarra', 0, 7)] }), 'fiesta-de-la-polvora');
    expect([lives(party, 'a', 'b', 'c', 'd', 'p', 't'), drawn(party)]).toEqual([[0, 0, 1, 27, 0, 6], 2]);
  });
});
