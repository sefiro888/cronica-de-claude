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
    ['dar-cuerda', 1] as const,
    ['sobrecarga', 2] as const,
    ['linea-de-montaje', 2] as const,
    ['desguace', 2] as const,
    ['temple', 1] as const,
    ['plano-maestro', 3] as const,
    ['martillo-de-precision', 2] as const,
    ['horno-a-plena-carga', 5] as const,
    ['chispa-en-la-ultima-tuerca', 2] as const,
    ['ensamblaje-a-la-tercera-chispa', 4] as const,
    ['matriz-de-las-mil-piezas', 3] as const,
    ['vapor-bajo-la-boveda-de-hierro', 4] as const,
  ])('%s exige el coste impreso antes de aplicar descuentos', (id, cost) => {
    const resources = table([id]).players.player.resources;
    const printed = CARD_BY_ID[id]!.cost;
    expect(planManaPayment(resources.slice(0, cost), printed).payable).toBe(true);
    if (cost) expect(planManaPayment(resources.slice(0, cost - 1), printed).payable).toBe(false);
  });

  it.each([
    ['automata-de-taller', 1] as const,
    ['remachadora', 2] as const,
    ['capataz-del-gremio', 2] as const,
    ['carguero-oxidado', 2] as const,
    ['perforadora-de-vapor', 3] as const,
    ['ingeniera-de-campo', 2] as const,
    ['centinela-de-engranaje', 3] as const,
    ['martillo-automata', 3] as const,
    ['chatarrero', 1] as const,
    ['titan-de-cuerda', 4] as const,
    ['artillera-de-riel', 3] as const,
    ['coloso-de-la-fundicion', 6] as const,
    ['cronista-de-laton', 5] as const,
    ['soldadora-veterana', 2] as const,
    ['yunque-del-gremio', 2] as const,
    ['torre-de-vapor', 2] as const,
    ['taller-ambulante', 2] as const,
    ['fundicion', 3] as const,
    ['deposito-de-piezas', 2] as const,
    ['muralla-remachada', 3] as const,
    ['reloj-del-gremio', 4] as const,
    ['cadena-de-montaje', 3] as const,
    ['anden-de-los-automatismos', 3] as const,
    ['automata-grua-de-seis-patas', 4] as const,
    ['avispa-mecanica-de-laton', 2] as const,
    ['bram-el-operario-de-la-prensa', 2] as const,
    ['caldera-de-presion-vigilada', 3] as const,
    ['centinela-de-cobre-despierto', 3] as const,
    ['el-crisol-de-las-siete-aleaciones', 4] as const,
    ['escarabajo-de-relojeria', 1] as const,
    ['esfera-de-control-termico', 2] as const,
    ['ferron-el-maestro-de-los-ejes', 4] as const,
    ['lente-de-la-templadora', 3] as const,
    ['martillo-que-recuerda-el-golpe', 3] as const,
    ['orun-el-ajustador-de-engranajes', 2] as const,
    ['perro-de-guardia-a-cuerda', 2] as const,
    ['puente-de-remaches-y-vapor', 3] as const,
    ['tovar-el-relojero-del-horno', 4] as const,
  ])('%s cobra la Esencia impresa y respeta las casillas ocupadas', (id, cost) => {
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
});
