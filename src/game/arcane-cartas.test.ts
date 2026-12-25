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
    'prision-glacial' as const,
    'cometa-arcano' as const,
    'niebla-espejada' as const,
    'eco-cronomante' as const,
    'convergencia-astral' as const,
    'congelacion-rapida' as const,
    'destello-runico' as const,
    'silencio-prismatico' as const,
    'lluvia-de-prismas-mudos' as const,
    'refraccion-de-los-siete-rayos' as const,
    'teorema-de-los-espejos-frios' as const,
  ])('%s exige el coste impreso antes de aplicar descuentos', (id) => {
    const resources = table([id]).players.player.resources;
    const cost = kit.printedCost(id);
    const printed = CARD_BY_ID[id]!.cost;
    expect(planManaPayment(resources.slice(0, cost), printed).payable).toBe(true);
    if (cost) expect(planManaPayment(resources.slice(0, cost - 1), printed).payable).toBe(false);
  });

  it.each([
    'centinela-cristal' as const,
    'tejedora-escarcha' as const,
    'torre-horizonte' as const,
    'duelista-prisma' as const,
    'golem-azur' as const,
    'archivo-viviente' as const,
    'dragon-escarcha' as const,
    'guardian-escarchado' as const,
    'mago-celestial' as const,
    'custodio-del-solsticio' as const,
    'garza-de-escarcha' as const,
    'biblioteca-sumergida' as const,
    'arana-de-escarcha-azul' as const,
    'archivo-de-ecuaciones-suspendidas' as const,
    'astrolabio-de-hielo-sin-norte' as const,
    'buho-del-prisma-nocturno' as const,
    'cangrejo-del-hielo-invertido' as const,
    'caracol-de-la-memoria-fria' as const,
    'elian-el-tallador-de-prismas' as const,
    'laberinto-cubico-del-abismo' as const,
    'libelula-de-las-siete-lentes' as const,
    'mantis-del-prisma-inverso' as const,
    'medusa-de-nieve-estelar' as const,
    'merek-el-lector-del-deshielo' as const,
    'orven-el-archivero-ciego' as const,
    'tiburon-del-cielo-fractal' as const,
    'torre-del-angulo-imposible' as const,
    'varik-el-cirujano-de-runas' as const,
    'zorro-de-cristal-boreal' as const,
  ])('%s cobra la Esencia impresa y respeta las casillas ocupadas', (id) => {
    const cost = kit.printedCost(id);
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

  it.each([
    ['centinela-cristal', 2],
    ['garza-de-escarcha', 1],
    ['astrolabio-de-hielo-sin-norte', 3],
    ['buho-del-prisma-nocturno', 2],
    ['libelula-de-las-siete-lentes', 2],
  ] as const)('%s abre el escrutinio impreso al entrar', (id, amount) => {
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', owner: 'player', amount });
  });
});
