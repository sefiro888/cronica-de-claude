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
    ['resaca-subita', 1] as const,
    ['corriente-de-fondo', 2] as const,
    ['abrazo-del-abismo', 2] as const,
    ['marea-viva', 3] as const,
    ['sal-en-la-herida', 1] as const,
    ['canto-de-la-sirena', 2] as const,
    ['naufragio', 3] as const,
    ['bendicion-de-la-luna', 2] as const,
    ['voragine', 5] as const,
    ['la-ola-que-devuelve-el-juramento', 4] as const,
    ['pleamar-entre-dos-pasos', 2] as const,
    ['red-de-las-corrientes-cruzadas', 3] as const,
  ])('%s exige el coste impreso antes de aplicar descuentos', (id, cost) => {
    const resources = table([id]).players.player.resources;
    const printed = CARD_BY_ID[id]!.cost;
    expect(planManaPayment(resources.slice(0, cost), printed).payable).toBe(true);
    if (cost) expect(planManaPayment(resources.slice(0, cost - 1), printed).payable).toBe(false);
  });

  it.each([
    ['pez-linterna', 1] as const,
    ['nadadora-de-arrecife', 2] as const,
    ['centinela-de-coral', 2] as const,
    ['lanzarredes', 2] as const,
    ['remora-oportunista', 1] as const,
    ['crustaceo-acorazado', 2] as const,
    ['heraldo-de-la-corriente', 3] as const,
    ['tejedora-de-algas', 2] as const,
    ['nautilo-blindado', 3] as const,
    ['ahogado-rencoroso', 2] as const,
    ['mensajera-de-espuma', 2] as const,
    ['arponera-de-la-fosa', 3] as const,
    ['coloso-de-marea', 5] as const,
    ['guardiana-del-faro', 3] as const,
    ['leviatan-de-las-simas', 6] as const,
    ['oraculo-de-las-mareas', 5] as const,
    ['arrecife-vivo', 2] as const,
    ['pozo-de-sal', 2] as const,
    ['faro-de-hueso', 3] as const,
    ['dique-de-nacar', 3] as const,
    ['altar-de-la-resaca', 4] as const,
    ['anguila-del-pozo-salado', 3] as const,
    ['atalaya-de-conchas-ante-la-pleamar', 3] as const,
    ['caballito-de-mar-del-arrecife', 2] as const,
    ['campana-del-arrecife-sumergido', 3] as const,
    ['cangrejo-del-faro-hundido', 3] as const,
    ['gaviota-de-la-ultima-ola', 2] as const,
    ['kael-el-buceador-de-las-simas', 3] as const,
    ['liron-el-cartografo-de-olas', 2] as const,
    ['medusa-de-las-luces-frias', 3] as const,
    ['muelle-de-los-caminos-de-espuma', 4] as const,
    ['orca-de-la-marea-profunda', 6] as const,
    ['pulpo-del-ancla-perdida', 4] as const,
    ['pulpo-del-remolino-paciente', 4] as const,
    ['ren-el-guardacostas-de-basalto', 4] as const,
    ['salmo-del-nautilo-errante', 2] as const,
    ['tiburon-del-canal-estrecho', 4] as const,
    ['tortuga-de-las-corrientes-cruzadas', 4] as const,
  ])('%s cobra la Esencia impresa y respeta las casillas ocupadas', (id, cost) => {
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
});
