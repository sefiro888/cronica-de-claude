import { describe, expect, it } from 'vitest';
import { act, byCard, cast, castAction, choose, deploy, endTurn, field, find, fullRound, get, handIds, hit, options, pending, refusal, shieldOf, skipAll, status, step, unit } from './cardTestKit';
import type { FieldOptions } from './cardTestKit';
import { CARD_BY_ID } from './cards';
import { getValidAttacks, getValidMoves, previewAttackPiece } from './engine';
import type { BoardPiece, MatchState } from './types';

/** Los Tercios, carta a carta: cada prueba sale del TEXTO de la carta, no del código. */
const SPARE = 'el-gran-capitan';
/** Sin Farnesio, para medir la Formación con su regla corriente (dos aliadas). */
const tercios = ({ hand = [], player, ...options }: Omit<FieldOptions, 'faction'>) => field({ faction: 'tercios', ...options,
  player: { commanderId: 'kaela-voz-caldera', ...player }, hand: [...hand, SPARE] });
const mine = (id: string, cardId: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => unit(id, cardId, 'player', x, y, extra);
const foe = (id: string, cardId: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => unit(id, cardId, 'ai', x, y, extra);
/** Aliada y enemiga de relleno: 3 de Ataque y sin texto. */
const ally = (id: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => mine(id, 'rodelero', x, y, { currentHealth: 9, permanentHealthBonus: 7, ...extra });
const dummy = (id: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => foe(id, 'lancero-voluntario', x, y, { currentHealth: 30, ...extra });
const wall = (id: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => foe(id, 'nidal-de-coll-de-nargo', x, y, { currentHealth: 20, ...extra });
const settle = (state: MatchState): MatchState => {
  // Un movimiento cualquiera de una pieza lejana hace que el motor recalcule las Formaciones del tablero montado a mano.
  const scout = mine('explorador', 'rodelero', 0, 7);
  const moved = step({ ...state, board: [...state.board, scout] }, 'explorador', 0, 6);
  return { ...moved, board: moved.board.filter((piece) => piece.instanceId !== 'explorador') };
};
const moves = (state: MatchState, id: string) => getValidMoves(state, id).map(({ x, y }) => `${x},${y}`);
const targets = (state: MatchState, id: string) => getValidAttacks(state, id).pieceIds;
const life = (state: MatchState, id: string) => get(state, id).currentHealth;
const dealt = (state: MatchState, attacker: string, defender: string) => life(state, defender) - (find(hit(state, attacker, defender), defender)?.currentHealth ?? 0);
const drawn = (state: MatchState) => handIds(state).length - 1;
/** La unidad bajo prueba en (3,5) con dos aliadas al lado y una enemiga delante. */
const square = (cardId: string, extra: readonly BoardPiece[] = [], piece: Partial<BoardPiece> = {}) =>
  settle(tercios({ board: [mine('x', cardId, 3, 5, piece), ally('a', 2, 5), ally('b', 4, 5), dummy('d', 3, 4), ...extra] }));

describe('Tercios · Formación', () => {
  it('da +1 de Ataque y +2 de Vida con dos aliadas al lado, y se pierde al romper el cuadro', () => {
    for (const id of ['piquero-de-flandes', 'guardia-del-puente-de-madera', 'coselete']) {
      const card = CARD_BY_ID[id]!;
      const formed = square(id);
      expect(life(formed, 'x'), id).toBe(card.health! + 2);
      expect(dealt(formed, 'x', 'd'), id).toBe(card.attack! + 1);
      const broken = step(formed, 'a', 1, 5);
      expect(life(broken, 'x'), id).toBe(card.health);
      expect(dealt(broken, 'x', 'd'), id).toBe(card.attack);
    }
  });

  it('Farnesio la mantiene con una sola aliada, y la Trinchera cuenta como una más', () => {
    const pair = [mine('x', 'piquero-de-flandes', 3, 5), ally('a', 2, 5), dummy('d', 3, 4)];
    expect(life(settle(tercios({ board: pair })), 'x')).toBe(4);
    expect(life(settle(tercios({ board: pair, player: { commanderId: 'farnesio-duque-de-parma' } })), 'x')).toBe(6);
    expect(life(settle(tercios({ board: [...pair, mine('t', 'trinchera', 3, 6)] })), 'x')).toBe(6);
    expect(life(settle(tercios({ board: [pair[0]!, mine('t', 'trinchera', 3, 6), mine('u', 'trinchera', 4, 5)] })), 'x')).toBe(6);
    expect(life(settle(tercios({ board: [pair[0]!, mine('t', 'camino-espanol', 3, 6), mine('u', 'camino-espanol', 4, 5)] })), 'x')).toBe(4);
  });

  it('el Cabo da +1 de Ataque a sus vecinas, formen o no; el Tambor, +1 de Movimiento', () => {
    const corporal = tercios({ board: [mine('c', 'cabo-de-escuadra', 2, 5), ally('a', 3, 5), dummy('d', 3, 4), ally('lejos', 6, 5), dummy('e', 6, 4)] });
    expect([dealt(corporal, 'a', 'd'), dealt(corporal, 'lejos', 'e')]).toEqual([4, 3]);
    const drum = tercios({ board: [mine('t', 'tambor-del-tercio', 2, 5), mine('p', 'piquero-de-flandes', 3, 5), mine('q', 'piquero-de-flandes', 6, 5)] });
    expect(moves(drum, 'p')).toContain('3,3');
    expect(moves(drum, 'q')).not.toContain('6,3');
    expect(moves(tercios({ board: [mine('c', 'camino-espanol', 0, 6), mine('q', 'piquero-de-flandes', 6, 5)] }), 'q')).toContain('6,3');
  });

  it('el Alférez da +1 de Vida y el Capitán +1/+1, solo a quien está en Formación', () => {
    expect(life(square('piquero-de-flandes', [mine('z', 'alferez-de-la-cruz', 0, 5)]), 'x')).toBe(4 + 2 + 1);
    const captain = square('piquero-de-flandes', [mine('z', 'capitan-de-infanteria', 0, 5)]);
    expect(life(captain, 'x')).toBe(4 + 2 + 1);
    expect(dealt(captain, 'x', 'd')).toBe(2 + 1 + 1);
    expect(life(captain, 'a')).toBe(9);
    expect(life(captain, 'z')).toBe(4);
  });

  it('el Maestre de Campo hace formar a dos, el Estandarte a una, y no se ofrecen las que ya formaban', () => {
    const board = [ally('a', 2, 7), ally('b', 4, 7), mine('p', 'piquero-de-flandes', 6, 7)];
    const maestre = deploy(tercios({ hand: ['maestre-de-campo'], board }), 'maestre-de-campo', 3);
    expect([...options(maestre)].sort()).toEqual(['a', 'b']);
    const both = choose(choose(maestre, { pieceId: 'a' }), { pieceId: 'b' });
    expect(pending(both)).toBeUndefined();
    expect([get(both, 'a').grantedFormation, get(both, 'b').grantedFormation]).toEqual([true, true]);
    const banner = deploy(tercios({ hand: ['el-estandarte-entre-el-humo'], board }), 'el-estandarte-entre-el-humo', 3);
    expect(pending(choose(banner, { pieceId: 'a' }))).toBeUndefined();
  });

  it('El Último Cuadro no cae con dos aliadas al lado y crece cuando muere una vecina', () => {
    const board = { ...square('el-ultimo-cuadro', [], { currentHealth: 2 }), activePlayer: 'ai' as const };
    expect(life(hit(board, 'd', 'x'), 'x')).toBeGreaterThanOrEqual(1);
    expect(find(hit({ ...board, board: board.board.map((piece) => piece.instanceId === 'x' ? { ...piece, currentHealth: 1 } : piece) }, 'd', 'x'), 'x')).toBeDefined();
    const alone = { ...tercios({ board: [mine('x', 'el-ultimo-cuadro', 3, 5, { currentHealth: 2 }), ally('a', 2, 5), dummy('d', 3, 4)] }), activePlayer: 'ai' as const };
    expect(find(hit(alone, 'd', 'x'), 'x')).toBeUndefined();
    for (const grower of ['el-ultimo-cuadro', 'perro-del-campamento-de-picas']) {
      const grief = { ...tercios({ board: [mine('x', grower, 3, 5), mine('m', 'rodelero', 2, 5), dummy('d', 2, 4)] }), activePlayer: 'ai' as const };
      expect(get(hit(grief, 'd', 'm'), 'x'), grower).toMatchObject({ permanentAttackBonus: 1, permanentHealthBonus: 1, currentHealth: CARD_BY_ID[grower]!.health! + 1 });
    }
  });

  it('A la Pica da Formación, o +2 de Vida si ya la tenía; el Tambor del Último Relevo solo la da y devuelve el movimiento', () => {
    const board = tercios({ hand: ['a-la-pica', 'tambor-del-ultimo-relevo'], board: [ally('a', 2, 5, { movedThisTurn: true }), mine('p', 'piquero-de-flandes', 5, 5, { movedThisTurn: true })] });
    expect(get(cast(board, 'a-la-pica', 'a'), 'a')).toMatchObject({ grantedFormation: true, currentHealth: 9 });
    expect(life(cast(board, 'a-la-pica', 'p'), 'p')).toBe(6);
    expect(get(cast(board, 'tambor-del-ultimo-relevo', 'a'), 'a')).toMatchObject({ grantedFormation: true, currentHealth: 9, movedThisTurn: false });
    expect(get(cast(board, 'tambor-del-ultimo-relevo', 'p'), 'p')).toMatchObject({ currentHealth: 4, movedThisTurn: false });
  });

  it('Santiago y Cierra España mueve 1 y deja atacar a las que forman, aunque acaben de entrar', () => {
    const board = { ...square('piquero-de-flandes', [], { enteredOnTurn: 5, movedThisTurn: true, attackedThisTurn: true }) };
    const charge = cast({ ...board, players: { ...board.players, player: { ...board.players.player, hand: [{ instanceId: 's', cardId: 'santiago-y-cierra-espana' }, { instanceId: 'r', cardId: SPARE }] } } }, 'santiago-y-cierra-espana');
    expect(targets(charge, 'x')).toEqual(['d']);
    expect(moves(charge, 'x')).toEqual(['3,6']);
    expect(targets(endTurn(charge), 'x')).toEqual([]);
  });

  it('Orden del Cuadro Cerrado y el poder de Farnesio protegen a las que forman hasta tu próximo turno', () => {
    const formed = square('piquero-de-flandes');
    const hand = [{ instanceId: 's', cardId: 'orden-del-cuadro-cerrado' }, { instanceId: 'r', cardId: SPARE }];
    const order = cast({ ...formed, players: { ...formed.players, player: { ...formed.players.player, hand } } }, 'orden-del-cuadro-cerrado');
    expect([shieldOf(order, 'x'), shieldOf(order, 'a')]).toEqual([2, 0]);
    expect(status(endTurn(order), 'x', 'anchored')).toBeDefined();
    expect(status(fullRound(order), 'x', 'anchored')).toBeUndefined();
    const power = act({ ...formed, players: { ...formed.players, player: { ...formed.players.player, commanderId: 'farnesio-duque-de-parma' } } }, { type: 'commander-power', playerId: 'player' });
    expect(shieldOf(power, 'x')).toBe(3);
  });

  it('Rocroi: las que forman no caen este turno y al final 2 de daño a cada enemiga al lado de una tuya', () => {
    const formed = square('piquero-de-flandes', [dummy('lejos', 6, 1), wall('muro', 2, 4)], { currentHealth: 1 });
    const hand = [{ instanceId: 's', cardId: 'rocroi' }, { instanceId: 'r', cardId: SPARE }];
    const stand = cast({ ...formed, players: { ...formed.players, player: { ...formed.players.player, hand } } }, 'rocroi');
    expect(find(hit(stand, 'x', 'd'), 'x')).toBeDefined();
    const after = endTurn(stand);
    expect([life(after, 'd'), life(after, 'lejos'), life(after, 'muro')]).toEqual([28, 30, 20]);
  });
});

describe('Tercios · Descarga', () => {
  const line = (shooter: string, middle: readonly BoardPiece[], extra: Partial<MatchState> = {}) =>
    tercios({ board: [mine('t', shooter, 3, 5), ...middle, dummy('d', 3, 3)], state: extra });

  it('dispara por encima de una aliada con 2 de daño más; el Mosquetero, con 3', () => {
    for (const [id, bonus] of [['arcabucero-bisono', 2], ['mosquetero-veterano', 3], ['jinete-herreruelo', 2], ['andres-el-maestro-de-la-mecha', 2], ['gaspar-el-vigia-de-la-almena', 2]] as const) {
      const attack = CARD_BY_ID[id]!.attack!;
      expect(dealt(line(id, []), 't', 'd'), id).toBe(attack);
      expect(dealt(line(id, [ally('m', 3, 4)]), 't', 'd'), id).toBe(attack + bonus);
      expect(targets(line(id, [mine('m', 'trinchera', 3, 4)]), 't'), id).toEqual([]);
      expect(previewAttackPiece(line(id, [ally('m', 3, 4)]), 't', 'd')?.damageToDefender, id).toBe(attack + bonus);
    }
  });

  it('tener Descarga no quita la línea de tiro normal: también se dispara sobre el agua', () => {
    const water = { terrain: [{ position: { x: 3, y: 4 }, kind: 'water' as const }] };
    expect(targets(line('elasmosaurio-del-estrecho', [], water), 't')).toEqual(['d']);
    expect(targets(line('arcabucero-bisono', [], water), 't')).toEqual(['d']);
  });

  it('El Gran Capitán se la presta a las que forman', () => {
    const board = settle(tercios({ board: [mine('t', 'elasmosaurio-del-estrecho', 3, 5, { grantedFormation: true }), ally('a', 2, 5), ally('m', 3, 4), dummy('d', 3, 3), mine('g', 'el-gran-capitan', 0, 5)] }));
    expect(dealt(board, 't', 'd')).toBe(3 + 1 + 2);
    expect(targets({ ...board, board: board.board.filter((piece) => piece.instanceId !== 'g') }, 't')).toEqual([]);
  });

  it('Cuerda Encendida suma 2 este turno y la Salva desde el Baluarte, 1 y 2 de daño a la más fuerte', () => {
    const board = tercios({ hand: ['cuerda-encendida', 'salva-desde-el-baluarte'], board: [mine('t', 'arcabucero-bisono', 3, 5), ally('a', 5, 5), dummy('d', 3, 3), dummy('e', 5, 4, { attackModifier: 4 })] });
    const lit = cast(board, 'cuerda-encendida');
    expect([dealt(lit, 't', 'd'), dealt(lit, 'a', 'e')]).toEqual([4, 3]);
    expect(dealt(fullRound(lit), 't', 'd')).toBe(2);
    const salvo = cast(board, 'salva-desde-el-baluarte');
    expect([dealt(salvo, 't', 'd'), life(salvo, 'e'), life(salvo, 'd')]).toEqual([3, 28, 30]);
  });
});

describe('Tercios · el resto del ejército', () => {
  it('el Gastador dobla su daño a las estructuras y Alonso suma 1; los dos perforan', () => {
    const at = (id: string, target: BoardPiece) => dealt(tercios({ board: [mine('g', id, 3, 5), target] }), 'g', 'd');
    expect([at('gastador', wall('d', 3, 4)), at('gastador', dummy('d', 3, 4))]).toEqual([4, 2]);
    expect([at('alonso-el-gastador-del-vado', wall('d', 3, 4)), at('alonso-el-gastador-del-vado', dummy('d', 3, 4))]).toEqual([3, 2]);
    const pierce = tercios({ board: [mine('g', 'gastador', 3, 5), wall('d', 3, 4, { currentHealth: 1 })] });
    expect(hit(pierce, 'g', 'd').players.ai.nexusHealth).toBe(pierce.players.ai.nexusHealth - 3);
  });

  it('el Sargento Mayor y Diego mueven a una aliada 1 casilla al empezar el turno, si quieres', () => {
    for (const id of ['sargento-mayor', 'diego-el-cartografo-del-fortin']) {
      const start = fullRound(tercios({ board: [mine('s', id, 1, 6), ally('a', 4, 5)] }));
      expect([...options(start)].sort(), id).toEqual(['a', 's']);
      expect(pending(start)?.optional, id).toBe(true);
      const moved = choose(start, { pieceId: 'a', to: { x: 4, y: 4 } });
      expect(moves(moved, 'a').length, id).toBeGreaterThan(0);
      expect(pending(moved), id).toBeUndefined();
      expect(pending(skipAll(start)), id).toBeUndefined();
    }
  });

  it('Lobo, Luis, Martín, Mulo y Estandarte', () => {
    const wolf = (currentHealth: number) => dealt(tercios({ board: [mine('l', 'lobo-del-baluarte-de-piedra', 3, 5), dummy('d', 3, 4, { currentHealth })] }), 'l', 'd');
    expect(dealt(tercios({ board: [mine('l', 'lobo-del-baluarte-de-piedra', 3, 5), foe('d', 'mamut-el-viejo-colmillo', 3, 4)] }), 'l', 'd')).toBe(3);
    expect(dealt(tercios({ board: [mine('l', 'lobo-del-baluarte-de-piedra', 3, 5), foe('d', 'mamut-el-viejo-colmillo', 3, 4, { currentHealth: 7 })] }), 'l', 'd')).toBe(4);
    expect(wolf(30)).toBe(3);
    expect(drawn(deploy(tercios({ hand: ['luis-el-escribano-de-batalla'] }), 'luis-el-escribano-de-batalla', 3))).toBe(1);
    const board = [ally('a', 2, 7), ally('lejos', 6, 7)];
    const martin = deploy(tercios({ hand: ['martin-el-cabo-de-la-vanguardia'], board }), 'martin-el-cabo-de-la-vanguardia', 3);
    expect([...options(martin)].sort()).toEqual(['a', 'lejos']);
    const cheered = choose(martin, { pieceId: 'lejos' });
    expect(get(cheered, 'lejos').attackModifier).toBe(1);
    expect(get(endTurn(cheered), 'lejos').attackModifier).toBe(0);
    const mule = deploy(tercios({ hand: ['mulo-del-carro-de-municion'], board }), 'mulo-del-carro-de-municion', 3);
    expect(options(mule)).toEqual(['a']);
    const banner = tercios({ board: [mine('e', 'el-estandarte-entre-el-humo', 3, 5), ally('a', 2, 5), mine('t', 'trinchera', 4, 5), dummy('d', 3, 4)] });
    const waved = hit(banner, 'e', 'd');
    expect([get(waved, 'a').attackModifier, get(waved, 'e').attackModifier, get(waved, 't').attackModifier]).toEqual([1, 0, 0]);
  });

  it('Descarga Cerrada y Pasillo de Picas barren una fila o columna; El Brulote, una fila entera de los dos bandos', () => {
    const board = tercios({ hand: ['descarga-cerrada', 'pasillo-de-picas', 'el-brulote'], board: [dummy('a', 1, 3), dummy('b', 6, 3), dummy('c', 1, 1), wall('w', 4, 3), ally('m', 3, 3)] });
    const sweep = (card: string, axis: 'row' | 'column', index: number) => {
      const casted = cast(board, card);
      const after = act(casted, { type: 'resolve-choice', playerId: 'player', decisionId: pending(casted)!.id, axis, index });
      return ['a', 'b', 'c', 'w', 'm'].map((id) => life(board, id) - life(after, id));
    };
    for (const card of ['descarga-cerrada', 'pasillo-de-picas']) {
      expect(sweep(card, 'row', 3), card).toEqual([2, 2, 0, 0, 0]);
      expect(sweep(card, 'column', 1), card).toEqual([2, 0, 2, 0, 0]);
    }
    expect(sweep('el-brulote', 'row', 3)).toEqual([4, 4, 0, 4, 4]);
    expect(() => sweep('el-brulote', 'column', 1)).toThrow();
  });

  it('Mina Bajo la Muralla destruye la estructura, hiere 3 a toda unidad vecina, y la Maestranza le suma 1', () => {
    const board = (extra: readonly BoardPiece[] = []) => tercios({ hand: ['mina-bajo-la-muralla'], board: [wall('w', 3, 3), dummy('d', 3, 2), ally('m', 2, 3), dummy('lejos', 5, 3), ...extra] });
    const blast = cast(board(), 'mina-bajo-la-muralla', 'w');
    expect(find(blast, 'w')).toBeUndefined();
    expect([life(blast, 'd'), life(blast, 'm'), life(blast, 'lejos')]).toEqual([27, 6, 30]);
    expect(life(cast(board([mine('t', 'maestranza-de-artilleria', 0, 6)]), 'mina-bajo-la-muralla', 'w'), 'd')).toBe(26);
    expect(refusal(board(), castAction(board(), 'mina-bajo-la-muralla', 'd'))).toBeDefined();
  });

  it('Motín de Impagados roba 3 y nadie ataca este turno; Picas a Través de la Niebla hiere y frena', () => {
    const board = tercios({ hand: ['motin-de-impagados', 'picas-a-traves-de-la-niebla'], board: [ally('a', 3, 5), dummy('d', 3, 4), wall('w', 5, 4)] });
    const mutiny = cast(board, 'motin-de-impagados');
    expect(drawn(mutiny)).toBe(4);
    expect(targets(mutiny, 'a')).toEqual([]);
    expect(targets(fullRound(mutiny), 'a')).toEqual(['d']);
    const pikes = cast(board, 'picas-a-traves-de-la-niebla', 'd');
    expect(life(pikes, 'd')).toBe(28);
    expect(moves(endTurn(pikes), 'd').length).toBeLessThan(moves(endTurn(board), 'd').length);
    expect(refusal(board, castAction(board, 'picas-a-traves-de-la-niebla', 'w'))).toBeDefined();
  });

  it('las estructuras: Fuerte, Pagaduría, Puente, Cuartel, Pabellón, Último Paso y Garita', () => {
    const fort = settle(tercios({ board: [mine('f', 'fuerte-de-estrella', 3, 5), ally('a', 2, 5), ally('lejos', 6, 5)] }));
    expect([life(fort, 'a'), life(fort, 'lejos')]).toEqual([10, 9]);
    const pay = (units: number) => drawn(fullRound(tercios({ board: [mine('p', 'pagaduria', 0, 6), ...Array.from({ length: units }, (_, index) => ally(`u${index}`, index * 2, 5))] })));
    expect(pay(3) - pay(2)).toBe(1);
    const bridge = [mine('p', 'puente-sobre-el-escalda', 0, 6), mine('s', 'rodelero', 3, 5), ally('m', 3, 4)];
    expect(moves(tercios({ board: bridge }), 's')).toContain('3,3');
    expect(moves(tercios({ board: bridge.slice(1) }), 's')).not.toContain('3,3');
    for (const id of ['el-cuartel-de-invierno', 'pabellon-de-la-pica-rota']) {
      const healed = fullRound(tercios({ board: [mine('c', id, 0, 6), ally('a', 2, 5, { currentHealth: 7 }), ally('b', 5, 5, { currentHealth: 3 })] }));
      expect([life(healed, 'a'), life(healed, 'b'), get(healed, 'b').grantedFormation], id).toEqual([7, 5, true]);
    }
    expect(shieldOf(endTurn(tercios({ board: [mine('u', 'el-ultimo-paso-del-fortin', 0, 6), ally('a', 2, 5), ally('b', 5, 5, { currentHealth: 3 })] })), 'b')).toBe(1);
    const post = fullRound(tercios({ board: [mine('g', 'garita-del-vado-silencioso', 3, 6), dummy('cerca', 3, 3), dummy('lejos', 0, 0)] }));
    expect([life(post, 'cerca'), life(post, 'lejos')]).toEqual([29, 30]);
    expect(CARD_BY_ID['carro-de-la-media-luna']?.keywords).toContain('guard');
    expect(byCard(deploy(tercios({ hand: ['carro-de-la-media-luna'] }), 'carro-de-la-media-luna', 3), 'carro-de-la-media-luna').currentHealth).toBe(5);
  });
});
