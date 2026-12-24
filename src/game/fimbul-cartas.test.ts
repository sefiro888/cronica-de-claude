import { describe, expect, it } from 'vitest';
import { planManaPayment } from './mana';
import { CARD_BY_ID } from './cards';
import * as kit from './cardTestKit';
import { getValidMoves, getValidAttacks } from './engine';

const table = (hand: string[], board: ReturnType<typeof kit.unit>[] = []) => kit.field({
  faction: 'fimbul', hand: [...hand, 'oso-forestal'], board,
  // La mano de reserva y un comandante ajeno aíslan el texto de las pasivas por mano vacía.
  player: { commanderId: 'kaela-corazon-caldera', nexusHealth: 15 },
});
const enemy = (id: string, x: number, y: number, card = 'lancero-voluntario') => kit.unit(id, card, 'ai', x, y, { currentHealth: 20 });

describe('fimbul · cartas', () => {
  it.each([
    ['holmgang', 1] as const,
    ['martillo-que-vuelve', 2] as const,
    ['runa-de-la-victoria', 2] as const,
    ['hidromiel-de-la-poesia', 2] as const,
    ['invierno-de-fimbul', 3] as const,
    ['lanza-que-no-falla', 3] as const,
    ['juramento-del-anillo', 2] as const,
    ['niebla-de-niflheim', 2] as const,
    ['ocaso-de-los-dioses', 4] as const,
    ['el-contraataque-del-invierno', 4] as const,
    ['el-filo-tras-la-escarcha', 2] as const,
    ['embate-del-buey-almizclero', 3] as const,
    ['grieta-dorada-entre-carambanos', 3] as const,
    ['reto-bajo-el-cielo-de-hierro', 4] as const,
    ['runa-del-muro-de-viento', 3] as const,
  ])('%s exige el coste impreso antes de aplicar descuentos', (id, cost) => {
    const resources = table([id]).players.player.resources;
    const printed = CARD_BY_ID[id]!.cost;
    expect(planManaPayment(resources.slice(0, cost), printed).payable).toBe(true);
    if (cost) expect(planManaPayment(resources.slice(0, cost - 1), printed).payable).toBe(false);
  });

  it.each([
    ['escudero-del-thing', 2] as const,
    ['doncella-escudo', 2] as const,
    ['cuervo-de-la-horca', 1] as const,
    ['berserker-de-piel-de-oso', 2] as const,
    ['skald-de-las-sagas', 2] as const,
    ['arquera-de-hielo', 2] as const,
    ['huscarle-del-rey', 3] as const,
    ['jinete-del-drakkar', 2] as const,
    ['draugr-del-tumulo', 3] as const,
    ['jarl-de-la-costa', 3] as const,
    ['herrero-de-los-enanos', 3] as const,
    ['lobo-de-fenrir', 3] as const,
    ['gigante-de-la-escarcha', 5] as const,
    ['valquiria-de-la-eleccion', 3] as const,
    ['serpiente-del-mundo', 6] as const,
    ['muro-de-escudos', 3] as const,
    ['salon-de-los-caidos', 4] as const,
    ['fresno-del-mundo', 3] as const,
    ['piedra-runica', 2] as const,
    ['fragua-de-los-enanos', 2] as const,
    ['barco-funerario', 2] as const,
    ['alce-de-las-astillas-de-hielo', 4] as const,
    ['bragi-rompehielos-bajo-el-hielo', 5] as const,
    ['cuervo-de-las-auroras-heridas', 4] as const,
    ['el-paso-imposible-del-fiordo', 4] as const,
    ['foca-de-los-hielos-negros', 2] as const,
    ['hroth-el-desafiante-del-hielo', 5] as const,
    ['lechuza-de-la-ultima-guardia', 2] as const,
    ['liebre-de-huellas-dobles', 2] as const,
    ['lobo-de-nieve-sobre-hielo-agrietado', 4] as const,
    ['mamut-del-fiordo-sin-sol', 8] as const,
    ['oso-del-lago-quebrado', 5] as const,
    ['rescoldo-bajo-hielo-negro', 3] as const,
    ['ulven-tallador-de-refugios', 3] as const,
    ['zorro-de-la-escarcha-furiosa', 3] as const,
  ])('%s cobra la Esencia impresa y respeta las casillas ocupadas', (id, cost) => {
    const state = table([id], [kit.unit('a', 'oso-forestal', 'player', 1, 7)]);
    expect(kit.refusal(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'mano-0', position: { x: 1, y: 7 } })).toBeDefined();
    const after = kit.deploy(state, id, 3);
    expect(after.players.player.resources.filter(source => source.exhausted)).toHaveLength(cost);
    expect(kit.get(after, 'mano-0').position).toEqual({ x: 3, y: 7 });
  });

  it("Fuente de Fimbul · entra lista y no se puede jugar otra este turno", () => {
    const id = 'fuente-fimbul';
    const after = kit.act(table([id, id]), { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-0' });
    expect(after.players.player.resources.at(-1)).toMatchObject({ cardId: id, exhausted: false });
    expect(kit.refusal(after, { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-1' })).toBeDefined();
  });

  it("Escudero del Thing · protege al otro objetivo adyacente", () => {
    const id = 'escudero-del-thing';
    const state = table([], [enemy('g', 2, 4, id), enemy('b', 4, 4), kit.unit('a', 'oso-forestal', 'player', 3, 4)]);
    expect(getValidAttacks(state, 'a').pieceIds).toEqual(['g']);
  });

  it("Doncella Escudo · se mueve nada más entrar", () => {
    const id = 'doncella-escudo';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Cuervo de la Horca · ofrece escrutar 1", () => {
    const id = 'cuervo-de-la-horca';
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', amount: 1 });
  });

  it("Jinete del Drakkar · ataca nada más entrar", () => {
    const id = 'jinete-del-drakkar';
    const after = kit.deploy(table([id], [enemy('r', 3, 6)]), id, 3);
    expect(getValidAttacks(after, 'mano-0').pieceIds).toContain('r');
  });

  it("Lobo de Fenrir · se mueve nada más entrar", () => {
    const id = 'lobo-de-fenrir';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Martillo que Vuelve · requiere objetivo y daña a la elegida", () => {
    const id = 'martillo-que-vuelve';
    const state = table([id], [enemy('a', 2, 3), enemy('b', 6, 3)]);
    expect(kit.refusal(state, kit.castAction(state, id))).toBeDefined();
    expect(kit.get(kit.cast(state, id, 'b'), 'b').currentHealth).toBe(16);
  });

  it("Invierno de Fimbul · distingue bandos y alcanza ambos extremos", () => {
    const id = 'invierno-de-fimbul';
    const after = kit.cast(table([id], [enemy('a', 0, 0), enemy('b', 7, 7), kit.unit('c', 'oso-forestal', 'player', 5, 6, { currentHealth: 2 })]), id);
    expect(after.board.map(piece => piece.currentHealth)).toEqual([18, 18, 2]);
  });

  it("Muro de Escudos · protege al otro objetivo adyacente", () => {
    const id = 'muro-de-escudos';
    const state = table([], [enemy('g', 2, 4, id), enemy('b', 4, 4), kit.unit('a', 'oso-forestal', 'player', 3, 4)]);
    expect(getValidAttacks(state, 'a').pieceIds).toEqual(['g']);
  });

  it("Fresno del Mundo · solo cura al cerrar tu turno y sin silencio", () => {
    const id = 'fresno-del-mundo';
    const active = kit.unit('a', id, 'player', 3, 5);
    const muted = kit.unit('b', id, 'player', 2, 5, { statuses: [{ kind: 'silenced', expiresOnTurn: 9 }] });
    const after = kit.endTurn(table([], [active, muted]));
    expect(after.players.player.nexusHealth).toBe(17);
    expect(kit.endTurn(after).players.player.nexusHealth).toBe(17);
  });

  it("Fragua de los Enanos · protege a la más frágil", () => {
    const id = 'fragua-de-los-enanos';
    const after = kit.endTurn(table([], [kit.unit('a', id, 'player', 2, 5), kit.unit('b', 'oso-forestal', 'player', 4, 5, { currentHealth: 1 })]));
    expect(kit.shieldOf(after, 'b')).toBe(2);
  });

  it("Lechuza de la Última Guardia · ofrece escrutar 1", () => {
    const id = 'lechuza-de-la-ultima-guardia';
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', amount: 1 });
  });

  it("Liebre de Huellas Dobles · se mueve nada más entrar", () => {
    const id = 'liebre-de-huellas-dobles';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Liebre de Huellas Dobles · ofrece escrutar 1", () => {
    const id = 'liebre-de-huellas-dobles';
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', amount: 1 });
  });

  it("Lobo de Nieve sobre Hielo Agrietado · se mueve nada más entrar", () => {
    const id = 'lobo-de-nieve-sobre-hielo-agrietado';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Zorro de la Escarcha Furiosa · ataca nada más entrar", () => {
    const id = 'zorro-de-la-escarcha-furiosa';
    const after = kit.deploy(table([id], [enemy('r', 3, 6)]), id, 3);
    expect(getValidAttacks(after, 'mano-0').pieceIds).toContain('r');
  });
});
