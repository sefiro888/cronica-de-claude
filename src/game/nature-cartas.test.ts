import { describe, expect, it } from 'vitest';
import { planManaPayment } from './mana';
import { CARD_BY_ID } from './cards';
import * as kit from './cardTestKit';
import { getValidMoves, getValidAttacks } from './engine';

const table = (hand: string[], board: ReturnType<typeof kit.unit>[] = []) => kit.field({
  faction: 'nature', hand: [...hand, 'oso-forestal'], board,
  // La mano de reserva y un comandante ajeno aíslan el texto de las pasivas por mano vacía.
  player: { commanderId: 'kaela-corazon-caldera', nexusHealth: 15 },
});
const enemy = (id: string, x: number, y: number, card = 'lancero-voluntario') => kit.unit(id, card, 'ai', x, y, { currentHealth: 20 });

describe('nature · cartas', () => {
  it.each([
    'crecimiento-salvaje' as const,
    'savia-restauradora' as const,
    'aliento-primavera' as const,
    'manada-en-celo' as const,
    'lluvia-guardada-en-hojas' as const,
    'resistencia-del-tronco-joven' as const,
    'savia-que-remienda-la-tierra' as const,
    'semillas-contra-la-tormenta' as const,
  ])('%s exige el coste impreso antes de aplicar descuentos', (id) => {
    const resources = table([id]).players.player.resources;
    const cost = kit.printedCost(id);
    const printed = CARD_BY_ID[id]!.cost;
    expect(planManaPayment(resources.slice(0, cost), printed).payable).toBe(true);
    if (cost) expect(planManaPayment(resources.slice(0, cost - 1), printed).payable).toBe(false);
  });

  it.each([
    'ciervo-sagrado' as const,
    'lobo-salvaje' as const,
    'oso-forestal' as const,
    'arboleda-sagrada' as const,
    'centauro-cazador' as const,
    'elfo-ancestral' as const,
    'guardian-robledal' as const,
    'driada-manantial' as const,
    'jabali-embestida' as const,
    'muralla-zarzas' as const,
    'ancestro-del-bosque' as const,
    'corazon-del-manantial' as const,
    'guardabosques-tenaz' as const,
    'anguila-de-las-raices-sumergidas' as const,
    'avispa-del-polen-azul' as const,
    'bran-el-sembrador-de-riscos' as const,
    'ciervo-de-las-raices-nuevas' as const,
    'dren-el-guardabosques-cojo' as const,
    'jabali-de-la-primera-raiz' as const,
    'la-cantera-reclamada' as const,
    'malla-viva-de-raices' as const,
    'mariposa-verde-poliniza-arbol-muerto' as const,
    'nutria-anciana-reparando-la-presa' as const,
    'orel-apicultor-del-roble' as const,
    'oso-del-musgo-profundo' as const,
    'primavera-sobre-el-campo-de-sal' as const,
    'santuario-de-la-savia-antigua' as const,
    'talan-medico-del-barro' as const,
    'tejon-de-la-colina-abierta' as const,
  ])('%s cobra la Esencia impresa y respeta las casillas ocupadas', (id) => {
    const cost = kit.printedCost(id);
    const state = table([id], [kit.unit('a', 'oso-forestal', 'player', 1, 7)]);
    expect(kit.refusal(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'mano-0', position: { x: 1, y: 7 } })).toBeDefined();
    const after = kit.deploy(state, id, 3);
    expect(after.players.player.resources.filter(source => source.exhausted)).toHaveLength(cost);
    expect(kit.get(after, 'mano-0').position).toEqual({ x: 3, y: 7 });
  });

  it("Fuente Naturaleza · entra lista y no se puede jugar otra este turno", () => {
    const id = 'fuente-naturaleza';
    const after = kit.act(table([id, id]), { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-0' });
    expect(after.players.player.resources.at(-1)).toMatchObject({ cardId: id, exhausted: false });
    expect(kit.refusal(after, { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-1' })).toBeDefined();
  });

  it("Lobo Salvaje · se mueve nada más entrar", () => {
    const id = 'lobo-salvaje';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Jabalí de Embestida · se mueve nada más entrar", () => {
    const id = 'jabali-embestida';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Jabalí de Embestida · ataca nada más entrar", () => {
    const id = 'jabali-embestida';
    const after = kit.deploy(table([id], [enemy('r', 3, 6)]), id, 3);
    expect(getValidAttacks(after, 'mano-0').pieceIds).toContain('r');
  });

  it("Corazón del Manantial · solo cura al cerrar tu turno y sin silencio", () => {
    const id = 'corazon-del-manantial';
    const active = kit.unit('a', id, 'player', 3, 5);
    const muted = kit.unit('b', id, 'player', 2, 5, { statuses: [{ kind: 'silenced', expiresOnTurn: 9 }] });
    const after = kit.endTurn(table([], [active, muted]));
    expect(after.players.player.nexusHealth).toBe(17);
    expect(kit.endTurn(after).players.player.nexusHealth).toBe(17);
  });

  it("Bran, Sembrador de Riscos · busca la estructura aunque no esté arriba", () => {
    const id = 'bran-el-sembrador-de-riscos';
    const after = kit.deploy(kit.field({ faction: 'nature', hand: [id], deck: ['oso-forestal', 'altar-combustion'] }), id, 3);
    expect(kit.handIds(after)).toContain('altar-combustion');
  });

  it("La Cantera Reclamada · solo cura al cerrar tu turno y sin silencio", () => {
    const id = 'la-cantera-reclamada';
    const active = kit.unit('a', id, 'player', 3, 5);
    const muted = kit.unit('b', id, 'player', 2, 5, { statuses: [{ kind: 'silenced', expiresOnTurn: 9 }] });
    const after = kit.endTurn(table([], [active, muted]));
    expect(after.players.player.nexusHealth).toBe(16);
    expect(kit.endTurn(after).players.player.nexusHealth).toBe(16);
  });

  it("Primavera sobre el Campo de Sal · solo cura al cerrar tu turno y sin silencio", () => {
    const id = 'primavera-sobre-el-campo-de-sal';
    const active = kit.unit('a', id, 'player', 3, 5);
    const muted = kit.unit('b', id, 'player', 2, 5, { statuses: [{ kind: 'silenced', expiresOnTurn: 9 }] });
    const after = kit.endTurn(table([], [active, muted]));
    expect(after.players.player.nexusHealth).toBe(16);
    expect(kit.endTurn(after).players.player.nexusHealth).toBe(16);
  });

  it("Verdania · Cura 7 de Vida a tu Nexo y escruta 1.", () => {
    const after = kit.act(kit.field({ faction: 'nature', player: { nexusHealth: 15, commanderId: 'verdania-guardiana-raices' }, board: [enemy('r', 4, 4)] }), { type: 'commander-power', playerId: 'player' });
    expect(after.players.player.nexusHealth).toBe(22);
  });

  it.each([
    ['corazon-del-manantial', 2],
  ] as const)('%s cura solo al Nexo aliado al cerrar el turno', (id, amount) => {
    const before = table([], [kit.unit('origen', id, 'player', 3, 5)]);
    const after = kit.endTurn(before);
    expect(after.players.player.nexusHealth - before.players.player.nexusHealth).toBe(amount);
    expect(after.players.ai.nexusHealth).toBe(before.players.ai.nexusHealth);
  });
});
