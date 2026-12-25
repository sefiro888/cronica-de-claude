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
    'flecha-de-brahma' as const,
    'rueda-que-gira' as const,
    'bendicion-del-rio' as const,
    'maya-el-espejismo' as const,
    'ofrenda-de-fuego' as const,
    'veneno-de-la-serpiente' as const,
    'karma' as const,
    'bendicion-de-los-mil-ojos' as const,
    'monzon' as const,
    'renacer-de-la-semilla-ambar' as const,
    'renacer-entre-humo-ambar' as const,
    'rueda-del-segundo-aliento' as const,
    'ultimo-giro-del-renacimiento' as const,
  ])('%s exige el coste impreso antes de aplicar descuentos', (id) => {
    const resources = table([id]).players.player.resources;
    const cost = kit.printedCost(id);
    const printed = CARD_BY_ID[id]!.cost;
    expect(planManaPayment(resources.slice(0, cost), printed).payable).toBe(true);
    if (cost) expect(planManaPayment(resources.slice(0, cost - 1), printed).payable).toBe(false);
  });

  it.each([
    'peregrino-del-ganges' as const,
    'guardian-de-la-puerta' as const,
    'tigresa-de-la-diosa' as const,
    'bailarina-de-los-cien-brazos' as const,
    'naga-del-pozo' as const,
    'asceta-de-la-ceniza' as const,
    'elefante-de-guerra' as const,
    'garuda-de-alas-de-sol' as const,
    'mono-saltarin' as const,
    'rakshasa-de-la-noche' as const,
    'arquero-del-arco-de-cuerno' as const,
    'vaca-de-la-abundancia' as const,
    'avatar-del-jabali' as const,
    'danzante-de-la-destruccion' as const,
    'nino-de-la-flauta' as const,
    'templo-de-la-rueda' as const,
    'pira-del-ghat' as const,
    'estanque-de-loto' as const,
    'puerta-de-los-leones' as const,
    'columna-del-edicto' as const,
    'montana-batida' as const,
    'anur-portador-de-cenizas' as const,
    'caballo-de-las-huellas-invertidas' as const,
    'ciervo-de-astas-renacidas' as const,
    'el-elefante-de-las-cicatrices-doradas' as const,
    'escarabajo-de-las-tres-mudas' as const,
    'grulla-del-tercer-amanecer' as const,
    'guardian-de-la-rueda-dorada' as const,
    'kiran-tejedor-de-ciclos' as const,
    'la-campana-del-renacer' as const,
    'la-polilla-de-la-segunda-luz' as const,
    'loto-de-las-dos-ausencias' as const,
    'mantis-del-loto-tardio' as const,
    'patio-de-las-mil-estaciones' as const,
    'pez-de-la-corriente-inversa' as const,
    'serpiente-ambar-del-renacer' as const,
    'tortuga-de-vidas-apiladas' as const,
  ])('%s cobra la Esencia impresa y respeta las casillas ocupadas', (id) => {
    const cost = kit.printedCost(id);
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
    expect(after.board.map(piece => piece.currentHealth)).toEqual([19, 19, 2]);
  });

  it("Monzón · distingue bandos y alcanza ambos extremos", () => {
    const id = 'monzon';
    const after = kit.cast(table([id], [enemy('a', 0, 0), enemy('b', 7, 7), kit.unit('c', 'oso-forestal', 'player', 5, 6, { currentHealth: 2 })]), id);
    expect(after.board.map(piece => piece.currentHealth)).toEqual([18, 18, 2]);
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

  it.each([
    ['estanque-de-loto', 2],
  ] as const)('%s cura solo al Nexo aliado al cerrar el turno', (id, amount) => {
    const before = table([], [kit.unit('origen', id, 'player', 3, 5)]);
    const after = kit.endTurn(before);
    expect(after.players.player.nexusHealth - before.players.player.nexusHealth).toBe(amount);
    expect(after.players.ai.nexusHealth).toBe(before.players.ai.nexusHealth);
  });
});
