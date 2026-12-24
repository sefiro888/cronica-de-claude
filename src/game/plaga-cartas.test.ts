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
    ['mordisco-infeccioso', 2] as const,
    ['niebla-infecciosa', 2] as const,
    ['cuarentena', 2] as const,
    ['saqueo-de-tumbas', 2] as const,
    ['festin-de-carronia', 2] as const,
    ['ultimo-aliento', 3] as const,
    ['avalancha-podrida', 3] as const,
    ['resurreccion-forzada', 3] as const,
    ['plaga-que-no-cesa', 4] as const,
    ['cerrojo-roto-por-la-horda', 2] as const,
    ['eco-del-pulso-contagiado', 3] as const,
    ['marca-del-ultimo-contagio', 3] as const,
    ['marca-sobre-piedra-humeda', 1] as const,
    ['nube-de-las-tres-esporas', 4] as const,
  ])('%s exige el coste impreso antes de aplicar descuentos', (id, cost) => {
    const resources = table([id]).players.player.resources;
    const printed = CARD_BY_ID[id]!.cost;
    expect(planManaPayment(resources.slice(0, cost), printed).payable).toBe(true);
    if (cost) expect(planManaPayment(resources.slice(0, cost - 1), printed).payable).toBe(false);
  });

  it.each([
    ['mordedor-recien-alzado', 2] as const,
    ['zombi-contagiado', 1] as const,
    ['enjambre-de-moscas', 2] as const,
    ['paciente-en-cuarentena', 2] as const,
    ['enterrador-ciego', 1] as const,
    ['verdugo-podrido', 2] as const,
    ['fosa-comun-andante', 3] as const,
    ['nino-infectado', 2] as const,
    ['alguacil-reanimado', 3] as const,
    ['medica-de-la-peste', 3] as const,
    ['golem-de-carne-cosida', 4] as const,
    ['turba-devoradora', 3] as const,
    ['alcalde-caido', 5] as const,
    ['horda-sin-fin', 5] as const,
    ['titan-de-la-plaga', 6] as const,
    ['foso-comun', 3] as const,
    ['laboratorio-clandestino', 2] as const,
    ['campana-de-cuarentena', 2] as const,
    ['pozo-de-los-caidos', 2] as const,
    ['criadero-de-horda', 2] as const,
    ['monumento-a-la-plaga', 4] as const,
    ['arana-del-velo-febril', 2] as const,
    ['ciempies-del-foso-verde', 3] as const,
    ['cuervo-de-las-plumas-marchitas', 3] as const,
    ['drak-curandero-de-la-ultima-puerta', 3] as const,
    ['escarabajo-de-la-costra-verde', 2] as const,
    ['escarabajo-del-muro-enfermo', 2] as const,
    ['hongo-caminante-de-la-grieta', 4] as const,
    ['la-ultima-barrera-de-sal', 3] as const,
    ['murcielago-de-las-torres-huecas', 2] as const,
    ['orven-el-campanero-aislado', 3] as const,
    ['patio-de-los-pasos-ausentes', 4] as const,
    ['perro-del-umbral-sellado', 2] as const,
    ['polilla-de-la-luz-podrida', 2] as const,
    ['rata-de-la-campana-oxidada', 1] as const,
    ['sapo-de-la-charca-ciega', 3] as const,
  ])('%s cobra la Esencia impresa y respeta las casillas ocupadas', (id, cost) => {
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
    expect(after.board.map(piece => piece.currentHealth)).toEqual([17, 17, 2]);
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
});
