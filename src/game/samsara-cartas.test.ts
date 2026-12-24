import { describe, expect, it } from 'vitest';
import { planManaPayment } from './mana';
import { CARD_BY_ID } from './cards';
import * as kit from './cardTestKit';
import { getValidMoves, getValidAttacks } from './engine';

const table = (hand: string[], board: ReturnType<typeof kit.unit>[] = []) => kit.field({
  faction: 'samsara', hand: [...hand, 'oso-forestal'], board,
  // La mano de reserva y un comandante ajeno aíslan el texto de las pasivas por mano vacía.
  player: { commanderId: 'kaela-corazon-caldera', nexusHealth: 15 },
});
const enemy = (id: string, x: number, y: number, card = 'lancero-voluntario') => kit.unit(id, card, 'ai', x, y, { currentHealth: 20 });

describe('samsara · cartas', () => {
  it.each([
    ['flecha-de-brahma', 1] as const,
    ['rueda-que-gira', 3] as const,
    ['bendicion-del-rio', 2] as const,
    ['maya-el-espejismo', 2] as const,
    ['ofrenda-de-fuego', 2] as const,
    ['veneno-de-la-serpiente', 2] as const,
    ['karma', 4] as const,
    ['bendicion-de-los-mil-ojos', 2] as const,
    ['monzon', 3] as const,
    ['renacer-de-la-semilla-ambar', 2] as const,
    ['renacer-entre-humo-ambar', 3] as const,
    ['rueda-del-segundo-aliento', 4] as const,
    ['ultimo-giro-del-renacimiento', 7] as const,
  ])('%s exige el coste impreso antes de aplicar descuentos', (id, cost) => {
    const resources = table([id]).players.player.resources;
    const printed = CARD_BY_ID[id]!.cost;
    expect(planManaPayment(resources.slice(0, cost), printed).payable).toBe(true);
    if (cost) expect(planManaPayment(resources.slice(0, cost - 1), printed).payable).toBe(false);
  });

  it.each([
    ['peregrino-del-ganges', 1] as const,
    ['guardian-de-la-puerta', 2] as const,
    ['tigresa-de-la-diosa', 2] as const,
    ['bailarina-de-los-cien-brazos', 2] as const,
    ['naga-del-pozo', 2] as const,
    ['asceta-de-la-ceniza', 3] as const,
    ['elefante-de-guerra', 4] as const,
    ['garuda-de-alas-de-sol', 3] as const,
    ['mono-saltarin', 1] as const,
    ['rakshasa-de-la-noche', 4] as const,
    ['arquero-del-arco-de-cuerno', 2] as const,
    ['vaca-de-la-abundancia', 2] as const,
    ['avatar-del-jabali', 5] as const,
    ['danzante-de-la-destruccion', 6] as const,
    ['nino-de-la-flauta', 3] as const,
    ['templo-de-la-rueda', 3] as const,
    ['pira-del-ghat', 2] as const,
    ['estanque-de-loto', 2] as const,
    ['puerta-de-los-leones', 3] as const,
    ['columna-del-edicto', 2] as const,
    ['montana-batida', 4] as const,
    ['anur-portador-de-cenizas', 3] as const,
    ['caballo-de-las-huellas-invertidas', 4] as const,
    ['ciervo-de-astas-renacidas', 5] as const,
    ['el-elefante-de-las-cicatrices-doradas', 8] as const,
    ['escarabajo-de-las-tres-mudas', 3] as const,
    ['grulla-del-tercer-amanecer', 4] as const,
    ['guardian-de-la-rueda-dorada', 5] as const,
    ['kiran-tejedor-de-ciclos', 4] as const,
    ['la-campana-del-renacer', 4] as const,
    ['la-polilla-de-la-segunda-luz', 2] as const,
    ['loto-de-las-dos-ausencias', 3] as const,
    ['mantis-del-loto-tardio', 2] as const,
    ['patio-de-las-mil-estaciones', 4] as const,
    ['pez-de-la-corriente-inversa', 2] as const,
    ['serpiente-ambar-del-renacer', 4] as const,
    ['tortuga-de-vidas-apiladas', 4] as const,
  ])('%s cobra la Esencia impresa y respeta las casillas ocupadas', (id, cost) => {
    const state = table([id], [kit.unit('a', 'oso-forestal', 'player', 1, 7)]);
    expect(kit.refusal(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'mano-0', position: { x: 1, y: 7 } })).toBeDefined();
    const after = kit.deploy(state, id, 3);
    expect(after.players.player.resources.filter(source => source.exhausted)).toHaveLength(cost);
    expect(kit.get(after, 'mano-0').position).toEqual({ x: 3, y: 7 });
  });

  it("Fuente de Samsara · entra lista y no se puede jugar otra este turno", () => {
    const id = 'fuente-samsara';
    const after = kit.act(table([id, id]), { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-0' });
    expect(after.players.player.resources.at(-1)).toMatchObject({ cardId: id, exhausted: false });
    expect(kit.refusal(after, { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-1' })).toBeDefined();
  });

  it("Guardián de la Puerta · protege al otro objetivo adyacente", () => {
    const id = 'guardian-de-la-puerta';
    const state = table([], [enemy('g', 2, 4, id), enemy('b', 4, 4), kit.unit('a', 'oso-forestal', 'player', 3, 4)]);
    expect(getValidAttacks(state, 'a').pieceIds).toEqual(['g']);
  });

  it("Tigresa de la Diosa · se mueve nada más entrar", () => {
    const id = 'tigresa-de-la-diosa';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Mono Saltarín · se mueve nada más entrar", () => {
    const id = 'mono-saltarin';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Flecha de Brahma · requiere objetivo y daña a la elegida", () => {
    const id = 'flecha-de-brahma';
    const state = table([id], [enemy('a', 2, 3), enemy('b', 6, 3)]);
    expect(kit.refusal(state, kit.castAction(state, id))).toBeDefined();
    expect(kit.get(kit.cast(state, id, 'b'), 'b').currentHealth).toBe(16);
  });

  it("Ofrenda de Fuego · distingue bandos y alcanza ambos extremos", () => {
    const id = 'ofrenda-de-fuego';
    const after = kit.cast(table([id], [enemy('a', 0, 0), enemy('b', 7, 7), kit.unit('c', 'oso-forestal', 'player', 5, 6, { currentHealth: 2 })]), id);
    expect(after.board.map(piece => piece.currentHealth)).toEqual([18, 18, 2]);
  });

  it("Monzón · distingue bandos y alcanza ambos extremos", () => {
    const id = 'monzon';
    const after = kit.cast(table([id], [enemy('a', 0, 0), enemy('b', 7, 7), kit.unit('c', 'oso-forestal', 'player', 5, 6, { currentHealth: 2 })]), id);
    expect(after.board.map(piece => piece.currentHealth)).toEqual([17, 17, 2]);
  });

  it("Estanque de Loto · solo cura al cerrar tu turno y sin silencio", () => {
    const id = 'estanque-de-loto';
    const active = kit.unit('a', id, 'player', 3, 5);
    const muted = kit.unit('b', id, 'player', 2, 5, { statuses: [{ kind: 'silenced', expiresOnTurn: 9 }] });
    const after = kit.endTurn(table([], [active, muted]));
    expect(after.players.player.nexusHealth).toBe(17);
    expect(kit.endTurn(after).players.player.nexusHealth).toBe(17);
  });

  it("Puerta de los Leones · protege al otro objetivo adyacente", () => {
    const id = 'puerta-de-los-leones';
    const state = table([], [enemy('g', 2, 4, id), enemy('b', 4, 4), kit.unit('a', 'oso-forestal', 'player', 3, 4)]);
    expect(getValidAttacks(state, 'a').pieceIds).toEqual(['g']);
  });

  it("Caballo de las Huellas Invertidas · se mueve nada más entrar", () => {
    const id = 'caballo-de-las-huellas-invertidas';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Último Giro del Renacimiento · distingue bandos y alcanza ambos extremos", () => {
    const id = 'ultimo-giro-del-renacimiento';
    const after = kit.cast(table([id], [enemy('a', 0, 0), enemy('b', 7, 7), kit.unit('c', 'oso-forestal', 'player', 5, 6, { currentHealth: 2 })]), id);
    expect(after.board.map(piece => piece.currentHealth)).toEqual([17, 17, 2]);
  });
});
