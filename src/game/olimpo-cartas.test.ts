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
    ['rayo-del-olimpo', 2] as const,
    ['hilo-de-las-moiras', 3] as const,
    ['ambrosia', 2] as const,
    ['canto-de-las-musas', 2] as const,
    ['laberinto', 2] as const,
    ['caja-de-pandora', 3] as const,
    ['tempestad-del-egeo', 3] as const,
    ['hybris', 3] as const,
    ['juicio-de-paris', 2] as const,
    ['jabalina-del-ocaso-egeo', 2] as const,
    ['urna-de-los-votos-rotos', 3] as const,
  ])('%s exige el coste impreso antes de aplicar descuentos', (id, cost) => {
    const resources = table([id]).players.player.resources;
    const printed = CARD_BY_ID[id]!.cost;
    expect(planManaPayment(resources.slice(0, cost), printed).payable).toBe(true);
    if (cost) expect(planManaPayment(resources.slice(0, cost - 1), printed).payable).toBe(false);
  });

  it.each([
    ['hoplita-de-la-falange', 2] as const,
    ['corredor-de-maraton', 1] as const,
    ['arquera-de-creta', 2] as const,
    ['oraculo-de-delfos', 2] as const,
    ['escultor-de-marmol', 2] as const,
    ['centauro-del-pelion', 3] as const,
    ['pegaso-de-corinto', 3] as const,
    ['sirena-de-las-rocas', 2] as const,
    ['medusa-de-mirada-fija', 3] as const,
    ['minotauro-del-laberinto', 4] as const,
    ['quimera-de-licia', 4] as const,
    ['heroe-de-los-doce-trabajos', 5] as const,
    ['hidra-de-lerna', 5] as const,
    ['sacerdotisa-de-eleusis', 3] as const,
    ['titan-encadenado', 6] as const,
    ['templo-de-columnas', 3] as const,
    ['muralla-ciclopea', 3] as const,
    ['teatro-de-piedra', 2] as const,
    ['agora', 2] as const,
    ['faro-del-puerto', 2] as const,
    ['altar-de-los-doce', 4] as const,
    ['canal-de-las-ofrendas', 3] as const,
    ['carnero-de-las-cornisas', 3] as const,
    ['ceramista-de-las-anforas-negras', 3] as const,
    ['corona-demasiado-pesada', 3] as const,
    ['delfin-del-arco-de-espuma', 2] as const,
    ['halcon-de-la-cupula-pintada', 3] as const,
    ['leon-de-la-escalinata-roja', 4] as const,
    ['luchador-del-polvo-dorado', 3] as const,
    ['mensajera-de-la-cornisa-azul', 2] as const,
    ['mosaico-de-los-doce-caminos', 4] as const,
    ['portadora-del-fuego-de-olivo', 3] as const,
    ['pozo-de-la-medida', 2] as const,
    ['restaurador-del-templo-policromo', 2] as const,
    ['serpiente-del-laurel-salvaje', 3] as const,
    ['teatro-de-las-mascaras-caidas', 4] as const,
    ['toro-de-la-hybris', 4] as const,
    ['vigia-del-tejado-purpura', 4] as const,
    ['aguila-coronada-sobre-el-precipicio-de-marmol', 3] as const,
  ])('%s cobra la Esencia impresa y respeta las casillas ocupadas', (id, cost) => {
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
    expect(after.board.map(piece => piece.currentHealth)).toEqual([17, 17, 2]);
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
});
