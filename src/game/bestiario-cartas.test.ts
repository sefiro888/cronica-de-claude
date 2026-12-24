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
    ['aliento-feroz', 2] as const,
    ['coraza-de-escamas', 2] as const,
    ['presa-debilitada', 3] as const,
    ['instinto-de-manada', 2] as const,
    ['aullido-que-paraliza', 2] as const,
    ['estampida', 3] as const,
    ['presagio-salvaje', 2] as const,
    ['sangre-antigua', 2] as const,
    ['terror-ancestral', 4] as const,
    ['estampida-del-valle-hondo', 4] as const,
    ['garra-que-abre-la-senda', 2] as const,
    ['rugido-entre-las-montanas', 3] as const,
    ['rugido-que-abre-la-senda', 2] as const,
  ])('%s exige el coste impreso antes de aplicar descuentos', (id, cost) => {
    const resources = table([id]).players.player.resources;
    const printed = CARD_BY_ID[id]!.cost;
    expect(planManaPayment(resources.slice(0, cost), printed).payable).toBe(true);
    if (cost) expect(planManaPayment(resources.slice(0, cost - 1), printed).payable).toBe(false);
  });

  it.each([
    ['chupacabras', 1] as const,
    ['yeti-de-la-cumbre', 2] as const,
    ['viborno-alado', 2] as const,
    ['manticora-del-desfiladero', 2] as const,
    ['esfinge-del-umbral', 2] as const,
    ['cancerbero', 3] as const,
    ['anzu-tormenta', 3] as const,
    ['roc-de-las-cumbres', 3] as const,
    ['simurgh-de-plumas-de-cobre', 3] as const,
    ['leon-de-piel-de-hierro', 3] as const,
    ['tarasca-del-rio', 4] as const,
    ['bakunawa', 4] as const,
    ['aspidoquelone', 4] as const,
    ['kraken-del-abismo', 5] as const,
    ['behemot', 6] as const,
    ['guarida-profunda', 3] as const,
    ['osario-de-huesos', 2] as const,
    ['nido-en-lo-alto', 2] as const,
    ['fosa-de-alimentacion', 2] as const,
    ['cueva-de-cria', 2] as const,
    ['osamenta-ancestral', 4] as const,
    ['aguila-de-las-gargantas-verdes', 3] as const,
    ['alce-de-las-siete-ramas', 4] as const,
    ['bisonte-del-trueno-terroso', 5] as const,
    ['brom-el-que-escucha-la-tierra', 2] as const,
    ['cocodrilo-del-fango-profundo', 4] as const,
    ['elefante-de-la-senda-hundida', 6] as const,
    ['guarida-del-corazon-salvaje', 3] as const,
    ['halcon-de-la-cascada-rota', 2] as const,
    ['jabalina-de-las-raices-torcidas', 2] as const,
    ['lobo-del-paso-de-piedra', 3] as const,
    ['oso-de-la-colina-partida', 5] as const,
    ['pantera-del-claro-negado', 3] as const,
    ['retorno-a-la-tierra-indomita', 4] as const,
    ['rinoceronte-de-las-gargantas', 4] as const,
    ['serpiente-del-rio-vivo', 3] as const,
    ['torak-rastreador-de-huellas', 3] as const,
  ])('%s cobra la Esencia impresa y respeta las casillas ocupadas', (id, cost) => {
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
});
