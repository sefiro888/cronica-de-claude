import { describe, expect, it } from 'vitest';
import { currentAttack } from './attack';
import { act, byCard, cast, choose, deploy, endTurn, field, find, get, handIds, hit, options, pending, refusal, shieldOf, step, unit } from './cardTestKit';
import type { FieldOptions } from './cardTestKit';
import { CARD_BY_ID } from './cards';
import type { BoardPiece, GateState, MatchState, PlayerId } from './types';

/** Los Enanos, carta a carta: cada prueba sale del TEXTO de la carta, no del código. */
const SPARE = 'enanos-coloso-de-las-puertas';
const enanos = ({ hand = [], player, ...options }: Omit<FieldOptions, 'faction'>) => field({ faction: 'enanos', ...options,
  player: { commanderId: 'kaela-voz-caldera', nexusHealth: 20, ...player }, hand: [...hand, SPARE] });
const mine = (id: string, cardId: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => unit(id, cardId, 'player', x, y, extra);
const foe = (id: string, cardId: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => unit(id, cardId, 'ai', x, y, extra);
const ally = (id: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => mine(id, 'oso-otso', x, y, extra);
const dummy = (id: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => foe(id, 'rodelero', x, y, { currentHealth: 30, ...extra });
const gate = (id: string, x: number, y: number, extra: Partial<GateState> = {}): GateState => ({ id, owner: 'player', open: false, position: { x, y }, ...extra });
const life = (state: MatchState, id: string) => get(state, id).currentHealth;
const drawn = (state: MatchState) => handIds(state).length - 1;
const nexus = (state: MatchState, id: PlayerId = 'player') => state.players[id].nexusHealth;
const nextTurn = (state: MatchState) => act(endTurn(state), { type: 'end-turn', playerId: 'ai' });
const toggle = (id: string) => ({ type: 'toggle-gate' as const, playerId: 'player' as const, gateId: id });
const closed = (state: MatchState) => (state.gates ?? []).filter((entry) => entry.owner === 'player' && !entry.open).length;
const OTSO = CARD_BY_ID['oso-otso']!;

describe('Enanos · puertas', () => {
  it.each([['enanos-cantero-del-porton', 1], ['caravana-enana-de-las-puertas-profundas', 1], ['puerta-de-bronce-entre-hielo-y-fuego', 1],
    ['enanos-coloso-de-las-puertas', 2], ['la-maestra-del-cerrojo-ancestral', 2], ['enanos-gran-puerta-profunda', 2]])('%s crea al entrar %i en casillas vacías adyacentes', (id, count) => {
    let state = deploy(enanos({ hand: [id], board: [ally('a', 2, 7)] }), id, 3);
    expect([...options(state)].sort()).toEqual(['3,6', '4,7']);
    for (const to of [{ x: 3, y: 6 }, { x: 4, y: 7 }].slice(0, count)) state = choose(state, { to });
    expect([id, closed(state), pending(state)]).toEqual([id, count, undefined]);
  });

  it.each([['enanos-vigia-de-las-murallas'], ['enanos-guardian-del-umbral'], ['enanos-lancero-del-pasadizo'], ['el-sabueso-de-la-puerta-oculta'], ['topo-de-la-puerta-baja']])(
    '%s: +1 junto a una puerta propia y cerrada; abierta, ajena o lejana no cuenta', (id) => {
      const bonus = (gates: readonly GateState[]) => {
        const state = enanos({ board: [mine('x', id, 3, 4)], state: { gates } });
        return currentAttack(state, get(state, 'x')) - CARD_BY_ID[id]!.attack!;
      };
      expect([bonus([gate('g', 4, 4)]), bonus([gate('g', 4, 4), gate('h', 2, 4)]), bonus([gate('g', 4, 4, { open: true })]),
        bonus([gate('g', 4, 4, { owner: 'ai' })]), bonus([gate('g', 0, 0)]), bonus([gate('g', 4, 5)])]).toEqual([1, 1, 0, 0, 0, 0]);
    });

  it.each([['enanos-defensor-de-los-ancestros'], ['enana-guardiana-del-farol-rojo'], ['oso-de-los-baluartes']])('%s: +1 con una puerta cerrada en cualquier sitio', (id) => {
    const bonus = (gates: readonly GateState[]) => {
      const state = enanos({ board: [mine('x', id, 3, 4)], state: { gates } });
      return currentAttack(state, get(state, 'x')) - CARD_BY_ID[id]!.attack!;
    };
    expect([bonus([gate('g', 0, 0)]), bonus([gate('g', 0, 0, { open: true })]), bonus([gate('g', 0, 0, { owner: 'ai' })])]).toEqual([1, 0, 0]);
  });

  it('Maestro de Llaves y la Maestra del Cerrojo: un cambio adicional por turno', () => {
    for (const id of ['enanos-maestro-de-llaves', 'la-maestra-del-cerrojo-ancestral']) {
      const plain = act(enanos({ board: [ally('a', 0, 0)], state: { gates: [gate('g', 4, 4)] } }), toggle('g'));
      expect(refusal(plain, toggle('g'))).toBeDefined();
      const twice = act(act(enanos({ board: [mine('x', id, 0, 4)], state: { gates: [gate('g', 4, 4)] } }), toggle('g')), toggle('g'));
      expect([id, twice.gates![0]!.open, refusal(twice, toggle('g')) !== undefined]).toEqual([id, false, true]);
    }
  });

  it('Umbral Abierto a Golpes y Abrir las Puertas: abren hasta 2 y dan +1 de Movimiento', () => {
    for (const id of ['umbral-abierto-a-golpes', 'enanos-abrir-las-puertas']) {
      let state = cast(enanos({ hand: [id], board: [ally('a', 0, 5)], state: { gates: [gate('g', 4, 4), gate('h', 5, 4), gate('i', 6, 4, { owner: 'ai' })] } }), id, 'a');
      while (pending(state)) state = choose(state, options(state)[0]!.includes(',') ? { to: { x: Number(options(state)[0]!.split(',')[0]), y: Number(options(state)[0]!.split(',')[1]) } } : { pieceId: options(state)[0]! });
      expect([id, closed(state), state.gates!.find((entry) => entry.id === 'i')!.open]).toEqual([id, 0, false]);
      expect(step(state, 'a', 0, 5 - (OTSO.movement ?? 1) - 1)).toBeDefined();
    }
  });

  it('Campanas del Derrumbe: 1 de daño a todas las enemigas y una puerta donde quieras', () => {
    const state = cast(enanos({ hand: ['campanas-del-derrumbe'], board: [dummy('a', 3, 3), dummy('b', 5, 3), ally('o', 3, 4)] }), 'campanas-del-derrumbe');
    expect([life(state, 'a'), life(state, 'b'), life(state, 'o')]).toEqual([29, 29, OTSO.health]);
    expect(closed(choose(state, { to: { x: 0, y: 4 } }))).toBe(1);
  });

  it('Juramento bajo la Roca: +1/+2 permanente, y roba solo junto a una puerta propia', () => {
    const swear = (gates: readonly GateState[]) => cast(enanos({ hand: ['juramento-bajo-la-roca'], board: [ally('a', 3, 4)], state: { gates } }), 'juramento-bajo-la-roca', 'a');
    const sworn = swear([gate('g', 4, 4)]);
    expect([get(sworn, 'a').attackModifier, life(sworn, 'a'), drawn(sworn), drawn(swear([])), drawn(swear([gate('g', 4, 4, { owner: 'ai' })]))]).toEqual([1, OTSO.health! + 2, 1, 0, 0]);
    expect(currentAttack(nextTurn(sworn), get(nextTurn(sworn), 'a'))).toBe(OTSO.attack! + 1);
  });

  it('Mapa de las Rampas Gemelas: mueve 1 casilla y da escudo 1', () => {
    const state = choose(cast(enanos({ hand: ['mapa-de-las-rampas-gemelas'], board: [ally('a', 3, 4)] }), 'mapa-de-las-rampas-gemelas', 'a'), { pieceId: 'a', to: { x: 3, y: 3 } });
    expect([get(state, 'a').position, shieldOf(state, 'a')]).toEqual([{ x: 3, y: 3 }, 1]);
  });
});

describe('Enanos · al entrar', () => {
  it('Archivera roba una estructura si queda alguna en el mazo', () => {
    const deck = ['oso-forestal', 'enanos-muralla-del-salon', 'oso-forestal'];
    expect(handIds(deploy(enanos({ hand: ['archivera-de-las-puertas-selladas'], deck }), 'archivera-de-las-puertas-selladas', 3))).toContain('enanos-muralla-del-salon');
    expect(drawn(deploy(enanos({ hand: ['archivera-de-las-puertas-selladas'], deck: ['oso-forestal'] }), 'archivera-de-las-puertas-selladas', 3))).toBe(0);
  });

  it('Guardián del Cuerno Roto: escudo 1 a otra aliada adyacente; Oso de los Baluartes, a sí mismo', () => {
    const horn = deploy(enanos({ hand: ['guardian-del-cuerno-roto'], board: [ally('a', 2, 7), ally('lejos', 6, 7)] }), 'guardian-del-cuerno-roto', 3);
    expect(options(horn)).toEqual(['a']);
    expect(shieldOf(choose(horn, { pieceId: 'a' }), 'a')).toBe(1);
    const bear = deploy(enanos({ hand: ['oso-de-los-baluartes'] }), 'oso-de-los-baluartes', 3);
    expect(shieldOf(bear, byCard(bear, 'oso-de-los-baluartes').instanceId)).toBe(1);
  });

  it('Vigía de la Ventisca: +1 solo cuando no está pegada a su objetivo', () => {
    const dealt = (y: number) => 30 - life(hit(enanos({ board: [mine('x', 'vigia-de-la-ventisca', 3, 5), dummy('d', 3, y)] }), 'x', 'd'), 'd');
    expect([dealt(4), dealt(3)]).toEqual([2, 3]);
  });
});

describe('Enanos · turno a turno', () => {
  it('Bastión y Bóveda: 1 al Nexo por puerta propia cerrada, con su tope', () => {
    const gates = [gate('g', 0, 0), gate('h', 1, 0), gate('i', 2, 0), gate('j', 4, 0, { owner: 'ai' })];
    const healed = (id: string, own: readonly GateState[]) => nexus(nextTurn(enanos({ board: [mine('x', id, 3, 6)], player: { nexusHealth: 10 }, state: { gates: own } }))) - 10;
    expect([healed('enanos-bastion-del-umbral', gates), healed('boveda-de-las-siete-llaves', gates), healed('boveda-de-las-siete-llaves', [gate('g', 0, 0, { open: true })])]).toEqual([2, 3, 0]);
    const vault = (own: readonly GateState[]) => pending(nextTurn(enanos({ board: [mine('x', 'boveda-de-las-siete-llaves', 3, 6)], state: { gates: own } })));
    expect([vault(gates)?.kind, vault(gates)?.remaining, vault([])]).toEqual(['scry', 1, undefined]);
  });

  it('Grieta de la Forja y Atalaya: 1 a la unidad enemiga más cercana, no a la estructura', () => {
    for (const id of ['grieta-de-la-forja', 'enanos-atalaya-de-piedra']) {
      const state = nextTurn(enanos({ board: [mine('x', id, 3, 6), foe('muro', 'torre-horizonte', 3, 5), dummy('cerca', 3, 3), dummy('lejos', 7, 0)] }));
      expect([id, life(state, 'cerca'), life(state, 'lejos'), life(state, 'muro')]).toEqual([id, 29, 30, CARD_BY_ID['torre-horizonte']!.resistance]);
      const tie = nextTurn(enanos({ board: [mine('x', id, 3, 6), dummy('a', 1, 6), dummy('b', 5, 6)] }));
      expect([id, [...options(tie)].sort()]).toEqual([id, ['a', 'b']]);
    }
  });

  it('Talladora de las Puertas y Martillo: 2 a la estructura más dañada', () => {
    for (const id of ['enana-talladora-de-las-puertas-profundas', 'martillo-del-ultimo-cantero']) {
      const state = nextTurn(enanos({ board: [mine('x', id, 3, 6), mine('a', 'enanos-gran-puerta-profunda', 5, 6, { currentHealth: 5, statuses: [{ kind: 'silenced', expiresOnTurn: 99 }] }), mine('b', 'enanos-muralla-del-salon', 1, 6, { currentHealth: 1 })] }));
      expect([id, life(state, 'a'), life(state, 'b')]).toEqual([id, 5, 3]);
    }
  });

  it('Puerta de Bronce: +1 de Movimiento a tus unidades cada turno, hasta que acaba', () => {
    const state = nextTurn(enanos({ board: [mine('x', 'puerta-de-bronce-entre-hielo-y-fuego', 0, 7), ally('a', 3, 6)] }));
    expect(get(state, 'a').movementModifier).toBe(-1);
    expect(get(endTurn(state), 'a').movementModifier ?? 0).toBe(0);
  });

  it('Pasadizo y Terrazas: la primera que mueves gana escudo 1; Terrazas cura 1 a la más herida al acabar', () => {
    for (const id of ['enanos-pasadizo-de-los-clanes', 'terrazas-del-ultimo-refugio']) {
      const start = enanos({ board: [mine('x', id, 0, 7), ally('a', 3, 6, { currentHealth: 1 }), ally('b', 5, 6, { currentHealth: 3 })] });
      const moved = step(step(start, 'b', 5, 5), 'a', 3, 5);
      expect([id, shieldOf(moved, 'b'), shieldOf(moved, 'a')]).toEqual([id, 1, 0]);
      expect(life(endTurn(moved), 'a')).toBe(id === 'terrazas-del-ultimo-refugio' ? 2 : 1);
    }
  });

  it('Brottor: la primera puerta de cada turno cura 1 al Nexo y da escudo 1 a las tuyas que tenga al lado', () => {
    const start = enanos({ hand: ['enanos-sellar-el-umbral', 'enanos-sellar-el-umbral'], player: { commanderId: 'brottor-guardian-del-umbral', nexusHealth: 10 }, board: [ally('a', 3, 6)] });
    const one = choose(cast(start, 'enanos-sellar-el-umbral'), { to: { x: 0, y: 4 } });
    const two = choose(cast(one, 'enanos-sellar-el-umbral'), { to: { x: 1, y: 4 } });
    expect([nexus(one), nexus(two), closed(two), find(two, 'a') !== undefined]).toEqual([11, 11, 2, true]);
    const beside = choose(cast(start, 'enanos-sellar-el-umbral'), { to: { x: 3, y: 5 } });
    expect([shieldOf(one, 'a'), shieldOf(beside, 'a')]).toEqual([0, 1]);
  });
});
