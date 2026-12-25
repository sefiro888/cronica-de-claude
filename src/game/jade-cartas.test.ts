import { describe, expect, it } from 'vitest';
import { planManaPayment } from './mana';
import { CARD_BY_ID } from './cards';
import * as kit from './cardTestKit';
import { getValidMoves, getValidAttacks } from './engine';

const table = (hand: string[], board: ReturnType<typeof kit.unit>[] = []) => kit.field({
  faction: 'jade', hand: [...hand, 'oso-forestal'], board,
  // La mano de reserva y un comandante ajeno aíslan el texto de las pasivas por mano vacía.
  player: { commanderId: 'kaela-corazon-caldera', nexusHealth: 15 },
});
const enemy = (id: string, x: number, y: number, card = 'lancero-voluntario') => kit.unit(id, card, 'ai', x, y, { currentHealth: 20 });

describe('jade · cartas', () => {
  it.each([
    'sello-imperial' as const,
    'mandato-revocado' as const,
    'fuegos-de-artificio' as const,
    'viento-del-este' as const,
    'seda-y-veneno' as const,
    'inundacion-del-rio' as const,
    'examen-imperial' as const,
    'eclipse-del-dragon' as const,
    'decreto-de-jade' as const,
    'favor-que-cambia-de-mano' as const,
    'jade-que-desvia-la-flecha' as const,
    'la-cinta-roja-enciende-el-jade' as const,
    'sombras-cambiantes-de-tronos-vacios' as const,
  ])('%s exige el coste impreso antes de aplicar descuentos', (id) => {
    const resources = table([id]).players.player.resources;
    const cost = kit.printedCost(id);
    const printed = CARD_BY_ID[id]!.cost;
    expect(planManaPayment(resources.slice(0, cost), printed).payable).toBe(true);
    if (cost) expect(planManaPayment(resources.slice(0, cost - 1), printed).payable).toBe(false);
  });

  it.each([
    'guardia-de-terracota' as const,
    'grulla-mensajera' as const,
    'jinete-de-la-estepa' as const,
    'funcionario-del-censo' as const,
    'arquero-de-la-muralla' as const,
    'alquimista-del-cinabrio' as const,
    'tigre-blanco-del-oeste' as const,
    'tortuga-negra-del-norte' as const,
    'ave-bermeja-del-sur' as const,
    'qilin-de-buen-augurio' as const,
    'monje-de-la-montana' as const,
    'zorra-de-nueve-colas' as const,
    'leon-guardian-de-bronce' as const,
    'dragon-del-rio-amarillo' as const,
    'general-de-los-mil-estandartes' as const,
    'gran-muralla' as const,
    'torre-del-tambor' as const,
    'altar-del-cielo' as const,
    'horno-de-porcelana' as const,
    'pagoda-de-los-vientos' as const,
    'palacio-de-jade' as const,
    'carpa-del-favor-cambiante' as const,
    'ciervo-dorado-del-puente-imperial' as const,
    'el-sello-de-jade-errante' as const,
    'el-trono-vacio-de-los-cinco-elementos' as const,
    'grulla-del-rio-de-tinta' as const,
    'grulla-del-sello-caido' as const,
    'han-y-el-cofre-de-jade' as const,
    'jardin-de-los-mandatos-perdidos' as const,
    'la-tortuga-del-sello-enterrado' as const,
    'leopardo-de-jade-sobre-tejado-mojado' as const,
    'mariposa-del-decreto-nocturno' as const,
    'ren-y-el-muro-de-agua' as const,
    'serpiente-esmeralda-bajo-el-trono-vacio' as const,
    'tao-jardinero-del-palacio-de-jade' as const,
    'tigre-del-edicto-rasgado' as const,
    'zorro-rojo-entre-biombos' as const,
  ])('%s cobra la Esencia impresa y respeta las casillas ocupadas', (id) => {
    const cost = kit.printedCost(id);
    const state = table([id], [kit.unit('a', 'oso-forestal', 'player', 1, 7)]);
    expect(kit.refusal(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'mano-0', position: { x: 1, y: 7 } })).toBeDefined();
    const after = kit.deploy(state, id, 3);
    expect(after.players.player.resources.filter(source => source.exhausted)).toHaveLength(cost);
    expect(kit.get(after, 'mano-0').position).toEqual({ x: 3, y: 7 });
  });

  it("Fuente de Jade · entra lista y no se puede jugar otra este turno", () => {
    const id = 'fuente-jade';
    const after = kit.act(table([id, id]), { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-0' });
    expect(after.players.player.resources.at(-1)).toMatchObject({ cardId: id, exhausted: false });
    expect(kit.refusal(after, { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-1' })).toBeDefined();
  });

  it("Guardia de Terracota · protege al otro objetivo adyacente", () => {
    const id = 'guardia-de-terracota';
    const state = table([], [enemy('g', 2, 4, id), enemy('b', 4, 4), kit.unit('a', 'oso-forestal', 'player', 3, 4)]);
    expect(getValidAttacks(state, 'a').pieceIds).toEqual(['g']);
  });

  it("Grulla Mensajera · ofrece escrutar 1", () => {
    const id = 'grulla-mensajera';
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', amount: 1 });
  });

  it("Jinete de la Estepa · se mueve nada más entrar", () => {
    const id = 'jinete-de-la-estepa';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Tigre Blanco del Oeste · ataca nada más entrar", () => {
    const id = 'tigre-blanco-del-oeste';
    const after = kit.deploy(table([id], [enemy('r', 3, 6)]), id, 3);
    expect(getValidAttacks(after, 'mano-0').pieceIds).toContain('r');
  });

  it("Fuegos de Artificio · requiere objetivo y daña a la elegida", () => {
    const id = 'fuegos-de-artificio';
    const state = table([id], [enemy('a', 2, 3), enemy('b', 6, 3)]);
    expect(kit.refusal(state, kit.castAction(state, id))).toBeDefined();
    expect(kit.get(kit.cast(state, id, 'b'), 'b').currentHealth).toBe(17);
  });

  it("Inundación del Río · distingue bandos y alcanza ambos extremos", () => {
    const id = 'inundacion-del-rio';
    const after = kit.cast(table([id], [enemy('a', 0, 0), enemy('b', 7, 7), kit.unit('c', 'oso-forestal', 'player', 5, 6, { currentHealth: 2 })]), id);
    expect(after.board.map(piece => piece.currentHealth)).toEqual([18, 18, 2]);
  });

  it("Gran Muralla · protege al otro objetivo adyacente", () => {
    const id = 'gran-muralla';
    const state = table([], [enemy('g', 2, 4, id), enemy('b', 4, 4), kit.unit('a', 'oso-forestal', 'player', 3, 4)]);
    expect(getValidAttacks(state, 'a').pieceIds).toEqual(['g']);
  });

  it("Horno de Porcelana · protege a la más frágil", () => {
    const id = 'horno-de-porcelana';
    const after = kit.endTurn(table([], [kit.unit('a', id, 'player', 2, 5), kit.unit('b', 'oso-forestal', 'player', 4, 5, { currentHealth: 1 })]));
    expect(kit.shieldOf(after, 'b')).toBe(2);
  });

  it("Pagoda de los Vientos · solo cura al cerrar tu turno y sin silencio", () => {
    const id = 'pagoda-de-los-vientos';
    const active = kit.unit('a', id, 'player', 3, 5);
    const muted = kit.unit('b', id, 'player', 2, 5, { statuses: [{ kind: 'silenced', expiresOnTurn: 9 }] });
    const after = kit.endTurn(table([], [active, muted]));
    expect(after.players.player.nexusHealth).toBe(17);
    expect(kit.endTurn(after).players.player.nexusHealth).toBe(17);
  });

  it("Han y el Cofre de Jade · roba 1 al entrar", () => {
    const id = 'han-y-el-cofre-de-jade';
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.handIds(after)).toHaveLength(2);
  });

  it("Leopardo de Jade sobre Tejado Mojado · ataca nada más entrar", () => {
    const id = 'leopardo-de-jade-sobre-tejado-mojado';
    const after = kit.deploy(table([id], [enemy('r', 3, 6)]), id, 3);
    expect(getValidAttacks(after, 'mano-0').pieceIds).toContain('r');
  });

  it("Zorro Rojo entre Biombos · se mueve nada más entrar", () => {
    const id = 'zorro-rojo-entre-biombos';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Xiwangmu · Cura 8 a tu Nexo, robas 1 carta y reclamas el Mandato Celestial.", () => {
    const after = kit.act(kit.field({ faction: 'jade', player: { nexusHealth: 15, commanderId: 'xiwangmu-la-reina-madre' }, board: [enemy('r', 4, 4)] }), { type: 'commander-power', playerId: 'player' });
    expect(after.players.player.nexusHealth).toBe(23);
  });

  it.each([
    ['grulla-mensajera', 1],
    ['grulla-del-rio-de-tinta', 2],
    ['grulla-del-sello-caido', 1],
  ] as const)('%s abre el escrutinio impreso al entrar', (id, amount) => {
    const after = kit.deploy({ ...table([id]), mandate: 'player' }, id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', owner: 'player', amount });
  });

  it.each([
    ['pagoda-de-los-vientos', 2],
  ] as const)('%s cura solo al Nexo aliado al cerrar el turno', (id, amount) => {
    const before = table([], [kit.unit('origen', id, 'player', 3, 5)]);
    const after = kit.endTurn(before);
    expect(after.players.player.nexusHealth - before.players.player.nexusHealth).toBe(amount);
    expect(after.players.ai.nexusHealth).toBe(before.players.ai.nexusHealth);
  });

  it.each([
    ['horno-de-porcelana', 2],
  ] as const)('%s protege a la aliada herida al cerrar el turno', (id, amount) => {
    const before = table([], [kit.unit('origen', id, 'player', 3, 5), kit.unit('herida', 'oso-forestal', 'player', 0, 7, { currentHealth: 1 }), kit.unit('rival', 'oso-forestal', 'ai', 0, 0, { currentHealth: 1 })]);
    const after = kit.endTurn(before);
    expect(kit.shieldOf(after, 'herida')).toBe(amount);
    expect(kit.shieldOf(after, 'rival')).toBe(0);
  });
  it('Sin Mandato, la Grulla del Río escruta una y la del Sello roba y descarta', () => {
    const river = 'grulla-del-rio-de-tinta';
    const seal = 'grulla-del-sello-caido';
    expect(kit.pending(kit.deploy({ ...table([river]), mandate: 'ai' }, river, 3))).toMatchObject({ kind: 'scry', amount: 1 });
    const before = table([seal]);
    const after = kit.deploy({ ...before, mandate: 'ai' }, seal, 3);
    expect(after.players.player.deck).toHaveLength(before.players.player.deck.length - 1);
    expect(kit.pending(after)).toMatchObject({ kind: 'discard', remaining: 1 });
  });
});
