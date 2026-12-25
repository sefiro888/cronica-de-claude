import { describe, expect, it } from 'vitest';
import { planManaPayment } from './mana';
import { CARD_BY_ID } from './cards';
import * as kit from './cardTestKit';
import { getValidAttacks } from './engine';

const table = (hand: string[], board: ReturnType<typeof kit.unit>[] = []) => kit.field({
  faction: 'forja', hand: [...hand, 'oso-forestal'], board,
  // La mano de reserva y un comandante ajeno aíslan el texto de las pasivas por mano vacía.
  player: { commanderId: 'kaela-corazon-caldera', nexusHealth: 15 },
});
const enemy = (id: string, x: number, y: number, card = 'lancero-voluntario') => kit.unit(id, card, 'ai', x, y, { currentHealth: 20 });

describe('forja · cartas', () => {
  it.each([
    'dar-cuerda' as const,
    'sobrecarga' as const,
    'linea-de-montaje' as const,
    'desguace' as const,
    'temple' as const,
    'plano-maestro' as const,
    'martillo-de-precision' as const,
    'horno-a-plena-carga' as const,
    'chispa-en-la-ultima-tuerca' as const,
    'ensamblaje-a-la-tercera-chispa' as const,
    'matriz-de-las-mil-piezas' as const,
    'vapor-bajo-la-boveda-de-hierro' as const,
  ])('%s exige el coste impreso antes de aplicar descuentos', (id) => {
    const resources = table([id]).players.player.resources;
    const cost = kit.printedCost(id);
    const printed = CARD_BY_ID[id]!.cost;
    expect(planManaPayment(resources.slice(0, cost), printed).payable).toBe(true);
    if (cost) expect(planManaPayment(resources.slice(0, cost - 1), printed).payable).toBe(false);
  });

  it.each([
    'automata-de-taller' as const,
    'remachadora' as const,
    'capataz-del-gremio' as const,
    'carguero-oxidado' as const,
    'perforadora-de-vapor' as const,
    'ingeniera-de-campo' as const,
    'centinela-de-engranaje' as const,
    'martillo-automata' as const,
    'chatarrero' as const,
    'titan-de-cuerda' as const,
    'artillera-de-riel' as const,
    'coloso-de-la-fundicion' as const,
    'cronista-de-laton' as const,
    'soldadora-veterana' as const,
    'yunque-del-gremio' as const,
    'torre-de-vapor' as const,
    'taller-ambulante' as const,
    'fundicion' as const,
    'deposito-de-piezas' as const,
    'muralla-remachada' as const,
    'reloj-del-gremio' as const,
    'cadena-de-montaje' as const,
    'anden-de-los-automatismos' as const,
    'automata-grua-de-seis-patas' as const,
    'avispa-mecanica-de-laton' as const,
    'bram-el-operario-de-la-prensa' as const,
    'caldera-de-presion-vigilada' as const,
    'centinela-de-cobre-despierto' as const,
    'el-crisol-de-las-siete-aleaciones' as const,
    'escarabajo-de-relojeria' as const,
    'esfera-de-control-termico' as const,
    'ferron-el-maestro-de-los-ejes' as const,
    'lente-de-la-templadora' as const,
    'martillo-que-recuerda-el-golpe' as const,
    'orun-el-ajustador-de-engranajes' as const,
    'perro-de-guardia-a-cuerda' as const,
    'puente-de-remaches-y-vapor' as const,
    'tovar-el-relojero-del-horno' as const,
  ])('%s cobra la Esencia impresa y respeta las casillas ocupadas', (id) => {
    const cost = kit.printedCost(id);
    const state = table([id], [kit.unit('a', 'oso-forestal', 'player', 1, 7)]);
    expect(kit.refusal(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'mano-0', position: { x: 1, y: 7 } })).toBeDefined();
    const after = kit.deploy(state, id, 3);
    expect(after.players.player.resources.filter(source => source.exhausted)).toHaveLength(cost);
    expect(kit.get(after, 'mano-0').position).toEqual({ x: 3, y: 7 });
  });

  it("Fuente de Forja · entra lista y no se puede jugar otra este turno", () => {
    const id = 'fuente-forja';
    const after = kit.act(table([id, id]), { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-0' });
    expect(after.players.player.resources.at(-1)).toMatchObject({ cardId: id, exhausted: false });
    expect(kit.refusal(after, { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-1' })).toBeDefined();
  });

  it("Carguero Oxidado · protege al otro objetivo adyacente", () => {
    const id = 'carguero-oxidado';
    const state = table([], [enemy('g', 2, 4, id), enemy('b', 4, 4), kit.unit('a', 'oso-forestal', 'player', 3, 4)]);
    expect(getValidAttacks(state, 'a').pieceIds).toEqual(['g']);
  });

  it("Ingeniera de Campo · ofrece escrutar 1", () => {
    const id = 'ingeniera-de-campo';
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', amount: 1 });
  });

  it("Sobrecarga · requiere objetivo y daña a la elegida", () => {
    const id = 'sobrecarga';
    const state = table([id], [enemy('a', 2, 3), enemy('b', 6, 3)]);
    expect(kit.refusal(state, kit.castAction(state, id))).toBeDefined();
    expect(kit.get(kit.cast(state, id, 'b'), 'b').currentHealth).toBe(16);
  });

  it("Horno a Plena Carga · distingue bandos y alcanza ambos extremos", () => {
    const id = 'horno-a-plena-carga';
    const after = kit.cast(table([id], [enemy('a', 0, 0), enemy('b', 7, 7), kit.unit('c', 'oso-forestal', 'player', 5, 6, { currentHealth: 2 })]), id);
    expect(after.board.map(piece => piece.currentHealth)).toEqual([17, 17, 2]);
  });

  it("Muralla Remachada · protege al otro objetivo adyacente", () => {
    const id = 'muralla-remachada';
    const state = table([], [enemy('g', 2, 4, id), enemy('b', 4, 4), kit.unit('a', 'oso-forestal', 'player', 3, 4)]);
    expect(getValidAttacks(state, 'a').pieceIds).toEqual(['g']);
  });

  it("Bram el Operario de la Prensa · ofrece escrutar 1", () => {
    const id = 'bram-el-operario-de-la-prensa';
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', amount: 1 });
  });

  it("Vapor Bajo la Bóveda de Hierro · distingue bandos y alcanza ambos extremos", () => {
    const id = 'vapor-bajo-la-boveda-de-hierro';
    const after = kit.cast(table([id], [enemy('a', 0, 0), enemy('b', 7, 7), kit.unit('c', 'oso-forestal', 'player', 5, 6, { currentHealth: 2 })]), id);
    expect(after.board.map(piece => piece.currentHealth)).toEqual([19, 19, 2]);
  });

  it.each([
    ['ingeniera-de-campo', 1],
    ['bram-el-operario-de-la-prensa', 1],
  ] as const)('%s abre el escrutinio impreso al entrar', (id, amount) => {
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', owner: 'player', amount });
  });
});
