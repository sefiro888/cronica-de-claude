import { describe, expect, it } from 'vitest';
import { planManaPayment } from './mana';
import { CARD_BY_ID } from './cards';
import * as kit from './cardTestKit';
import { getValidMoves, getValidAttacks } from './engine';

const table = (hand: string[], board: ReturnType<typeof kit.unit>[] = []) => kit.field({
  faction: 'fury', hand: [...hand, 'oso-forestal'], board,
  // La mano de reserva y un comandante ajeno aíslan el texto de las pasivas por mano vacía.
  player: { commanderId: 'kaela-corazon-caldera', nexusHealth: 15 },
});
const enemy = (id: string, x: number, y: number, card = 'lancero-voluntario') => kit.unit(id, card, 'ai', x, y, { currentHealth: 20 });

describe('fury · cartas', () => {
  it.each([
    'lluvia-ceniza' as const,
    'pacto-ascuas' as const,
    'temblor-rojo' as const,
    'erupcion-volcanica' as const,
    'lanza-de-obsidiana' as const,
    'aliento-de-la-montana-despierta' as const,
    'cicatriz-de-fuego-vivo' as const,
    'lluvia-de-vidrio-volcanico' as const,
    'precio-de-la-ultima-brasa' as const,
    'pulso-del-corazon-de-piedra' as const,
  ])('%s exige el coste impreso antes de aplicar descuentos', (id) => {
    const resources = table([id]).players.player.resources;
    const cost = kit.printedCost(id);
    const printed = CARD_BY_ID[id]!.cost;
    expect(planManaPayment(resources.slice(0, cost), printed).payable).toBe(true);
    if (cost) expect(planManaPayment(resources.slice(0, cost - 1), printed).payable).toBe(false);
  });

  it.each([
    'sabueso-brasa' as const,
    'berserker-ignivoro' as const,
    'dragon-caldera' as const,
    'forja-carmesi' as const,
    'lancera-magma' as const,
    'fenix-pavesa' as const,
    'ariete-volcanico' as const,
    'altar-combustion' as const,
    'gigante-magma' as const,
    'draco-magma' as const,
    'infiltrado-volcanico' as const,
    'elemental-tormenta' as const,
    'coloso-de-escoria' as const,
    'pira-de-los-caidos' as const,
    'heraldo-de-la-ruina' as const,
    'alba-sobre-la-ciudad-de-carbon' as const,
    'avispon-del-horno-abierto' as const,
    'balthor-el-fogonero-sin-brazo' as const,
    'carnero-de-la-grieta' as const,
    'damas-el-minero-de-brasas' as const,
    'escorpion-de-la-colada-negra' as const,
    'galeria-del-horno-prohibido' as const,
    'koran-el-guardian-de-escoria' as const,
    'la-caldera-tras-la-batalla' as const,
    'mamut-de-ceniza-ardiente' as const,
    'saurio-de-escoria' as const,
    'serpiente-de-los-tubos-igneos' as const,
    'tortuga-del-crater-rojo' as const,
    'ulmo-el-apagafuegos' as const,
    'zorro-de-las-fumarolas' as const,
  ])('%s cobra la Esencia impresa y respeta las casillas ocupadas', (id) => {
    const cost = kit.printedCost(id);
    const state = table([id], [kit.unit('a', 'oso-forestal', 'player', 1, 7)]);
    expect(kit.refusal(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'mano-0', position: { x: 1, y: 7 } })).toBeDefined();
    const after = kit.deploy(state, id, 3);
    expect(after.players.player.resources.filter(source => source.exhausted)).toHaveLength(cost);
    expect(kit.get(after, 'mano-0').position).toEqual({ x: 3, y: 7 });
  });

  it("Fuente de Furia · entra lista y no se puede jugar otra este turno", () => {
    const id = 'fuente-furia';
    const after = kit.act(table([id, id]), { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-0' });
    expect(after.players.player.resources.at(-1)).toMatchObject({ cardId: id, exhausted: false });
    expect(kit.refusal(after, { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-1' })).toBeDefined();
  });

  it("Sabueso de Brasa · se mueve nada más entrar", () => {
    const id = 'sabueso-brasa';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Lluvia de Ceniza · requiere objetivo y daña a la elegida", () => {
    const id = 'lluvia-ceniza';
    const state = table([id], [enemy('a', 2, 3), enemy('b', 6, 3)]);
    expect(kit.refusal(state, kit.castAction(state, id))).toBeDefined();
    expect(kit.get(kit.cast(state, id, 'b'), 'b').currentHealth).toBe(18);
  });

  it("Lancera de Magma · se mueve nada más entrar", () => {
    const id = 'lancera-magma';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Temblor Rojo · requiere objetivo y daña a la elegida", () => {
    const id = 'temblor-rojo';
    const state = table([id], [enemy('a', 2, 3), enemy('b', 6, 3)]);
    expect(kit.refusal(state, kit.castAction(state, id))).toBeDefined();
    expect(kit.get(kit.cast(state, id, 'b'), 'b').currentHealth).toBe(17);
  });

  it("Draco de Magma · se mueve nada más entrar", () => {
    const id = 'draco-magma';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Infiltrado Volcánico · se mueve nada más entrar", () => {
    const id = 'infiltrado-volcanico';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Lanza de Obsidiana · requiere objetivo y daña a la elegida", () => {
    const id = 'lanza-de-obsidiana';
    const state = table([id], [enemy('a', 2, 3), enemy('b', 6, 3)]);
    expect(kit.refusal(state, kit.castAction(state, id))).toBeDefined();
    expect(kit.get(kit.cast(state, id, 'b'), 'b').currentHealth).toBe(15);
  });

  it("Heraldo de la Ruina · ataca nada más entrar", () => {
    const id = 'heraldo-de-la-ruina';
    const after = kit.deploy(table([id], [enemy('r', 3, 6)]), id, 3);
    expect(getValidAttacks(after, 'mano-0').pieceIds).toContain('r');
  });

  it("Aliento de la Montaña Despierta · distingue bandos y alcanza ambos extremos", () => {
    const id = 'aliento-de-la-montana-despierta';
    const after = kit.cast(table([id], [enemy('a', 0, 0), enemy('b', 7, 7), kit.unit('c', 'oso-forestal', 'player', 5, 6, { currentHealth: 2 })]), id);
    expect(after.board.map(piece => piece.currentHealth)).toEqual([17, 17, 2]);
  });

  it("Damas, Minero de Brasas · ofrece escrutar 2", () => {
    const id = 'damas-el-minero-de-brasas';
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', amount: 2 });
  });

  it("Zorro de las Fumarolas · se mueve nada más entrar", () => {
    const id = 'zorro-de-las-fumarolas';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Dragón · la muerte de una vecina no cancela el daño a las demás", () => {
    const id = 'dragon-caldera';
    const after = kit.deploy(table([id], [kit.unit('a', 'sabueso-brasa', 'player', 2, 7), enemy('b', 4, 7), enemy('c', 5, 7)]), id, 3);
    expect(kit.find(after, 'a')).toBeUndefined();
    expect(kit.get(after, 'b').currentHealth).toBe(18);
    expect(kit.get(after, 'c').currentHealth).toBe(20);
  });

  it("Kaela · Inflige 2 de daño a todas las unidades enemigas.", () => {
    const after = kit.act(kit.field({ faction: 'fury', player: { nexusHealth: 15, commanderId: 'kaela-corazon-caldera' }, board: [enemy('r', 4, 4)] }), { type: 'commander-power', playerId: 'player' });
    expect(kit.get(after, 'r').currentHealth).toBe(18);
  });

  it.each([
    ['damas-el-minero-de-brasas', 2],
  ] as const)('%s abre el escrutinio impreso al entrar', (id, amount) => {
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', owner: 'player', amount });
  });
});
