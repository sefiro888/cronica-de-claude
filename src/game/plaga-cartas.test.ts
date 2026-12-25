import { describe, expect, it } from 'vitest';
import { planManaPayment } from './mana';
import { CARD_BY_ID } from './cards';
import * as kit from './cardTestKit';
import { getValidMoves, getValidAttacks } from './engine';

const table = (hand: string[], board: ReturnType<typeof kit.unit>[] = []) => kit.field({
  faction: 'plaga', hand: [...hand, 'oso-forestal'], board,
  // La mano de reserva y un comandante ajeno aíslan el texto de las pasivas por mano vacía.
  player: { commanderId: 'kaela-corazon-caldera', nexusHealth: 15 },
});
const enemy = (id: string, x: number, y: number, card = 'lancero-voluntario') => kit.unit(id, card, 'ai', x, y, { currentHealth: 20 });

describe('plaga · cartas', () => {
  it.each([
    'mordisco-infeccioso' as const,
    'niebla-infecciosa' as const,
    'cuarentena' as const,
    'saqueo-de-tumbas' as const,
    'festin-de-carronia' as const,
    'ultimo-aliento' as const,
    'avalancha-podrida' as const,
    'resurreccion-forzada' as const,
    'plaga-que-no-cesa' as const,
    'cerrojo-roto-por-la-horda' as const,
    'eco-del-pulso-contagiado' as const,
    'marca-del-ultimo-contagio' as const,
    'marca-sobre-piedra-humeda' as const,
    'nube-de-las-tres-esporas' as const,
  ])('%s exige el coste impreso antes de aplicar descuentos', (id) => {
    const resources = table([id]).players.player.resources;
    const cost = kit.printedCost(id);
    const printed = CARD_BY_ID[id]!.cost;
    expect(planManaPayment(resources.slice(0, cost), printed).payable).toBe(true);
    if (cost) expect(planManaPayment(resources.slice(0, cost - 1), printed).payable).toBe(false);
  });

  it.each([
    'mordedor-recien-alzado' as const,
    'zombi-contagiado' as const,
    'enjambre-de-moscas' as const,
    'paciente-en-cuarentena' as const,
    'enterrador-ciego' as const,
    'verdugo-podrido' as const,
    'fosa-comun-andante' as const,
    'nino-infectado' as const,
    'alguacil-reanimado' as const,
    'medica-de-la-peste' as const,
    'golem-de-carne-cosida' as const,
    'turba-devoradora' as const,
    'alcalde-caido' as const,
    'horda-sin-fin' as const,
    'titan-de-la-plaga' as const,
    'foso-comun' as const,
    'laboratorio-clandestino' as const,
    'campana-de-cuarentena' as const,
    'pozo-de-los-caidos' as const,
    'criadero-de-horda' as const,
    'monumento-a-la-plaga' as const,
    'arana-del-velo-febril' as const,
    'ciempies-del-foso-verde' as const,
    'cuervo-de-las-plumas-marchitas' as const,
    'drak-curandero-de-la-ultima-puerta' as const,
    'escarabajo-de-la-costra-verde' as const,
    'escarabajo-del-muro-enfermo' as const,
    'hongo-caminante-de-la-grieta' as const,
    'la-ultima-barrera-de-sal' as const,
    'murcielago-de-las-torres-huecas' as const,
    'orven-el-campanero-aislado' as const,
    'patio-de-los-pasos-ausentes' as const,
    'perro-del-umbral-sellado' as const,
    'polilla-de-la-luz-podrida' as const,
    'rata-de-la-campana-oxidada' as const,
    'sapo-de-la-charca-ciega' as const,
  ])('%s cobra la Esencia impresa y respeta las casillas ocupadas', (id) => {
    const cost = kit.printedCost(id);
    const state = table([id], [kit.unit('a', 'oso-forestal', 'player', 1, 7)]);
    expect(kit.refusal(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'mano-0', position: { x: 1, y: 7 } })).toBeDefined();
    const after = kit.deploy(state, id, 3);
    expect(after.players.player.resources.filter(source => source.exhausted)).toHaveLength(cost);
    expect(kit.get(after, 'mano-0').position).toEqual({ x: 3, y: 7 });
  });

  it("Fuente de Plaga · entra lista y no se puede jugar otra este turno", () => {
    const id = 'fuente-plaga';
    const after = kit.act(table([id, id]), { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-0' });
    expect(after.players.player.resources.at(-1)).toMatchObject({ cardId: id, exhausted: false });
    expect(kit.refusal(after, { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-1' })).toBeDefined();
  });

  it("Zombi Contagiado · se mueve nada más entrar", () => {
    const id = 'zombi-contagiado';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Enjambre de Moscas · ofrece escrutar 1", () => {
    const id = 'enjambre-de-moscas';
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', amount: 1 });
  });

  it("Paciente en Cuarentena · protege al otro objetivo adyacente", () => {
    const id = 'paciente-en-cuarentena';
    const state = table([], [enemy('g', 2, 4, id), enemy('b', 4, 4), kit.unit('a', 'oso-forestal', 'player', 3, 4)]);
    expect(getValidAttacks(state, 'a').pieceIds).toEqual(['g']);
  });

  it("Enterrador Ciego · ofrece escrutar 2", () => {
    const id = 'enterrador-ciego';
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', amount: 2 });
  });

  it("Alguacil Reanimado · ataca nada más entrar", () => {
    const id = 'alguacil-reanimado';
    const after = kit.deploy(table([id], [enemy('r', 3, 6)]), id, 3);
    expect(getValidAttacks(after, 'mano-0').pieceIds).toContain('r');
  });

  it("Avalancha Podrida · distingue bandos y alcanza ambos extremos", () => {
    const id = 'avalancha-podrida';
    const after = kit.cast(table([id], [enemy('a', 0, 0), enemy('b', 7, 7), kit.unit('c', 'oso-forestal', 'player', 5, 6, { currentHealth: 2 })]), id);
    expect(after.board.map(piece => piece.currentHealth)).toEqual([18, 18, 2]);
  });

  it("Foso Común · protege al otro objetivo adyacente", () => {
    const id = 'foso-comun';
    const state = table([], [enemy('g', 2, 4, id), enemy('b', 4, 4), kit.unit('a', 'oso-forestal', 'player', 3, 4)]);
    expect(getValidAttacks(state, 'a').pieceIds).toEqual(['g']);
  });

  it("Pozo de los Caídos · solo cura al cerrar tu turno y sin silencio", () => {
    const id = 'pozo-de-los-caidos';
    const active = kit.unit('a', id, 'player', 3, 5);
    const muted = kit.unit('b', id, 'player', 2, 5, { statuses: [{ kind: 'silenced', expiresOnTurn: 9 }] });
    const after = kit.endTurn(table([], [active, muted]));
    expect(after.players.player.nexusHealth).toBe(17);
    expect(kit.endTurn(after).players.player.nexusHealth).toBe(17);
  });

  it("Criadero de Horda · protege a la más frágil", () => {
    const id = 'criadero-de-horda';
    const after = kit.endTurn(table([], [kit.unit('a', id, 'player', 2, 5), kit.unit('b', 'oso-forestal', 'player', 4, 5, { currentHealth: 1 })]));
    expect(kit.shieldOf(after, 'b')).toBe(2);
  });

  it("Nube de las Tres Esporas · distingue bandos y alcanza ambos extremos", () => {
    const id = 'nube-de-las-tres-esporas';
    const after = kit.cast(table([id], [enemy('a', 0, 0), enemy('b', 7, 7), kit.unit('c', 'oso-forestal', 'player', 5, 6, { currentHealth: 2 })]), id);
    expect(after.board.map(piece => piece.currentHealth)).toEqual([19, 19, 2]);
  });

  it.each([
    ['enjambre-de-moscas', 1],
    ['enterrador-ciego', 2],
  ] as const)('%s abre el escrutinio impreso al entrar', (id, amount) => {
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', owner: 'player', amount });
  });

  it.each([
    ['pozo-de-los-caidos', 2],
  ] as const)('%s cura solo al Nexo aliado al cerrar el turno', (id, amount) => {
    const before = table([], [kit.unit('origen', id, 'player', 3, 5)]);
    const after = kit.endTurn(before);
    expect(after.players.player.nexusHealth - before.players.player.nexusHealth).toBe(amount);
    expect(after.players.ai.nexusHealth).toBe(before.players.ai.nexusHealth);
  });

  it.each([
    ['criadero-de-horda', 2],
  ] as const)('%s protege a la aliada herida al cerrar el turno', (id, amount) => {
    const before = table([], [kit.unit('origen', id, 'player', 3, 5), kit.unit('herida', 'oso-forestal', 'player', 0, 7, { currentHealth: 1 }), kit.unit('rival', 'oso-forestal', 'ai', 0, 0, { currentHealth: 1 })]);
    const after = kit.endTurn(before);
    expect(kit.shieldOf(after, 'herida')).toBe(amount);
    expect(kit.shieldOf(after, 'rival')).toBe(0);
  });

  it.each([
    ['saqueo-de-tumbas', 2],
  ] as const)('%s roba las primeras cartas del mazo en orden', (id, amount) => {
    const before = table([id]);
    const after = kit.cast(before, id);
    expect(kit.handIds(after)).toEqual([...kit.handIds(before).slice(1), ...before.players.player.deck.slice(0, amount).map(card => card.cardId)]);
  });
});
