import { describe, expect, it } from 'vitest';
import { planManaPayment } from './mana';
import { CARD_BY_ID } from './cards';
import * as kit from './cardTestKit';
import { getValidMoves, getValidAttacks } from './engine';

const table = (hand: string[], board: ReturnType<typeof kit.unit>[] = []) => kit.field({
  faction: 'marea', hand: [...hand, 'oso-forestal'], board,
  // La mano de reserva y un comandante ajeno aíslan el texto de las pasivas por mano vacía.
  player: { commanderId: 'kaela-corazon-caldera', nexusHealth: 15 },
});
const enemy = (id: string, x: number, y: number, card = 'lancero-voluntario') => kit.unit(id, card, 'ai', x, y, { currentHealth: 20 });

describe('marea · cartas', () => {
  it.each([
    'resaca-subita' as const,
    'corriente-de-fondo' as const,
    'abrazo-del-abismo' as const,
    'marea-viva' as const,
    'sal-en-la-herida' as const,
    'canto-de-la-sirena' as const,
    'naufragio' as const,
    'bendicion-de-la-luna' as const,
    'voragine' as const,
    'la-ola-que-devuelve-el-juramento' as const,
    'pleamar-entre-dos-pasos' as const,
    'red-de-las-corrientes-cruzadas' as const,
  ])('%s exige el coste impreso antes de aplicar descuentos', (id) => {
    const resources = table([id]).players.player.resources;
    const cost = kit.printedCost(id);
    const printed = CARD_BY_ID[id]!.cost;
    expect(planManaPayment(resources.slice(0, cost), printed).payable).toBe(true);
    if (cost) expect(planManaPayment(resources.slice(0, cost - 1), printed).payable).toBe(false);
  });

  it.each([
    'pez-linterna' as const,
    'nadadora-de-arrecife' as const,
    'centinela-de-coral' as const,
    'lanzarredes' as const,
    'remora-oportunista' as const,
    'crustaceo-acorazado' as const,
    'heraldo-de-la-corriente' as const,
    'tejedora-de-algas' as const,
    'nautilo-blindado' as const,
    'ahogado-rencoroso' as const,
    'mensajera-de-espuma' as const,
    'arponera-de-la-fosa' as const,
    'coloso-de-marea' as const,
    'guardiana-del-faro' as const,
    'leviatan-de-las-simas' as const,
    'oraculo-de-las-mareas' as const,
    'arrecife-vivo' as const,
    'pozo-de-sal' as const,
    'faro-de-hueso' as const,
    'dique-de-nacar' as const,
    'altar-de-la-resaca' as const,
    'anguila-del-pozo-salado' as const,
    'atalaya-de-conchas-ante-la-pleamar' as const,
    'caballito-de-mar-del-arrecife' as const,
    'campana-del-arrecife-sumergido' as const,
    'cangrejo-del-faro-hundido' as const,
    'gaviota-de-la-ultima-ola' as const,
    'kael-el-buceador-de-las-simas' as const,
    'liron-el-cartografo-de-olas' as const,
    'medusa-de-las-luces-frias' as const,
    'muelle-de-los-caminos-de-espuma' as const,
    'orca-de-la-marea-profunda' as const,
    'pulpo-del-ancla-perdida' as const,
    'pulpo-del-remolino-paciente' as const,
    'ren-el-guardacostas-de-basalto' as const,
    'salmo-del-nautilo-errante' as const,
    'tiburon-del-canal-estrecho' as const,
    'tortuga-de-las-corrientes-cruzadas' as const,
  ])('%s cobra la Esencia impresa y respeta las casillas ocupadas', (id) => {
    const cost = kit.printedCost(id);
    const state = table([id], [kit.unit('a', 'oso-forestal', 'player', 1, 7)]);
    expect(kit.refusal(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'mano-0', position: { x: 1, y: 7 } })).toBeDefined();
    const after = kit.deploy(state, id, 3);
    expect(after.players.player.resources.filter(source => source.exhausted)).toHaveLength(cost);
    expect(kit.get(after, 'mano-0').position).toEqual({ x: 3, y: 7 });
  });

  it("Fuente de Marea · entra lista y no se puede jugar otra este turno", () => {
    const id = 'fuente-marea';
    const after = kit.act(table([id, id]), { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-0' });
    expect(after.players.player.resources.at(-1)).toMatchObject({ cardId: id, exhausted: false });
    expect(kit.refusal(after, { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-1' })).toBeDefined();
  });

  it("Nadadora de Arrecife · se mueve nada más entrar", () => {
    const id = 'nadadora-de-arrecife';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Centinela de Coral · protege al otro objetivo adyacente", () => {
    const id = 'centinela-de-coral';
    const state = table([], [enemy('g', 2, 4, id), enemy('b', 4, 4), kit.unit('a', 'oso-forestal', 'player', 3, 4)]);
    expect(getValidAttacks(state, 'a').pieceIds).toEqual(['g']);
  });

  it("Rémora Oportunista · ataca nada más entrar", () => {
    const id = 'remora-oportunista';
    const after = kit.deploy(table([id], [enemy('r', 3, 6)]), id, 3);
    expect(getValidAttacks(after, 'mano-0').pieceIds).toContain('r');
  });

  it("Ahogado Rencoroso · se mueve nada más entrar", () => {
    const id = 'ahogado-rencoroso';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Abrazo del Abismo · requiere objetivo y daña a la elegida", () => {
    const id = 'abrazo-del-abismo';
    const state = table([id], [enemy('a', 2, 3), enemy('b', 6, 3)]);
    expect(kit.refusal(state, kit.castAction(state, id))).toBeDefined();
    expect(kit.get(kit.cast(state, id, 'b'), 'b').currentHealth).toBe(17);
  });

  it("Marea Viva · distingue bandos y alcanza ambos extremos", () => {
    const id = 'marea-viva';
    const after = kit.cast(table([id], [enemy('a', 0, 0), enemy('b', 7, 7), kit.unit('c', 'oso-forestal', 'player', 5, 6, { currentHealth: 2 })]), id);
    expect(after.board.map(piece => piece.currentHealth)).toEqual([18, 18, 2]);
  });

  it("Sal en la Herida · requiere objetivo y daña a la elegida", () => {
    const id = 'sal-en-la-herida';
    const state = table([id], [enemy('a', 2, 3), enemy('b', 6, 3)]);
    expect(kit.refusal(state, kit.castAction(state, id))).toBeDefined();
    expect(kit.get(kit.cast(state, id, 'b'), 'b').currentHealth).toBe(18);
  });

  it("Kael el Buceador de las Simas · se mueve nada más entrar", () => {
    const id = 'kael-el-buceador-de-las-simas';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Lirón el Cartógrafo de Olas · ofrece escrutar 1", () => {
    const id = 'liron-el-cartografo-de-olas';
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', amount: 1 });
  });

  it("Nerith · Empuja 1 casilla hacia atrás a todas las unidades enemigas y cura 3 a tu Nexo.", () => {
    const after = kit.act(kit.field({ faction: 'marea', player: { nexusHealth: 15, commanderId: 'nerith-voz-de-la-resaca' }, board: [enemy('r', 4, 4)] }), { type: 'commander-power', playerId: 'player' });
    expect(after.players.player.nexusHealth).toBe(18);
  });

  it.each([
    ['liron-el-cartografo-de-olas', 1],
  ] as const)('%s abre el escrutinio impreso al entrar', (id, amount) => {
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', owner: 'player', amount });
  });
});
