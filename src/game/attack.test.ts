import { describe, expect, it } from 'vitest';
import { currentAttack, isChallenge, standingAttack } from './attack';
import { CARD_BY_ID } from './cards';
import { cast, endTurn, field, find, get, hit, unit } from './cardTestKit';
import { previewAttackPiece } from './engine';
import type { BoardPiece, FactionId, MatchState } from './types';

/**
 * «Tiene +1 de Ataque mientras…»: la misma cifra en la ficha, al atacar, al
 * defenderse y en la previsión. Antes algunos bonos solo valían atacando.
 */
interface Case {
  readonly name: string;
  readonly card: string;
  readonly bonus: number;
  readonly faction: FactionId;
  readonly piece?: Partial<BoardPiece>;
  readonly board?: readonly BoardPiece[];
  readonly state?: Partial<MatchState>;
  readonly player?: Partial<MatchState['players']['player']>;
}
const mine = (id: string, cardId: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => unit(id, cardId, 'player', x, y, extra);
const foe = (id: string, cardId: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => unit(id, cardId, 'ai', x, y, extra);
const gate = (x: number, y: number): Partial<MatchState> => ({ gates: [{ id: 'puerta', owner: 'player', open: false, position: { x, y } }] as unknown as MatchState['gates'] });

const CASES: readonly Case[] = [
  { name: 'Enanos, junto a su puerta', faction: 'enanos', card: 'enanos-vigia-de-las-murallas', bonus: 1, state: gate(4, 4) },
  { name: 'Enanos, con una puerta en cualquier sitio', faction: 'enanos', card: 'enanos-defensor-de-los-ancestros', bonus: 1, state: gate(0, 7) },
  { name: 'Hongos, en una red de tres', faction: 'hongos', card: 'hongos-coloso-de-la-caverna', bonus: 2,
    board: [mine('h1', 'hongos-puente-de-filamentos', 4, 4), mine('h2', 'hongos-puente-de-filamentos', 5, 4)] },
  { name: 'Jade, con el Mandato', faction: 'jade', card: 'monje-de-la-montana', bonus: 2, state: { mandate: 'player' } },
  { name: 'Jade, con su General', faction: 'jade', card: 'oso-otso', bonus: 1, state: { mandate: 'player' }, board: [mine('g', 'general-de-los-mil-estandartes', 0, 7)] },
  { name: 'Plaga, con otra de la Horda', faction: 'plaga', card: 'fosa-comun-andante', bonus: 1, board: [mine('p', 'rata-de-la-campana-oxidada', 0, 7)] },
  { name: 'Fimbul, malherida', faction: 'fimbul', card: 'hroth-el-desafiante-del-hielo', bonus: 2, piece: { currentHealth: 1 } },
  { name: 'Alba, junto a un Escudero', faction: 'alba', card: 'kyros-el-que-salio-del-laberinto', bonus: 1, board: [mine('e', 'escudero-del-alba', 3, 5)] },
  { name: 'Grillete, Ghul-Mak con 6 de Infamia', faction: 'grillete', card: 'ghul-mak-el-desertor-de-la-horda', bonus: 1, player: { infamia: 6 } },
  { name: 'Orcos, con Trofeos', faction: 'orcos', card: 'ragh-el-maestro-de-picas', bonus: 1, player: { trophies: 3 } },
  { name: 'Kalevala, con Runos', faction: 'kalevala', card: 'oso-otso', bonus: 1, player: { runo: 3 } },
  { name: 'junto a quien debilita', faction: 'kalevala', card: 'oso-otso', bonus: -1, board: [foe('v', 'vieja-madre-del-agua', 2, 4)] },
];

const table = ({ faction, card, piece, board = [], state, player }: Case, turn: 'player' | 'ai'): MatchState => field({ faction,
  hand: ['oso-otso'], board: [mine('x', card, 3, 4, piece), foe('d', 'lancero-voluntario', 3, 3, { currentHealth: 40 }), ...board],
  player: { commanderId: 'kaela-voz-caldera', ...player }, state: { ...state, activePlayer: turn } });

describe('el Ataque de ahora', () => {
  it.each(CASES)('$name: igual en la ficha, al atacar y al defenderse', (entry) => {
    const expected = CARD_BY_ID[entry.card]!.attack! + entry.bonus;
    const attacking = table(entry, 'player');
    expect(currentAttack(attacking, get(attacking, 'x'))).toBe(expected);
    expect(40 - get(hit(attacking, 'x', 'd'), 'd').currentHealth).toBe(expected);
    const defending = table(entry, 'ai');
    expect(previewAttackPiece(defending, 'd', 'x')?.retaliationToAttacker).toBe(expected);
    expect(40 - get(hit(defending, 'd', 'x'), 'd').currentHealth).toBe(expected);
  });

  /**
   * `standingAttack` descarta deprisa a quien no mira la mesa ni tiene cerca a
   * nadie que dé o quite Ataque. Si una carta nueva lo hace y no está en sus
   * listas, aquí se nota: un Escudero en la otra punta, que no toca a nadie,
   * obliga a echar la cuenta entera y las dos cifras tienen que ser la misma.
   */
  const everyBonus = field({ faction: 'orcos', state: { ...gate(4, 4), mandate: 'player' },
    player: { commanderId: 'kaela-voz-caldera', trophies: 12, infamia: 12, runo: 4, sunCount: 9 } });
  const witness = foe('testigo', 'escudero-del-alba', 7, 0);
  const attackBeside = (subject: BoardPiece, ...others: readonly BoardPiece[]): readonly [number, number] => [
    standingAttack({ ...everyBonus, board: [subject, ...others] }, subject), standingAttack({ ...everyBonus, board: [subject, ...others, witness] }, subject)];

  it('el atajo no se deja a nadie que dé o quite Ataque a otra', () => {
    const subjects = ['oso-otso', 'vesna-la-que-apaga-velas', 'rufian-de-primera-linea', 'cisne-de-tuonela', 'hongos-corredor-del-estanque', 'zombi-contagiado',
      'enanos-heraldo-del-porton', 'jinete-de-jabali'].map((id) => mine('x', id, 3, 4));
    const wrong: string[] = [];
    for (const card of Object.values(CARD_BY_ID)) {
      if (card.type !== 'unit' && card.type !== 'structure') continue;
      for (const subject of subjects) for (const other of [mine('y', card.id, 3, 5), foe('y', card.id, 3, 3)]) {
        const [quick, whole] = attackBeside(subject, other);
        if (quick !== whole) wrong.push(`${card.name} junto a ${subject.cardId}: ${quick} y no ${whole}`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it('el atajo no se deja a nadie cuyo Ataque dependa de la mesa', () => {
    const wrong: string[] = [];
    for (const card of Object.values(CARD_BY_ID)) {
      if (card.type !== 'unit') continue;
      for (const extra of [{}, { currentHealth: 1 }, { grantedFormation: true as const }, { gesta: 9 }]) {
        const [quick, whole] = attackBeside(mine('x', card.id, 3, 4, extra), mine('a', 'oso-otso', 3, 5), mine('b', card.id, 2, 4), foe('c', 'oso-otso', 3, 3));
        if (quick !== whole) wrong.push(`${card.name}: ${quick} y no ${whole}`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it('en silencio se pierde lo propio; un aura silenciada deja de contar', () => {
    const silenced = { statuses: [{ kind: 'silenced' as const, expiresOnTurn: 9 }] };
    const monk = table({ ...CASES[3]!, piece: silenced }, 'player');
    expect(currentAttack(monk, get(monk, 'x'))).toBe(CARD_BY_ID['monje-de-la-montana']!.attack);
    const general = table({ ...CASES[4]!, board: [mine('g', 'general-de-los-mil-estandartes', 0, 7, silenced)] }, 'player');
    expect(currentAttack(general, get(general, 'x'))).toBe(4);
  });

  it('quien recibe primero un Golpe veloz y sigue en pie responde con el Furor que acaba de ganar', () => {
    const board = [mine('x', 'duelista-de-las-esporas', 3, 4, { currentHealth: 30 }), foe('d', 'hroth-el-desafiante-del-hielo', 3, 3)];
    const state = field({ faction: 'hongos', hand: ['oso-otso'], board, player: { commanderId: 'kaela-voz-caldera' } });
    const card = CARD_BY_ID['hroth-el-desafiante-del-hielo']!;
    const forecast = previewAttackPiece(state, 'x', 'd')!;
    expect(forecast.retaliationToAttacker).toBe(30 - get(hit(state, 'x', 'd'), 'x').currentHealth);
    expect(forecast.retaliationToAttacker).toBeGreaterThanOrEqual(card.attack!);
  });

  it('«la unidad con más Ataque» y el Desafío miran esa misma cifra', () => {
    const state = field({ faction: 'fimbul', hand: ['cometa-de-la-noche-eterna', 'oso-otso'], player: { commanderId: 'kaela-voz-caldera' }, rival: 'jade', state: { mandate: 'ai' },
      board: [mine('a', 'oso-otso', 3, 4), foe('monje', 'monje-de-la-montana', 3, 3), foe('b', 'lancero-voluntario', 5, 3)] });
    expect([currentAttack(state, get(state, 'monje')), currentAttack(state, get(state, 'b'))]).toEqual([CARD_BY_ID['monje-de-la-montana']!.attack! + 2, 3]);
    expect([isChallenge(state, get(state, 'a'), get(state, 'monje')), isChallenge({ ...state, mandate: undefined }, get(state, 'a'), get(state, 'monje'))]).toEqual([true, false]);
    const doom = Object.values(CARD_BY_ID).find((card) => card.type === 'instant' && card.effects.length === 1 && card.effects[0]?.kind === 'destroy-strongest-enemy')!;
    const slain = cast({ ...field({ faction: doom.faction, hand: [doom.id, 'oso-otso'], player: { commanderId: 'kaela-voz-caldera' }, rival: 'jade', board: state.board, state: { mandate: 'ai' } }) }, doom.id);
    expect([find(slain, 'monje'), find(slain, 'b') !== undefined]).toEqual([undefined, true]);
    expect(endTurn(slain).activePlayer).toBe('ai');
  });
});
