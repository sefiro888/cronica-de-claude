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
    ['sello-imperial', 1] as const,
    ['mandato-revocado', 2] as const,
    ['fuegos-de-artificio', 2] as const,
    ['viento-del-este', 2] as const,
    ['seda-y-veneno', 2] as const,
    ['inundacion-del-rio', 3] as const,
    ['examen-imperial', 2] as const,
    ['eclipse-del-dragon', 4] as const,
    ['decreto-de-jade', 4] as const,
    ['favor-que-cambia-de-mano', 3] as const,
    ['jade-que-desvia-la-flecha', 2] as const,
    ['la-cinta-roja-enciende-el-jade', 3] as const,
    ['sombras-cambiantes-de-tronos-vacios', 4] as const,
  ])('%s exige el coste impreso antes de aplicar descuentos', (id, cost) => {
    const resources = table([id]).players.player.resources;
    const printed = CARD_BY_ID[id]!.cost;
    expect(planManaPayment(resources.slice(0, cost), printed).payable).toBe(true);
    if (cost) expect(planManaPayment(resources.slice(0, cost - 1), printed).payable).toBe(false);
  });

  it.each([
    ['guardia-de-terracota', 2] as const,
    ['grulla-mensajera', 2] as const,
    ['jinete-de-la-estepa', 2] as const,
    ['funcionario-del-censo', 1] as const,
    ['arquero-de-la-muralla', 2] as const,
    ['alquimista-del-cinabrio', 2] as const,
    ['tigre-blanco-del-oeste', 3] as const,
    ['tortuga-negra-del-norte', 3] as const,
    ['ave-bermeja-del-sur', 3] as const,
    ['qilin-de-buen-augurio', 3] as const,
    ['monje-de-la-montana', 2] as const,
    ['zorra-de-nueve-colas', 3] as const,
    ['leon-guardian-de-bronce', 4] as const,
    ['dragon-del-rio-amarillo', 5] as const,
    ['general-de-los-mil-estandartes', 6] as const,
    ['gran-muralla', 3] as const,
    ['torre-del-tambor', 2] as const,
    ['altar-del-cielo', 3] as const,
    ['horno-de-porcelana', 2] as const,
    ['pagoda-de-los-vientos', 2] as const,
    ['palacio-de-jade', 4] as const,
    ['carpa-del-favor-cambiante', 3] as const,
    ['ciervo-dorado-del-puente-imperial', 4] as const,
    ['el-sello-de-jade-errante', 4] as const,
    ['el-trono-vacio-de-los-cinco-elementos', 7] as const,
    ['grulla-del-rio-de-tinta', 3] as const,
    ['grulla-del-sello-caido', 2] as const,
    ['han-y-el-cofre-de-jade', 4] as const,
    ['jardin-de-los-mandatos-perdidos', 4] as const,
    ['la-tortuga-del-sello-enterrado', 4] as const,
    ['leopardo-de-jade-sobre-tejado-mojado', 5] as const,
    ['mariposa-del-decreto-nocturno', 2] as const,
    ['ren-y-el-muro-de-agua', 4] as const,
    ['serpiente-esmeralda-bajo-el-trono-vacio', 4] as const,
    ['tao-jardinero-del-palacio-de-jade', 3] as const,
    ['tigre-del-edicto-rasgado', 5] as const,
    ['zorro-rojo-entre-biombos', 2] as const,
  ])('%s cobra la Esencia impresa y respeta las casillas ocupadas', (id, cost) => {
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
    expect(after.board.map(piece => piece.currentHealth)).toEqual([17, 17, 2]);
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
});
