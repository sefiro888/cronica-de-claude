import { describe, expect, it } from 'vitest';
import { act, byCard, cast, castAction, choose, deploy, endTurn, field, find, fullRound, get, handIds, hit, options, pending, refusal, shieldOf, skipAll, status, step, unit } from './cardTestKit';
import type { FieldOptions } from './cardTestKit';
import { CARDS, CARD_BY_ID } from './cards';
import { getValidAttacks, getValidMoves, previewAttackPiece } from './engine';
import { currentAttack } from './attack';
import type { BoardPiece, MatchState } from './types';

/** La Era de los Colosos, carta a carta: cada prueba sale del TEXTO de la carta, no del código. */
const colosos = ({ hand = [], player, ...options }: Omit<FieldOptions, 'faction'>) => field({ faction: 'colosos', ...options,
  player: { commanderId: 'turia-la-madre-de-la-manada', ...player }, hand: [...hand, SPARE] });
/** Carta que se queda en la mano: sin ella, quedarse a cero robaría cinco y taparía lo que se mide. */
const SPARE = 'mamut-el-viejo-colmillo';
const drawn = (state: MatchState) => handIds(state).length - 1;
const mine = (id: string, cardId: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => unit(id, cardId, 'player', x, y, extra);
const foe = (id: string, cardId: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => unit(id, cardId, 'ai', x, y, extra);
/** Muñeco sin texto ni Guardia, 3 de Ataque y Vida de sobra. */
const dummy = (id: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => foe(id, 'rodelero', x, y, { currentHealth: 30, ...extra });
const wall = (id: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => foe(id, 'nidal-de-coll-de-nargo', x, y, extra);
const moves = (state: MatchState, id: string) => getValidMoves(state, id).map(({ x, y }) => `${x},${y}`);
const targets = (state: MatchState, id: string) => getValidAttacks(state, id).pieceIds;
const life = (state: MatchState, id: string) => get(state, id).currentHealth;
const dealt = (state: MatchState, attacker: string, defender: string) => life(state, defender) - (find(hit(state, attacker, defender), defender)?.currentHealth ?? 0);
/** Cifras impresas: las pruebas miden el efecto, no la cifra del momento. */
const atk = (cardId: string) => CARD_BY_ID[cardId]!.attack!;
const hp = (cardId: string) => CARD_BY_ID[cardId]!.health!;
const rivalTurn = (state: MatchState): MatchState => ({ ...state, activePlayer: 'ai' });

describe('Colosos · la cadena', () => {
  it('todo Cazador de la línea de tipo cuenta como Cazador, y todo Herbívoro como Herbívoro', () => {
    for (const card of CARDS.filter((entry) => entry.faction === 'colosos' && entry.type === 'unit')) {
      const has = (id: string) => card.effects.some((effect) => effect.kind === 'passive' && effect.id === id);
      expect(has('colosos-hunter'), card.id).toBe(Boolean(card.subtype?.includes('Cazador')));
      expect(has('colosos-herbivore'), card.id).toBe(Boolean(card.subtype?.includes('Herbívoro')));
      expect(has('colosos-predation') && has('colosos-hunger'), card.id).toBe(card.rules.includes('Superdepredador'));
    }
  });

  it('Rebaño da +0/+1 por Herbívoro adyacente, hasta +2, y se pierde al separarse', () => {
    const board = colosos({ hand: ['aragosaurio-joven'], player: { commanderId: 'kaela-voz-caldera' }, board: [
      mine('a', 'cria-de-herbivoro', 2, 7), mine('b', 'cria-de-herbivoro', 4, 7), mine('c', 'cria-de-herbivoro', 3, 6)] });
    const herd = deploy(board, 'aragosaurio-joven', 3);
    expect(byCard(herd, 'aragosaurio-joven').currentHealth).toBe(hp('aragosaurio-joven') + 2);
    expect(life(herd, 'c')).toBe(4);
    expect(life(step(herd, 'c', 3, 5), 'c')).toBe(3);
  });

  it('Manada da +1 una sola vez, y solo contra quien ya tiene a otro Cazador al lado', () => {
    const pack = [mine('raptor', 'raptor-emplumado', 3, 5), dummy('d', 3, 4)];
    const alone = atk('raptor-emplumado');
    expect(dealt(colosos({ board: pack }), 'raptor', 'd')).toBe(alone);
    expect(dealt(colosos({ board: [...pack, mine('b', 'cria-de-cazador', 2, 4)] }), 'raptor', 'd')).toBe(alone + 1);
    expect(dealt(colosos({ board: [...pack, mine('b', 'cria-de-cazador', 2, 4), mine('c', 'cria-de-cazador', 4, 4)] }), 'raptor', 'd')).toBe(alone + 1);
  });

  it('Pelecanimimo: Impulso el turno en que entra, y Manada', () => {
    const id = 'pelecanimimo-de-las-hoyas';
    const entered = deploy(colosos({ hand: [id] }), id, 3);
    expect(moves(entered, byCard(entered, id).instanceId).length).toBeGreaterThan(0);
    const board = [mine('p', id, 3, 5), dummy('d', 3, 4)];
    expect([dealt(colosos({ board }), 'p', 'd'), dealt(colosos({ board: [...board, mine('b', 'cria-de-cazador', 2, 4)] }), 'p', 'd')]).toEqual([atk(id), atk(id) + 1]);
  });

  it('el Superdepredador crece al matar, pasa Hambre si no ataca y puede comerse a los suyos', () => {
    const board = colosos({ board: [mine('t', 'el-tirano-de-las-marismas', 3, 5, { currentHealth: 4 }), foe('x', 'cicada-de-alas-ambar', 3, 4), mine('cria', 'cria-de-herbivoro', 2, 5)] });
    const after = hit(board, 't', 'x');
    expect(get(after, 't')).toMatchObject({ permanentAttackBonus: 1, permanentHealthBonus: 1 });
    expect(life(endTurn(after), 't')).toBe(life(after, 't'));
    expect(life(endTurn(board), 't')).toBe(3);
    const fed = act(board, { type: 'devour-ally', playerId: 'player', attackerId: 't', targetId: 'cria' });
    expect(life(fed, 't')).toBe(hp('el-tirano-de-las-marismas'));
    expect(get(fed, 't').permanentAttackBonus).toBeUndefined();
    expect(targets(fed, 't')).toEqual([]);
  });
});

describe('Colosos · unidades', () => {
  it('Repenomamo hace el doble a estructuras y Crías, y lo normal al resto', () => {
    const at = (target: BoardPiece) => dealt(colosos({ board: [mine('r', 'repenomamo-ladron-de-huevos', 3, 5), target] }), 'r', 'd');
    const plain = atk('repenomamo-ladron-de-huevos');
    expect(at(dummy('d', 3, 4))).toBe(plain);
    expect(at(wall('d', 3, 4, { currentHealth: 9 }))).toBe(plain * 2);
    expect(at(foe('d', 'cria-de-herbivoro', 3, 4, { currentHealth: 9 }))).toBe(plain * 2);
  });

  it('Iberomesornis roba al entrar solo si controlas un Nido', () => {
    const draw = (board: readonly BoardPiece[]) => drawn(deploy(colosos({ hand: ['iberomesornis-de-cuenca'], board }), 'iberomesornis-de-cuenca', 3));
    expect(draw([])).toBe(0);
    expect(draw([mine('n', 'nido-de-raptores', 1, 6)])).toBe(1);
  });

  it('Proa de Teruel hiere a quien ataca a un Herbívoro aliado adyacente, también desde lejos', () => {
    const herd = [mine('proa', 'proa-de-teruel', 3, 5), mine('igua', 'iguanodon-de-la-ribera', 4, 5)];
    const melee = rivalTurn(colosos({ board: [...herd, dummy('d', 4, 4)] }));
    expect(life(hit(melee, 'd', 'igua'), 'd')).toBe(30 - 3 - 1);
    expect(previewAttackPiece(melee, 'd', 'igua')).toMatchObject({ retaliationToAttacker: 4, attackerHealthAfter: 26 });
    const ranged = rivalTurn(colosos({ board: [...herd, foe('d', 'elasmosaurio-del-estrecho', 4, 3)] }));
    expect(life(hit(ranged, 'd', 'igua'), 'd')).toBe(3);
    const alone = rivalTurn(colosos({ board: [herd[0]!, dummy('d', 3, 4)] }));
    expect(life(hit(alone, 'd', 'proa'), 'd')).toBe(30 - atk('proa-de-teruel'));
  });

  it('Lohuecosuco embosca a la primera enemiga que termina su movimiento al lado, una por turno', () => {
    const board = rivalTurn(colosos({ board: [mine('l', 'lohuecosuco-de-la-orilla', 3, 5), dummy('a', 3, 3), dummy('b', 2, 4)] }));
    const first = step(board, 'a', 3, 4);
    expect(life(first, 'a')).toBe(28);
    expect(status(first, 'a', 'stunned')).toBeDefined();
    expect(targets(first, 'a')).toEqual([]);
    expect(life(step(first, 'b', 2, 5), 'b')).toBe(30);
  });

  it('Lohuecosuco también embosca a quien llega con una marcha de hechizo', () => {
    const board = colosos({ hand: ['acecho-entre-cicadas'], board: [mine('igua', 'iguanodon-de-la-ribera', 3, 5), foe('l', 'lohuecosuco-de-la-orilla', 3, 3)] });
    const after = choose(cast(board, 'acecho-entre-cicadas', 'igua'), { pieceId: 'igua', to: { x: 3, y: 4 } });
    expect(life(after, 'igua')).toBe(2);
    expect(status(after, 'igua', 'stunned')).toBeDefined();
  });

  it('Europejara puede moverse una casilla después de atacar a quien sea, Nexo incluido', () => {
    const board = colosos({ board: [mine('e', 'europejara-de-cresta', 3, 5, { currentHealth: 9 }), dummy('d', 3, 4)] });
    expect(moves(hit(board, 'e', 'd'), 'e').sort()).toEqual(['2,5', '3,6', '4,5']);
    const nexus = act(colosos({ board: [mine('e', 'europejara-de-cresta', 3, 0, { movedThisTurn: true })] }), { type: 'attack-nexus', playerId: 'player', attackerId: 'e' });
    expect(moves(nexus, 'e').sort()).toEqual(['2,0', '3,1', '4,0']);
    expect(moves(step(nexus, 'e', 2, 0), 'e')).toEqual([]);
  });

  it('Rana del Diablo: al comerse a una pequeña acaba con toda su Vida y +1/+1', () => {
    const board = (prey: BoardPiece) => colosos({ board: [mine('r', 'rana-del-diablo', 3, 5, { currentHealth: 2 }), prey] });
    expect(get(hit(board(foe('p', 'cicada-de-alas-ambar', 3, 4)), 'r', 'p'), 'r')).toMatchObject({ currentHealth: 4, attackModifier: 1, permanentAttackBonus: 1, permanentHealthBonus: 1 });
    expect(get(hit(board(foe('p', 'raptor-emplumado', 3, 4, { attackModifier: -3 })), 'r', 'p'), 'r').permanentAttackBonus).toBeUndefined();
  });

  it('Sanajeh rompe huevos: destruye las Crías de al lado y elige qué estructura muerde', () => {
    const board = colosos({ board: [mine('s', 'sanajeh-la-que-espera-en-el-nido', 3, 4), foe('c1', 'cria-de-cazador', 3, 3), foe('c2', 'cria-de-herbivoro', 5, 4),
      wall('w1', 2, 4), wall('w2', 4, 4)] });
    const before = life(board, 'w1');
    const start = fullRound(board);
    expect(find(start, 'c1')).toBeUndefined();
    expect(find(start, 'c2')).toBeDefined();
    expect([...options(start)].sort()).toEqual(['w1', 'w2']);
    const bitten = choose(start, { pieceId: 'w2' });
    expect([life(bitten, 'w1'), life(bitten, 'w2')]).toEqual([before, before - 2]);
    const single = fullRound(colosos({ board: [get(board, 's'), get(board, 'w1')] }));
    expect(pending(single)).toBeUndefined();
    expect(life(single, 'w1')).toBe(before - 2);
  });

  it('Lohuecotitan cobija a las unidades de al lado de los ataques de coste 2 o menos', () => {
    const board = (attacker: string) => rivalTurn(colosos({ board: [mine('l', 'lohuecotitan-el-gigante-de-cuenca', 3, 5), mine('igua', 'iguanodon-de-la-ribera', 2, 5),
      mine('nido', 'nido-de-raptores', 3, 6), foe('x', attacker, 2, 4), foe('y', attacker, 3, 7)] }));
    expect(targets(board('raptor-emplumado'), 'x')).toEqual([]);
    expect(targets(board('raptor-emplumado'), 'y')).toEqual(['nido']);
    expect(targets(board('dimetrodon-vela-del-permico'), 'x')).toEqual(['igua']);
  });

  // Llegaba a cualquier Cría o unidad pequeña del tablero y no había dónde esconderse de ella: el propietario la dejó en la casilla de al lado.
  it('Hatzegopteryx solo golpea a la casilla de al lado, también a las Crías y a las pequeñas', () => {
    const board = colosos({ board: [mine('h', 'hatzegopteryx-de-la-isla', 3, 4), foe('cria', 'cria-de-herbivoro', 7, 0), foe('barata', 'raptor-emplumado', 3, 2),
      foe('diagonal', 'raptor-emplumado', 4, 3), foe('vecina', 'cria-de-herbivoro', 3, 3), foe('cara', 'dimetrodon-vela-del-permico', 2, 4)] });
    expect([...targets(board, 'h')].sort()).toEqual(['cara', 'vecina']);
  });

  it('Dimetrodon gana +1 solo si empieza el turno sin otra unidad aliada al lado', () => {
    const start = (extra: readonly BoardPiece[]) => fullRound(colosos({ board: [mine('d', 'dimetrodon-vela-del-permico', 3, 5), ...extra] }));
    expect(get(start([]), 'd').attackModifier).toBe(1);
    expect(get(start([mine('nido', 'nido-de-la-manada', 3, 6)]), 'd').attackModifier).toBe(1);
    expect(get(start([mine('igua', 'iguanodon-de-la-ribera', 3, 6)]), 'd').attackModifier).toBe(0);
    expect(get(endTurn(start([])), 'd').attackModifier).toBe(0);
  });

  it('Placerias alimenta a una Cría adyacente; si hay varias, eliges tú', () => {
    const crias = [mine('a', 'cria-de-cazador', 2, 7), mine('b', 'cria-de-cazador', 4, 7), mine('lejos', 'cria-de-cazador', 6, 7)];
    const two = deploy(colosos({ hand: ['placerias-del-primer-valle'], board: crias }), 'placerias-del-primer-valle', 3);
    expect([...options(two)].sort()).toEqual(['a', 'b']);
    const fed = choose(two, { pieceId: 'b' });
    expect([life(fed, 'a'), life(fed, 'b')]).toEqual([1, 3]);
    expect(get(fed, 'b').permanentHealthBonus).toBe(2);
    expect(life(deploy(colosos({ hand: ['placerias-del-primer-valle'], board: crias.slice(0, 1) }), 'placerias-del-primer-valle', 3), 'a')).toBe(3);
  });

  it('T. rex pega 1 más a quien tiene menos Vida que su Ataque', () => {
    const at = (currentHealth: number) => previewAttackPiece(colosos({ board: [mine('t', 'tiranosaurio-rex-el-ultimo-rey', 3, 5), dummy('d', 3, 4, { currentHealth })] }), 't', 'd')?.damageToDefender;
    const base = atk('tiranosaurio-rex-el-ultimo-rey');
    expect(at(base)).toBe(base);
    expect(at(base - 1)).toBe(base + 1);
  });

  it('Estegosaurio pincha 1 antes del primer golpe cuerpo a cuerpo del turno, y puede frenar el golpe', () => {
    const board = rivalTurn(colosos({ board: [mine('e', 'estegosaurio-guardian-de-las-placas', 3, 5), dummy('a', 3, 4), dummy('b', 2, 5), foe('debil', 'cicada-de-alas-ambar', 4, 5)] }));
    const first = hit(board, 'a', 'e');
    const back = atk('estegosaurio-guardian-de-las-placas');
    expect(life(first, 'a')).toBe(30 - 1 - back);
    // El segundo golpe llega por el lado y la espina ya se gastó.
    expect(life(hit(first, 'b', 'e'), 'b')).toBe(30);
    const pricked = hit(board, 'debil', 'e');
    expect(find(pricked, 'debil')).toBeUndefined();
    expect(life(pricked, 'e')).toBe(hp('estegosaurio-guardian-de-las-placas'));
    expect(previewAttackPiece(board, 'debil', 'e')).toMatchObject({ damageToDefender: 0, attackerDies: true });
  });

  it('Cretoxyrhina pega 2 más a una unidad herida este turno, y solo este turno', () => {
    const board = colosos({ board: [mine('c', 'cretoxyrhina-el-tiburon-de-hierro', 3, 5, { currentHealth: 20 }), mine('u', 'xiphactinus-fauces-de-plata', 2, 4, { currentHealth: 20 }), dummy('d', 3, 4)] });
    expect(dealt(board, 'c', 'd')).toBe(5);
    expect(dealt(hit(board, 'u', 'd'), 'c', 'd')).toBe(7);
    expect(dealt(fullRound(hit(board, 'u', 'd')), 'c', 'd')).toBe(5);
  });

  it('Elasmosaurio llega a dos casillas en línea recta, nunca en diagonal ni a través de otra pieza', () => {
    const board = colosos({ board: [mine('e', 'elasmosaurio-del-estrecho', 3, 5), dummy('recto', 3, 3), dummy('diagonal', 4, 4), dummy('lado', 1, 5)] });
    expect([...targets(board, 'e')].sort()).toEqual(['lado', 'recto']);
    expect(targets({ ...board, board: [...board.board, dummy('medio', 3, 4)] }, 'e')).not.toContain('recto');
  });

  it('Arquelón y los suyos quitan 1 a cualquier daño que reciba una vecina, una vez por turno', () => {
    for (const guardian of ['arquelon-escudo-del-mar', 'saurio-de-placas-ocres', 'sauropoda-del-primer-valle']) {
      const board = rivalTurn(colosos({ board: [mine('g', guardian, 3, 6), mine('x', 'xiphactinus-fauces-de-plata', 3, 5, { currentHealth: 20 }), dummy('a', 3, 4), dummy('b', 2, 5)] }));
      const first = hit(board, 'a', 'x');
      expect(life(first, 'x'), guardian).toBe(18);
      expect(life(hit(first, 'b', 'x'), 'x'), guardian).toBe(15);
      expect(life(hit(rivalTurn(colosos({ board: [mine('g', guardian, 3, 5), dummy('a', 3, 4)] })), 'a', 'g'), 'g'), guardian).toBe((CARD_BY_ID[guardian]!.health ?? 0) - 3);
    }
  });

  it('Arquelón también amortigua un hechizo', () => {
    const board = field({ faction: CARD_BY_ID['embate-del-buey-almizclero']!.faction, rival: 'colosos', hand: ['embate-del-buey-almizclero'],
      board: [foe('g', 'arquelon-escudo-del-mar', 4, 3), foe('x', 'xiphactinus-fauces-de-plata', 3, 3, { currentHealth: 20 })] });
    expect(life(cast(board, 'embate-del-buey-almizclero', 'x'), 'x')).toBe(20 - 2 + 1);
  });

  it('Xiphactinus se cura 2 al matar, después del intercambio de golpes', () => {
    const board = colosos({ board: [mine('x', 'xiphactinus-fauces-de-plata', 3, 5, { permanentHealthBonus: 3, currentHealth: 5 }), dummy('d', 3, 4, { currentHealth: 2 })] });
    expect(life(hit(board, 'x', 'd'), 'x')).toBe(4);
  });

  it('Parapuzosia y el Mamífero esquivan el primer golpe del turno si les queda sitio', () => {
    for (const dodger of ['parapuzosia-espiral-ancestral', 'mamifero-bajo-la-raiz']) {
      const board = rivalTurn(colosos({ board: [mine('p', dodger, 3, 5), dummy('a', 3, 4), dummy('b', 5, 5)] }));
      expect(previewAttackPiece(board, 'a', 'p'), dodger).toMatchObject({ evades: true, damageToDefender: 0 });
      const first = hit(board, 'a', 'p');
      expect(get(first, 'p').position, dodger).toEqual({ x: 4, y: 5 });
      expect(life(first, 'p'), dodger).toBe(CARD_BY_ID[dodger]!.health);
      expect(find(hit(first, 'b', 'p'), 'p')?.currentHealth ?? 0, dodger).toBe(Math.max(0, (CARD_BY_ID[dodger]!.health ?? 0) - 3));
      const cornered = rivalTurn(colosos({ board: [mine('p', dodger, 3, 5), dummy('a', 3, 4), dummy('b', 2, 5), dummy('c', 4, 5), dummy('d', 3, 6)] }));
      expect(find(hit(cornered, 'a', 'p'), 'p')?.currentHealth ?? 0, dodger).toBe(Math.max(0, (CARD_BY_ID[dodger]!.health ?? 0) - 3));
    }
  });

  it('Megalodón salpica 1 a las demás piezas enemigas junto al objetivo, y a ninguna aliada', () => {
    const board = colosos({ board: [mine('m', 'megalodon-sombra-del-abismo', 3, 5), dummy('d', 3, 4), dummy('lado', 4, 4), wall('muro', 3, 3), mine('igua', 'iguanodon-de-la-ribera', 2, 4), dummy('lejos', 5, 4)] });
    const after = hit(board, 'm', 'd');
    expect([life(after, 'd'), life(after, 'lado'), life(after, 'igua'), life(after, 'lejos')]).toEqual([30 - atk('megalodon-sombra-del-abismo'), 29, 4, 30]);
    expect(life(after, 'muro')).toBe(life(board, 'muro') - 1);
  });

  it('Smilodon llega una casilla más lejos si acaba junto a una unidad enemiga herida', () => {
    const board = (extra: Partial<BoardPiece>) => colosos({ board: [mine('s', 'smilodon-colmillos-del-ocaso', 3, 6), foe('d', 'rodelero', 3, 2, extra)] });
    expect(moves(board({}), 's')).not.toContain('3,3');
    expect(moves(board({ currentHealth: 1 }), 's')).toContain('3,3');
    expect(moves(colosos({ board: [mine('s', 'smilodon-colmillos-del-ocaso', 3, 6), wall('w', 3, 2, { currentHealth: 1 })] }), 's')).not.toContain('3,3');
  });

  it('Mamut impide que un efecto enemigo desplace a los Herbívoros de al lado', () => {
    const board = (extra: readonly BoardPiece[]) => field({ faction: 'marea', rival: 'colosos', hand: ['resaca-subita'], board: [foe('igua', 'iguanodon-de-la-ribera', 3, 4), ...extra] });
    expect(CARD_BY_ID['resaca-subita']?.effects.some((effect) => effect.kind === 'push-target')).toBe(true);
    expect(get(cast(board([]), 'resaca-subita', 'igua'), 'igua').position).not.toEqual({ x: 3, y: 4 });
    expect(get(cast(board([foe('m', 'mamut-el-viejo-colmillo', 4, 4)]), 'resaca-subita', 'igua'), 'igua').position).toEqual({ x: 3, y: 4 });
  });

  it('Cicada de Alas Ámbar roba al caer, el Pastor da escudo 2 y el Pterosaurio escruta', () => {
    const cicada = colosos({ board: [mine('c', 'cicada-de-alas-ambar', 3, 5), dummy('d', 3, 4)] });
    expect(drawn(hit(cicada, 'c', 'd'))).toBe(1);
    const pastor = deploy(colosos({ hand: ['pastor-de-los-huevos-verdes'], board: [mine('igua', 'iguanodon-de-la-ribera', 3, 6)] }), 'pastor-de-los-huevos-verdes', 5);
    expect(shieldOf(choose(pastor, { pieceId: 'igua' }), 'igua')).toBe(2);
    expect(deploy(colosos({ hand: ['pterosaurio-sobre-el-sumidero'] }), 'pterosaurio-sobre-el-sumidero', 3).animations.some((entry) => entry.effectId?.includes('scry'))).toBe(true);
  });
});

describe('Colosos · hechizos', () => {
  it('Estampida: cada Herbívoro avanza en línea recta, hiere 2 a la unidad con la que choca y se queda ahí', () => {
    const board = colosos({ hand: ['estampida-del-rebano'], board: [mine('igua', 'iguanodon-de-la-ribera', 3, 5), mine('raptor', 'raptor-emplumado', 0, 5), dummy('d', 3, 3), wall('w', 5, 5)] });
    const cast1 = cast(board, 'estampida-del-rebano');
    expect(options(cast1)).toEqual(['igua']);
    const crash = choose(cast1, { pieceId: 'igua', to: { x: 3, y: 3 } });
    expect(life(crash, 'd')).toBe(28);
    expect(get(crash, 'igua').position).toEqual({ x: 3, y: 4 });
    expect(refusal(cast1, { type: 'resolve-choice', playerId: 'player', decisionId: pending(cast1)!.id, pieceId: 'igua', to: { x: 4, y: 4 } })).toBeDefined();
    expect(refusal(cast1, { type: 'resolve-choice', playerId: 'player', decisionId: pending(cast1)!.id, pieceId: 'igua', to: { x: 5, y: 5 } })).toBeDefined();
    const trampled = choose(cast({ ...board, board: board.board.map((piece) => piece.instanceId === 'd' ? { ...piece, currentHealth: 2 } : piece) }, 'estampida-del-rebano'), { pieceId: 'igua', to: { x: 3, y: 3 } });
    expect(find(trampled, 'd')).toBeUndefined();
  });

  it('Bajo los Helechos esconde hasta tu próximo turno y roba con una Cría o un Mamífero', () => {
    const board = colosos({ hand: ['bajo-los-helechos'], board: [mine('igua', 'iguanodon-de-la-ribera', 3, 5), mine('cria', 'cria-de-cazador', 5, 5), mine('m', 'mamifero-bajo-la-raiz', 6, 5), dummy('d', 3, 4)] });
    const hidden = cast(board, 'bajo-los-helechos', 'igua');
    expect(drawn(hidden)).toBe(0);
    expect(targets(endTurn(hidden), 'd')).toEqual([]);
    expect(status(fullRound(hidden), 'igua', 'hidden')).toBeUndefined();
    expect(drawn(cast(board, 'bajo-los-helechos', 'cria'))).toBe(1);
    expect(drawn(cast(board, 'bajo-los-helechos', 'm'))).toBe(1);
    expect(refusal(board, castAction(board, 'bajo-los-helechos', 'd'))).toBeDefined();
  });

  it('La Caza en Manada y Cazadores tras la Niebla suman el Ataque de cada Cazador adyacente', () => {
    for (const card of ['la-caza-en-manada', 'cazadores-tras-la-niebla']) {
      const board = colosos({ hand: [card], board: [mine('r', 'raptor-emplumado', 3, 5, { attackModifier: 1 }), mine('p', 'pterosaurio-sobre-el-sumidero', 2, 4), mine('igua', 'iguanodon-de-la-ribera', 4, 4), dummy('d', 3, 4)] });
      expect(life(cast(board, card, 'd'), 'd'), card).toBe(30 - (atk('raptor-emplumado') + 1) - atk('pterosaurio-sobre-el-sumidero'));
      expect(get(cast(board, card, 'd'), 'r').attackedThisTurn, card).toBe(false);
    }
  });

  it('Puesta de Primavera quita un huevo de cada Nido propio, y el último hace nacer a la Cría', () => {
    const board = colosos({ hand: ['puesta-de-primavera'], board: [mine('a', 'nido-de-raptores', 1, 6, { nestEggs: 1 }), mine('b', 'nido-de-la-manada', 5, 6, { nestEggs: 3 }), foe('c', 'nido-de-raptores', 3, 1, { nestEggs: 2 })] });
    const after = cast(board, 'puesta-de-primavera');
    expect(byCard(after, 'cria-de-cazador').owner).toBe('player');
    expect([get(after, 'a').nestEggs, get(after, 'b').nestEggs, get(after, 'c').nestEggs]).toEqual([2, 2, 2]);
  });

  it('El Ámbar que Atrapa: dos turnos suyos sin moverse, atacar ni ser atacada', () => {
    const board = colosos({ hand: ['el-ambar-que-atrapa'], board: [mine('igua', 'iguanodon-de-la-ribera', 3, 5), dummy('d', 3, 4)] });
    let state = cast(board, 'el-ambar-que-atrapa', 'd');
    for (let round = 0; round < 2; round += 1) {
      expect(targets(state, 'igua')).toEqual([]);
      state = endTurn(state);
      expect(moves(state, 'd')).toEqual([]);
      expect(targets(state, 'd')).toEqual([]);
      state = endTurn(state);
    }
    expect(targets(state, 'igua')).toEqual(['d']);
  });

  it('El Mosasaurio Emerge destruye en el borde y en ningún otro sitio', () => {
    const board = colosos({ hand: ['el-mosasaurio-emerge'], board: [dummy('borde', 0, 3), dummy('dentro', 3, 3), mine('mia', 'iguanodon-de-la-ribera', 7, 5)] });
    expect(find(cast(board, 'el-mosasaurio-emerge', 'borde'), 'borde')).toBeUndefined();
    expect(refusal(board, castAction(board, 'el-mosasaurio-emerge', 'dentro'))).toContain('borde');
    expect(refusal(board, castAction(board, 'el-mosasaurio-emerge', 'mia'))).toBeDefined();
  });

  it('La Ley del Más Grande: tú eliges a quién devora y crece lo que costaba, hasta +3', () => {
    const board = colosos({ hand: ['la-ley-del-mas-grande'], board: [mine('t', 'el-tirano-de-las-marismas', 3, 5), mine('barata', 'raptor-emplumado', 2, 5), mine('cara', 'lohuecotitan-el-gigante-de-cuenca', 4, 5), mine('lejos', 'raptor-emplumado', 6, 5)] });
    const law = cast(board, 'la-ley-del-mas-grande', 't');
    expect([...options(law)].sort()).toEqual(['barata', 'cara']);
    const small = choose(law, { pieceId: 'barata' });
    expect(find(small, 'barata')).toBeUndefined();
    const { generic, colored } = CARD_BY_ID['raptor-emplumado']!.cost;
    const paid = generic + colored.colosos!;
    const tirano = hp('el-tirano-de-las-marismas');
    expect(get(small, 't')).toMatchObject({ currentHealth: tirano + paid, permanentAttackBonus: paid, permanentHealthBonus: paid });
    expect(get(choose(law, { pieceId: 'cara' }), 't')).toMatchObject({ currentHealth: tirano + 3, permanentAttackBonus: 3 });
    expect(refusal(board, castAction(board, 'la-ley-del-mas-grande', 'barata'))).toBeDefined();
    const single = cast(colosos({ hand: ['la-ley-del-mas-grande'], board: [mine('rex', 'tiranosaurio-rex-el-ultimo-rey', 3, 5), mine('barata', 'raptor-emplumado', 2, 5)] }), 'la-ley-del-mas-grande', 'rex');
    expect(pending(single)).toBeUndefined();
    expect(get(single, 'rex').permanentAttackBonus).toBe(paid);
  });

  it('La Larga Migración: todos pueden marchar 2, los Herbívoros ganan +1/+1 este turno y el Nexo 1 por cada uno', () => {
    const board = colosos({ hand: ['la-larga-migracion'], player: { nexusHealth: 20 }, board: [mine('a', 'iguanodon-de-la-ribera', 1, 5), mine('b', 'anquilosaurio-del-nido-verde', 5, 5), mine('r', 'raptor-emplumado', 3, 5)] });
    const after = cast(board, 'la-larga-migracion');
    expect(after.players.player.nexusHealth).toBe(22);
    expect([...options(after)].sort()).toEqual(['a', 'b', 'r']);
    expect(get(after, 'a')).toMatchObject({ currentHealth: 5, attackModifier: 1 });
    expect(get(after, 'r')).toMatchObject({ currentHealth: hp('raptor-emplumado'), attackModifier: 0 });
    const moved = choose(after, { pieceId: 'r', to: { x: 3, y: 3 } });
    expect([...options(moved)].sort()).toEqual(['a', 'b']);
    const later = endTurn(skipAll(moved));
    expect(get(later, 'a')).toMatchObject({ currentHealth: 4, attackModifier: 0 });
  });

  it('quien está en ámbar no aprovecha la Estampida ni la Migración', () => {
    const stuck = { statuses: [{ kind: 'ambered', expiresOnTurn: 9 }] } as const;
    const board = colosos({ hand: ['la-larga-migracion', 'estampida-del-rebano'], board: [mine('a', 'iguanodon-de-la-ribera', 1, 5, stuck), mine('b', 'anquilosaurio-del-nido-verde', 5, 5)] });
    expect(options(cast(board, 'la-larga-migracion'))).toEqual(['b']);
    expect(options(cast(board, 'estampida-del-rebano'))).toEqual(['b']);
  });

  it('Acecho entre Cicadas, Último Vuelo, Lluvia, Manada del Valle y Refugio', () => {
    const base = [mine('igua', 'iguanodon-de-la-ribera', 3, 5), mine('raptor', 'raptor-emplumado', 5, 5, { attackedThisTurn: true, movedThisTurn: true }), dummy('d', 3, 3)];
    const stalk = cast(colosos({ hand: ['acecho-entre-cicadas'], board: base }), 'acecho-entre-cicadas', 'raptor');
    expect(get(stalk, 'raptor').attackModifier).toBe(1);
    const moved = choose(stalk, { pieceId: 'raptor', to: { x: 5, y: 4 } });
    expect(get(moved, 'raptor').attackedThisTurn).toBe(true);
    expect(get(endTurn(moved), 'raptor').attackModifier).toBe(0);
    const flight = cast(colosos({ hand: ['ultimo-vuelo-sobre-el-valle'], board: base }), 'ultimo-vuelo-sobre-el-valle', 'raptor');
    expect(get(flight, 'raptor')).toMatchObject({ movedThisTurn: false, attackedThisTurn: true, grantedKeywords: ['flying'] });
    expect(get(endTurn(flight), 'raptor').grantedKeywords).toBeUndefined();
    const rainy = colosos({ hand: ['lluvia-sobre-las-huellas'], board: [...base, foe('rapida', 'raptor-emplumado', 6, 2)] });
    const rain = endTurn(cast(rainy, 'lluvia-sobre-las-huellas'));
    expect(moves(rain, 'rapida')).not.toContain('6,5');
    expect(moves(rain, 'rapida')).toContain('6,4');
    expect(moves(endTurn(fullRound(rain)), 'rapida').length).toBeGreaterThanOrEqual(0);
    const herd = cast(colosos({ hand: ['manada-del-valle-humedo'], board: base }), 'manada-del-valle-humedo');
    const both = choose(choose(herd, { pieceId: 'igua' }), { pieceId: 'raptor' });
    expect([shieldOf(both, 'igua'), shieldOf(both, 'raptor')]).toEqual([2, 2]);
    const refuge = cast(colosos({ hand: ['refugio-de-las-crias'], player: { nexusHealth: 20 }, board: base }), 'refugio-de-las-crias', 'igua');
    expect([shieldOf(refuge, 'igua'), refuge.players.player.nexusHealth]).toEqual([2, 21]);
  });
});

describe('Colosos · nidos, sendas y presagios', () => {
  it('el Nido quita un huevo cada turno propio, cría y vuelve a empezar; sin sitio, espera', () => {
    const nest = deploy(colosos({ hand: ['nido-de-raptores'] }), 'nido-de-raptores', 3);
    const id = byCard(nest, 'nido-de-raptores').instanceId;
    expect(get(nest, id).nestEggs).toBe(2);
    const one = fullRound(nest);
    expect(get(one, id).nestEggs).toBe(1);
    const two = fullRound(one);
    expect(byCard(two, 'cria-de-cazador').enteredOnTurn).toBe(two.turn);
    expect(get(two, id).nestEggs).toBe(2);
    const full = colosos({ board: [mine('n', 'nido-de-raptores', 0, 7, { nestEggs: 1 }), mine('a', 'nido-de-la-manada', 1, 7, { nestEggs: 3 }), mine('b', 'bosque-de-helechos', 0, 6)] });
    const waiting = fullRound(full);
    expect(get(waiting, 'n').nestEggs).toBe(0);
    expect(waiting.board.some((piece) => piece.cardId === 'cria-de-cazador')).toBe(false);
  });

  it('el Nido de la Manada tarda 3 y Turia le da +2 de Resistencia y +1/+1 a sus Crías', () => {
    const nest = deploy(colosos({ hand: ['nido-de-la-manada'] }), 'nido-de-la-manada', 3);
    expect(byCard(nest, 'nido-de-la-manada')).toMatchObject({ nestEggs: 3, currentHealth: 6 });
    const hatched = fullRound(fullRound(fullRound(nest)));
    expect(byCard(hatched, 'cria-de-herbivoro').currentHealth).toBe(4);
    expect(currentAttack(hatched, byCard(hatched, 'cria-de-herbivoro'))).toBe(atk('cria-de-herbivoro') + 1);
  });

  it('el Nidal de Coll de Nargo adelanta una Eclosión, a los Nidos que ya estaban y a los que llegan', () => {
    const board = colosos({ hand: ['nido-de-la-manada', 'nidal-de-coll-de-nargo'], board: [mine('viejo', 'nido-de-la-manada', 1, 6, { nestEggs: 3 })] });
    const nursery = deploy(board, 'nidal-de-coll-de-nargo', 3);
    expect(byCard(nursery, 'nidal-de-coll-de-nargo').nestEggs).toBeUndefined();
    const both = deploy(nursery, 'nido-de-la-manada', 5);
    expect(both.board.find((piece) => piece.cardId === 'nido-de-la-manada' && piece.instanceId !== 'viejo')?.nestEggs).toBe(2);
    expect(get(fullRound(both), 'viejo').nestEggs).toBe(1);
    const eager = fullRound(colosos({ board: [mine('n', 'nido-de-raptores', 3, 6, { nestEggs: 1 }), mine('nidal', 'nidal-de-coll-de-nargo', 6, 6)] }));
    expect(get(eager, 'n').nestEggs).toBe(1);
  });

  it('Bosque de Helechos protege a las unidades vecinas de quien ataca desde lejos', () => {
    const board = rivalTurn(colosos({ board: [mine('b', 'bosque-de-helechos', 3, 6), mine('igua', 'iguanodon-de-la-ribera', 3, 5), foe('lejos', 'elasmosaurio-del-estrecho', 3, 3), dummy('cerca', 2, 5)] }));
    expect(targets(board, 'lejos')).toEqual([]);
    expect(targets(board, 'cerca')).toEqual(['igua']);
  });

  it('Ciénaga de Cicadas frena a las vecinas sin dejarlas clavadas y cura 2 al Herbívoro más herido', () => {
    const board = colosos({ board: [mine('c', 'cienaga-de-cicadas', 3, 5), foe('rapida', 'raptor-emplumado', 3, 4), foe('lenta', 'iguanodon-de-la-ribera', 2, 5, { movementModifier: 1 }),
      mine('a', 'iguanodon-de-la-ribera', 3, 6, { currentHealth: 3 }), mine('b', 'anquilosaurio-del-nido-verde', 4, 5, { currentHealth: 1 })] });
    expect(moves(rivalTurn(board), 'rapida')).toContain('3,2');
    expect(moves(rivalTurn(board), 'rapida')).not.toContain('3,1');
    expect(moves(rivalTurn(board), 'lenta').length).toBeGreaterThan(0);
    const start = fullRound(board);
    expect([life(start, 'a'), life(start, 'b')]).toEqual([3, 3]);
  });

  it('las sendas dan +1 de Movimiento a quien EMPIEZA el turno a su lado', () => {
    for (const track of ['las-huellas-de-enciso', 'huella-antes-de-la-extincion', 'paso-del-sumidero-fosil']) {
      const board = colosos({ board: [mine('senda', track, 3, 6), mine('igua', 'anquilosaurio-del-nido-verde', 3, 5), mine('otra', 'anquilosaurio-del-nido-verde', 6, 6)] });
      const start = fullRound(board);
      expect(moves(start, 'igua'), track).toContain('3,3');
      expect(moves(start, 'otra'), track).not.toContain('6,4');
      expect(moves(fullRound(step(start, 'igua', 3, 3)), 'igua'), track).not.toContain('3,1');
    }
  });

  it('la Huella antes de la Extinción roba al final del turno si murió una unidad tuya', () => {
    const board = colosos({ board: [mine('h', 'huella-antes-de-la-extincion', 1, 6), mine('raptor', 'raptor-emplumado', 3, 5), dummy('d', 3, 4)] });
    expect(drawn(endTurn(board))).toBe(0);
    expect(drawn(endTurn(hit(board, 'raptor', 'd')))).toBe(1);
  });

  it('La Estrella que Cae cuenta 4 turnos, arrasa a las de 5 o más de Vida y se apaga en cuanto la destruyen', () => {
    let state = deploy(colosos({ hand: ['la-estrella-que-cae'], board: [mine('grande', 'mamut-el-viejo-colmillo', 1, 6), mine('nido', 'nido-de-la-manada', 6, 6, { nestEggs: 3 }), foe('coloso', 'lohuecotitan-el-gigante-de-cuenca', 3, 1), foe('justa', 'rodelero', 5, 1, { currentHealth: 4 }), foe('nidoRival', 'nido-de-la-manada', 0, 1, { nestEggs: 3 })] }), 'la-estrella-que-cae', 3);
    const star = byCard(state, 'la-estrella-que-cae').instanceId;
    expect(state.extinction).toMatchObject({ remaining: 4, owner: 'player' });
    for (let turn = 0; turn < 3; turn += 1) state = endTurn(state);
    expect(state.extinction?.remaining).toBe(1);
    const boom = endTurn(state);
    expect(boom.extinction).toBeUndefined();
    expect(boom.board.map((piece) => piece.instanceId)).not.toEqual(expect.arrayContaining(['grande']));
    expect(find(boom, 'coloso')).toBeUndefined();
    expect(find(boom, 'justa')).toBeDefined();
    expect(byCard(boom, 'cria-de-herbivoro').owner).toBe('player');
    expect(boom.board.some((piece) => piece.cardId === 'cria-de-herbivoro' && piece.owner === 'ai')).toBe(false);
    const weak = { ...state, activePlayer: 'ai' as const, board: [...state.board.map((piece) => piece.instanceId === star ? { ...piece, currentHealth: 1 } : piece), dummy('golpe', 3, 6)] };
    expect(hit(weak, 'golpe', star).extinction).toBeUndefined();
  });

  it('una segunda Extinción adelanta la que ya estaba en marcha, y la de Turia no depende de la Estrella', () => {
    const board = colosos({ hand: ['la-estrella-que-cae'] });
    const turia = act(board, { type: 'commander-power', playerId: 'player' });
    expect(turia.extinction).toMatchObject({ remaining: 3 });
    const both = deploy(turia, 'la-estrella-que-cae', 3);
    expect(both.extinction).toMatchObject({ remaining: 2 });
    const star = byCard(both, 'la-estrella-que-cae').instanceId;
    const razed = hit({ ...both, activePlayer: 'ai', board: [...both.board.map((piece) => piece.instanceId === star ? { ...piece, currentHealth: 1 } : piece), dummy('golpe', 3, 6)] }, 'golpe', star);
    expect(razed.extinction).toMatchObject({ remaining: 2 });
  });

  it('El Cielo Antes del Silencio, Nido sobre la Caliza y Resina de la Era Antigua', () => {
    const sky = deploy(colosos({ hand: ['el-cielo-antes-del-silencio'], board: [dummy('fuerte', 1, 1, { attackModifier: 3 }), dummy('flojo', 6, 1, { currentHealth: 5 })] }), 'el-cielo-antes-del-silencio', 3);
    expect([life(sky, 'fuerte'), life(sky, 'flojo')]).toEqual([27, 5]);
    expect(life(endTurn(sky), 'flojo')).toBe(4);
    const nest = colosos({ hand: ['raptor-emplumado'], board: [mine('caliza', 'nido-sobre-la-caliza', 1, 6), mine('grande', 'mamut-el-viejo-colmillo', 3, 5, { currentHealth: 4 }), mine('chica', 'cicada-de-alas-ambar', 5, 5), mine('n', 'nido-de-raptores', 6, 6, { nestEggs: 1 })] });
    expect(byCard(deploy(nest, 'raptor-emplumado', 3), 'raptor-emplumado').currentHealth).toBe(hp('raptor-emplumado') + 1);
    expect(life(endTurn(nest), 'grande')).toBe(5);
    expect(byCard(fullRound(nest), 'cria-de-cazador').currentHealth).toBe(2);
    const resin = fullRound(colosos({ board: [mine('r', 'resina-de-la-era-antigua', 3, 6), dummy('cerca', 3, 3), dummy('lejos', 0, 0)] }));
    expect([life(resin, 'cerca'), life(resin, 'lejos')]).toEqual([29, 30]);
  });

  it('Turia: Herbívoros con +1/+1, Nidos con +2 de Resistencia, y nadie más', () => {
    const board = colosos({ hand: ['iguanodon-de-la-ribera', 'raptor-emplumado', 'nido-de-raptores', 'bosque-de-helechos'] });
    const all = deploy(deploy(deploy(deploy(board, 'iguanodon-de-la-ribera', 0), 'raptor-emplumado', 2), 'nido-de-raptores', 4), 'bosque-de-helechos', 6);
    expect(['iguanodon-de-la-ribera', 'raptor-emplumado', 'nido-de-raptores', 'bosque-de-helechos'].map((id) => byCard(all, id).currentHealth)).toEqual([5, hp('raptor-emplumado'), 5, 4]);
    expect(['iguanodon-de-la-ribera', 'raptor-emplumado'].map((id) => currentAttack(all, byCard(all, id)))).toEqual([atk('iguanodon-de-la-ribera') + 1, atk('raptor-emplumado')]);
  });
});
