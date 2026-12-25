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
    'corazon-ofrecido' as const,
    'lluvia-de-obsidiana' as const,
    'fuego-nuevo' as const,
    'sequia-del-quinto-sol' as const,
    'canto-de-guerra' as const,
    'espejo-humeante' as const,
    'plumas-de-quetzal' as const,
    'red-de-chinampas' as const,
    'cuenta-de-los-dias' as const,
    'calendario-que-pierde-un-dia' as const,
    'ceniza-del-cuarto-sol' as const,
    'cinco-rayos-un-solo-ocaso' as const,
    'eclipse-de-la-plaza-vacia' as const,
    'ofrenda-al-disco-incompleto' as const,
  ])('%s exige el coste impreso antes de aplicar descuentos', (id) => {
    const resources = table([id]).players.player.resources;
    const cost = kit.printedCost(id);
    const printed = CARD_BY_ID[id]!.cost;
    expect(planManaPayment(resources.slice(0, cost), printed).payable).toBe(true);
    if (cost) expect(planManaPayment(resources.slice(0, cost - 1), printed).payable).toBe(false);
  });

  it.each([
    'cargador-de-tributo' as const,
    'guerrero-aguila' as const,
    'guerrero-jaguar' as const,
    'perro-guia-del-inframundo' as const,
    'arquero-de-chinampa' as const,
    'portador-del-cuchillo' as const,
    'tejedora-de-plumas' as const,
    'mensajero-de-obsidiana' as const,
    'sacerdote-del-templo-mayor' as const,
    'danzante-del-fuego-nuevo' as const,
    'colibri-del-sur' as const,
    'monolito-viviente' as const,
    'senora-de-la-falda-de-jade' as const,
    'serpiente-emplumada' as const,
    'tzitzimitl-estrella-caida' as const,
    'templo-mayor' as const,
    'piedra-del-sol' as const,
    'juego-de-pelota' as const,
    'muro-de-craneos' as const,
    'calzada-de-la-laguna' as const,
    'chinampa-flotante' as const,
    'armadillo-del-dia-que-falta' as const,
    'colibri-del-minuto-robado' as const,
    'condor-de-las-cinco-sombras' as const,
    'coyote-del-ultimo-calendario' as const,
    'cuenta-atras-del-disco' as const,
    'itzel-tallador-del-amanecer' as const,
    'jaguar-del-eclipse-parcial' as const,
    'murcielago-del-ocaso-ofrendado' as const,
    'nahui-guardian-del-quinto-dia' as const,
    'ocelote-de-las-gradas-vacias' as const,
    'piramide-de-los-cinco-horizontes' as const,
    'puerta-del-amanecer-prestado' as const,
    'serpiente-del-disco-hendido' as const,
    'tecuani-mensajero-del-eclipse' as const,
    'tortuga-del-sol-sumergido' as const,
  ])('%s cobra la Esencia impresa y respeta las casillas ocupadas', (id) => {
    const cost = kit.printedCost(id);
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
    expect(after.board.map(piece => piece.currentHealth)).toEqual([18, 18, 2]);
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

  it.each([
    ['calzada-de-la-laguna', 2],
  ] as const)('%s cura solo al Nexo aliado al cerrar el turno', (id, amount) => {
    const before = table([], [kit.unit('origen', id, 'player', 3, 5)]);
    const after = kit.endTurn(before);
    expect(after.players.player.nexusHealth - before.players.player.nexusHealth).toBe(amount);
    expect(after.players.ai.nexusHealth).toBe(before.players.ai.nexusHealth);
  });

  it.each([
    ['tejedora-de-plumas', 2],
  ] as const)('%s protege a la aliada herida al cerrar el turno', (id, amount) => {
    const before = table([], [kit.unit('origen', id, 'player', 3, 5), kit.unit('herida', 'oso-forestal', 'player', 0, 7, { currentHealth: 1 }), kit.unit('rival', 'oso-forestal', 'ai', 0, 0, { currentHealth: 1 })]);
    const after = kit.endTurn(before);
    expect(kit.shieldOf(after, 'herida')).toBe(amount);
    expect(kit.shieldOf(after, 'rival')).toBe(0);
  });

  it.each([
    ['red-de-chinampas', 2],
  ] as const)('%s roba las primeras cartas del mazo en orden', (id, amount) => {
    const before = table([id]);
    const after = kit.cast(before, id);
    expect(kit.handIds(after)).toEqual([...kit.handIds(before).slice(1), ...before.players.player.deck.slice(0, amount).map(card => card.cardId)]);
  });
});
