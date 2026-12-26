import { describe, expect, it } from 'vitest';
import { act, byCard, cast, castAction, choose, deploy, endTurn, field, find, fullRound, get, handIds, hit, options, pending, refusal, shieldOf, skipAll, status, step, unit } from './cardTestKit';
import type { FieldOptions } from './cardTestKit';
import { CARD_BY_ID } from './cards';
import { effectiveCost, getValidAttacks, getValidMoves } from './engine';
import type { BoardPiece, MatchState } from './types';

/**
 * Alba y Grillete, carta a carta. Cada prueba sale del TEXTO de la carta, no
 * del código: si el texto promete algo, aquí se comprueba que ocurre; y donde
 * pone un límite, que se respeta.
 */
const LEGEND = { gestaCount: 3 } as const;
/** Muñeco de prácticas: sin texto, sin Guardia y con Vida de sobra. */
const dummy = (id: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => unit(id, 'rodelero', 'ai', x, y, { currentHealth: 30, ...extra });
const ally = (id: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => unit(id, 'lancero-voluntario', 'player', x, y, extra);
const alba = (options: Omit<FieldOptions, 'faction'>) => field({ faction: 'alba', ...options });
const grillete = (options: Omit<FieldOptions, 'faction'>) => field({ faction: 'grillete', rival: 'alba', ...options });
/** Daño que `attacker` hace a `defender` de un golpe. */
const damageOf = (state: MatchState, attacker: string, defender: string) => get(state, defender).currentHealth - (find(hit(state, attacker, defender), defender)?.currentHealth ?? 0);
const moves = (state: MatchState, id: string) => getValidMoves(state, id).map(({ x, y }) => `${x},${y}`);
const enemySpell = (state: MatchState, cardId: string, pieceId: string) => {
  const card = CARD_BY_ID[cardId]!;
  const source = Object.values(CARD_BY_ID).find((entry) => entry.type === 'mana' && entry.faction === card.faction)!;
  const armed: MatchState = { ...state, activePlayer: 'ai', players: { ...state.players, ai: { ...state.players.ai, hand: [{ instanceId: 'hechizo', cardId }],
    resources: Array.from({ length: 9 }, (_, index) => ({ instanceId: `rf-${index}`, cardId: source.id, faction: card.faction, exhausted: false })) } } };
  return { armed, action: { type: 'play-card' as const, playerId: 'ai' as const, cardInstanceId: 'hechizo', target: { kind: 'piece' as const, pieceId } } };
};

describe('Campeones del Alba · Gesta y Leyenda', () => {
  it('destruir una unidad enemiga da 1 Gesta, y solo una por turno', () => {
    const state = alba({ board: [unit('c', 'hjordis-portadora-del-fuego-de-invierno', 'player', 3, 4), dummy('e', 3, 3, { currentHealth: 1 })] });
    const after = hit(state, 'c', 'e');
    expect(find(after, 'e')).toBeUndefined();
    expect(get(after, 'c').gestaCount).toBe(1);
  });

  it('dañar el Nexo rival da 1 Gesta', () => {
    const after = act(alba({ board: [unit('c', 'kyros-el-que-salio-del-laberinto', 'player', 3, 0)] }), { type: 'attack-nexus', playerId: 'player', attackerId: 'c' });
    expect(get(after, 'c').gestaCount).toBe(1);
  });

  it('cada Gesta le cura 1, sin pasar de su Vida', () => {
    const after = (currentHealth: number) => get(cast(alba({ hand: ['primera-gesta'], board: [unit('c', 'nefru-la-escriba-justa', 'player', 3, 6, { currentHealth })] }), 'primera-gesta', 'c'), 'c').currentHealth;
    expect([after(1), after(3)]).toEqual([2, 3]);
  });

  it('a la tercera se hace Leyenda: +2/+2 permanente, Ysolde roba 1 y el Salón cura 3', () => {
    const state = alba({ hand: ['primera-gesta'], board: [unit('c', 'nefru-la-escriba-justa', 'player', 3, 6, { gestaCount: 2 }), unit('s', 'salon-de-las-gestas', 'player', 6, 6)], player: { nexusHealth: 20 } });
    const after = cast(state, 'primera-gesta', 'c');
    expect(get(after, 'c')).toMatchObject({ gestaCount: 3, permanentAttackBonus: 2, permanentHealthBonus: 2, currentHealth: 5 });
    expect(after.players.player.nexusHealth).toBe(23);
    expect(handIds(after)).toEqual(['oso-forestal']);
  });

  it('con Ysolde, cada Gesta da además escudo 2; con otro comandante, no', () => {
    const strike = (state: MatchState) => shieldOf(act(state, { type: 'attack-nexus', playerId: 'player', attackerId: 'c' }), 'c');
    const board = [unit('c', 'kyros-el-que-salio-del-laberinto', 'player', 3, 0)];
    expect(strike(alba({ board }))).toBe(2);
    expect(strike(alba({ board, player: { commanderId: 'beltran-custodio-de-los-nombres' } }))).toBe(0);
  });

  it('Primera Gesta solo sirve en un Campeón que aún pueda ganarla', () => {
    const board = [unit('c', 'nefru-la-escriba-justa', 'player', 3, 6), unit('ya', 'ser-aldric-escudo-de-la-puerta', 'player', 5, 6, LEGEND), ally('n', 1, 6)];
    const state = alba({ hand: ['primera-gesta'], board });
    expect(refusal(state, castAction(state, 'primera-gesta', 'c'))).toBeUndefined();
    expect(refusal(state, castAction(state, 'primera-gesta', 'ya'))).toMatch(/Leyenda/);
    expect(refusal(state, castAction(state, 'primera-gesta', 'n'))).toMatch(/Campeón/);
    const spent = { ...state, board: board.map((piece) => piece.instanceId === 'c' ? { ...piece, gestaTurn: state.turn } : piece) };
    expect(refusal(spent, castAction(spent, 'primera-gesta', 'c'))).toMatch(/este turno/);
  });
});

describe('Campeones del Alba · Juramento', () => {
  it('al entrar PUEDE jurar, a la aliada adyacente que elijas o a ninguna', () => {
    const state = alba({ hand: ['ser-aldric-escudo-de-la-puerta'], board: [ally('a', 2, 7), ally('b', 4, 7)] });
    const entered = deploy(state, 'ser-aldric-escudo-de-la-puerta', 3);
    expect(pending(entered)).toMatchObject({ reason: 'oath', optional: true });
    expect([...options(entered)].sort()).toEqual(['a', 'b']);
    expect(byCard(choose(entered, { pieceId: 'b' }), 'ser-aldric-escudo-de-la-puerta').oathTo).toBe('b');
    expect(byCard(choose(entered, { skip: true }), 'ser-aldric-escudo-de-la-puerta').oathTo).toBeUndefined();
  });

  const sworn = (cardId: string, extra: Partial<BoardPiece> = {}) => alba({ state: { activePlayer: 'ai' }, board: [
    unit('c', cardId, 'player', 3, 6, { oathTo: 'w', ...extra }), ally('w', 3, 5), unit('e', 'mercenario-sin-bandera', 'ai', 3, 4)] });

  it('el Campeón recibe el golpe de la jurada y, si aguanta, gana Gesta y se cura 1', () => {
    const after = hit(sworn('hjordis-portadora-del-fuego-de-invierno'), 'e', 'w');
    expect(get(after, 'w').currentHealth).toBe(2);
    expect(get(after, 'c')).toMatchObject({ currentHealth: 2, gestaCount: 1 });
  });

  it('el Escudo del protector también para el golpe desviado', () => {
    const after = hit(sworn('hjordis-portadora-del-fuego-de-invierno', { statuses: [{ kind: 'shielded', amount: 2 }] }), 'e', 'w');
    expect(get(after, 'c').currentHealth).toBe(4);
  });

  it('Ser Aldric Leyenda recibe 1 menos por Juramento', () => {
    expect(get(hit(sworn('ser-aldric-escudo-de-la-puerta', LEGEND), 'e', 'w'), 'c').currentHealth).toBe(4);
    // Con la Gesta de este turno ya ganada: si no, la cura de la nueva taparía la diferencia.
    const { turn } = sworn('ser-aldric-escudo-de-la-puerta');
    expect(get(hit(sworn('ser-aldric-escudo-de-la-puerta', { gestaCount: 1, gestaTurn: turn }), 'e', 'w'), 'c').currentHealth).toBe(3);
  });

  it('se rompe al separarse y no vuelve al juntarse otra vez', () => {
    const state = alba({ board: [unit('c', 'garran-domador-sin-latigo', 'player', 3, 6, { oathTo: 'w' }), ally('w', 3, 5)] });
    const apart = step(state, 'w', 3, 4);
    expect(get(apart, 'c').oathTo).toBeUndefined();
  });

  it('dos Campeones que se juran entre sí no se pasan el golpe sin fin', () => {
    const state = alba({ state: { activePlayer: 'ai' }, board: [unit('c', 'garran-domador-sin-latigo', 'player', 3, 6, { oathTo: 'w' }),
      unit('w', 'hjordis-portadora-del-fuego-de-invierno', 'player', 3, 5, { oathTo: 'c' }), unit('e', 'mercenario-sin-bandera', 'ai', 3, 4)] });
    const after = hit(state, 'e', 'w');
    expect([get(after, 'c').currentHealth, get(after, 'w').currentHealth]).toEqual([3, 4]);
  });

  it('Juramento Solemne: cualquier unidad jura por otra adyacente y ambas ganan +1 de Vida', () => {
    const state = alba({ hand: ['juramento-solemne'], board: [ally('a', 3, 6), ally('b', 3, 5), ally('lejos', 6, 6)] });
    const after = cast(state, 'juramento-solemne', 'a');
    expect(get(after, 'a')).toMatchObject({ oathTo: 'b', currentHealth: 3, permanentHealthBonus: 1 });
    expect(get(after, 'b')).toMatchObject({ currentHealth: 3, permanentHealthBonus: 1 });
    expect(refusal(state, castAction(state, 'juramento-solemne', 'lejos'))).toMatch(/adyacente/);
  });

  it('Juramento Solemne pregunta a quién cuando hay más de una', () => {
    const state = alba({ hand: ['juramento-solemne'], board: [ally('a', 3, 6), ally('b', 3, 5), ally('c', 4, 6)] });
    const asked = cast(state, 'juramento-solemne', 'a');
    expect([...options(asked)].sort()).toEqual(['b', 'c']);
    expect(get(choose(asked, { pieceId: 'c' }), 'a').oathTo).toBe('c');
  });
});

describe('Campeones del Alba · los doce', () => {
  it('Vesna: intocable para hechizos si no atacó en su último turno; Leyenda, recupera el movimiento al destruir', () => {
    const calm = alba({ board: [unit('v', 'vesna-la-que-apaga-velas', 'player', 3, 5), dummy('e', 3, 4, { currentHealth: 1 })] });
    const quiet = enemySpell(calm, 'cuchillo-en-la-espalda', 'v');
    expect(refusal(quiet.armed, quiet.action)).toBeTruthy();
    const loud = enemySpell(alba({ board: [unit('v', 'vesna-la-que-apaga-velas', 'player', 3, 5, { attackedThisTurn: true })] }), 'cuchillo-en-la-espalda', 'v');
    expect(refusal(loud.armed, loud.action)).toBeUndefined();
    const legend = alba({ board: [unit('v', 'vesna-la-que-apaga-velas', 'player', 3, 6, { ...LEGEND, currentHealth: 9 }), dummy('e', 3, 4, { currentHealth: 1 })] });
    expect(get(hit(step(legend, 'v', 3, 5), 'v', 'e'), 'v').movedThisTurn).toBe(false);
  });

  it('Lysandre roba 1 al entrar; Leyenda, abarata 1 genérico los hechizos y no las unidades', () => {
    const entered = deploy(alba({ hand: ['lysandre-la-del-ultimo-indice'] }), 'lysandre-la-del-ultimo-indice', 3);
    expect(handIds(entered)).toHaveLength(1);
    const cost = (extra: Partial<BoardPiece>, cardId: string) => effectiveCost(alba({ board: [unit('l', 'lysandre-la-del-ultimo-indice', 'player', 3, 6, extra)] }), 'player', CARD_BY_ID[cardId]!).generic;
    expect(cost(LEGEND, 'luz-del-amanecer')).toBe(CARD_BY_ID['luz-del-amanecer']!.cost.generic - 1);
    expect(cost({}, 'luz-del-amanecer')).toBe(CARD_BY_ID['luz-del-amanecer']!.cost.generic);
    expect(cost(LEGEND, 'bran-pastor-de-robles')).toBe(CARD_BY_ID['bran-pastor-de-robles']!.cost.generic);
  });

  it('Bran cura 1 a la adyacente más herida; Leyenda, 2 y también a sí mismo', () => {
    const board = (extra: Partial<BoardPiece>) => [unit('b', 'bran-pastor-de-robles', 'player', 3, 6, { currentHealth: 3, ...extra }),
      unit('poco', 'mercenario-sin-bandera', 'player', 2, 6, { currentHealth: 3 }), unit('mucho', 'mercenario-sin-bandera', 'player', 4, 6, { currentHealth: 1 })];
    const plain = endTurn(alba({ board: board({}) }));
    expect(['b', 'poco', 'mucho'].map((id) => get(plain, id).currentHealth)).toEqual([3, 3, 2]);
    const legend = endTurn(alba({ board: board(LEGEND) }));
    expect(['b', 'poco', 'mucho'].map((id) => get(legend, id).currentHealth)).toEqual([5, 3, 3]);
  });

  it('Ilyan da Escudo 2 a quien jura proteger; Leyenda, Escudo 1 cada turno', () => {
    const entered = deploy(alba({ hand: ['ilyan-el-que-cierra-portales'], board: [ally('a', 2, 7)] }), 'ilyan-el-que-cierra-portales', 3);
    expect(shieldOf(choose(entered, { pieceId: 'a' }), 'a')).toBe(2);
    expect(shieldOf(choose(entered, { skip: true }), 'a')).toBe(0);
    const legend = alba({ board: [unit('i', 'ilyan-el-que-cierra-portales', 'player', 3, 6, { ...LEGEND, oathTo: 'a' }), ally('a', 2, 6)] });
    expect(shieldOf(fullRound(legend), 'a')).toBe(1);
    expect(shieldOf(fullRound(alba({ board: legend.board.map((piece) => ({ ...piece, gestaCount: 1 })) })), 'a')).toBe(0);
  });

  it('Nefru cura 2 al Nexo al entrar; Leyenda, 1 al final del turno', () => {
    expect(deploy(alba({ hand: ['nefru-la-escriba-justa'], player: { nexusHealth: 20 } }), 'nefru-la-escriba-justa', 3).players.player.nexusHealth).toBe(22);
    const at = (extra: Partial<BoardPiece>) => endTurn(alba({ board: [unit('n', 'nefru-la-escriba-justa', 'player', 3, 6, extra)], player: { nexusHealth: 20 } })).players.player.nexusHealth;
    expect([at({}), at(LEGEND)]).toEqual([20, 21]);
  });

  it('Hjördis libra a las adyacentes de hielo y aturdimiento; Leyenda, les da +1 de Ataque', () => {
    const board = (x: number) => [unit('h', 'hjordis-portadora-del-fuego-de-invierno', 'player', 3, 6), ally('a', x, 6)];
    for (const [spell, kind] of [['prision-glacial', 'frozen']] as const) {
      const near = enemySpell(alba({ board: board(4) }), spell, 'a');
      expect(status(act(near.armed, near.action), 'a', kind)).toBeUndefined();
      const far = enemySpell(alba({ board: board(6) }), spell, 'a');
      expect(status(act(far.armed, far.action), 'a', kind)).toBeDefined();
    }
    const strike = (extra: Partial<BoardPiece>) => damageOf(alba({ board: [unit('h', 'hjordis-portadora-del-fuego-de-invierno', 'player', 3, 6, extra), ally('a', 3, 5), dummy('e', 3, 4)] }), 'a', 'e');
    expect([strike({}), strike(LEGEND)]).toEqual([3, 4]);
  });

  it('Hjördis también para el aturdimiento de Hetep', () => {
    const base = grillete({ hand: ['hetep-el-juez-comprado'], board: [unit('h', 'hjordis-portadora-del-fuego-de-invierno', 'ai', 3, 2), dummy('a', 4, 2), dummy('suelta', 7, 2)] });
    const entered = deploy(base, 'hetep-el-juez-comprado', 0);
    expect(status(choose(entered, { pieceId: 'a' }), 'a', 'stunned')).toBeUndefined();
    expect(status(choose(entered, { pieceId: 'suelta' }), 'suelta', 'stunned')).toBeDefined();
  });

  it('Garran da +1/+1 permanente a la adyacente elegida; Leyenda, contagia Impulso', () => {
    const entered = deploy(alba({ hand: ['garran-domador-sin-latigo'], board: [ally('a', 2, 7), ally('b', 4, 7)] }), 'garran-domador-sin-latigo', 3);
    let state = entered;
    while (pending(state)) state = pending(state)!.reason === 'ally-buff' ? choose(state, { pieceId: 'b' }) : choose(state, { skip: true });
    expect(get(state, 'b')).toMatchObject({ permanentAttackBonus: 1, permanentHealthBonus: 1, currentHealth: 3 });
    expect(get(state, 'a').permanentAttackBonus).toBeUndefined();
    const fresh = (extra: Partial<BoardPiece>) => moves(alba({ board: [unit('g', 'garran-domador-sin-latigo', 'player', 3, 6, extra), ally('nueva', 3, 5, { enteredOnTurn: 5 })] }), 'nueva').length;
    expect(fresh({})).toBe(0);
    expect(fresh(LEGEND)).toBeGreaterThan(0);
  });

  it('Pip destruye al entrar la estructura enemiga barata que elijas, y solo perfora siendo Leyenda', () => {
    const board = [unit('barata', 'faro-del-juramento', 'ai', 2, 1), unit('otra', 'guarida-de-ladrones', 'ai', 5, 1), unit('cara', 'torre-del-alba', 'ai', 4, 1)];
    const entered = deploy(alba({ hand: ['pip-la-que-desactiva'], board }), 'pip-la-que-desactiva', 3);
    expect([...options(entered)].sort()).toEqual(['barata', 'otra']);
    const after = choose(entered, { pieceId: 'otra' });
    expect(after.board.map((piece) => piece.instanceId)).toEqual(expect.arrayContaining(['barata', 'cara']));
    expect(find(after, 'otra')).toBeUndefined();
    expect(CARD_BY_ID['pip-la-que-desactiva']!.keywords).not.toContain('pierce');
  });

  it('Pip y Torvi hechas Leyenda atraviesan: el daño sobrante llega al Nexo', () => {
    const through = (cardId: string, extra: Partial<BoardPiece>) => {
      const state = alba({ board: [unit('c', cardId, 'player', 3, 1, { attackModifier: 3, permanentAttackBonus: 3, ...extra }), dummy('e', 3, 0, { currentHealth: 1 })] });
      return state.players.ai.nexusHealth - hit(state, 'c', 'e').players.ai.nexusHealth;
    };
    for (const cardId of ['pip-la-que-desactiva', 'torvi-la-que-abrio-la-montana']) {
      expect(through(cardId, {}), cardId).toBe(0);
      expect(through(cardId, LEGEND), cardId).toBeGreaterThan(0);
    }
  });

  it('Don Rodrigo Leyenda da Guardia a las adyacentes', () => {
    // La atacante tiene al lado a la protegida por Rodrigo y a una estructura: solo puede ir a por la Guardia.
    const can = (extra: Partial<BoardPiece>) => getValidAttacks(alba({ state: { activePlayer: 'ai' }, board: [unit('r', 'don-rodrigo-alferez-sin-bandera', 'player', 1, 5, extra),
      ally('g', 2, 5), unit('t', 'torre-del-alba', 'player', 4, 5), unit('e', 'mercenario-sin-bandera', 'ai', 3, 5)] }), 'e').pieceIds;
    expect([...can({})].sort()).toEqual(['g', 't']);
    expect(can(LEGEND)).toEqual(['g']);
  });

  it('Torvi pega 2 más a estructuras', () => {
    const state = alba({ board: [unit('t', 'torvi-la-que-abrio-la-montana', 'player', 3, 5), unit('s', 'torre-del-alba', 'ai', 3, 4, { currentHealth: 20 }), dummy('e', 2, 5)] });
    expect([damageOf(state, 't', 's'), damageOf(state, 't', 'e')]).toEqual([6, 4]);
  });

  it('Kyros no puede ser empujado; Leyenda, +1 de Ataque sobre el de toda Leyenda', () => {
    expect(CARD_BY_ID['kyros-el-que-salio-del-laberinto']!.effects).toContainEqual({ kind: 'passive', id: 'push-immune' });
    const strike = (extra: Partial<BoardPiece>) => damageOf(alba({ board: [unit('k', 'kyros-el-que-salio-del-laberinto', 'player', 3, 5, extra), dummy('e', 3, 4)] }), 'k', 'e');
    expect([strike({}), strike(LEGEND)]).toEqual([6, 7]);
  });
});

describe('Campeones del Alba · compañeros, hechizos y estructuras', () => {
  it('Escudero: +1 de Ataque al Campeón adyacente, no a otras unidades', () => {
    const state = alba({ board: [unit('s', 'escudero-del-alba', 'player', 3, 6), unit('c', 'hjordis-portadora-del-fuego-de-invierno', 'player', 3, 5), dummy('e', 3, 4), ally('n', 4, 6), dummy('f', 5, 6)] });
    expect([damageOf(state, 'c', 'e'), damageOf(state, 'n', 'f')]).toEqual([5, 3]);
  });

  it('Aprendiz crece +1/+1 con cada Gesta de un Campeón adyacente, hasta +2/+2, aunque ya tuviera otros bonos', () => {
    let state = alba({ hand: ['primera-gesta', 'primera-gesta', 'primera-gesta'], board: [unit('a', 'aprendiz-de-heroe', 'player', 2, 6, { permanentAttackBonus: 2, attackModifier: 2 }), unit('c', 'nefru-la-escriba-justa', 'player', 3, 6)] });
    for (let time = 0; time < 3; time += 1) state = fullRound(cast(state, 'primera-gesta', 'c'));
    expect(get(state, 'a')).toMatchObject({ permanentAttackBonus: 4, permanentHealthBonus: 2, currentHealth: 4 });
  });

  it('Relevo de la Guardia intercambia casillas y da Escudo 1 a la que queda delante', () => {
    const after = cast(alba({ hand: ['relevo-de-la-guardia'], board: [ally('atras', 3, 6), ally('delante', 3, 5)] }), 'relevo-de-la-guardia', 'atras');
    expect(get(after, 'atras').position).toEqual({ x: 3, y: 5 });
    expect(get(after, 'delante').position).toEqual({ x: 3, y: 6 });
    expect([shieldOf(after, 'atras'), shieldOf(after, 'delante')]).toEqual([1, 0]);
  });

  it('Rescate a Tiempo devuelve la aliada a la mano y roba 1; no sirve con enemigas', () => {
    const state = alba({ hand: ['rescate-a-tiempo'], board: [unit('a', 'nefru-la-escriba-justa', 'player', 3, 6), dummy('e', 3, 3)] });
    expect([...handIds(cast(state, 'rescate-a-tiempo', 'a'))].sort()).toEqual(['nefru-la-escriba-justa', 'oso-forestal']);
    expect(refusal(state, castAction(state, 'rescate-a-tiempo', 'e'))).toBeTruthy();
  });

  it('Estocada Justa pega con el Ataque del Campeón con más Gestas', () => {
    const state = alba({ hand: ['estocada-justa'], board: [unit('fuerte', 'kyros-el-que-salio-del-laberinto', 'player', 1, 6), unit('famosa', 'nefru-la-escriba-justa', 'player', 3, 6, { gestaCount: 2 }), dummy('e', 5, 2)] });
    expect(get(cast(state, 'estocada-justa', 'e'), 'e').currentHealth).toBe(28);
    const nobody = alba({ hand: ['estocada-justa'], board: [dummy('e', 5, 2)] });
    expect(refusal(nobody, castAction(nobody, 'estocada-justa', 'e'))).toMatch(/Campeón/);
  });

  it('Luz del Amanecer cura 3 a todas tus unidades sin pasar del máximo, y 2 al Nexo', () => {
    const after = cast(alba({ hand: ['luz-del-amanecer'], player: { nexusHealth: 20 }, board: [unit('a', 'bran-pastor-de-robles', 'player', 3, 6, { currentHealth: 1 }), ally('b', 5, 6, { currentHealth: 1 })] }), 'luz-del-amanecer');
    expect([get(after, 'a').currentHealth, get(after, 'b').currentHealth, after.players.player.nexusHealth]).toEqual([4, 2, 22]);
  });

  it('Consejo de Héroes roba 2, o 3 con tres Campeones', () => {
    const champions = ['nefru-la-escriba-justa', 'bran-pastor-de-robles', 'garran-domador-sin-latigo'].map((id, index) => unit(`c${index}`, id, 'player', index * 2, 6));
    expect(handIds(cast(alba({ hand: ['consejo-de-heroes'], board: champions.slice(0, 2) }), 'consejo-de-heroes'))).toHaveLength(2);
    expect(handIds(cast(alba({ hand: ['consejo-de-heroes'], board: champions }), 'consejo-de-heroes'))).toHaveLength(3);
  });

  it('Marcha del Alba: +1 de Movimiento este turno', () => {
    const state = alba({ hand: ['marcha-del-alba'], board: [ally('a', 3, 5)] });
    const after = cast(state, 'marcha-del-alba');
    expect(moves(state, 'a')).not.toContain('3,2');
    expect(moves(after, 'a')).toContain('3,2');
    expect(moves(fullRound(after), 'a')).not.toContain('3,2');
  });

  it('Torre del Alba cura 1 a cada unidad adyacente al final del turno', () => {
    const after = endTurn(alba({ board: [unit('t', 'torre-del-alba', 'player', 3, 6), ally('a', 2, 6, { currentHealth: 1 }), ally('b', 4, 6, { currentHealth: 1 }), ally('c', 6, 6, { currentHealth: 1 })] }));
    expect(['a', 'b', 'c'].map((id) => get(after, id).currentHealth)).toEqual([2, 2, 1]);
  });

  it('Faro del Juramento: +1 de Vida a las adyacentes con Juramento, y se va al alejarse', () => {
    const state = skipAll(deploy(alba({ hand: ['faro-del-juramento'], board: [unit('c', 'nefru-la-escriba-justa', 'player', 3, 6), ally('n', 2, 7)] }), 'faro-del-juramento', 3));
    expect(get(state, 'c').currentHealth).toBe(4);
    expect(get(state, 'n').currentHealth).toBe(2);
    expect(get(step(state, 'c', 3, 4), 'c').currentHealth).toBe(3);
  });

  it('Campamento de Voluntarios trae un Escudero 1/2 si tienes menos de tres unidades', () => {
    const camp = unit('camp', 'campamento-de-voluntarios', 'player', 3, 6);
    const arrived = fullRound(alba({ board: [camp, ally('a', 0, 6)] }));
    const squire = byCard(arrived, 'escudero-del-alba');
    expect(Math.abs(squire.position.x - 3) + Math.abs(squire.position.y - 6)).toBe(1);
    expect(squire.currentHealth).toBe(2);
    const crowded = fullRound(alba({ board: [camp, ally('a', 0, 6), ally('b', 1, 6), ally('c', 6, 6)] }));
    expect(crowded.board.some((piece) => piece.cardId === 'escudero-del-alba')).toBe(false);
  });

  it('El Llamamiento: eliges Campeón de coste 4 o menos del mazo, entra junto al Nexo con 1 Gesta y con su efecto', () => {
    const state = alba({ deck: ['kyros-el-que-salio-del-laberinto', 'nefru-la-escriba-justa', 'bran-pastor-de-robles', 'lancero-voluntario'], player: { nexusHealth: 20 } });
    const asked = act(state, { type: 'commander-power', playerId: 'player' });
    const reach = ['kyros-el-que-salio-del-laberinto', 'nefru-la-escriba-justa', 'bran-pastor-de-robles'].flatMap((id, index) => {
      const { generic, colored } = CARD_BY_ID[id]!.cost;
      return generic + (colored.alba ?? 0) <= 4 ? [`mazo-${index}`] : [];
    });
    expect(reach.length).toBeGreaterThan(0);
    expect(new Set(options(asked))).toEqual(new Set(reach));
    const after = choose(asked, { pieceId: 'mazo-1', to: { x: 4, y: 7 } });
    expect(byCard(after, 'nefru-la-escriba-justa')).toMatchObject({ gestaCount: 1, position: { x: 4, y: 7 } });
    expect(after.players.player.nexusHealth).toBe(22);
    expect(after.players.player.deck).toHaveLength(3);
    expect(refusal(alba({ deck: ['lancero-voluntario'] }), { type: 'commander-power', playerId: 'player' })).toMatch(/Campeón/);
  });
});

describe('Proscritos del Grillete · Infamia y Deserción', () => {
  const surround = (targetExtra: Partial<BoardPiece> = {}, second = 'ratero-del-muelle') => [unit('p1', 'ratero-del-muelle', 'player', 2, 4), unit('p2', second, 'player', 4, 4), unit('t', 'mercenario-sin-bandera', 'ai', 3, 4, { currentHealth: 2, ...targetExtra })];

  it('Infamia: +1 al destruir a una enemiga ya herida, +1 (una vez por turno) al dañar el Nexo', () => {
    const wounded = grillete({ player: { infamia: 0 }, board: [unit('p', 'ghul-mak-el-desertor-de-la-horda', 'player', 3, 5), unit('e', 'mercenario-sin-bandera', 'ai', 3, 4, { currentHealth: 1 })] });
    expect(hit(wounded, 'p', 'e').players.player.infamia).toBe(1);
    const healthy = grillete({ player: { infamia: 0 }, board: [unit('p', 'ghul-mak-el-desertor-de-la-horda', 'player', 3, 5), unit('e', 'ratero-del-muelle', 'ai', 3, 4)] });
    expect(hit(healthy, 'p', 'e').players.player.infamia).toBe(0);
    let nexus = grillete({ player: { infamia: 0 }, board: [unit('a', 'ratero-del-muelle', 'player', 2, 0), unit('b', 'ratero-del-muelle', 'player', 5, 0)] });
    for (const attackerId of ['a', 'b']) nexus = act(nexus, { type: 'attack-nexus', playerId: 'player', attackerId });
    expect(nexus.players.player.infamia).toBe(1);
  });

  it('la enemiga herida, barata y rodeada por dos Proscritas cambia de bando, con sus heridas y sin sus textos', () => {
    const after = endTurn(grillete({ board: surround() }));
    expect(get(after, 't')).toMatchObject({ owner: 'player', currentHealth: 2, desertedFrom: 'ai' });
  });

  it('no deserta si está sana, si es cara, si la jura un Campeón o si solo la rodea una', () => {
    const stays = (board: readonly BoardPiece[]) => get(endTurn(grillete({ board })), 't').owner;
    expect(stays(surround({ currentHealth: 4 }))).toBe('ai');
    expect(stays(surround({ cardId: 'el-desterrado-del-monte' }))).toBe('ai');
    expect(stays([...surround(), unit('c', 'nefru-la-escriba-justa', 'ai', 3, 3, { oathTo: 't' })])).toBe('ai');
    expect(stays(surround().slice(1))).toBe('ai');
  });

  it('una desertora pierde Guardia, auras y Leyenda, y al caer vuelve al descarte de su dueño', () => {
    const state = grillete({ board: [unit('p1', 'ratero-del-muelle', 'player', 2, 4), unit('p2', 'ratero-del-muelle', 'player', 4, 4), unit('t', 'bran-pastor-de-robles', 'ai', 3, 4, { currentHealth: 1, gestaCount: 3 })] });
    const mine = endTurn(state);
    expect(get(mine, 't').owner).toBe('player');
    // Ya en tu bando, ni cura al final del turno ni obliga a nadie a atacarla.
    expect(get(endTurn(endTurn(mine)), 't').currentHealth).toBe(1);
    const struck = { ...mine, board: [...mine.board.filter((piece) => piece.instanceId !== 'p1'), unit('x', 'mercenario-sin-bandera', 'ai', 3, 3)] };
    const dead = hit(struck, 'x', 't');
    expect(dead.players.ai.discard.map((entry) => entry.instanceId)).toContain('t');
    expect(dead.players.player.discard.map((entry) => entry.instanceId)).not.toContain('t');
  });

  it('El Sargento vale por dos y Rumor de Motín rebaja a una', () => {
    expect(get(endTurn(grillete({ board: surround({}, 'el-sargento-que-huyo').slice(1) })), 't').owner).toBe('player');
    const rumor = cast(grillete({ hand: ['rumor-de-motin'], board: surround().slice(1) }), 'rumor-de-motin');
    expect(get(endTurn(rumor), 't').owner).toBe('player');
  });

  it('Precio por su cabeza: con 6 de Infamia, el rival roba 1 al destruir una tuya', () => {
    const draws = (infamia: number) => {
      const state = grillete({ state: { activePlayer: 'ai' }, player: { infamia }, board: [unit('p', 'ratero-del-muelle', 'player', 3, 5), unit('e', 'mercenario-sin-bandera', 'ai', 3, 4)] });
      return handIds(hit(state, 'e', 'p'), 'ai').length - handIds(state, 'ai').length;
    };
    expect([draws(5), draws(6)]).toEqual([0, 1]);
  });

  it('Precio por su cabeza: solo se cobra la primera que cae cada turno', () => {
    const state = grillete({ state: { activePlayer: 'ai' }, player: { infamia: 6 }, board: [unit('p', 'ratero-del-muelle', 'player', 3, 5), unit('q', 'ratero-del-muelle', 'player', 6, 5),
      unit('e', 'mercenario-sin-bandera', 'ai', 3, 4), unit('f', 'mercenario-sin-bandera', 'ai', 6, 4)] });
    const both = hit(hit(state, 'e', 'p'), 'f', 'q');
    expect(handIds(both, 'ai').length - handIds(state, 'ai').length).toBe(1);
  });
});

describe('Proscritos del Grillete · villanos y secuaces', () => {
  it('Brasen quema 1 a todas las adyacentes; con 6 de Infamia, 2 y solo a las enemigas', () => {
    const board = [ally('a', 2, 7), dummy('e', 3, 6), dummy('lejos', 6, 6)];
    const burn = (infamia: number) => {
      const after = deploy(grillete({ hand: ['brasen-el-que-prendio-su-aldea'], player: { infamia }, board }), 'brasen-el-que-prendio-su-aldea', 3);
      return ['a', 'e', 'lejos'].map((id) => get(after, id).currentHealth);
    };
    expect(burn(0)).toEqual([1, 29, 30]);
    expect(burn(6)).toEqual([2, 28, 30]);
  });

  it('Espino impide curarse a las adyacentes y con 6 de Infamia les quita 1 de Vida, aunque tengan Escudo', () => {
    const board = [unit('esp', 'espino-el-que-envenena-raices', 'player', 3, 4), unit('e', 'bran-pastor-de-robles', 'ai', 3, 3, { currentHealth: 2, gestaCount: 3 }), unit('t', 'torre-del-alba', 'ai', 2, 3)];
    // Ni la Torre del Alba ni la propia Leyenda de Bran la curan.
    expect(get(fullRound(grillete({ player: { infamia: 0 }, board })), 'e').currentHealth).toBe(2);
    expect(get(fullRound(grillete({ player: { infamia: 0 }, board: board.slice(1) })), 'e').currentHealth).toBeGreaterThan(2);
    const shielded = grillete({ player: { infamia: 6 }, board: [board[0]!, unit('e', 'mercenario-sin-bandera', 'ai', 3, 3, { statuses: [{ kind: 'shielded', amount: 3 }] })] });
    expect(get(endTurn(shielded), 'e').currentHealth).toBe(3);
  });

  it('Sir Edmar: +2 junto a una enemiga con Guardia o Escudo; Perforar solo con 3 de Infamia', () => {
    const strike = (foe: BoardPiece) => damageOf(grillete({ board: [unit('s', 'sir-edmar-el-perjuro', 'player', 3, 5), foe] }), 's', 'e');
    expect(strike(dummy('e', 3, 4))).toBe(4);
    expect(strike(unit('e', 'oso-forestal', 'ai', 3, 4, { currentHealth: 30 }))).toBe(6);
    const through = (infamia: number) => {
      const state = grillete({ player: { infamia }, board: [unit('s', 'sir-edmar-el-perjuro', 'player', 3, 1), dummy('e', 3, 0, { currentHealth: 1 })] });
      return state.players.ai.nexusHealth - hit(state, 's', 'e').players.ai.nexusHealth;
    };
    expect([through(0), through(3)]).toEqual([0, 3]);
  });

  it('Oszar aturde a una enemiga herida solo con 6 de Infamia', () => {
    const board = [unit('sana', 'mercenario-sin-bandera', 'ai', 1, 1), unit('herida', 'mercenario-sin-bandera', 'ai', 5, 1, { currentHealth: 2 })];
    const enter = (infamia: number) => deploy(grillete({ hand: ['oszar-el-que-abrio-sin-permiso'], player: { infamia }, board }), 'oszar-el-que-abrio-sin-permiso', 3);
    expect(status(enter(5), 'herida', 'stunned')).toBeUndefined();
    expect(status(enter(6), 'herida', 'stunned')).toBeDefined();
    expect(status(enter(6), 'sana', 'stunned')).toBeUndefined();
  });

  it('Hetep aturde a la enemiga que elijas, y esa no ataca en su turno', () => {
    const entered = deploy(grillete({ hand: ['hetep-el-juez-comprado'], board: [dummy('a', 1, 4), dummy('b', 5, 4), ally('m', 5, 5)] }), 'hetep-el-juez-comprado', 0);
    expect([...options(entered)].sort()).toEqual(['a', 'b']);
    const rival = endTurn(choose(entered, { pieceId: 'b' }));
    expect(getValidAttacks(rival, 'b').pieceIds).toEqual([]);
  });

  it('El Desterrado quita 3 de Vida a tu Nexo, no suma daño hecho, y con 9 de Infamia entra con +2/+2', () => {
    const enter = (infamia: number, nexusHealth = 20) => deploy(grillete({ hand: ['el-desterrado-del-monte'], player: { infamia, nexusHealth } }), 'el-desterrado-del-monte', 3);
    expect(enter(0).players.player).toMatchObject({ nexusHealth: 17, infamia: 0 });
    expect(enter(0).players.player.stats.damageDealt).toBe(0);
    expect(byCard(enter(9), 'el-desterrado-del-monte')).toMatchObject({ permanentAttackBonus: 2, permanentHealthBonus: 2, currentHealth: 7 });
    expect(enter(0, 3)).toMatchObject({ phase: 'finished', winner: 'ai' });
  });

  it('El Boticario pincha al final del turno a la sana con más Ataque a 2 casillas', () => {
    const after = endTurn(grillete({ board: [unit('b', 'el-boticario-de-la-fosa', 'player', 3, 5), unit('floja', 'ratero-del-muelle', 'ai', 3, 4), unit('fuerte', 'mercenario-sin-bandera', 'ai', 4, 4), unit('herida', 'el-sin-cuernos', 'ai', 2, 4, { currentHealth: 2 }), unit('lejos', 'el-sin-cuernos', 'ai', 7, 1)] }));
    expect(['floja', 'fuerte', 'herida', 'lejos'].map((id) => get(after, id).currentHealth)).toEqual([2, 3, 2, 5]);
  });

  it('Ferro silencia la estructura elegida; con 6 de Infamia destruye la que esté floja', () => {
    const board = [unit('a', 'torre-del-alba', 'ai', 2, 1), unit('b', 'torre-del-alba', 'ai', 5, 1, { currentHealth: 3 })];
    const enter = (infamia: number) => deploy(grillete({ hand: ['ferro-el-de-las-llaves-falsas'], player: { infamia }, board }), 'ferro-el-de-las-llaves-falsas', 3);
    expect(status(choose(enter(0), { pieceId: 'b' }), 'b', 'silenced')).toBeDefined();
    expect(find(choose(enter(6), { pieceId: 'b' }), 'b')).toBeUndefined();
    expect(status(choose(enter(6), { pieceId: 'a' }), 'a', 'silenced')).toBeDefined();
  });

  it('una estructura silenciada por Ferro no actúa en el turno del rival', () => {
    const board = [unit('t', 'torre-del-alba', 'ai', 3, 1), unit('h', 'mercenario-sin-bandera', 'ai', 4, 1, { currentHealth: 1 })];
    const quiet = fullRound(deploy(grillete({ hand: ['ferro-el-de-las-llaves-falsas'], board }), 'ferro-el-de-las-llaves-falsas', 3));
    expect(get(quiet, 'h').currentHealth).toBe(1);
    expect(get(fullRound(grillete({ board })), 'h').currentHealth).toBe(2);
  });

  it('Ghul-Mak cura 2 a las Proscritas adyacentes al rematar a una herida; con 6 de Infamia, +1 de Ataque', () => {
    const board = (health: number) => [unit('g', 'ghul-mak-el-desertor-de-la-horda', 'player', 3, 5), unit('p', 'mercenario-sin-bandera', 'player', 2, 5, { currentHealth: 1 }), unit('e', 'mercenario-sin-bandera', 'ai', 3, 4, { currentHealth: health })];
    expect(get(hit(grillete({ board: board(3) }), 'g', 'e'), 'p').currentHealth).toBe(3);
    expect(get(hit(grillete({ board: board(4) }), 'g', 'e'), 'p').currentHealth).toBe(1);
    const strike = (infamia: number) => damageOf(grillete({ player: { infamia }, board: [unit('g', 'ghul-mak-el-desertor-de-la-horda', 'player', 3, 5), dummy('e', 3, 4)] }), 'g', 'e');
    expect([strike(0), strike(6)]).toEqual([5, 6]);
  });

  it('El Sin Cuernos da 1 de Infamia y resta 1 de Ataque a las enemigas adyacentes', () => {
    expect(deploy(grillete({ hand: ['el-sin-cuernos'], player: { infamia: 0 } }), 'el-sin-cuernos', 3).players.player.infamia).toBe(1);
    const near = grillete({ state: { activePlayer: 'ai' }, board: [unit('s', 'el-sin-cuernos', 'player', 3, 5, { currentHealth: 30 }), unit('e', 'mercenario-sin-bandera', 'ai', 3, 4)] });
    expect(damageOf(near, 'e', 's')).toBe(2);
  });

  it('Carcelero Comprado inmoviliza a las enemigas adyacentes', () => {
    const state = grillete({ state: { activePlayer: 'ai' }, board: [unit('c', 'carcelero-comprado', 'player', 3, 5), unit('presa', 'mercenario-sin-bandera', 'ai', 3, 4), unit('libre', 'mercenario-sin-bandera', 'ai', 6, 4)] });
    expect(moves(state, 'presa')).toEqual([]);
    expect(moves(state, 'libre').length).toBeGreaterThan(0);
  });

  it('Envenenador hace 1 al entrar a la que elijas, y sus ataques no llevan veneno de propina', () => {
    const entered = deploy(grillete({ hand: ['envenenador-a-sueldo'], board: [dummy('a', 1, 1), dummy('b', 5, 1)] }), 'envenenador-a-sueldo', 3);
    expect(get(choose(entered, { pieceId: 'b' }), 'b').currentHealth).toBe(29);
    expect(damageOf(grillete({ board: [unit('v', 'envenenador-a-sueldo', 'player', 3, 5), dummy('e', 3, 4)] }), 'v', 'e')).toBe(1);
  });
});

describe('Proscritos del Grillete · hechizos y estructuras', () => {
  it('Rematar destruye con 2 de Vida o menos, sin que lo pare Escudo ni Juramento', () => {
    const state = grillete({ hand: ['rematar'], board: [unit('e', 'mercenario-sin-bandera', 'ai', 3, 3, { currentHealth: 2, statuses: [{ kind: 'shielded', amount: 3 }] }), unit('c', 'nefru-la-escriba-justa', 'ai', 3, 2, { oathTo: 'e' }), unit('sana', 'mercenario-sin-bandera', 'ai', 6, 3)] });
    const after = cast(state, 'rematar', 'e');
    expect(find(after, 'e')).toBeUndefined();
    expect(get(after, 'c').currentHealth).toBe(3);
    expect(refusal(state, castAction(state, 'rematar', 'sana'))).toMatch(/2 de Vida/);
  });

  it('Soborno se lleva a una enemiga de coste 2 o menos, sana y sin rodear, que no actúa hasta tu próximo turno', () => {
    const state = grillete({ hand: ['soborno'], board: [unit('barata', 'aprendiz-de-heroe', 'ai', 3, 3), unit('cara', 'mercenario-sin-bandera', 'ai', 6, 3)] });
    const after = cast(state, 'soborno', 'barata');
    expect(get(after, 'barata').owner).toBe('player');
    expect(moves(after, 'barata')).toEqual([]);
    expect(moves(fullRound(after), 'barata').length).toBeGreaterThan(0);
    expect(refusal(state, castAction(state, 'soborno', 'cara'))).toMatch(/coste 2/);
  });

  it('Cuchillo en la Espalda: 3 de daño, no contra Guardia', () => {
    const state = grillete({ hand: ['cuchillo-en-la-espalda'], board: [dummy('e', 3, 3), unit('g', 'oso-forestal', 'ai', 5, 3)] });
    expect(get(cast(state, 'cuchillo-en-la-espalda', 'e'), 'e').currentHealth).toBe(27);
    expect(refusal(state, castAction(state, 'cuchillo-en-la-espalda', 'g'))).toMatch(/Guardia/);
  });

  it('Emboscada: el Secuaz elegido aparece junto a una enemiga, con su efecto de entrada y pudiendo moverse', () => {
    const state = grillete({ hand: ['emboscada', 'envenenador-a-sueldo', 'el-sin-cuernos'], board: [dummy('e', 3, 3)] });
    const asked = cast(state, 'emboscada');
    expect(options(asked)).toEqual(['mano-1']);
    const after = choose(asked, { pieceId: 'mano-1', to: { x: 3, y: 4 } });
    expect(get(after, 'e').currentHealth).toBe(29);
    expect(moves(after, 'mano-1').length).toBeGreaterThan(0);
    expect(handIds(after)).toEqual(['el-sin-cuernos']);
    const nobody = grillete({ hand: ['emboscada', 'el-sin-cuernos'], board: [dummy('e', 3, 3)] });
    expect(refusal(nobody, castAction(nobody, 'emboscada'))).toMatch(/Secuaz/);
  });

  it('Marca de la Presa: 1 de daño, y los ataques le hacen 1 más solo este turno', () => {
    const marked = cast(grillete({ hand: ['marca-de-la-presa'], board: [unit('m', 'mercenario-sin-bandera', 'player', 3, 5), dummy('e', 3, 4)] }), 'marca-de-la-presa', 'e');
    expect(get(marked, 'e').currentHealth).toBe(29);
    expect(damageOf(marked, 'm', 'e')).toBe(4);
    expect(damageOf(fullRound(marked), 'm', 'e')).toBe(3);
  });

  it('Sin Honor deja atacar recién llegada y atravesar', () => {
    const state = grillete({ hand: ['sin-honor'], board: [unit('m', 'mercenario-sin-bandera', 'player', 3, 1, { enteredOnTurn: 5 }), dummy('e', 3, 0, { currentHealth: 1 })] });
    expect(getValidAttacks(state, 'm').pieceIds).toEqual([]);
    const ready = cast(state, 'sin-honor', 'm');
    expect(ready.players.ai.nexusHealth - hit(ready, 'm', 'e').players.ai.nexusHealth).toBe(2);
  });

  it('Fuga de la Prisión devuelve los dos Villanos más caros del descarte y da 1 de Infamia', () => {
    const discard = ['ratero-del-muelle', 'hetep-el-juez-comprado', 'el-desterrado-del-monte', 'el-sin-cuernos'].map((cardId, index) => ({ instanceId: `d${index}`, cardId }));
    const after = cast(grillete({ hand: ['fuga-de-la-prision'], player: { infamia: 0, discard } }), 'fuga-de-la-prision');
    expect([...handIds(after)].sort()).toEqual(['el-desterrado-del-monte', 'el-sin-cuernos']);
    expect(after.players.player.infamia).toBe(1);
  });

  it('Guarida de Ladrones: el Secuaz que entra a su lado se mueve ese mismo turno', () => {
    const after = deploy(grillete({ hand: ['ratero-del-muelle'], board: [unit('g', 'guarida-de-ladrones', 'player', 2, 7)] }), 'ratero-del-muelle', 3);
    expect(moves(after, byCard(after, 'ratero-del-muelle').instanceId).length).toBeGreaterThan(0);
    const alone = deploy(grillete({ hand: ['ratero-del-muelle'] }), 'ratero-del-muelle', 3);
    expect(moves(alone, byCard(alone, 'ratero-del-muelle').instanceId)).toEqual([]);
  });

  const temporary = (state: MatchState) => state.players.player.resources.filter((source) => source.temporary).length;
  it('Tablón de Recompensas paga 1 Esencia por rematar a una herida, y se pierde al acabar el turno', () => {
    const board = (health: number) => [unit('t', 'tablon-de-recompensas', 'player', 0, 7), unit('m', 'mercenario-sin-bandera', 'player', 3, 5), unit('e', 'ratero-del-muelle', 'ai', 3, 4, { currentHealth: health })];
    const paid = hit(grillete({ board: board(1) }), 'm', 'e');
    expect(temporary(paid)).toBe(1);
    expect(temporary(endTurn(paid))).toBe(0);
    expect(temporary(hit(grillete({ board: board(2) }), 'm', 'e'))).toBe(0);
  });

  it('Mercado Negro da 1 Esencia temporal al empezar el turno con 3 de Infamia', () => {
    const start = (infamia: number) => temporary(fullRound(grillete({ player: { infamia }, board: [unit('m', 'mercado-negro', 'player', 3, 7)] })));
    expect([start(2), start(3)]).toEqual([0, 1]);
  });

  it('Saldar cuentas hace tanto daño como la Infamia y la deja en 3; sin Infamia no se puede', () => {
    const power = { type: 'commander-power' as const, playerId: 'player' as const, target: { kind: 'piece' as const, pieceId: 'e' } };
    const after = act(grillete({ player: { infamia: 5 }, board: [dummy('e', 3, 3)] }), power);
    expect(get(after, 'e').currentHealth).toBe(25);
    expect(after.players.player.infamia).toBe(3);
    // Nunca la sube: con 1, se queda en 1.
    expect(act(grillete({ player: { infamia: 1 }, board: [dummy('e', 3, 3)] }), power).players.player.infamia).toBe(1);
    expect(refusal(grillete({ player: { infamia: 0 }, board: [dummy('e', 3, 3)] }), power)).toMatch(/Infamia/);
  });
});
