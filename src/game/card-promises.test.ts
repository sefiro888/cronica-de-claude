import { describe, expect, it } from 'vitest';
import { currentAttack } from './attack';
import { CARDS } from './cards';
import { byCard, cast, deploy, endTurn, field, find, fullRound, get, handIds, hit, status, step, unit } from './cardTestKit';
import { COMMANDERS } from './decks';
import type { Keyword, MatchState } from './types';

/**
 * Cartas que durante meses no hicieron lo que prometían (25 de diciembre de
 * 2026: salieron al leer las 1.235 una por una). Cada prueba parte de la frase
 * de la carta, no del código que la cumple.
 */
const MURO = 'bastion-marmoreo';
const OSO = 'oso-forestal';
const discard = (state: MatchState, owner: 'player' | 'ai' = 'player') => state.players[owner].discard.map((entry) => entry.cardId);
const healthy = { currentHealth: 30, permanentHealthBonus: 30 };

describe('«Cuando una unidad tuya ataca a distancia a una pieza, inflige 1 de daño adicional»', () => {
  const TOWERS = CARDS.filter((card) => card.type === 'structure' && card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'ranged-attack-bonus'));
  const shoot = (towers: readonly string[], y: number) => {
    const state = field({ faction: 'order', board: [unit('tira', 'pegaso-celestial', 'player', 3, 5), unit('blanco', OSO, 'ai', 3, y, healthy),
      ...towers.map((id, index) => unit(`torre-${index}`, id, 'player', index, 7))] });
    return 30 - get(hit(state, 'tira', 'blanco'), 'blanco').currentHealth;
  };

  it('son nueve estructuras', () => expect(TOWERS).toHaveLength(9));
  it.each(TOWERS.map((card) => card.id))('%s suma 1 a dos casillas y nada cuerpo a cuerpo', (id) => {
    expect(shoot([id], 3)).toBe(shoot([], 3) + 1);
    expect(shoot([id], 4)).toBe(shoot([], 4));
  });
  it('dos torres suman 2, y las del rival no ayudan', () => {
    expect(shoot(['obelisco', 'piedra-runica'], 3)).toBe(shoot([], 3) + 2);
    const state = field({ faction: 'order', board: [unit('tira', 'pegaso-celestial', 'player', 3, 5), unit('blanco', OSO, 'ai', 3, 3, healthy), unit('suya', 'obelisco', 'ai', 0, 0)] });
    expect(30 - get(hit(state, 'tira', 'blanco'), 'blanco').currentHealth).toBe(shoot([], 3));
  });
});

describe('Forja: la cuerda que se da no se afloja al acabar el turno', () => {
  it.each(['reloj-del-gremio', 'el-crisol-de-las-siete-aleaciones'])('%s suma +1 cada turno y se acumula', (id) => {
    const start = field({ faction: 'forja', board: [unit('reloj', id, 'player', 0, 7), unit('auto', 'titan-de-cuerda', 'player', 3, 6)] });
    const base = currentAttack(start, get(start, 'auto'));
    const second = fullRound(start), third = fullRound(second);
    expect(currentAttack(second, get(second, 'auto'))).toBe(base + 1);
    expect(currentAttack(third, get(third, 'auto'))).toBe(base + 2);
  });
  it('el Plano maestro sigue puesto al turno siguiente', () => {
    const start = field({ faction: 'forja', hand: ['plano-maestro'], board: [unit('muro', MURO, 'player', 0, 7, { currentHealth: 1 }), unit('auto', 'titan-de-cuerda', 'player', 3, 6)] });
    const base = currentAttack(start, get(start, 'auto'));
    const later = fullRound(cast(start, 'plano-maestro'));
    expect(currentAttack(later, get(later, 'auto'))).toBe(base + 1);
  });
});

describe('Samsara: volver a la mano es volver, no copiarse', () => {
  const copies = (state: MatchState, cardId: string) => handIds(state).filter((id) => id === cardId).length + discard(state).filter((id) => id === cardId).length
    + state.board.filter((piece) => piece.cardId === cardId).length;

  it('una con Renacer sale del descarte al volver a la mano', () => {
    const after = hit(field({ faction: 'samsara', board: [unit('cae', 'escarabajo-de-las-tres-mudas', 'player', 3, 5, { currentHealth: 1 }), unit('muro', OSO, 'ai', 3, 4, healthy)] }), 'cae', 'muro');
    expect(handIds(after)).toContain('escarabajo-de-las-tres-mudas');
    expect(copies(after, 'escarabajo-de-las-tres-mudas')).toBe(1);
  });
  it.each(['rueda-que-gira', 'pliegue-de-la-salida', 'resurreccion-forzada'])('%s devuelve la carta sin dejar otra en el descarte', (spell) => {
    const faction = CARDS.find((card) => card.id === spell)!.faction;
    const after = cast(field({ faction, hand: [spell], board: [unit('cae', 'centinela-solar', 'player', 3, 5)] }), spell, 'cae');
    expect(find(after, 'cae')).toBeUndefined();
    expect(copies(after, 'centinela-solar')).toBe(1);
  });
  it('la Rueda sobre una con Renacer da una sola carta con los dos premios', () => {
    const after = cast(field({ faction: 'samsara', hand: ['rueda-que-gira'], board: [unit('cae', 'escarabajo-de-las-tres-mudas', 'player', 3, 5)] }), 'rueda-que-gira', 'cae');
    const back = after.players.player.hand.filter((entry) => entry.cardId === 'escarabajo-de-las-tres-mudas');
    expect(back).toHaveLength(1);
    expect(back[0]).toMatchObject({ bonusAttack: 3, bonusHealth: 3 });
    expect(discard(after)).not.toContain('escarabajo-de-las-tres-mudas');
  });
  it('Karma no repite la que ya volvió por su propio Renacer', () => {
    const start = field({ faction: 'samsara', hand: ['karma'], board: [unit('cae', 'escarabajo-de-las-tres-mudas', 'player', 3, 5, { currentHealth: 1 }), unit('muro', OSO, 'ai', 3, 4, healthy)] });
    const after = cast(hit(start, 'cae', 'muro'), 'karma');
    expect(copies(after, 'escarabajo-de-las-tres-mudas')).toBe(1);
  });
  it('La Campana del Renacer cura 2, como dice, y solo por la primera', () => {
    const start = field({ faction: 'samsara', player: { nexusHealth: 10 }, board: [unit('campana', 'la-campana-del-renacer', 'player', 0, 7),
      unit('una', OSO, 'player', 3, 5, { currentHealth: 1 }), unit('dos', OSO, 'player', 5, 5, { currentHealth: 1 }), unit('m1', OSO, 'ai', 3, 4, healthy), unit('m2', OSO, 'ai', 5, 4, healthy)] });
    const first = hit(start, 'una', 'm1');
    expect(first.players.player.nexusHealth).toBe(12);
    expect(hit(first, 'dos', 'm2').players.player.nexusHealth).toBe(12);
  });
});

describe('lo que nace de un efecto no es una carta de tu mazo', () => {
  it('el zombi del Contagio no va al descarte al morir', () => {
    const start = field({ faction: 'plaga', board: [unit('mata', OSO, 'player', 3, 5), unit('victima', OSO, 'ai', 3, 4, { currentHealth: 1, statuses: [{ kind: 'infected', infectorId: 'player' }] })] });
    const risen = hit(start, 'mata', 'victima');
    expect(discard(risen, 'ai')).toContain(OSO);
    const zombie = byCard(risen, 'zombi-contagiado');
    expect(zombie.owner).toBe('player');
    const dead = hit({ ...risen, activePlayer: 'ai', turn: 6, board: [...risen.board.map((piece) => ({ ...piece, currentHealth: piece.instanceId === zombie.instanceId ? 1 : piece.currentHealth })), unit('venga', OSO, 'ai', 3, 3)] }, 'venga', zombie.instanceId);
    expect(find(dead, zombie.instanceId)).toBeUndefined();
    expect(discard(dead)).not.toContain('zombi-contagiado');
  });
});

describe('Marea: el cobijo de las que resguardan dura lo que dura estar al lado', () => {
  it.each(['guardiana-del-faro', 'arrecife-vivo'])('%s da +1 de Vida al llegar, la quita al irse y no se acumula', (id) => {
    const start = field({ faction: 'marea', board: [unit('faro', id, 'player', 3, 5), unit('amiga', OSO, 'player', 5, 5)] });
    const base = get(start, 'amiga').currentHealth;
    const near = step(start, 'amiga', 4, 5);
    expect(get(near, 'amiga').currentHealth).toBe(base + 1);
    const rested = fullRound(near);
    expect(get(rested, 'amiga').currentHealth).toBe(base + 1);
    expect(get(step(rested, 'amiga', 5, 5), 'amiga').currentHealth).toBe(base);
  });
  it('quien entra en juego junto al Arrecife nace ya cobijada', () => {
    const start = field({ faction: 'marea', hand: ['pez-linterna', 'pez-linterna'], board: [unit('arrecife', 'arrecife-vivo', 'player', 3, 7)] });
    const near = byCard(deploy(start, 'pez-linterna', 4), 'pez-linterna').currentHealth;
    expect(near).toBe(byCard(deploy(start, 'pez-linterna', 6), 'pez-linterna').currentHealth + 1);
  });
});

describe('golpes y empujones', () => {
  it('el Elemental de Tormenta golpea de más «a la unidad objetivo», no a los muros', () => {
    const against = (cardId: string) => {
      const state = field({ faction: 'fury', board: [unit('rayo', 'elemental-tormenta', 'player', 3, 5), unit('blanco', cardId, 'ai', 3, 3, healthy)] });
      return 30 - get(hit(state, 'rayo', 'blanco'), 'blanco').currentHealth - currentAttack(state, get(state, 'rayo'));
    };
    expect(against(OSO)).toBe(1);
    expect(against('obelisco')).toBe(0);
  });
  it.each(['leviatan-abismal', 'coloso-de-marea'])('%s echa a las enemigas hacia su propio lado y deja quietos los muros', (id) => {
    const start = field({ faction: CARDS.find((card) => card.id === id)!.faction, board: [unit('mole', id, 'player', 3, 5, healthy), unit('blanco', OSO, 'ai', 3, 4, healthy),
      unit('izquierda', OSO, 'ai', 2, 4), unit('derecha', OSO, 'ai', 4, 4), unit('muro', 'obelisco', 'ai', 3, 3)] });
    const after = hit(start, 'mole', 'blanco');
    expect(get(after, 'izquierda').position).toEqual({ x: 2, y: 3 });
    expect(get(after, 'derecha').position).toEqual({ x: 4, y: 3 });
    expect(get(after, 'muro').position).toEqual({ x: 3, y: 3 });
  });
  it('la Médica de la Peste contagia por medio de «tus otras unidades», no con su propio golpe', () => {
    const start = field({ faction: 'plaga', board: [unit('medica', 'medica-de-la-peste', 'player', 3, 5, healthy), unit('otra', OSO, 'player', 5, 5, healthy),
      unit('suya', OSO, 'ai', 3, 4, healthy), unit('ajena', OSO, 'ai', 5, 4, healthy)] });
    expect(status(hit(start, 'medica', 'suya'), 'suya', 'infected')).toBeUndefined();
    expect(status(hit(start, 'otra', 'ajena'), 'ajena', 'infected')).toBeDefined();
  });
  it('congelar un turno a quien ya estaba helada para dos no la descongela antes', () => {
    const start = field({ faction: 'arcane', hand: ['niebla-de-niflheim', 'congelacion-rapida'], player: { resources: Array.from({ length: 12 }, (_, index) => ({ instanceId: `f-${index}`, cardId: 'fuente-ignea', faction: index % 2 ? 'arcane' as const : 'fimbul' as const, exhausted: false })) },
      board: [unit('presa', OSO, 'ai', 3, 2)] });
    const frozen = cast(start, 'niebla-de-niflheim', 'presa');
    const until = status(frozen, 'presa', 'frozen');
    expect(status(cast(frozen, 'congelacion-rapida', 'presa'), 'presa', 'frozen')).toEqual(until);
  });
  it('el freno de un hechizo pesa en el próximo turno de la enemiga, y solo en ese', () => {
    const start = field({ faction: 'colosos', hand: ['lluvia-sobre-las-huellas'], board: [unit('presa', OSO, 'ai', 3, 2)] });
    const theirs = endTurn(cast(start, 'lluvia-sobre-las-huellas'));
    expect(get(theirs, 'presa').movementModifier).toBe(1);
    expect(get(endTurn(theirs), 'presa').movementModifier ?? 0).toBe(0);
  });
});

describe('palabras clave: lo que lleva la carta y lo que dice su texto', () => {
  const WORDS: Readonly<Record<Keyword, RegExp>> = {
    impulse: /impulso/i, 'swift-strike': /golpe veloz/i, guard: /guardia/i, flying: /volador|vuelo/i, pierce: /perforar/i, lifelink: /vínculo vital/i, stun: /aturd/i,
  };
  it('ninguna lleva una palabra clave que no diga', () => {
    expect(CARDS.flatMap((card) => (card.keywords ?? []).filter((word) => !WORDS[word].test(card.rules)).map((word) => `${card.id}: ${word}`))).toEqual([]);
  });
  it('ninguna abre una frase con una palabra clave que no lleve', () => {
    // Las que la tienen solo a veces (Leyenda, Infamia) o la usan de verbo en un hechizo.
    const CONDITIONAL = new Set(['pip-la-que-desactiva', 'torvi-la-que-abrio-la-montana', 'sir-edmar-el-perjuro']);
    const opens = (rules: string, word: RegExp) => rules.split(/(?<=[.:])\s+/).some((phrase) => phrase.length < 40 && new RegExp(`^(?:[^.:]*(?:, | e | y ))?(?:${word.source})`, 'i').test(phrase));
    expect(CARDS.filter((card) => card.type !== 'instant' && !CONDITIONAL.has(card.id))
      .flatMap((card) => (Object.keys(WORDS) as Keyword[]).filter((word) => !(card.keywords ?? []).includes(word) && opens(card.rules, WORDS[word])).map((word) => `${card.id}: ${word}`))).toEqual([]);
  });
  it('los textos van limpios: sin asteriscos, dobles espacios ni frases de relleno', () => {
    const dirty = /\*|_|`| {2}|\s[,.;:]|\.\.(?!\.)/;
    expect(CARDS.filter((card) => dirty.test(card.rules) || dirty.test(card.name) || dirty.test(card.flavor ?? '')).map((card) => card.id)).toEqual([]);
    expect(COMMANDERS.filter((leader) => dirty.test(leader.name)).map((leader) => leader.id)).toEqual([]);
  });
  it('cada carta tiene su propia frase, terminada en punto', () => {
    const seen = new Map<string, string>();
    const repeated = CARDS.flatMap((card) => {
      const other = seen.get(card.flavor ?? '');
      seen.set(card.flavor ?? '', card.id);
      return other ? [`${card.id} = ${other}`] : [];
    });
    expect(repeated).toEqual([]);
    expect(CARDS.filter((card) => !/[.!?…»]$/.test(card.flavor ?? '')).map((card) => card.id)).toEqual([]);
  });
});
