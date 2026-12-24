import { describe, expect, it } from 'vitest';
import { act, byCard, cast, choose, deploy, endTurn, field, find, get, handIds, hit, pending, refusal, shieldOf, status, step, unit } from './cardTestKit';
import { COMMANDER_BY_ID } from './decks';
import type { FactionId, MatchState, PlayerId } from './types';

/**
 * Comandantes de las facciones de siempre, probados desde lo que dice su
 * texto: la pasiva, el poder y los casos en que NO deben saltar. Los de las
 * doce facciones nuevas están en `<facción>-cartas.test.ts`.
 */
const LISA = 'momia-funcionaria'; // 3/3 sin efectos en combate
const power = (state: MatchState, pieceId?: string): MatchState =>
  act(state, { type: 'commander-power', playerId: 'player', ...(pieceId ? { target: { kind: 'piece' as const, pieceId } } : {}) });
const nexus = (state: MatchState, owner: PlayerId = 'player') => state.players[owner].nexusHealth;
const spent = (state: MatchState) => state.players.player.resources.filter((source) => source.exhausted).length;
const hand = (state: MatchState, owner: PlayerId = 'player') => state.players[owner].hand.length;
const table = (faction: FactionId, commanderId: string, options: Partial<Parameters<typeof field>[0]> = {}) =>
  field({ faction, ...options, player: { commanderId, nexusHealth: 20, ...options.player } });
const nexusHit = (state: MatchState, attackerId: string) => act(state, { type: 'attack-nexus', playerId: state.activePlayer, attackerId });

describe('Kaela', () => {
  const base = () => table('fury', 'kaela-corazon-caldera', { hand: ['lancera-magma', 'lancera-magma'], state: { activePlayer: 'ai' },
    board: [unit('uno', LISA, 'ai', 3, 7), unit('dos', LISA, 'ai', 4, 7)] });
  it('el primer daño al Nexo abarata una sola unidad', () => {
    const calm = deploy(endTurn(base()), 'lancera-magma', 0);
    const hurt = endTurn(nexusHit(nexusHit(base(), 'uno'), 'dos'));
    const first = deploy(hurt, 'lancera-magma', 0);
    expect(spent(first)).toBe(spent(calm) - 1);
    expect(spent(deploy(first, 'lancera-magma', 1))).toBe(spent(first) + spent(calm));
  });
  it('que el rival le drene Vida también es daño', () => {
    const state = field({ faction: 'fury', rival: 'shadow', state: { activePlayer: 'ai' }, player: { commanderId: 'kaela-corazon-caldera' },
      ai: { commanderId: 'malachar-reidor-sombra', nexusHealth: 20 }, board: [unit('uno', LISA, 'ai', 3, 4), unit('muro', 'gigante-magma', 'player', 3, 5)] });
    const after = hit(state, 'uno', 'muro');
    expect(nexus(after)).toBe(nexus(state) - 1);
    expect(after.players.player.unitDiscountPending).toBe(true);
  });
  it('lo que quita Orén es una pérdida: ni da el descuento ni gasta la ocasión', () => {
    const state = field({ faction: 'fury', rival: 'shadow', state: { activePlayer: 'ai' }, player: { commanderId: 'kaela-corazon-caldera' },
      ai: { commanderId: 'oren-el-tercer-luto', nexusHealth: 20, resources: field({ faction: 'shadow' }).players.player.resources }, board: [unit('uno', LISA, 'ai', 3, 7)] });
    const healed = act(state, { type: 'commander-power', playerId: 'ai' });
    expect(nexus(healed)).toBe(nexus(state) - 1);
    expect(healed.players.player.unitDiscountPending).toBeFalsy();
    expect(nexusHit(healed, 'uno').players.player.unitDiscountPending).toBe(true);
  });
  it('Erupción hiere 2 a todas las unidades enemigas y a ninguna propia', () => {
    const after = power(table('fury', 'kaela-corazon-caldera', { board: [unit('a', LISA, 'ai', 0, 0), unit('b', LISA, 'ai', 7, 3), unit('mia', LISA, 'player', 3, 6)] }));
    expect([get(after, 'a').currentHealth, get(after, 'b').currentHealth, get(after, 'mia').currentHealth]).toEqual([1, 1, 3]);
  });
});

describe('Borrán', () => {
  const base = (options = {}) => table('fury', 'borran-yunque-vivo', options);
  it('cura al matar con un hechizo, una vez por turno', () => {
    const state = base({ hand: ['cicatriz-de-fuego-vivo', 'cicatriz-de-fuego-vivo'],
      board: [unit('a', LISA, 'ai', 0, 0, { currentHealth: 1 }), unit('b', LISA, 'ai', 5, 0, { currentHealth: 1 })] });
    const one = cast(state, 'cicatriz-de-fuego-vivo', 'a');
    expect(find(one, 'a')).toBeUndefined();
    expect(nexus(one)).toBe(21);
    expect(nexus(cast(one, 'cicatriz-de-fuego-vivo', 'b'))).toBe(21);
  });
  it('cura al matar respondiendo a un ataque', () => {
    const state = base({ state: { activePlayer: 'ai' }, board: [unit('a', LISA, 'ai', 3, 4, { currentHealth: 1 }), unit('muro', 'gigante-magma', 'player', 3, 5)] });
    expect(nexus(hit(state, 'a', 'muro'))).toBe(21);
  });
  it('destruir una estructura no cura', () => {
    const state = base({ board: [unit('casa', 'torre-de-vapor', 'ai', 3, 4, { currentHealth: 1 }), unit('mia', 'gigante-magma', 'player', 3, 5)] });
    const after = hit(state, 'mia', 'casa');
    expect(find(after, 'casa')).toBeUndefined();
    expect(nexus(after)).toBe(20);
  });
  it('Temple del Yunque: 5 a una enemiga y 2 de cura', () => {
    const after = power(base({ board: [unit('a', LISA, 'ai', 3, 2, { currentHealth: 9 })] }), 'a');
    expect([get(after, 'a').currentHealth, nexus(after)]).toEqual([4, 22]);
  });
});

describe('Oriel y Síalu', () => {
  it('Quietud: congela y roba 1', () => {
    const after = power(table('arcane', 'oriel-custodio-septima-runa', { board: [unit('a', LISA, 'ai', 3, 2)] }), 'a');
    expect(status(after, 'a', 'frozen')).toBeDefined();
    expect(hand(after)).toBe(1);
  });
  it('Oriel solo observa con el segundo hechizo del turno', () => {
    const seen = (state: MatchState) => state.animations.some((event) => event.effectId === 'commander-scry');
    const state = table('arcane', 'oriel-custodio-septima-runa', { hand: ['congelacion-rapida', 'congelacion-rapida'], board: [unit('a', LISA, 'ai', 3, 2), unit('b', LISA, 'ai', 5, 2)] });
    const one = cast(state, 'congelacion-rapida', 'a');
    expect(seen(one)).toBe(false);
    expect(seen(cast(one, 'congelacion-rapida', 'b'))).toBe(true);
  });
  it('Síalu roba la primera vez que congela, y su palabra roba dos más', () => {
    const state = table('arcane', 'sialu-lengua-de-hielo', { hand: ['congelacion-rapida', 'congelacion-rapida'], board: [unit('a', LISA, 'ai', 3, 2), unit('b', LISA, 'ai', 5, 2)] });
    const one = cast(state, 'congelacion-rapida', 'a');
    expect(hand(one)).toBe(2);
    expect(hand(cast(one, 'congelacion-rapida', 'b'))).toBe(1);
    const stunned = power(state, 'a');
    expect(status(stunned, 'a', 'stunned')).toBeDefined();
    expect(hand(stunned)).toBe(2 + 2 + 1);
  });
});

describe('Verdania y Márnak', () => {
  it('Verdania: cada unidad entra con 1 más de Vida, las estructuras no', () => {
    const state = deploy(table('nature', 'verdania-guardiana-raices', { hand: ['oso-forestal'] }), 'oso-forestal', 2);
    const plain = deploy(table('nature', 'marnak-raiz-profunda', { hand: ['oso-forestal'] }), 'oso-forestal', 2);
    expect(byCard(state, 'oso-forestal').currentHealth).toBe(byCard(plain, 'oso-forestal').currentHealth + 1);
  });
  it('Savia del Origen cura 7 y escruta 1', () => {
    const after = power(table('nature', 'verdania-guardiana-raices'));
    expect(nexus(after)).toBe(27);
    expect(pending(after)?.kind).toBe('scry');
  });
  it('Márnak: Guardia con escudo 2; el resto, sin él. Su poder cura 5 y da +2', () => {
    const state = table('nature', 'marnak-raiz-profunda', { hand: ['oso-forestal', 'ciervo-sagrado'], board: [unit('mia', LISA, 'player', 3, 6)] });
    const both = deploy(deploy(state, 'oso-forestal', 2), 'ciervo-sagrado', 5);
    expect(['oso-forestal', 'ciervo-sagrado'].map((id) => shieldOf(both, byCard(both, id).instanceId))).toEqual([2, 0]);
    const after = power(state, 'mia');
    expect([nexus(after), get(after, 'mia').attackModifier]).toEqual([25, 2]);
    expect(get(endTurn(after), 'mia').attackModifier).toBe(0);
  });
});

describe('Asterin y Veyra', () => {
  it('Asterin: cada unidad entra con escudo 1; Égida hiere 3 y cura 3', () => {
    const state = deploy(table('order', 'asterin-protector-luz', { hand: ['aguila-celestial'], board: [unit('a', LISA, 'ai', 3, 2, { currentHealth: 5 })] }), 'aguila-celestial', 1);
    expect(shieldOf(state, byCard(state, 'aguila-celestial').instanceId)).toBe(1);
    const after = power(state);
    expect([get(after, 'a').currentHealth, nexus(after)]).toEqual([2, 23]);
  });
  it('Veyra: solo las voladoras curan al golpear', () => {
    const state = table('order', 'veyra-espada-consagrada', { board: [unit('vuela', 'aguila-celestial', 'player', 3, 3), unit('anda', LISA, 'player', 5, 3),
      unit('a', LISA, 'ai', 3, 2, { currentHealth: 9 }), unit('b', LISA, 'ai', 5, 2, { currentHealth: 9 })] });
    expect(nexus(hit(state, 'vuela', 'a'))).toBe(22);
    expect(nexus(hit(state, 'anda', 'b'))).toBe(20);
  });
});

describe('Malachar y Orén', () => {
  it('Malachar: cada ataque drena 1; Diezmo descarta 1 y cura 4', () => {
    const state = table('shadow', 'malachar-reidor-sombra', { board: [unit('mia', LISA, 'player', 3, 3), unit('a', LISA, 'ai', 3, 2)] });
    const after = hit(state, 'mia', 'a');
    expect([nexus(after), nexus(after, 'ai')]).toEqual([21, nexus(state, 'ai') - 1]);
    const tithe = power(state);
    expect([hand(tithe, 'ai'), nexus(tithe)]).toEqual([1, 24]);
  });
  it('Orén cobra 1 por cura, dos como mucho, y nada si no hay nada que curar', () => {
    const state = table('shadow', 'oren-el-tercer-luto', { hand: ['diezmo-de-sangre', 'diezmo-de-sangre'], ai: { hand: [] } });
    const rival = nexus(state, 'ai');
    const one = cast(state, 'diezmo-de-sangre');
    const two = cast(one, 'diezmo-de-sangre');
    const three = power(two);
    expect([one, two, three].map((step) => rival - nexus(step, 'ai'))).toEqual([1, 2, 2]);
    const full = table('shadow', 'oren-el-tercer-luto', { player: { nexusHealth: COMMANDER_BY_ID['oren-el-tercer-luto']!.nexusHealth }, ai: { hand: [] } });
    expect(nexus(power(full), 'ai')).toBe(rival);
  });
});

describe('Nyxaris y Zeph', () => {
  const VACIO = 'devorador-de-ecos';
  const open = (commanderId: string) => table('void', commanderId, { hand: [VACIO, VACIO], board: [unit('a', LISA, 'ai', 3, 6), unit('b', LISA, 'ai', 6, 6)] });
  it('Nyxaris: la primera del turno se mueve y ataca; la segunda espera', () => {
    const one = deploy(open('nyxaris-heraldo-vacio'), VACIO, 3);
    const id = byCard(one, VACIO).instanceId;
    expect(refusal(one, { type: 'attack-piece', playerId: 'player', attackerId: id, defenderId: 'a' })).toBeUndefined();
    expect(refusal(one, { type: 'move', playerId: 'player', pieceId: id, to: { x: 2, y: 7 } })).toBeUndefined();
    const two = deploy(one, VACIO, 6);
    const second = two.board.find((piece) => piece.cardId === VACIO && piece.instanceId !== id)!.instanceId;
    expect(refusal(two, { type: 'attack-piece', playerId: 'player', attackerId: second, defenderId: 'b' })).toBeDefined();
  });
  it('Zeph: la primera del turno se mueve, pero no ataca', () => {
    const one = deploy(open('zeph-sin-orilla'), VACIO, 3);
    const id = byCard(one, VACIO).instanceId;
    expect(refusal(one, { type: 'attack-piece', playerId: 'player', attackerId: id, defenderId: 'a' })).toBeDefined();
    expect(refusal(one, { type: 'move', playerId: 'player', pieceId: id, to: { x: 2, y: 7 } })).toBeUndefined();
    const later = endTurn(endTurn(one));
    expect(get(later, id).grantedKeywords ?? []).not.toContain('impulse');
  });
  it('Fractura hiere 4; Marea sin Orilla devuelve el movimiento y da Perforar', () => {
    const state = table('void', 'nyxaris-heraldo-vacio', { board: [unit('a', LISA, 'ai', 3, 2, { currentHealth: 9 })] });
    expect(get(power(state, 'a'), 'a').currentHealth).toBe(5);
    const zeph = step(table('void', 'zeph-sin-orilla', { board: [unit('mia', LISA, 'player', 3, 6)] }), 'mia', 3, 5);
    const again = power(zeph, 'mia');
    expect(get(again, 'mia').grantedKeywords).toContain('pierce');
    expect(refusal(again, { type: 'move', playerId: 'player', pieceId: 'mia', to: { x: 3, y: 4 } })).toBeUndefined();
  });
});

describe('Khaeris', () => {
  it('la primera Ofrenda del turno roba 1; la segunda, no', () => {
    const state = table('duna', 'khaeris-la-balanza', { hand: ['el-escarabajo-y-la-piedra-roja', 'el-escarabajo-y-la-piedra-roja'] });
    const pay = (current: MatchState, x: number) => act(current, { type: 'play-card', playerId: 'player', offering: true, position: { x, y: 7 },
      cardInstanceId: current.players.player.hand.find((card) => card.cardId === 'el-escarabajo-y-la-piedra-roja')!.instanceId });
    const one = pay(state, 1);
    expect(hand(one)).toBe(2);
    expect(hand(pay(one, 2))).toBe(1);
  });
  it('Pesaje cura 8 y hace descartar 1', () => {
    const after = power(table('duna', 'khaeris-la-balanza'));
    expect([nexus(after), hand(after, 'ai')]).toEqual([28, 1]);
  });
});

describe('Hildr', () => {
  const base = () => table('fimbul', 'hildr-la-que-elige', { board: [unit('mia', 'arquera-de-hielo', 'player', 3, 3), unit('otra', 'arquera-de-hielo', 'player', 5, 3),
    unit('a', LISA, 'ai', 3, 2, { currentHealth: 9 }), unit('b', LISA, 'ai', 5, 2, { currentHealth: 9 })] });
  it('roba con el primer ataque a una más fuerte, no con el segundo', () => {
    const one = hit(base(), 'mia', 'a');
    expect(hand(one)).toBe(1);
    expect(hand(hit(one, 'otra', 'b'))).toBe(1);
  });
  it('Elección del Campo: +2 a todas y pueden volver a atacar', () => {
    const after = power(hit(base(), 'mia', 'a'));
    expect([get(after, 'mia').attackModifier, get(after, 'otra').attackModifier]).toEqual([2, 2]);
    expect(refusal(after, { type: 'attack-piece', playerId: 'player', attackerId: 'mia', defenderId: 'a' })).toBeUndefined();
  });
});

describe('Indrayani', () => {
  it('la primera aliada que muere cada turno roba 1, también en el turno rival', () => {
    const state = table('samsara', 'indrayani-la-rueda', { state: { activePlayer: 'ai' }, board: [
      unit('mia', LISA, 'player', 3, 3, { currentHealth: 1 }), unit('otra', LISA, 'player', 5, 3, { currentHealth: 1 }),
      unit('a', LISA, 'ai', 3, 2), unit('b', LISA, 'ai', 5, 2)] });
    const one = hit(state, 'a', 'mia');
    expect(hand(one)).toBe(1);
    expect(hand(hit(one, 'b', 'otra'))).toBe(1);
  });
  it('Vuelta Completa recupera del cementerio las que tenían Renacer y ninguna otra', () => {
    const after = power(table('samsara', 'indrayani-la-rueda', { player: { discard: [
      { instanceId: 'r1', cardId: 'peregrino-del-ganges' }, { instanceId: 'r2', cardId: 'bailarina-de-los-cien-brazos' }, { instanceId: 'no', cardId: 'arquero-del-arco-de-cuerno' }] } }));
    expect(handIds(after).sort()).toEqual(['bailarina-de-los-cien-brazos', 'peregrino-del-ganges']);
  });
});

describe('Xiwangmu', () => {
  it('con el Mandato, la primera carta del turno cuesta 1 menos; sin él, no', () => {
    const base = table('jade', 'xiwangmu-la-reina-madre', { hand: ['qilin-de-buen-augurio', 'qilin-de-buen-augurio'] });
    const without = spent(deploy(base, 'qilin-de-buen-augurio', 1));
    const first = deploy({ ...base, mandate: 'player' }, 'qilin-de-buen-augurio', 1);
    expect(spent(first)).toBe(without - 1);
    expect(spent(deploy(first, 'qilin-de-buen-augurio', 2))).toBe(spent(first) + without);
  });
  it('Melocotón cura 8, roba 1 y reclama el Mandato', () => {
    const after = power(table('jade', 'xiwangmu-la-reina-madre', { state: { mandate: 'ai' } }));
    expect([nexus(after), hand(after), after.mandate]).toEqual([28, 1, 'player']);
  });
});

describe('Némesis', () => {
  const enter = (hybris: number) => byCard(deploy(table('olimpo', 'nemesis-la-que-mide', { hand: ['titan-encadenado'], player: { hybris } }), 'titan-encadenado', 2), 'titan-encadenado').currentHealth;
  it('con Hybris 5 o menos entran con 1 más de Vida; con 6, no', () => {
    expect([enter(0), enter(5), enter(6)]).toEqual([9, 9, 8]);
  });
  it('Restitución cura lo que borra', () => {
    const after = power(table('olimpo', 'nemesis-la-que-mide', { player: { hybris: 7 } }));
    expect([nexus(after), after.players.player.hybris]).toEqual([27, 0]);
  });
});

describe('Itzpapálotl', () => {
  it('el primer Sacrificio del turno hiere 1 al Nexo rival; el segundo, no', () => {
    const state = table('sol', 'itzpapalotl-mariposa-obsidiana', { hand: ['corazon-ofrecido', 'corazon-ofrecido'], board: [unit('mia', LISA, 'player', 3, 6), unit('otra', LISA, 'player', 5, 6)] });
    const rival = nexus(state, 'ai');
    const offer = (current: MatchState, id: string) => {
      const asked = cast(current, 'corazon-ofrecido', id);
      return pending(asked) && find(asked, id) ? choose(asked, { pieceId: id }) : asked;
    };
    const one = offer(state, 'mia');
    expect(find(one, 'mia')).toBeUndefined();
    expect(rival - nexus(one, 'ai')).toBe(1);
    expect(rival - nexus(offer(one, 'otra'), 'ai')).toBe(1);
  });
  it('Caída de las Estrellas hiere tanto como la Cuenta del Sol', () => {
    const after = power(table('sol', 'itzpapalotl-mariposa-obsidiana', { player: { sunCount: 2 }, board: [unit('a', LISA, 'ai', 1, 1), unit('mia', LISA, 'player', 3, 6)] }));
    expect([get(after, 'a').currentHealth, get(after, 'mia').currentHealth]).toEqual([1, 3]);
  });
});

describe('Vaelith', () => {
  const enter = (board: Parameters<typeof field>[0]['board']) => byCard(deploy(table('bestiario', 'vaelith-la-guardabestias', { hand: ['viborno-alado'], board }), 'viborno-alado', 2), 'viborno-alado').currentHealth;
  it('con una Guardia propia, las que entran tienen 1 más de Vida', () => {
    expect(enter([unit('g', 'minotauros-veterano-de-la-arena', 'player', 3, 6)])).toBe(4);
    expect(enter([unit('g', 'minotauros-veterano-de-la-arena', 'ai', 3, 2)])).toBe(3);
  });
  it('vale también la Guardia prestada', () => {
    expect(enter([unit('g', LISA, 'player', 3, 6, { grantedKeywords: ['guard'] })])).toBe(4);
  });
  it('Instinto de Caza: 6 a la de más Ataque y 6 de cura', () => {
    const after = power(table('bestiario', 'vaelith-la-guardabestias', { board: [unit('fuerte', LISA, 'ai', 1, 1, { currentHealth: 9, attackModifier: 3 }), unit('floja', LISA, 'ai', 5, 1)] }));
    expect([get(after, 'fuerte').currentHealth, get(after, 'floja').currentHealth, nexus(after)]).toEqual([3, 3, 26]);
  });
});

describe('Kessra', () => {
  const base = () => table('plaga', 'kessra-paciente-cero', { board: [unit('mia', 'verdugo-podrido', 'player', 3, 3), unit('otra', 'verdugo-podrido', 'player', 5, 3),
    unit('a', LISA, 'ai', 3, 2, { currentHealth: 9 }), unit('b', LISA, 'ai', 5, 2, { currentHealth: 9 })] });
  it('la primera infección del turno roba 1', () => {
    const one = hit(base(), 'mia', 'a');
    expect(status(one, 'a', 'infected')).toBeDefined();
    expect(hand(one)).toBe(1);
    expect(hand(hit(one, 'otra', 'b'))).toBe(1);
  });
  it('volver a infectar a quien ya lo estaba no roba', () => {
    const state = base();
    const sick = { ...state, board: state.board.map((piece) => piece.instanceId === 'a' ? { ...piece, statuses: [{ kind: 'infected' as const, infectorId: 'player' as const }] } : piece) };
    expect(hand(hit(sick, 'mia', 'a'))).toBe(0);
  });
  it('Brote Final infecta a todas y les quita 3', () => {
    const after = power(base());
    expect([get(after, 'a').currentHealth, get(after, 'b').currentHealth]).toEqual([6, 6]);
    expect(status(after, 'b', 'infected')).toBeDefined();
  });
});

describe('Nerith y la marea', () => {
  const enter = (turn: number) => {
    const one = deploy(table('marea', 'nerith-voz-de-la-resaca', { hand: ['nadadora-de-arrecife', 'pez-linterna'], state: { turn } }), 'nadadora-de-arrecife', 2);
    const two = deploy(one, 'pez-linterna', 4);
    return [shieldOf(two, byCard(two, 'nadadora-de-arrecife').instanceId), shieldOf(two, byCard(two, 'pez-linterna').instanceId)];
  };
  it('en Pleamar, la primera unidad del turno entra con escudo 2', () => {
    expect(enter(7)).toEqual([2, 0]);
  });
  it('en Bajamar no hay escudo', () => {
    expect(enter(5)).toEqual([0, 0]);
  });
  it('Resaca empuja 1 a todas las enemigas y cura 3', () => {
    const after = power(table('marea', 'nerith-voz-de-la-resaca', { board: [unit('a', LISA, 'ai', 3, 4), unit('b', LISA, 'ai', 5, 5)] }));
    expect([get(after, 'a').position.y, get(after, 'b').position.y, nexus(after)]).toEqual([3, 4, 23]);
  });
});

describe('Torvald', () => {
  it('las estructuras entran con 1 más de Resistencia', () => {
    const state = deploy(table('forja', 'torvald-maestro-del-yunque', { hand: ['deposito-de-piezas'] }), 'deposito-de-piezas', 2);
    expect(byCard(state, 'deposito-de-piezas').currentHealth).toBe(6);
  });
  it('Dar cuerda: +2 de Ataque y otra vez a moverse', () => {
    const moved = step(table('forja', 'torvald-maestro-del-yunque', { board: [unit('mia', LISA, 'player', 3, 6)] }), 'mia', 3, 5);
    const after = power(moved);
    expect(get(after, 'mia').attackModifier).toBe(2);
    expect(refusal(after, { type: 'move', playerId: 'player', pieceId: 'mia', to: { x: 3, y: 4 } })).toBeUndefined();
  });
});

describe('Todos los poderes', () => {
  it('se usan una sola vez por partida', () => {
    const after = power(table('jade', 'xiwangmu-la-reina-madre'));
    expect(refusal(after, { type: 'commander-power', playerId: 'player' })).toMatch(/ya ha usado su poder/);
  });
});
