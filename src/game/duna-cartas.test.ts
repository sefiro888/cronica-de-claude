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
    'plegaria-al-sol' as const,
    'tormenta-de-arena' as const,
    'balanza-de-maat' as const,
    'vendaje-ritual' as const,
    'crecida-del-rio' as const,
    'maldicion-del-sello' as const,
    'juicio-de-los-cuarenta-y-dos' as const,
    'oro-de-la-camara' as const,
    'eclipse' as const,
    'el-oasis-en-una-gota' as const,
    'la-sombra-que-colma-la-balanza' as const,
    'sentencia-de-luz-y-arena' as const,
    'veredicto-del-pozo-seco' as const,
  ])('%s exige el coste impreso antes de aplicar descuentos', (id) => {
    const resources = table([id]).players.player.resources;
    const cost = kit.printedCost(id);
    const printed = CARD_BY_ID[id]!.cost;
    expect(planManaPayment(resources.slice(0, cost), printed).payable).toBe(true);
    if (cost) expect(planManaPayment(resources.slice(0, cost - 1), printed).payable).toBe(false);
  });

  it.each([
    'escriba-del-tribunal' as const,
    'lancero-de-arena' as const,
    'chacal-guardian' as const,
    'portadora-de-ofrendas' as const,
    'embalsamador' as const,
    'guardiana-de-la-tumba' as const,
    'sacerdote-solar' as const,
    'momia-funcionaria' as const,
    'arquera-del-nilo' as const,
    'escorpion-de-basalto' as const,
    'heraldo-con-cabeza-de-ibis' as const,
    'coloso-de-la-necropolis' as const,
    'devoradora-del-inframundo' as const,
    'visir-de-la-arena' as const,
    'leon-de-la-sequia' as const,
    'obelisco' as const,
    'mesa-de-ofrendas' as const,
    'pozo-escalonado' as const,
    'puerta-sellada' as const,
    'templo-del-veredicto' as const,
    'necropolis' as const,
    'buitre-de-la-balanza-rota' as const,
    'caracol-de-cuarzo-en-la-duna' as const,
    'el-escarabajo-y-la-piedra-roja' as const,
    'el-juez-desterrado-y-la-balanza-rota' as const,
    'escorpion-del-tributo-de-cobre' as const,
    'gacela-sobre-los-pozos-sellados' as const,
    'galeria-de-las-balanzas-vacias' as const,
    'halcon-de-las-dos-sentencias' as const,
    'kebir-cargador-de-urnas' as const,
    'la-balanza-de-arena-dorada' as const,
    'lagarto-del-ultimo-oasis' as const,
    'las-siete-sillas-bajo-la-arena' as const,
    'mantis-del-viento-en-el-obelisco' as const,
    'rasim-medidor-del-pozo' as const,
    'serpiente-de-la-balanza-enterrada' as const,
    'zorro-de-las-ofrendas-rotas' as const,
  ])('%s cobra la Esencia impresa y respeta las casillas ocupadas', (id) => {
    const cost = kit.printedCost(id);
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

  it.each([
    ['escriba-del-tribunal', 1],
    ['heraldo-con-cabeza-de-ibis', 2],
  ] as const)('%s abre el escrutinio impreso al entrar', (id, amount) => {
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', owner: 'player', amount });
  });

  it.each([
    ['pozo-escalonado', 2],
  ] as const)('%s cura solo al Nexo aliado al cerrar el turno', (id, amount) => {
    const before = table([], [kit.unit('origen', id, 'player', 3, 5)]);
    const after = kit.endTurn(before);
    expect(after.players.player.nexusHealth - before.players.player.nexusHealth).toBe(amount);
    expect(after.players.ai.nexusHealth).toBe(before.players.ai.nexusHealth);
  });
});
