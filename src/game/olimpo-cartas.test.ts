import { describe, expect, it } from 'vitest';
import { planManaPayment } from './mana';
import { CARD_BY_ID } from './cards';
import * as kit from './cardTestKit';
import { getValidMoves, getValidAttacks } from './engine';

const table = (hand: string[], board: ReturnType<typeof kit.unit>[] = []) => kit.field({
  faction: 'olimpo', hand: [...hand, 'oso-forestal'], board,
  // La mano de reserva y un comandante ajeno aíslan el texto de las pasivas por mano vacía.
  player: { commanderId: 'kaela-corazon-caldera', nexusHealth: 15 },
});
const enemy = (id: string, x: number, y: number, card = 'lancero-voluntario') => kit.unit(id, card, 'ai', x, y, { currentHealth: 20 });

describe('olimpo · cartas', () => {
  it.each([
    'rayo-del-olimpo' as const,
    'hilo-de-las-moiras' as const,
    'ambrosia' as const,
    'canto-de-las-musas' as const,
    'laberinto' as const,
    'caja-de-pandora' as const,
    'tempestad-del-egeo' as const,
    'hybris' as const,
    'juicio-de-paris' as const,
    'jabalina-del-ocaso-egeo' as const,
    'urna-de-los-votos-rotos' as const,
  ])('%s exige el coste impreso antes de aplicar descuentos', (id) => {
    const resources = table([id]).players.player.resources;
    const cost = kit.printedCost(id);
    const printed = CARD_BY_ID[id]!.cost;
    expect(planManaPayment(resources.slice(0, cost), printed).payable).toBe(true);
    if (cost) expect(planManaPayment(resources.slice(0, cost - 1), printed).payable).toBe(false);
  });

  it.each([
    'hoplita-de-la-falange' as const,
    'corredor-de-maraton' as const,
    'arquera-de-creta' as const,
    'oraculo-de-delfos' as const,
    'escultor-de-marmol' as const,
    'centauro-del-pelion' as const,
    'pegaso-de-corinto' as const,
    'sirena-de-las-rocas' as const,
    'medusa-de-mirada-fija' as const,
    'minotauro-del-laberinto' as const,
    'quimera-de-licia' as const,
    'heroe-de-los-doce-trabajos' as const,
    'hidra-de-lerna' as const,
    'sacerdotisa-de-eleusis' as const,
    'titan-encadenado' as const,
    'templo-de-columnas' as const,
    'muralla-ciclopea' as const,
    'teatro-de-piedra' as const,
    'agora' as const,
    'faro-del-puerto' as const,
    'altar-de-los-doce' as const,
    'canal-de-las-ofrendas' as const,
    'carnero-de-las-cornisas' as const,
    'ceramista-de-las-anforas-negras' as const,
    'corona-demasiado-pesada' as const,
    'delfin-del-arco-de-espuma' as const,
    'halcon-de-la-cupula-pintada' as const,
    'leon-de-la-escalinata-roja' as const,
    'luchador-del-polvo-dorado' as const,
    'mensajera-de-la-cornisa-azul' as const,
    'mosaico-de-los-doce-caminos' as const,
    'portadora-del-fuego-de-olivo' as const,
    'pozo-de-la-medida' as const,
    'restaurador-del-templo-policromo' as const,
    'serpiente-del-laurel-salvaje' as const,
    'teatro-de-las-mascaras-caidas' as const,
    'toro-de-la-hybris' as const,
    'vigia-del-tejado-purpura' as const,
    'aguila-coronada-sobre-el-precipicio-de-marmol' as const,
  ])('%s cobra la Esencia impresa y respeta las casillas ocupadas', (id) => {
    const cost = kit.printedCost(id);
    const state = table([id], [kit.unit('a', 'oso-forestal', 'player', 1, 7)]);
    expect(kit.refusal(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'mano-0', position: { x: 1, y: 7 } })).toBeDefined();
    const after = kit.deploy(state, id, 3);
    expect(after.players.player.resources.filter(source => source.exhausted)).toHaveLength(cost);
    expect(kit.get(after, 'mano-0').position).toEqual({ x: 3, y: 7 });
  });

  it("Fuente de Olimpo · entra lista y no se puede jugar otra este turno", () => {
    const id = 'fuente-olimpo';
    const after = kit.act(table([id, id]), { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-0' });
    expect(after.players.player.resources.at(-1)).toMatchObject({ cardId: id, exhausted: false });
    expect(kit.refusal(after, { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-1' })).toBeDefined();
  });

  it("Hoplita de la Falange · protege al otro objetivo adyacente", () => {
    const id = 'hoplita-de-la-falange';
    const state = table([], [enemy('g', 2, 4, id), enemy('b', 4, 4), kit.unit('a', 'oso-forestal', 'player', 3, 4)]);
    expect(getValidAttacks(state, 'a').pieceIds).toEqual(['g']);
  });

  it("Corredor de Maratón · se mueve nada más entrar", () => {
    const id = 'corredor-de-maraton';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Escultor de Mármol · protege a la más frágil", () => {
    const id = 'escultor-de-marmol';
    const after = kit.endTurn(table([], [kit.unit('a', id, 'player', 2, 5), kit.unit('b', 'oso-forestal', 'player', 4, 5, { currentHealth: 1 })]));
    expect(kit.shieldOf(after, 'b')).toBe(2);
  });

  it("Héroe de los Doce Trabajos · ataca nada más entrar", () => {
    const id = 'heroe-de-los-doce-trabajos';
    const after = kit.deploy(table([id], [enemy('r', 3, 6)]), id, 3);
    expect(getValidAttacks(after, 'mano-0').pieceIds).toContain('r');
  });

  it("Rayo del Olimpo · requiere objetivo y daña a la elegida", () => {
    const id = 'rayo-del-olimpo';
    const state = table([id], [enemy('a', 2, 3), enemy('b', 6, 3)]);
    expect(kit.refusal(state, kit.castAction(state, id))).toBeDefined();
    expect(kit.get(kit.cast(state, id, 'b'), 'b').currentHealth).toBe(16);
  });

  it("Tempestad del Egeo · distingue bandos y alcanza ambos extremos", () => {
    const id = 'tempestad-del-egeo';
    const after = kit.cast(table([id], [enemy('a', 0, 0), enemy('b', 7, 7), kit.unit('c', 'oso-forestal', 'player', 5, 6, { currentHealth: 2 })]), id);
    expect(after.board.map(piece => piece.currentHealth)).toEqual([18, 18, 2]);
  });

  it("Muralla Ciclópea · protege al otro objetivo adyacente", () => {
    const id = 'muralla-ciclopea';
    const state = table([], [enemy('g', 2, 4, id), enemy('b', 4, 4), kit.unit('a', 'oso-forestal', 'player', 3, 4)]);
    expect(getValidAttacks(state, 'a').pieceIds).toEqual(['g']);
  });

  it("Ágora · solo cura al cerrar tu turno y sin silencio", () => {
    const id = 'agora';
    const active = kit.unit('a', id, 'player', 3, 5);
    const muted = kit.unit('b', id, 'player', 2, 5, { statuses: [{ kind: 'silenced', expiresOnTurn: 9 }] });
    const after = kit.endTurn(table([], [active, muted]));
    expect(after.players.player.nexusHealth).toBe(17);
    expect(kit.endTurn(after).players.player.nexusHealth).toBe(17);
  });

  it("Canal de las Ofrendas · solo cura al cerrar tu turno y sin silencio", () => {
    const id = 'canal-de-las-ofrendas';
    const active = kit.unit('a', id, 'player', 3, 5);
    const muted = kit.unit('b', id, 'player', 2, 5, { statuses: [{ kind: 'silenced', expiresOnTurn: 9 }] });
    const after = kit.endTurn(table([], [active, muted]));
    expect(after.players.player.nexusHealth).toBe(16);
    expect(kit.endTurn(after).players.player.nexusHealth).toBe(16);
  });

  it("Ceramista de las Ánforas Negras · roba 1 al entrar", () => {
    const id = 'ceramista-de-las-anforas-negras';
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.handIds(after)).toHaveLength(2);
  });

  it("Halcón de la Cúpula Pintada · ofrece escrutar 1", () => {
    const id = 'halcon-de-la-cupula-pintada';
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', amount: 1 });
  });

  it("Mensajera de la Cornisa Azul · se mueve nada más entrar", () => {
    const id = 'mensajera-de-la-cornisa-azul';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Mensajera de la Cornisa Azul · ofrece escrutar 1", () => {
    const id = 'mensajera-de-la-cornisa-azul';
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', amount: 1 });
  });

  it("Urna de los Votos Rotos · distingue bandos y alcanza ambos extremos", () => {
    const id = 'urna-de-los-votos-rotos';
    const after = kit.cast(table([id], [enemy('a', 0, 0), enemy('b', 7, 7), kit.unit('c', 'oso-forestal', 'player', 5, 6, { currentHealth: 2 })]), id);
    expect(after.board.map(piece => piece.currentHealth)).toEqual([19, 19, 2]);
  });

  it.each([
    ['halcon-de-la-cupula-pintada', 1],
    ['mensajera-de-la-cornisa-azul', 1],
  ] as const)('%s abre el escrutinio impreso al entrar', (id, amount) => {
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', owner: 'player', amount });
  });

  it.each([
    ['agora', 2],
  ] as const)('%s cura solo al Nexo aliado al cerrar el turno', (id, amount) => {
    const before = table([], [kit.unit('origen', id, 'player', 3, 5)]);
    const after = kit.endTurn(before);
    expect(after.players.player.nexusHealth - before.players.player.nexusHealth).toBe(amount);
    expect(after.players.ai.nexusHealth).toBe(before.players.ai.nexusHealth);
  });

  it.each([
    ['escultor-de-marmol', 2],
  ] as const)('%s protege a la aliada herida al cerrar el turno', (id, amount) => {
    const before = table([], [kit.unit('origen', id, 'player', 3, 5), kit.unit('herida', 'oso-forestal', 'player', 0, 7, { currentHealth: 1 }), kit.unit('rival', 'oso-forestal', 'ai', 0, 0, { currentHealth: 1 })]);
    const after = kit.endTurn(before);
    expect(kit.shieldOf(after, 'herida')).toBe(amount);
    expect(kit.shieldOf(after, 'rival')).toBe(0);
  });

  it.each([
    ['canto-de-las-musas', 2],
  ] as const)('%s roba las primeras cartas del mazo en orden', (id, amount) => {
    const before = table([id]);
    const after = kit.cast(before, id);
    expect(kit.handIds(after)).toEqual([...kit.handIds(before).slice(1), ...before.players.player.deck.slice(0, amount).map(card => card.cardId)]);
  });
});
