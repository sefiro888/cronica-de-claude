import { describe, expect, it } from 'vitest';
import { planManaPayment } from './mana';
import { CARD_BY_ID } from './cards';
import * as kit from './cardTestKit';
import { getValidMoves, getValidAttacks } from './engine';

const table = (hand: string[], board: ReturnType<typeof kit.unit>[] = []) => kit.field({
  faction: 'bestiario', hand: [...hand, 'oso-forestal'], board,
  // La mano de reserva y un comandante ajeno aíslan el texto de las pasivas por mano vacía.
  player: { commanderId: 'kaela-corazon-caldera', nexusHealth: 15 },
});
const enemy = (id: string, x: number, y: number, card = 'lancero-voluntario') => kit.unit(id, card, 'ai', x, y, { currentHealth: 20 });

describe('bestiario · cartas', () => {
  it.each([
    'aliento-feroz' as const,
    'coraza-de-escamas' as const,
    'presa-debilitada' as const,
    'instinto-de-manada' as const,
    'aullido-que-paraliza' as const,
    'estampida' as const,
    'presagio-salvaje' as const,
    'sangre-antigua' as const,
    'terror-ancestral' as const,
    'estampida-del-valle-hondo' as const,
    'garra-que-abre-la-senda' as const,
    'rugido-entre-las-montanas' as const,
    'rugido-que-abre-la-senda' as const,
  ])('%s exige el coste impreso antes de aplicar descuentos', (id) => {
    const resources = table([id]).players.player.resources;
    const cost = kit.printedCost(id);
    const printed = CARD_BY_ID[id]!.cost;
    expect(planManaPayment(resources.slice(0, cost), printed).payable).toBe(true);
    if (cost) expect(planManaPayment(resources.slice(0, cost - 1), printed).payable).toBe(false);
  });

  it.each([
    'chupacabras' as const,
    'yeti-de-la-cumbre' as const,
    'viborno-alado' as const,
    'manticora-del-desfiladero' as const,
    'esfinge-del-umbral' as const,
    'cancerbero' as const,
    'anzu-tormenta' as const,
    'roc-de-las-cumbres' as const,
    'simurgh-de-plumas-de-cobre' as const,
    'leon-de-piel-de-hierro' as const,
    'tarasca-del-rio' as const,
    'bakunawa' as const,
    'aspidoquelone' as const,
    'kraken-del-abismo' as const,
    'behemot' as const,
    'guarida-profunda' as const,
    'osario-de-huesos' as const,
    'nido-en-lo-alto' as const,
    'fosa-de-alimentacion' as const,
    'cueva-de-cria' as const,
    'osamenta-ancestral' as const,
    'aguila-de-las-gargantas-verdes' as const,
    'alce-de-las-siete-ramas' as const,
    'bisonte-del-trueno-terroso' as const,
    'brom-el-que-escucha-la-tierra' as const,
    'cocodrilo-del-fango-profundo' as const,
    'elefante-de-la-senda-hundida' as const,
    'guarida-del-corazon-salvaje' as const,
    'halcon-de-la-cascada-rota' as const,
    'jabalina-de-las-raices-torcidas' as const,
    'lobo-del-paso-de-piedra' as const,
    'oso-de-la-colina-partida' as const,
    'pantera-del-claro-negado' as const,
    'retorno-a-la-tierra-indomita' as const,
    'rinoceronte-de-las-gargantas' as const,
    'serpiente-del-rio-vivo' as const,
    'torak-rastreador-de-huellas' as const,
  ])('%s cobra la Esencia impresa y respeta las casillas ocupadas', (id) => {
    const cost = kit.printedCost(id);
    const state = table([id], [kit.unit('a', 'oso-forestal', 'player', 1, 7)]);
    expect(kit.refusal(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'mano-0', position: { x: 1, y: 7 } })).toBeDefined();
    const after = kit.deploy(state, id, 3);
    expect(after.players.player.resources.filter(source => source.exhausted)).toHaveLength(cost);
    expect(kit.get(after, 'mano-0').position).toEqual({ x: 3, y: 7 });
  });

  it("Fuente de Bestiario · entra lista y no se puede jugar otra este turno", () => {
    const id = 'fuente-bestiario';
    const after = kit.act(table([id, id]), { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-0' });
    expect(after.players.player.resources.at(-1)).toMatchObject({ cardId: id, exhausted: false });
    expect(kit.refusal(after, { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-1' })).toBeDefined();
  });

  it("Chupacabras · se mueve nada más entrar", () => {
    const id = 'chupacabras';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Yeti de la Cumbre · protege al otro objetivo adyacente", () => {
    const id = 'yeti-de-la-cumbre';
    const state = table([], [enemy('g', 2, 4, id), enemy('b', 4, 4), kit.unit('a', 'oso-forestal', 'player', 3, 4)]);
    expect(getValidAttacks(state, 'a').pieceIds).toEqual(['g']);
  });

  it("Esfinge del Umbral · protege al otro objetivo adyacente", () => {
    const id = 'esfinge-del-umbral';
    const state = table([], [enemy('g', 2, 4, id), enemy('b', 4, 4), kit.unit('a', 'oso-forestal', 'player', 3, 4)]);
    expect(getValidAttacks(state, 'a').pieceIds).toEqual(['g']);
  });

  it("Cancerbero · protege al otro objetivo adyacente", () => {
    const id = 'cancerbero';
    const state = table([], [enemy('g', 2, 4, id), enemy('b', 4, 4), kit.unit('a', 'oso-forestal', 'player', 3, 4)]);
    expect(getValidAttacks(state, 'a').pieceIds).toEqual(['g']);
  });

  it("León de Piel de Hierro · ataca nada más entrar", () => {
    const id = 'leon-de-piel-de-hierro';
    const after = kit.deploy(table([id], [enemy('r', 3, 6)]), id, 3);
    expect(getValidAttacks(after, 'mano-0').pieceIds).toContain('r');
  });

  it("Aspidoquelone · protege al otro objetivo adyacente", () => {
    const id = 'aspidoquelone';
    const state = table([], [enemy('g', 2, 4, id), enemy('b', 4, 4), kit.unit('a', 'oso-forestal', 'player', 3, 4)]);
    expect(getValidAttacks(state, 'a').pieceIds).toEqual(['g']);
  });

  it("Aliento Feroz · requiere objetivo y daña a la elegida", () => {
    const id = 'aliento-feroz';
    const state = table([id], [enemy('a', 2, 3), enemy('b', 6, 3)]);
    expect(kit.refusal(state, kit.castAction(state, id))).toBeDefined();
    expect(kit.get(kit.cast(state, id, 'b'), 'b').currentHealth).toBe(16);
  });

  it("Estampida · distingue bandos y alcanza ambos extremos", () => {
    const id = 'estampida';
    const after = kit.cast(table([id], [enemy('a', 0, 0), enemy('b', 7, 7), kit.unit('c', 'oso-forestal', 'player', 5, 6, { currentHealth: 2 })]), id);
    expect(after.board.map(piece => piece.currentHealth)).toEqual([18, 18, 2]);
  });

  it("Guarida Profunda · protege al otro objetivo adyacente", () => {
    const id = 'guarida-profunda';
    const state = table([], [enemy('g', 2, 4, id), enemy('b', 4, 4), kit.unit('a', 'oso-forestal', 'player', 3, 4)]);
    expect(getValidAttacks(state, 'a').pieceIds).toEqual(['g']);
  });

  it("Osario de Huesos · solo cura al cerrar tu turno y sin silencio", () => {
    const id = 'osario-de-huesos';
    const active = kit.unit('a', id, 'player', 3, 5);
    const muted = kit.unit('b', id, 'player', 2, 5, { statuses: [{ kind: 'silenced', expiresOnTurn: 9 }] });
    const after = kit.endTurn(table([], [active, muted]));
    expect(after.players.player.nexusHealth).toBe(17);
    expect(kit.endTurn(after).players.player.nexusHealth).toBe(17);
  });

  it("Cueva de Cría · protege a la más frágil", () => {
    const id = 'cueva-de-cria';
    const after = kit.endTurn(table([], [kit.unit('a', id, 'player', 2, 5), kit.unit('b', 'oso-forestal', 'player', 4, 5, { currentHealth: 1 })]));
    expect(kit.shieldOf(after, 'b')).toBe(2);
  });

  it("Brom el Que Escucha la Tierra · ofrece escrutar 2", () => {
    const id = 'brom-el-que-escucha-la-tierra';
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', amount: 2 });
  });

  it("Pantera del Claro Negado · se mueve nada más entrar", () => {
    const id = 'pantera-del-claro-negado';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Vaelith · Inflige 6 de daño a la unidad enemiga con más Ataque y cura 6 a tu Nexo.", () => {
    const after = kit.act(kit.field({ faction: 'bestiario', player: { nexusHealth: 15, commanderId: 'vaelith-la-guardabestias' }, board: [enemy('r', 4, 4)] }), { type: 'commander-power', playerId: 'player' });
    expect(after.players.player.nexusHealth).toBe(21);
  });

  it.each([
    ['brom-el-que-escucha-la-tierra', 2],
  ] as const)('%s abre el escrutinio impreso al entrar', (id, amount) => {
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', owner: 'player', amount });
  });

  it.each([
    ['osario-de-huesos', 2],
  ] as const)('%s cura solo al Nexo aliado al cerrar el turno', (id, amount) => {
    const before = table([], [kit.unit('origen', id, 'player', 3, 5)]);
    const after = kit.endTurn(before);
    expect(after.players.player.nexusHealth - before.players.player.nexusHealth).toBe(amount);
    expect(after.players.ai.nexusHealth).toBe(before.players.ai.nexusHealth);
  });

  it.each([
    ['cueva-de-cria', 2],
  ] as const)('%s protege a la aliada herida al cerrar el turno', (id, amount) => {
    const before = table([], [kit.unit('origen', id, 'player', 3, 5), kit.unit('herida', 'oso-forestal', 'player', 0, 7, { currentHealth: 1 }), kit.unit('rival', 'oso-forestal', 'ai', 0, 0, { currentHealth: 1 })]);
    const after = kit.endTurn(before);
    expect(kit.shieldOf(after, 'herida')).toBe(amount);
    expect(kit.shieldOf(after, 'rival')).toBe(0);
  });
});
