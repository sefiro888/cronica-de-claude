import { describe, expect, it } from 'vitest';
import { planManaPayment } from './mana';
import { CARD_BY_ID } from './cards';
import * as kit from './cardTestKit';
import { getValidMoves, getValidAttacks } from './engine';

const table = (hand: string[], board: ReturnType<typeof kit.unit>[] = []) => kit.field({
  faction: 'sol', hand: [...hand, 'oso-forestal'], board,
  // La mano de reserva y un comandante ajeno aíslan el texto de las pasivas por mano vacía.
  player: { commanderId: 'kaela-corazon-caldera', nexusHealth: 15 },
});
const enemy = (id: string, x: number, y: number, card = 'lancero-voluntario') => kit.unit(id, card, 'ai', x, y, { currentHealth: 20 });

describe('sol · cartas', () => {
  it.each([
    ['corazon-ofrecido', 1] as const,
    ['lluvia-de-obsidiana', 3] as const,
    ['fuego-nuevo', 3] as const,
    ['sequia-del-quinto-sol', 2] as const,
    ['canto-de-guerra', 2] as const,
    ['espejo-humeante', 2] as const,
    ['plumas-de-quetzal', 2] as const,
    ['red-de-chinampas', 2] as const,
    ['cuenta-de-los-dias', 4] as const,
    ['calendario-que-pierde-un-dia', 3] as const,
    ['ceniza-del-cuarto-sol', 4] as const,
    ['cinco-rayos-un-solo-ocaso', 5] as const,
    ['eclipse-de-la-plaza-vacia', 3] as const,
    ['ofrenda-al-disco-incompleto', 2] as const,
  ])('%s exige el coste impreso antes de aplicar descuentos', (id, cost) => {
    const resources = table([id]).players.player.resources;
    const printed = CARD_BY_ID[id]!.cost;
    expect(planManaPayment(resources.slice(0, cost), printed).payable).toBe(true);
    if (cost) expect(planManaPayment(resources.slice(0, cost - 1), printed).payable).toBe(false);
  });

  it.each([
    ['cargador-de-tributo', 1] as const,
    ['guerrero-aguila', 2] as const,
    ['guerrero-jaguar', 2] as const,
    ['perro-guia-del-inframundo', 1] as const,
    ['arquero-de-chinampa', 2] as const,
    ['portador-del-cuchillo', 2] as const,
    ['tejedora-de-plumas', 2] as const,
    ['mensajero-de-obsidiana', 2] as const,
    ['sacerdote-del-templo-mayor', 3] as const,
    ['danzante-del-fuego-nuevo', 3] as const,
    ['colibri-del-sur', 3] as const,
    ['monolito-viviente', 4] as const,
    ['senora-de-la-falda-de-jade', 3] as const,
    ['serpiente-emplumada', 5] as const,
    ['tzitzimitl-estrella-caida', 6] as const,
    ['templo-mayor', 4] as const,
    ['piedra-del-sol', 3] as const,
    ['juego-de-pelota', 2] as const,
    ['muro-de-craneos', 3] as const,
    ['calzada-de-la-laguna', 2] as const,
    ['chinampa-flotante', 2] as const,
    ['armadillo-del-dia-que-falta', 2] as const,
    ['colibri-del-minuto-robado', 3] as const,
    ['condor-de-las-cinco-sombras', 4] as const,
    ['coyote-del-ultimo-calendario', 3] as const,
    ['cuenta-atras-del-disco', 3] as const,
    ['itzel-tallador-del-amanecer', 3] as const,
    ['jaguar-del-eclipse-parcial', 4] as const,
    ['murcielago-del-ocaso-ofrendado', 2] as const,
    ['nahui-guardian-del-quinto-dia', 4] as const,
    ['ocelote-de-las-gradas-vacias', 2] as const,
    ['piramide-de-los-cinco-horizontes', 5] as const,
    ['puerta-del-amanecer-prestado', 3] as const,
    ['serpiente-del-disco-hendido', 3] as const,
    ['tecuani-mensajero-del-eclipse', 3] as const,
    ['tortuga-del-sol-sumergido', 4] as const,
  ])('%s cobra la Esencia impresa y respeta las casillas ocupadas', (id, cost) => {
    const state = table([id], [kit.unit('a', 'oso-forestal', 'player', 1, 7)]);
    expect(kit.refusal(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'mano-0', position: { x: 1, y: 7 } })).toBeDefined();
    const after = kit.deploy(state, id, 3);
    expect(after.players.player.resources.filter(source => source.exhausted)).toHaveLength(cost);
    expect(kit.get(after, 'mano-0').position).toEqual({ x: 3, y: 7 });
  });

  it("Fuente de Sol · entra lista y no se puede jugar otra este turno", () => {
    const id = 'fuente-sol';
    const after = kit.act(table([id, id]), { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-0' });
    expect(after.players.player.resources.at(-1)).toMatchObject({ cardId: id, exhausted: false });
    expect(kit.refusal(after, { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-1' })).toBeDefined();
  });

  it("Guerrero Águila · se mueve nada más entrar", () => {
    const id = 'guerrero-aguila';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Guerrero Jaguar · protege al otro objetivo adyacente", () => {
    const id = 'guerrero-jaguar';
    const state = table([], [enemy('g', 2, 4, id), enemy('b', 4, 4), kit.unit('a', 'oso-forestal', 'player', 3, 4)]);
    expect(getValidAttacks(state, 'a').pieceIds).toEqual(['g']);
  });

  it("Perro Guía del Inframundo · se mueve nada más entrar", () => {
    const id = 'perro-guia-del-inframundo';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Tejedora de Plumas · protege a la más frágil", () => {
    const id = 'tejedora-de-plumas';
    const after = kit.endTurn(table([], [kit.unit('a', id, 'player', 2, 5), kit.unit('b', 'oso-forestal', 'player', 4, 5, { currentHealth: 1 })]));
    expect(kit.shieldOf(after, 'b')).toBe(2);
  });

  it("Mensajero de Obsidiana · ataca nada más entrar", () => {
    const id = 'mensajero-de-obsidiana';
    const after = kit.deploy(table([id], [enemy('r', 3, 6)]), id, 3);
    expect(getValidAttacks(after, 'mano-0').pieceIds).toContain('r');
  });

  it("Lluvia de Obsidiana · distingue bandos y alcanza ambos extremos", () => {
    const id = 'lluvia-de-obsidiana';
    const after = kit.cast(table([id], [enemy('a', 0, 0), enemy('b', 7, 7), kit.unit('c', 'oso-forestal', 'player', 5, 6, { currentHealth: 2 })]), id);
    expect(after.board.map(piece => piece.currentHealth)).toEqual([17, 17, 2]);
  });

  it("Muro de Cráneos · protege al otro objetivo adyacente", () => {
    const id = 'muro-de-craneos';
    const state = table([], [enemy('g', 2, 4, id), enemy('b', 4, 4), kit.unit('a', 'oso-forestal', 'player', 3, 4)]);
    expect(getValidAttacks(state, 'a').pieceIds).toEqual(['g']);
  });

  it("Calzada de la Laguna · solo cura al cerrar tu turno y sin silencio", () => {
    const id = 'calzada-de-la-laguna';
    const active = kit.unit('a', id, 'player', 3, 5);
    const muted = kit.unit('b', id, 'player', 2, 5, { statuses: [{ kind: 'silenced', expiresOnTurn: 9 }] });
    const after = kit.endTurn(table([], [active, muted]));
    expect(after.players.player.nexusHealth).toBe(17);
    expect(kit.endTurn(after).players.player.nexusHealth).toBe(17);
  });

  it("Ceniza del Cuarto Sol · distingue bandos y alcanza ambos extremos", () => {
    const id = 'ceniza-del-cuarto-sol';
    const after = kit.cast(table([id], [enemy('a', 0, 0), enemy('b', 7, 7), kit.unit('c', 'oso-forestal', 'player', 5, 6, { currentHealth: 2 })]), id);
    expect(after.board.map(piece => piece.currentHealth)).toEqual([18, 18, 2]);
  });

  it("Colibrí del Minuto Robado · ataca nada más entrar", () => {
    const id = 'colibri-del-minuto-robado';
    const after = kit.deploy(table([id], [enemy('r', 3, 6)]), id, 3);
    expect(getValidAttacks(after, 'mano-0').pieceIds).toContain('r');
  });

  it("Itzel Tallador del Amanecer · busca la estructura aunque no esté arriba", () => {
    const id = 'itzel-tallador-del-amanecer';
    const after = kit.deploy(kit.field({ faction: 'sol', hand: [id], deck: ['oso-forestal', 'altar-combustion'] }), id, 3);
    expect(kit.handIds(after)).toContain('altar-combustion');
  });

  it("Jaguar del Eclipse Parcial · se mueve nada más entrar", () => {
    const id = 'jaguar-del-eclipse-parcial';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Ocelote de las Gradas Vacías · se mueve nada más entrar", () => {
    const id = 'ocelote-de-las-gradas-vacias';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });
});
