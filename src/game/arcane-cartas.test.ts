import { describe, expect, it } from 'vitest';
import { planManaPayment } from './mana';
import { CARD_BY_ID } from './cards';
import * as kit from './cardTestKit';

const table = (hand: string[], board: ReturnType<typeof kit.unit>[] = []) => kit.field({
  faction: 'arcane', hand: [...hand, 'oso-forestal'], board,
  // La mano de reserva y un comandante ajeno aíslan el texto de las pasivas por mano vacía.
  player: { commanderId: 'kaela-corazon-caldera', nexusHealth: 15 },
});
const enemy = (id: string, x: number, y: number, card = 'lancero-voluntario') => kit.unit(id, card, 'ai', x, y, { currentHealth: 20 });

describe('arcane · cartas', () => {
  it.each([
    ['prision-glacial', 2] as const,
    ['cometa-arcano', 5] as const,
    ['niebla-espejada', 3] as const,
    ['eco-cronomante', 2] as const,
    ['convergencia-astral', 3] as const,
    ['congelacion-rapida', 2] as const,
    ['destello-runico', 2] as const,
    ['silencio-prismatico', 2] as const,
    ['lluvia-de-prismas-mudos', 4] as const,
    ['refraccion-de-los-siete-rayos', 2] as const,
    ['teorema-de-los-espejos-frios', 3] as const,
  ])('%s exige el coste impreso antes de aplicar descuentos', (id, cost) => {
    const resources = table([id]).players.player.resources;
    const printed = CARD_BY_ID[id]!.cost;
    expect(planManaPayment(resources.slice(0, cost), printed).payable).toBe(true);
    if (cost) expect(planManaPayment(resources.slice(0, cost - 1), printed).payable).toBe(false);
  });

  it.each([
    ['centinela-cristal', 2] as const,
    ['tejedora-escarcha', 3] as const,
    ['torre-horizonte', 4] as const,
    ['duelista-prisma', 1] as const,
    ['golem-azur', 3] as const,
    ['archivo-viviente', 6] as const,
    ['dragon-escarcha', 6] as const,
    ['guardian-escarchado', 3] as const,
    ['mago-celestial', 4] as const,
    ['custodio-del-solsticio', 5] as const,
    ['garza-de-escarcha', 2] as const,
    ['biblioteca-sumergida', 3] as const,
    ['arana-de-escarcha-azul', 3] as const,
    ['archivo-de-ecuaciones-suspendidas', 4] as const,
    ['astrolabio-de-hielo-sin-norte', 3] as const,
    ['buho-del-prisma-nocturno', 3] as const,
    ['cangrejo-del-hielo-invertido', 2] as const,
    ['caracol-de-la-memoria-fria', 2] as const,
    ['elian-el-tallador-de-prismas', 4] as const,
    ['laberinto-cubico-del-abismo', 6] as const,
    ['libelula-de-las-siete-lentes', 2] as const,
    ['mantis-del-prisma-inverso', 3] as const,
    ['medusa-de-nieve-estelar', 5] as const,
    ['merek-el-lector-del-deshielo', 4] as const,
    ['orven-el-archivero-ciego', 4] as const,
    ['tiburon-del-cielo-fractal', 5] as const,
    ['torre-del-angulo-imposible', 5] as const,
    ['varik-el-cirujano-de-runas', 5] as const,
    ['zorro-de-cristal-boreal', 2] as const,
  ])('%s cobra la Esencia impresa y respeta las casillas ocupadas', (id, cost) => {
    const state = table([id], [kit.unit('a', 'oso-forestal', 'player', 1, 7)]);
    expect(kit.refusal(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'mano-0', position: { x: 1, y: 7 } })).toBeDefined();
    const after = kit.deploy(state, id, 3);
    expect(after.players.player.resources.filter(source => source.exhausted)).toHaveLength(cost);
    expect(kit.get(after, 'mano-0').position).toEqual({ x: 3, y: 7 });
  });

  it("Fuente Arcana · entra lista y no se puede jugar otra este turno", () => {
    const id = 'fuente-arcana';
    const after = kit.act(table([id, id]), { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-0' });
    expect(after.players.player.resources.at(-1)).toMatchObject({ cardId: id, exhausted: false });
    expect(kit.refusal(after, { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-1' })).toBeDefined();
  });

  it("Centinela de Cristal · ofrece escrutar 2", () => {
    const id = 'centinela-cristal';
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', amount: 2 });
  });

  it("Archivo Viviente · roba 2 al entrar", () => {
    const id = 'archivo-viviente';
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.handIds(after)).toHaveLength(3);
  });

  it("Destello Rúnico · requiere objetivo y daña a la elegida", () => {
    const id = 'destello-runico';
    const state = table([id], [enemy('a', 2, 3), enemy('b', 6, 3)]);
    expect(kit.refusal(state, kit.castAction(state, id))).toBeDefined();
    expect(kit.get(kit.cast(state, id, 'b'), 'b').currentHealth).toBe(18);
  });

  it("Garza de Escarcha · ofrece escrutar 1", () => {
    const id = 'garza-de-escarcha';
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', amount: 1 });
  });

  it("Astrolabio de Hielo sin Norte · ofrece escrutar 3", () => {
    const id = 'astrolabio-de-hielo-sin-norte';
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', amount: 3 });
  });

  it("Búho del Prisma Nocturno · ofrece escrutar 2", () => {
    const id = 'buho-del-prisma-nocturno';
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', amount: 2 });
  });

  it("Libélula de las Siete Lentes · ofrece escrutar 2", () => {
    const id = 'libelula-de-las-siete-lentes';
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', amount: 2 });
  });

  it("Merek el Lector del Deshielo · roba 1 al entrar", () => {
    const id = 'merek-el-lector-del-deshielo';
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.handIds(after)).toHaveLength(2);
  });

  it("Orven, Archivero Ciego · roba 1 al entrar", () => {
    const id = 'orven-el-archivero-ciego';
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.handIds(after)).toHaveLength(2);
  });
});
