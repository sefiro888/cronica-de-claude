import { describe, expect, it } from 'vitest';
import { act, cast, castAction, choose, deploy, endTurn, field, find, fullRound, get, handIds, hit, options, pending, refusal, shieldOf, skipAll, status, step, unit, type FieldOptions } from './cardTestKit';
import { CARD_BY_ID } from './cards';
import { COMMANDER_BY_ID } from './decks';
import { getValidAttacks, getValidMoves } from './engine';
import { tidePhase } from './marea';
import { myceliumNetwork } from './mycelium';
import { hasGuard } from './pieceRules';
import { SECOND_COMMANDERS } from './secondCommanderData';
import { eclipseShield, LEADER, type LeaderKey } from './secondCommanders';
import { formationActive } from './tercios';
import type { MatchState } from './types';

/** Mesa vacía de su pueblo con ese comandante al mando. */
const led = (key: LeaderKey, extra: Partial<Omit<FieldOptions, 'faction'>> = {}): MatchState => {
  const commander = COMMANDER_BY_ID[LEADER[key]]!;
  return field({ faction: commander.faction, ...extra, player: { commanderId: commander.id, nexusHealth: commander.nexusHealth, ...extra.player } });
};
const power = (state: MatchState) => act(state, { type: 'commander-power', playerId: 'player' });
const powerRefusal = (state: MatchState) => refusal(state, { type: 'commander-power', playerId: 'player' });
const reach = (state: MatchState, id: string) => Math.max(0, ...getValidMoves(state, id).map(({ x, y }) => Math.abs(x - get(state, id).position.x) + Math.abs(y - get(state, id).position.y)));
const wall = (x: number, y: number): MatchState['terrain'][number] => ({ kind: 'rubble', position: { x, y } });

describe('Segundos comandantes · ficha', () => {
  it('son diecinueve, uno por cada pueblo que solo tenía el suyo, y sus reglas les reconocen', () => {
    expect(SECOND_COMMANDERS).toHaveLength(19);
    expect(new Set(SECOND_COMMANDERS.map(({ faction }) => faction)).size).toBe(19);
    expect(SECOND_COMMANDERS.map(({ id }) => id).sort()).toEqual(Object.values(LEADER).sort());
  });

  it('todos pagan lo mismo por su poder y solo lo usan una vez', () => {
    for (const { power: { cost }, faction, id } of SECOND_COMMANDERS) expect(cost, id).toEqual({ generic: faction === 'grillete' ? 3 : 2, colored: { [faction]: 1 } });
    const used = power(led('velo', { board: [unit('a', 'hongos-guardian-del-micelio', 'player', 3, 6)] }));
    expect(powerRefusal(used)).toMatch(/ya ha usado su poder/);
  });
});

describe('Nebet, Cartógrafa de las Dunas', () => {
  const board = [unit('a', 'chacal-guardian', 'player', 3, 4), unit('b', 'chacal-guardian', 'player', 5, 4)];
  it('escruta 1 la primera vez que una unidad suya acaba en la mitad rival, y solo una vez por turno', () => {
    const first = step(led('nebet', { board }), 'a', 3, 3);
    expect(pending(first)).toMatchObject({ kind: 'scry', amount: 1 });
    expect(pending(step(skipAll(first), 'b', 5, 3))).toBeUndefined();
    expect(pending(step(led('nebet', { board: [unit('a', 'chacal-guardian', 'player', 3, 6)] }), 'a', 3, 5))).toBeUndefined();
  });
  it('roba 1 cuando cae una estructura suya', () => {
    const state = led('nebet', { board: [unit('o', 'obelisco', 'player', 3, 4, { currentHealth: 1 }), unit('r', 'oso-forestal', 'ai', 3, 3)], state: { activePlayer: 'ai' } });
    expect(handIds(hit(state, 'r', 'o'))).toHaveLength(1);
  });
  it('La Ruta de la Arena mueve hasta 4 casillas, da escudo 3 y roba 1', () => {
    const state = power(led('nebet', { board: [unit('a', 'momia-funcionaria', 'player', 3, 7)] }));
    expect(handIds(state)).toHaveLength(1);
    const moved = choose(state, { pieceId: 'a', to: { x: 3, y: 3 } });
    expect(get(moved, 'a').position).toEqual({ x: 3, y: 3 });
    expect(shieldOf(moved, 'a')).toBe(3);
  });
});

describe('Eldrik, Herrero de la Escarcha', () => {
  it('la primera que resiste un golpe cada turno gana escudo 1', () => {
    const board = [unit('a', 'escudero-del-thing', 'player', 3, 4), unit('b', 'escudero-del-thing', 'player', 5, 4),
      unit('r', 'remora-oportunista', 'ai', 3, 3), unit('s', 'remora-oportunista', 'ai', 5, 3)];
    const once = hit(led('eldrik', { board, state: { activePlayer: 'ai' } }), 'r', 'a');
    expect(shieldOf(once, 'a')).toBe(1);
    expect(shieldOf(hit(once, 's', 'b'), 'b')).toBe(0);
  });
  it('El Ancla del Drakkar da escudo 3 y congela a las enemigas de al lado', () => {
    const state = power(led('eldrik', { board: [unit('a', 'escudero-del-thing', 'player', 3, 4), unit('r', 'oso-forestal', 'ai', 3, 3), unit('lejos', 'oso-forestal', 'ai', 6, 3)] }));
    const done = choose(state, { pieceId: 'a' });
    expect(shieldOf(done, 'a')).toBe(3);
    expect(status(done, 'r', 'frozen')).toBeDefined();
    expect(status(done, 'lejos', 'frozen')).toBeUndefined();
  });
});

describe('Viren, Barquero de la Rueda', () => {
  it('cuando cae una unidad suya junto a otras, las de al lado ganan escudo 1', () => {
    const board = [unit('cae', 'tigresa-de-la-diosa', 'player', 3, 4, { currentHealth: 1 }), unit('a', 'naga-del-pozo', 'player', 4, 4), unit('lejos', 'naga-del-pozo', 'player', 6, 6), unit('r', 'oso-forestal', 'ai', 3, 3)];
    const state = hit(led('viren', { board, state: { activePlayer: 'ai' } }), 'r', 'cae');
    expect(find(state, 'cae')).toBeUndefined();
    expect(shieldOf(state, 'a')).toBe(1);
    expect(shieldOf(state, 'lejos')).toBe(0);
  });
  it('La Otra Orilla cambia de sitio a dos aliadas, las cura 3 y les da escudo 2', () => {
    const start = power(led('viren', { board: [unit('a', 'elefante-de-guerra', 'player', 3, 3, { currentHealth: 1 }), unit('b', 'naga-del-pozo', 'player', 5, 7)] }));
    const state = choose(choose(start, { pieceId: 'a' }), { pieceId: 'b' });
    expect(get(state, 'a')).toMatchObject({ position: { x: 5, y: 7 }, currentHealth: 4 });
    expect(get(state, 'b')).toMatchObject({ position: { x: 3, y: 3 }, currentHealth: 3 });
    expect([shieldOf(state, 'a'), shieldOf(state, 'b')]).toEqual([2, 2]);
  });
  it('no se puede usar con una sola unidad', () => {
    expect(powerRefusal(led('viren', { board: [unit('a', 'naga-del-pozo', 'player', 3, 3)] }))).toMatch(/dos unidades/);
  });
});

describe('Shen Luo, Maestro de las Esclusas', () => {
  const board = [unit('g', 'guardia-de-terracota', 'player', 3, 6), unit('u', 'jinete-de-la-estepa', 'player', 5, 6)];
  it('la primera unidad que mueve cada turno reclama el Mandato; si ya era suyo, gana escudo 2', () => {
    const claimed = step(led('shenLuo', { board, state: { mandate: 'ai' } }), 'u', 5, 5);
    expect(claimed.mandate).toBe('player');
    expect(shieldOf(claimed, 'u')).toBe(0);
    // La segunda del mismo turno ya no gana nada.
    expect(shieldOf(step(claimed, 'g', 3, 5), 'g')).toBe(0);
    expect(shieldOf(step(led('shenLuo', { board, state: { mandate: 'player' } }), 'g', 3, 5), 'g')).toBe(2);
  });
  it('Abrir las Esclusas mueve hasta tres con escudo 1, reclama el Mandato y roba 1', () => {
    let state = power(led('shenLuo', { board, state: { mandate: 'ai' } }));
    expect(state.mandate).toBe('player');
    expect(handIds(state)).toHaveLength(1);
    state = choose(choose(state, { pieceId: 'u', to: { x: 6, y: 6 } }), { pieceId: 'g', to: { x: 3, y: 5 } });
    // La primera que se mueve, con el Mandato ya suyo, lleva además el escudo 2 de siempre: se queda el mayor.
    expect([shieldOf(state, 'u'), shieldOf(state, 'g')]).toEqual([2, 1]);
    expect(pending(state)).toBeUndefined();
  });
});

describe('Melanto, Alfarero de los Juramentos', () => {
  const enter = (cardId: string, hybris: number) => {
    const state = deploy(led('melanto', { hand: [cardId], player: { hybris } }), cardId, 3);
    return shieldOf(state, 'mano-0');
  };
  it('sus unidades entran cubiertas de barro: escudo 1, o 2 con Hybris 4 o más', () => {
    expect([enter('hoplita-de-la-falange', 0), enter('hoplita-de-la-falange', 3)]).toEqual([1, 1]);
    expect([enter('hoplita-de-la-falange', 4), enter('centauro-del-pelion', 9)]).toEqual([2, 2]);
  });
  it('las estructuras entran sin él', () => {
    expect(enter('agora', 6)).toBe(0);
  });
  it('El Toro de Barro da Guardia para siempre y un escudo que crece con la Hybris', () => {
    const state = choose(power(led('melanto', { board: [unit('c', 'centauro-del-pelion', 'player', 5, 5)], player: { hybris: 5 } })), { pieceId: 'c' });
    expect(shieldOf(state, 'c')).toBe(5);
    expect(hasGuard(state, get(state, 'c'))).toBe(true);
    const later = fullRound(fullRound(state));
    expect(hasGuard(later, get(later, 'c'))).toBe(true);
  });
});

describe('Tecuán, Guardián del Eclipse', () => {
  it('la primera que mueve cada turno gana más escudo cuanto más avanza la Cuenta', () => {
    expect([0, 2, 3, 5, 6, 9].map(eclipseShield)).toEqual([1, 1, 2, 2, 3, 3]);
    const board = [unit('a', 'guerrero-aguila', 'player', 3, 6), unit('b', 'guerrero-aguila', 'player', 5, 6)];
    const state = step(step(led('tecuan', { board, player: { sunCount: 3 } }), 'a', 3, 5), 'b', 5, 5);
    expect([shieldOf(state, 'a'), shieldOf(state, 'b')]).toEqual([2, 0]);
  });
  it('El Eclipse oculta hasta tres unidades durante el turno del rival', () => {
    const board = [unit('a', 'guerrero-aguila', 'player', 3, 4), unit('b', 'guerrero-aguila', 'player', 5, 4), unit('r', 'oso-forestal', 'ai', 3, 3), unit('s', 'oso-forestal', 'ai', 5, 3)];
    let state = choose(power(led('tecuan', { board })), { pieceId: 'a' });
    state = skipAll(state);
    expect(handIds(state)).toHaveLength(1);
    const rival = endTurn(state);
    expect(getValidAttacks(rival, 'r').pieceIds).not.toContain('a');
    expect(getValidAttacks(rival, 's').pieceIds).toContain('b');
    expect(status(endTurn(rival), 'a', 'hidden')).toBeUndefined();
  });
});

describe('Odran, Pastor de Grifos', () => {
  it('al comienzo de su turno, quien está sola gana +1 Movimiento', () => {
    const board = [unit('sola', 'yeti-de-la-cumbre', 'player', 0, 6), unit('a', 'yeti-de-la-cumbre', 'player', 4, 6), unit('b', 'yeti-de-la-cumbre', 'player', 5, 6)];
    const base = CARD_BY_ID['yeti-de-la-cumbre']!.movement ?? 1;
    const state = fullRound(led('odran', { board }));
    expect(reach(state, 'sola')).toBe(base + 1);
    expect(reach(state, 'a')).toBe(base);
    expect(reach(fullRound(state), 'sola')).toBe(base + 1);
  });
  it('El Silbido saca una criatura barata del mazo por un lateral de su mitad', () => {
    const state = power(led('odran', { deck: ['oso-forestal', 'viborno-alado', 'viborno-alado', 'yeti-de-la-cumbre'] }));
    expect(options(state)).toEqual(['mazo-1', 'mazo-3']);
    const done = choose(state, { pieceId: 'mazo-1', to: { x: 7, y: 4 } });
    expect(get(done, 'mazo-1').position).toEqual({ x: 7, y: 4 });
    expect(refusal(state, { type: 'resolve-choice', playerId: 'player', decisionId: pending(state)!.id, pieceId: 'mazo-1', to: { x: 3, y: 5 } })).toBeDefined();
    expect(powerRefusal(led('odran', { deck: ['oso-forestal'] }))).toMatch(/Bestiario/);
    // Una de coste 4 ya no acude al silbido.
    expect(powerRefusal(led('odran', { deck: ['simurgh-de-plumas-de-cobre'] }))).toMatch(/coste 3 o menos/);
  });
});

describe('Morbel, Sepulturero del Pantano', () => {
  const infected = { statuses: [{ kind: 'infected' as const, infectorId: 'player' as const, expiresOnTurn: 99 }] };
  it('la primera Infectada que cae cada turno contagia a sus vecinas', () => {
    const board = [unit('a', 'alguacil-reanimado', 'player', 3, 4), unit('r', 'remora-oportunista', 'ai', 3, 3, { ...infected, currentHealth: 1 }), unit('vecina', 'oso-forestal', 'ai', 4, 3), unit('lejos', 'oso-forestal', 'ai', 7, 0)];
    const state = hit(led('morbel', { board }), 'a', 'r');
    expect(status(state, 'vecina', 'infected')).toMatchObject({ infectorId: 'player' });
    expect(status(state, 'lejos', 'infected')).toBeUndefined();
  });
  it('Cavar Hondo hace 3 de daño y congela solo a las Infectadas; sin ninguna, no se gasta', () => {
    const board = [unit('r', 'mamut-del-fiordo-sin-sol', 'ai', 3, 3, infected), unit('sana', 'oso-forestal', 'ai', 5, 3)];
    const state = power(led('morbel', { board }));
    expect(get(state, 'r').currentHealth).toBe(CARD_BY_ID['mamut-del-fiordo-sin-sol']!.health! - 3);
    expect(status(state, 'r', 'frozen')).toBeDefined();
    expect(get(state, 'sana').currentHealth).toBe(CARD_BY_ID['oso-forestal']!.health);
    expect(powerRefusal(led('morbel', { board: [unit('sana', 'oso-forestal', 'ai', 5, 3)] }))).toMatch(/Infectada/);
  });
});

describe('Brum, Piloto de Arrecifes', () => {
  const board = [unit('a', 'centinela-de-coral', 'player', 3, 6)];
  const base = CARD_BY_ID['centinela-de-coral']!.movement ?? 1;
  it('en Bajamar sus unidades tienen +1 Movimiento', () => {
    const low = led('brum', { board, state: { turn: 5 } });
    const high = led('brum', { board, state: { turn: 7 } });
    expect([tidePhase(low), tidePhase(high)]).toEqual(['low', 'high']);
    expect([reach(low, 'a'), reach(high, 'a')]).toEqual([base + 1, base]);
  });
  it('Contracorriente cambia la marea para los dos, da escudo 1 y deja volver a mover', () => {
    const moved = step(led('brum', { board, state: { turn: 7 } }), 'a', 3, 5);
    const state = power(moved);
    expect(tidePhase(state)).toBe('low');
    expect(shieldOf(state, 'a')).toBe(1);
    expect(reach(state, 'a')).toBe(base + 1);
    expect(tidePhase(fullRound(state))).toBe('high');
  });
});

describe('Yrsa, Sopladora de Vidrio', () => {
  const units = [unit('fuerte', 'carguero-oxidado', 'player', 3, 6), unit('debil', 'avispa-mecanica-de-laton', 'player', 5, 6)];
  it('al acabar su turno cubre a la más frágil, y mejor con tres estructuras', () => {
    const shielded = (structures: number) => shieldOf(endTurn(led('yrsa', { board: [...units, ...Array.from({ length: structures }, (_, x) => unit(`e${x}`, 'muro-de-escudos', 'player', x, 7))] })), 'debil');
    expect([0, 1, 2, 3].map(shielded)).toEqual([0, 1, 1, 2]);
  });
  it('Soplar el Cristal repara del todo las estructuras y da escudo 2 a todas las unidades', () => {
    const full = CARD_BY_ID['torre-de-vapor']!.resistance!;
    const state = power(led('yrsa', { board: [...units, unit('t', 'torre-de-vapor', 'player', 1, 7, { currentHealth: 1, permanentHealthBonus: 1 })] }));
    expect(get(state, 't').currentHealth).toBe(full + 1);
    expect([shieldOf(state, 'fuerte'), shieldOf(state, 'debil')]).toEqual([2, 2]);
  });
});

describe('Pizca, Jefa de Evacuación', () => {
  const board = [unit('bomba', 'coheteador', 'player', 3, 4, { currentHealth: 1, grantedPetardazo: 'permanent' }), unit('amiga', 'acorazado-de-latas', 'player', 4, 4), unit('r', 'oso-forestal', 'ai', 3, 3)];
  it('los Petardazos de los suyos no dañan a los suyos', () => {
    const state = hit(led('pizca', { board, state: { activePlayer: 'ai' } }), 'r', 'bomba');
    expect(get(state, 'amiga').currentHealth).toBe(CARD_BY_ID['acorazado-de-latas']!.health);
    const usual = hit(field({ faction: 'goblins', board, state: { activePlayer: 'ai' } }), 'r', 'bomba');
    expect(get(usual, 'amiga').currentHealth).toBe(CARD_BY_ID['acorazado-de-latas']!.health! - 2);
  });
  it('¡Todos Fuera! devuelve la unidad a la mano y hace 4 de daño alrededor, solo a enemigas', () => {
    const rich = [unit('sale', 'ingeniera-jefa', 'player', 3, 4), unit('amiga', 'acorazado-de-latas', 'player', 4, 4), unit('r', 'mamut-del-fiordo-sin-sol', 'ai', 3, 3)];
    const state = choose(power(led('pizca', { board: rich })), { pieceId: 'sale' });
    expect(find(state, 'sale')).toBeUndefined();
    expect(handIds(state)).toEqual(['ingeniera-jefa']);
    expect(get(state, 'r').currentHealth).toBe(CARD_BY_ID['mamut-del-fiordo-sin-sol']!.health! - 4);
    expect(get(state, 'amiga').currentHealth).toBe(CARD_BY_ID['acorazado-de-latas']!.health);
  });
});

describe('Inés de Luján, Maestra de Puentes', () => {
  it('para la Formación cuentan también las aliadas en diagonal, y solo con ella al mando', () => {
    const square = (key: LeaderKey, ...others: readonly (readonly [number, number])[]) => {
      const board = [unit('p', 'piquero-de-flandes', 'player', 4, 5), ...others.map(([x, y], index) => unit(`a${index}`, 'rodelero', 'player', x, y))];
      const base = led('ines', { board });
      const state = { ...base, players: { ...base.players, player: { ...base.players.player, commanderId: LEADER[key] } } };
      return formationActive(state, get(state, 'p'));
    };
    expect(square('ines', [4, 6], [5, 6])).toBe(true);
    expect(square('ines', [3, 4], [5, 4])).toBe(true);
    // A dos casillas en línea recta no hay puente que valga.
    expect(square('ines', [4, 6], [2, 5])).toBe(false);
    expect(square('ines', [5, 6])).toBe(false);
    expect(square('nara', [4, 6], [5, 6])).toBe(false);
  });
  it('las que están en Formación dan un paso más; las sueltas y las que no la tienen, no', () => {
    const board = [unit('p', 'piquero-de-flandes', 'player', 4, 5), unit('a', 'rodelero', 'player', 4, 6), unit('b', 'rodelero', 'player', 5, 6), unit('solo', 'piquero-de-flandes', 'player', 0, 6)];
    const state = led('ines', { board });
    const base = (id: string) => CARD_BY_ID[get(state, id).cardId]!.movement ?? 1;
    expect(['p', 'a', 'solo'].map((id) => reach(state, id) - base(id))).toEqual([1, 0, 0]);
  });
  it('Puente de Barcas mueve hasta tres unidades distintas hasta 2 casillas con escudo 2', () => {
    const board = [unit('a', 'rodelero', 'player', 1, 6), unit('b', 'rodelero', 'player', 4, 6)];
    let state = power(led('ines', { board }));
    state = choose(state, { pieceId: 'a', to: { x: 1, y: 4 } });
    expect(options(state)).toEqual(['b']);
    state = choose(state, { pieceId: 'b', to: { x: 4, y: 4 } });
    expect([shieldOf(state, 'a'), shieldOf(state, 'b')]).toEqual([2, 2]);
    expect(powerRefusal(led('ines'))).toMatch(/Necesitas una unidad/);
  });
});

describe('Ailikki, Zurcidora de Auroras', () => {
  it('el primer hechizo de cada turno da escudo 2 a la unidad con menos Vida', () => {
    const spell = 'verso-de-apertura';
    const board = [unit('fuerte', 'oso-otso', 'player', 3, 6), unit('debil', 'cazador-de-lapones', 'player', 5, 6), unit('r', 'oso-forestal', 'ai', 3, 2)];
    const start = led('ailikki', { board, hand: [spell, spell] });
    expect(start.players.player.runo).toBe(0);
    const target = refusal(start, castAction(start, spell)) ? 'debil' : undefined;
    const once = skipAll(cast(start, spell, target));
    expect(shieldOf(once, 'debil')).toBe(2);
    expect(shieldOf(once, 'fuerte')).toBe(0);
    expect(once.players.player.runo).toBeGreaterThan(0);
  });
  it('Puntada de Aurora intercambia dos aliadas, suma 3 de Runo y roba 1', () => {
    const board = [unit('a', 'oso-otso', 'player', 3, 6), unit('b', 'cazador-de-lapones', 'player', 5, 3)];
    const start = power(led('ailikki', { board }));
    expect(start.players.player.runo).toBe(3);
    expect(handIds(start)).toHaveLength(1);
    const state = choose(choose(start, { pieceId: 'a' }), { pieceId: 'b' });
    expect([get(state, 'a').position, get(state, 'b').position]).toEqual([{ x: 5, y: 3 }, { x: 3, y: 6 }]);
    expect(shieldOf(state, 'a')).toBe(0);
  });
});

describe('Velo, Mensajera de las Esporas', () => {
  const spore = 'hongos-guardian-del-micelio';
  it('cuando cae una unidad de la red, la más débil de esa red crece para siempre', () => {
    const board = [unit('cae', spore, 'player', 3, 4, { currentHealth: 1 }), unit('b', spore, 'player', 4, 4, { currentHealth: 2 }), unit('c', spore, 'player', 5, 4), unit('suelta', spore, 'player', 0, 7, { currentHealth: 1 }), unit('r', 'oso-forestal', 'ai', 3, 3)];
    const state = hit(led('velo', { board, state: { activePlayer: 'ai' } }), 'r', 'cae');
    expect(get(state, 'b').permanentAttackBonus).toBe(1);
    expect(get(state, 'c').permanentAttackBonus ?? 0).toBe(0);
    expect(get(state, 'suelta').permanentAttackBonus ?? 0).toBe(0);
  });
  it('El Vuelo de las Esporas une todas sus piezas hasta el final de su próximo turno', () => {
    const board = [unit('a', spore, 'player', 0, 7), unit('b', spore, 'player', 7, 5)];
    const before = led('velo', { board });
    expect(myceliumNetwork(before, get(before, 'a'))).toHaveLength(1);
    const state = power(before);
    const size = (match: MatchState) => myceliumNetwork(match, get(match, 'a')).length;
    expect([size(state), size(endTurn(state)), size(fullRound(state)), size(endTurn(fullRound(state)))]).toEqual([2, 2, 2, 1]);
    expect(powerRefusal(led('velo'))).toMatch(/Hongos/);
  });
});

describe('Sigrun, Escucha de las Vetas', () => {
  const gates = [{ id: 'g1', owner: 'player', position: { x: 3, y: 4 }, open: false }] as unknown as MatchState['gates'];
  it('con una enemiga junto a su puerta, escruta 1 y arropa a la más débil al empezar el turno', () => {
    const post = unit('mia', 'enanos-veterano-de-las-profundidades', 'player', 0, 7);
    const near = led('sigrun', { board: [post, unit('r', 'gran-muralla', 'ai', 7, 0), unit('s', 'oso-forestal', 'ai', 3, 3, { statuses: [{ kind: 'frozen', expiresOnTurn: 99 }] })], state: { gates, activePlayer: 'ai' }, player: { nexusHealth: 20 } });
    const alarmed = act(near, { type: 'end-turn', playerId: 'ai' });
    expect(shieldOf(alarmed, 'mia')).toBe(1);
    expect(pending(alarmed)).toMatchObject({ kind: 'scry', owner: 'player' });
    const calm = act(led('sigrun', { board: [post, unit('s', 'oso-forestal', 'ai', 0, 0)], state: { gates, activePlayer: 'ai' }, player: { nexusHealth: 20 } }), { type: 'end-turn', playerId: 'ai' });
    expect(shieldOf(calm, 'mia')).toBe(0);
    expect(pending(calm)).toBeUndefined();
  });
  it('La Galería Oculta saca a una unidad junto a su puerta con escudo 2', () => {
    const state = power(led('sigrun', { board: [unit('a', 'enanos-veterano-de-las-profundidades', 'player', 0, 7)], state: { gates } }));
    const done = choose(state, { pieceId: 'a', to: { x: 3, y: 3 } });
    expect(get(done, 'a').position).toEqual({ x: 3, y: 3 });
    expect(shieldOf(done, 'a')).toBe(2);
    expect(powerRefusal(led('sigrun', { board: [unit('a', 'enanos-veterano-de-las-profundidades', 'player', 0, 7)] }))).toMatch(/puertas/);
  });
});

describe('Ardea, Trazadora del Laberinto', () => {
  const runner = 'minotauros-caminante-del-laberinto';
  it('quien acaba junto a un muro o en el borde gana escudo 1 y +1 de Ataque este turno, una vez', () => {
    const board = [unit('a', runner, 'player', 1, 5), unit('b', runner, 'player', 6, 5), unit('c', runner, 'player', 3, 6)];
    const state = step(step(step(led('ardea', { board }), 'c', 3, 5), 'a', 0, 5), 'b', 7, 5);
    expect([get(state, 'c').attackModifier, get(state, 'a').attackModifier, get(state, 'b').attackModifier]).toEqual([0, 1, 0]);
    expect(['a', 'b', 'c'].map((id) => shieldOf(state, id))).toEqual([1, 0, 0]);
    expect(get(endTurn(state), 'a').attackModifier).toBe(0);
  });
  it('El Atajo deja atravesar obstáculos y piezas, con +1 Movimiento y contando como Carga', () => {
    const board = [unit('a', runner, 'player', 3, 6)];
    const state = led('ardea', { board, state: { terrain: [wall(3, 5)] } });
    const base = CARD_BY_ID[runner]!.movement ?? 1;
    expect(getValidMoves(state, 'a')).not.toContainEqual({ x: 3, y: 4 });
    const open = power(state);
    expect(reach(open, 'a')).toBe(base + 1);
    const moved = step(open, 'a', 3, 4);
    expect(get(moved, 'a').chargeOnTurn).toBe(moved.turn);
    expect(getValidMoves(open, 'a')).not.toContainEqual({ x: 3, y: 5 });
  });
});

describe('Kirr, Vigía del Risco', () => {
  it('Crías, Superdepredadores y voladoras tienen +1 Movimiento, y con un Nido escruta 1 al empezar', () => {
    const baby = 'cria-de-herbivoro';
    const board = [unit('cria', baby, 'player', 0, 6), unit('nido', 'nido-de-la-manada', 'player', 7, 7), unit('grande', 'demandasaurio-de-la-sierra', 'player', 4, 6),
      unit('rey', 'tiranosaurio-rex-el-ultimo-rey', 'player', 2, 4)];
    const state = led('kirr', { board });
    expect(reach(state, 'cria')).toBe((CARD_BY_ID[baby]!.movement ?? 1) + 1);
    expect(reach(state, 'grande')).toBe(CARD_BY_ID['demandasaurio-de-la-sierra']!.movement ?? 1);
    expect(reach(state, 'rey')).toBe(CARD_BY_ID['tiranosaurio-rex-el-ultimo-rey']!.movement! + 1);
    const rival = act(state, { type: 'end-turn', playerId: 'player' });
    expect(pending(act(rival, { type: 'end-turn', playerId: 'ai' }))).toMatchObject({ kind: 'scry', owner: 'player' });
  });
  it('Al Risco Más Alto abre los Nidos y hace crecer a las Crías', () => {
    const board = [unit('cria', 'cria-de-herbivoro', 'player', 0, 6), unit('nido', 'nido-de-la-manada', 'player', 4, 6)];
    const state = power(led('kirr', { board }));
    expect(get(state, 'cria').permanentAttackBonus).toBe(1);
    expect(state.board.length).toBeGreaterThan(2);
    expect(powerRefusal(led('kirr', { board: [unit('g', 'demandasaurio-de-la-sierra', 'player', 4, 6)] }))).toMatch(/Nido/);
  });
});

describe('Beltrán, Custodio de los Nombres', () => {
  const [first, second] = ['bran-pastor-de-robles', 'ser-aldric-escudo-de-la-puerta'];
  it('el primer Campeón suyo que cae cada turno deja 1 carta y 1 Gesta a otro; el segundo, nada', () => {
    const board = [unit('cae', first, 'player', 3, 4, { currentHealth: 1 }), unit('cae2', 'nefru-la-escriba-justa', 'player', 5, 4, { currentHealth: 1 }),
      unit('otro', second, 'player', 6, 6), unit('r', 'oso-forestal', 'ai', 3, 3), unit('s', 'oso-forestal', 'ai', 5, 3)];
    const state = hit(led('beltran', { board, state: { activePlayer: 'ai' } }), 'r', 'cae');
    // Con las mismas Gestas, hereda quien tiene más Vida.
    expect([get(state, 'otro').gestaCount ?? 0, get(state, 'cae2').gestaCount ?? 0, handIds(state).length]).toEqual([1, 0, 1]);
    const both = hit(state, 's', 'cae2');
    expect([get(both, 'otro').gestaCount, handIds(both).length]).toEqual([1, 1]);
  });
  it('Los Nombres en Voz Alta da 2 Gestas y escudo 3 a un Campeón que no sea Leyenda', () => {
    const board = [unit('a', first, 'player', 3, 6, { gestaCount: 1 }), unit('leyenda', second, 'player', 6, 6, { gestaCount: 3 })];
    const start = power(led('beltran', { board }));
    expect(options(start)).toEqual(['a']);
    const state = choose(start, { pieceId: 'a' });
    expect(get(state, 'a').gestaCount).toBe(3);
    expect(shieldOf(state, 'a')).toBe(3);
    expect(powerRefusal(led('beltran', { board: [unit('leyenda', second, 'player', 6, 6, { gestaCount: 3 })] }))).toMatch(/Leyenda/);
  });
});

describe('Nara, Cerrajera del Motín', () => {
  const thug = Object.values(CARD_BY_ID).find((card) => card.faction === 'grillete' && card.type === 'unit' && card.subtype === 'Secuaz' && !card.keywords.includes('impulse') && card.effects.length === 0)!;
  it('el primer Secuaz que juega cada turno puede moverse; el segundo, no', () => {
    const state = deploy(deploy(led('nara', { hand: [thug.id, thug.id] }), thug.id, 2), thug.id, 5);
    expect(getValidMoves(state, 'mano-0').length).toBeGreaterThan(0);
    expect(getValidMoves(state, 'mano-1')).toHaveLength(0);
  });
  it('La Celda Abierta pone una Proscrita barata junto a una enemiga y puede atacar ya', () => {
    const start = led('nara', { hand: [thug.id, 'oso-forestal'], board: [unit('r', 'oso-forestal', 'ai', 3, 2)] });
    const state = choose(power(start), { pieceId: 'mano-0', to: { x: 3, y: 3 } });
    expect(getValidAttacks(state, 'mano-0').pieceIds).toEqual(['r']);
    // Una Proscrita de coste 4 ya no cabe por la puerta de la celda.
    expect(powerRefusal(led('nara', { hand: ['ghul-mak-el-desertor-de-la-horda'], board: [unit('r', 'oso-forestal', 'ai', 3, 2)] }))).toMatch(/coste 3 o menos/);
    expect(powerRefusal(led('nara', { hand: ['oso-forestal'], board: [unit('r', 'oso-forestal', 'ai', 3, 2)] }))).toMatch(/Proscrita/);
  });
});

describe('Guardia prestada', () => {
  it.each([['enanos-ultima-linea', 'enanos', true], ['resistencia-del-tronco-joven', 'nature', false], ['forja-del-corazon-claro', 'alba', false]] as const)('%s protege en el turno del rival', (cardId, faction, forever) => {
    const state = cast(field({ faction, hand: [cardId], board: [unit('a', 'chacal-guardian', 'player', 3, 6)] }), cardId, 'a');
    const rival = endTurn(state);
    expect(hasGuard(rival, get(rival, 'a'))).toBe(true);
    const mine = endTurn(rival);
    expect(hasGuard(mine, get(mine, 'a'))).toBe(forever);
  });
});
