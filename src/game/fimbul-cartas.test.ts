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
    'holmgang' as const,
    'martillo-que-vuelve' as const,
    'runa-de-la-victoria' as const,
    'hidromiel-de-la-poesia' as const,
    'invierno-de-fimbul' as const,
    'lanza-que-no-falla' as const,
    'juramento-del-anillo' as const,
    'niebla-de-niflheim' as const,
    'ocaso-de-los-dioses' as const,
    'el-contraataque-del-invierno' as const,
    'el-filo-tras-la-escarcha' as const,
    'embate-del-buey-almizclero' as const,
    'grieta-dorada-entre-carambanos' as const,
    'reto-bajo-el-cielo-de-hierro' as const,
    'runa-del-muro-de-viento' as const,
  ])('%s exige el coste impreso antes de aplicar descuentos', (id) => {
    const resources = table([id]).players.player.resources;
    const cost = kit.printedCost(id);
    const printed = CARD_BY_ID[id]!.cost;
    expect(planManaPayment(resources.slice(0, cost), printed).payable).toBe(true);
    if (cost) expect(planManaPayment(resources.slice(0, cost - 1), printed).payable).toBe(false);
  });

  it.each([
    'escudero-del-thing' as const,
    'doncella-escudo' as const,
    'cuervo-de-la-horca' as const,
    'berserker-de-piel-de-oso' as const,
    'skald-de-las-sagas' as const,
    'arquera-de-hielo' as const,
    'huscarle-del-rey' as const,
    'jinete-del-drakkar' as const,
    'draugr-del-tumulo' as const,
    'jarl-de-la-costa' as const,
    'herrero-de-los-enanos' as const,
    'lobo-de-fenrir' as const,
    'gigante-de-la-escarcha' as const,
    'valquiria-de-la-eleccion' as const,
    'serpiente-del-mundo' as const,
    'muro-de-escudos' as const,
    'salon-de-los-caidos' as const,
    'fresno-del-mundo' as const,
    'piedra-runica' as const,
    'fragua-de-los-enanos' as const,
    'barco-funerario' as const,
    'alce-de-las-astillas-de-hielo' as const,
    'bragi-rompehielos-bajo-el-hielo' as const,
    'cuervo-de-las-auroras-heridas' as const,
    'el-paso-imposible-del-fiordo' as const,
    'foca-de-los-hielos-negros' as const,
    'hroth-el-desafiante-del-hielo' as const,
    'lechuza-de-la-ultima-guardia' as const,
    'liebre-de-huellas-dobles' as const,
    'lobo-de-nieve-sobre-hielo-agrietado' as const,
    'mamut-del-fiordo-sin-sol' as const,
    'oso-del-lago-quebrado' as const,
    'rescoldo-bajo-hielo-negro' as const,
    'ulven-tallador-de-refugios' as const,
    'zorro-de-la-escarcha-furiosa' as const,
  ])('%s cobra la Esencia impresa y respeta las casillas ocupadas', (id) => {
    const cost = kit.printedCost(id);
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

  it.each([
    ['cuervo-de-la-horca', 1],
    ['lechuza-de-la-ultima-guardia', 1],
    ['liebre-de-huellas-dobles', 1],
  ] as const)('%s abre el escrutinio impreso al entrar', (id, amount) => {
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', owner: 'player', amount });
  });

  it.each([
    ['fresno-del-mundo', 2],
  ] as const)('%s cura solo al Nexo aliado al cerrar el turno', (id, amount) => {
    const before = table([], [kit.unit('origen', id, 'player', 3, 5)]);
    const after = kit.endTurn(before);
    expect(after.players.player.nexusHealth - before.players.player.nexusHealth).toBe(amount);
    expect(after.players.ai.nexusHealth).toBe(before.players.ai.nexusHealth);
  });

  it.each([
    ['fragua-de-los-enanos', 2],
  ] as const)('%s protege a la aliada herida al cerrar el turno', (id, amount) => {
    const before = table([], [kit.unit('origen', id, 'player', 3, 5), kit.unit('herida', 'oso-forestal', 'player', 0, 7, { currentHealth: 1 }), kit.unit('rival', 'oso-forestal', 'ai', 0, 0, { currentHealth: 1 })]);
    const after = kit.endTurn(before);
    expect(kit.shieldOf(after, 'herida')).toBe(amount);
    expect(kit.shieldOf(after, 'rival')).toBe(0);
  });
});
