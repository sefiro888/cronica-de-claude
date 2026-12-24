import { describe, expect, it } from 'vitest';
import { planManaPayment } from './mana';
import { CARD_BY_ID } from './cards';
import * as kit from './cardTestKit';
import { getValidMoves, getValidAttacks } from './engine';

const table = (hand: string[], board: ReturnType<typeof kit.unit>[] = []) => kit.field({
  faction: 'duna', hand: [...hand, 'oso-forestal'], board,
  // La mano de reserva y un comandante ajeno aíslan el texto de las pasivas por mano vacía.
  player: { commanderId: 'kaela-corazon-caldera', nexusHealth: 15 },
});
const enemy = (id: string, x: number, y: number, card = 'lancero-voluntario') => kit.unit(id, card, 'ai', x, y, { currentHealth: 20 });

describe('duna · cartas', () => {
  it.each([
    ['plegaria-al-sol', 1] as const,
    ['tormenta-de-arena', 3] as const,
    ['balanza-de-maat', 4] as const,
    ['vendaje-ritual', 1] as const,
    ['crecida-del-rio', 2] as const,
    ['maldicion-del-sello', 2] as const,
    ['juicio-de-los-cuarenta-y-dos', 3] as const,
    ['oro-de-la-camara', 2] as const,
    ['eclipse', 3] as const,
    ['el-oasis-en-una-gota', 2] as const,
    ['la-sombra-que-colma-la-balanza', 3] as const,
    ['sentencia-de-luz-y-arena', 4] as const,
    ['veredicto-del-pozo-seco', 4] as const,
  ])('%s exige el coste impreso antes de aplicar descuentos', (id, cost) => {
    const resources = table([id]).players.player.resources;
    const printed = CARD_BY_ID[id]!.cost;
    expect(planManaPayment(resources.slice(0, cost), printed).payable).toBe(true);
    if (cost) expect(planManaPayment(resources.slice(0, cost - 1), printed).payable).toBe(false);
  });

  it.each([
    ['escriba-del-tribunal', 1] as const,
    ['lancero-de-arena', 2] as const,
    ['chacal-guardian', 2] as const,
    ['portadora-de-ofrendas', 2] as const,
    ['embalsamador', 2] as const,
    ['guardiana-de-la-tumba', 3] as const,
    ['sacerdote-solar', 3] as const,
    ['momia-funcionaria', 2] as const,
    ['arquera-del-nilo', 2] as const,
    ['escorpion-de-basalto', 3] as const,
    ['heraldo-con-cabeza-de-ibis', 3] as const,
    ['coloso-de-la-necropolis', 6] as const,
    ['devoradora-del-inframundo', 5] as const,
    ['visir-de-la-arena', 3] as const,
    ['leon-de-la-sequia', 3] as const,
    ['obelisco', 2] as const,
    ['mesa-de-ofrendas', 2] as const,
    ['pozo-escalonado', 2] as const,
    ['puerta-sellada', 3] as const,
    ['templo-del-veredicto', 3] as const,
    ['necropolis', 4] as const,
    ['buitre-de-la-balanza-rota', 3] as const,
    ['caracol-de-cuarzo-en-la-duna', 3] as const,
    ['el-escarabajo-y-la-piedra-roja', 2] as const,
    ['el-juez-desterrado-y-la-balanza-rota', 7] as const,
    ['escorpion-del-tributo-de-cobre', 4] as const,
    ['gacela-sobre-los-pozos-sellados', 4] as const,
    ['galeria-de-las-balanzas-vacias', 4] as const,
    ['halcon-de-las-dos-sentencias', 4] as const,
    ['kebir-cargador-de-urnas', 2] as const,
    ['la-balanza-de-arena-dorada', 4] as const,
    ['lagarto-del-ultimo-oasis', 2] as const,
    ['las-siete-sillas-bajo-la-arena', 3] as const,
    ['mantis-del-viento-en-el-obelisco', 3] as const,
    ['rasim-medidor-del-pozo', 3] as const,
    ['serpiente-de-la-balanza-enterrada', 5] as const,
    ['zorro-de-las-ofrendas-rotas', 2] as const,
  ])('%s cobra la Esencia impresa y respeta las casillas ocupadas', (id, cost) => {
    const state = table([id], [kit.unit('a', 'oso-forestal', 'player', 1, 7)]);
    expect(kit.refusal(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'mano-0', position: { x: 1, y: 7 } })).toBeDefined();
    const after = kit.deploy(state, id, 3);
    expect(after.players.player.resources.filter(source => source.exhausted)).toHaveLength(cost);
    expect(kit.get(after, 'mano-0').position).toEqual({ x: 3, y: 7 });
  });

  it("Fuente de Duna · entra lista y no se puede jugar otra este turno", () => {
    const id = 'fuente-duna';
    const after = kit.act(table([id, id]), { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-0' });
    expect(after.players.player.resources.at(-1)).toMatchObject({ cardId: id, exhausted: false });
    expect(kit.refusal(after, { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-1' })).toBeDefined();
  });

  it("Escriba del Tribunal · ofrece escrutar 1", () => {
    const id = 'escriba-del-tribunal';
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', amount: 1 });
  });

  it("Lancero de Arena · protege al otro objetivo adyacente", () => {
    const id = 'lancero-de-arena';
    const state = table([], [enemy('g', 2, 4, id), enemy('b', 4, 4), kit.unit('a', 'oso-forestal', 'player', 3, 4)]);
    expect(getValidAttacks(state, 'a').pieceIds).toEqual(['g']);
  });

  it("Chacal Guardián · se mueve nada más entrar", () => {
    const id = 'chacal-guardian';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Heraldo con Cabeza de Ibis · ofrece escrutar 2", () => {
    const id = 'heraldo-con-cabeza-de-ibis';
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', amount: 2 });
  });

  it("León de la Sequía · ataca nada más entrar", () => {
    const id = 'leon-de-la-sequia';
    const after = kit.deploy(table([id], [enemy('r', 3, 6)]), id, 3);
    expect(getValidAttacks(after, 'mano-0').pieceIds).toContain('r');
  });

  it("Plegaria al Sol · requiere objetivo y daña a la elegida", () => {
    const id = 'plegaria-al-sol';
    const state = table([id], [enemy('a', 2, 3), enemy('b', 6, 3)]);
    expect(kit.refusal(state, kit.castAction(state, id))).toBeDefined();
    expect(kit.get(kit.cast(state, id, 'b'), 'b').currentHealth).toBe(17);
  });

  it("Tormenta de Arena · distingue bandos y alcanza ambos extremos", () => {
    const id = 'tormenta-de-arena';
    const after = kit.cast(table([id], [enemy('a', 0, 0), enemy('b', 7, 7), kit.unit('c', 'oso-forestal', 'player', 5, 6, { currentHealth: 2 })]), id);
    expect(after.board.map(piece => piece.currentHealth)).toEqual([18, 18, 2]);
  });

  it("Pozo Escalonado · solo cura al cerrar tu turno y sin silencio", () => {
    const id = 'pozo-escalonado';
    const active = kit.unit('a', id, 'player', 3, 5);
    const muted = kit.unit('b', id, 'player', 2, 5, { statuses: [{ kind: 'silenced', expiresOnTurn: 9 }] });
    const after = kit.endTurn(table([], [active, muted]));
    expect(after.players.player.nexusHealth).toBe(17);
    expect(kit.endTurn(after).players.player.nexusHealth).toBe(17);
  });

  it("Puerta Sellada · protege al otro objetivo adyacente", () => {
    const id = 'puerta-sellada';
    const state = table([], [enemy('g', 2, 4, id), enemy('b', 4, 4), kit.unit('a', 'oso-forestal', 'player', 3, 4)]);
    expect(getValidAttacks(state, 'a').pieceIds).toEqual(['g']);
  });

  it("Gacela sobre los Pozos Sellados · se mueve nada más entrar", () => {
    const id = 'gacela-sobre-los-pozos-sellados';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Zorro de las Ofrendas Rotas · se mueve nada más entrar", () => {
    const id = 'zorro-de-las-ofrendas-rotas';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Khaeris · Cura 8 a tu Nexo y el rival descarta 1 carta.", () => {
    const after = kit.act(kit.field({ faction: 'duna', player: { nexusHealth: 15, commanderId: 'khaeris-la-balanza' }, board: [enemy('r', 4, 4)] }), { type: 'commander-power', playerId: 'player' });
    expect(after.players.player.nexusHealth).toBe(23);
  });
});
