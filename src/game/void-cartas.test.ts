import { describe, expect, it } from 'vitest';
import { planManaPayment } from './mana';
import { CARD_BY_ID } from './cards';
import * as kit from './cardTestKit';
import { getValidMoves, getValidAttacks } from './engine';

const table = (hand: string[], board: ReturnType<typeof kit.unit>[] = []) => kit.field({
  faction: 'void', hand: [...hand, 'oso-forestal'], board,
  // La mano de reserva y un comandante ajeno aíslan el texto de las pasivas por mano vacía.
  player: { commanderId: 'kaela-corazon-caldera', nexusHealth: 15 },
});
const enemy = (id: string, x: number, y: number, card = 'lancero-voluntario') => kit.unit(id, card, 'ai', x, y, { currentHealth: 20 });

describe('void · cartas', () => {
  it.each([
    'aniquilacion-vacio' as const,
    'paradoja-vacio' as const,
    'colapso-dimensional' as const,
    'singularidad' as const,
    'salto-de-umbral' as const,
    'desvio-de-la-ultima-casilla' as const,
    'intercambio-de-horizontes' as const,
    'pliegue-de-la-salida' as const,
    'reflejo-adelantado-del-vacio' as const,
  ])('%s exige el coste impreso antes de aplicar descuentos', (id) => {
    const resources = table([id]).players.player.resources;
    const cost = kit.printedCost(id);
    const printed = CARD_BY_ID[id]!.cost;
    expect(planManaPayment(resources.slice(0, cost), printed).payable).toBe(true);
    if (cost) expect(planManaPayment(resources.slice(0, cost - 1), printed).payable).toBe(false);
  });

  it.each([
    'basilisco-caos' as const,
    'quimera-caos' as const,
    'devorador-entropico' as const,
    'leviatan-abismal' as const,
    'horror-abisal' as const,
    'heraldo-fractura' as const,
    'portal-inestable' as const,
    'caminante-umbral' as const,
    'tejedor-entropia' as const,
    'arquitecta-del-vacio' as const,
    'faro-de-la-fractura' as const,
    'devorador-de-ecos' as const,
    'ballena-cosmica-del-horizonte-invertido' as const,
    'cabra-de-los-riscos-imposibles' as const,
    'cangrejo-del-portal-incompleto' as const,
    'darek-anclador-de-grietas' as const,
    'escarabajo-de-los-umbrales' as const,
    'la-biblioteca-sin-arriba' as const,
    'lobo-de-geometria-rota' as const,
    'mantis-del-borde-violeta' as const,
    'medusa-del-vacio-entre-portales' as const,
    'milun-mensajero-del-vacio' as const,
    'narek-el-topografo-del-hueco' as const,
    'observatorio-fuera-del-mundo' as const,
    'pez-de-las-estrellas-caidas' as const,
    'puente-al-otro-lado-de-si-mismo' as const,
    'puertas-gemelas-entre-estaciones' as const,
    'rokan-mide-la-sombra-del-portal' as const,
  ])('%s cobra la Esencia impresa y respeta las casillas ocupadas', (id) => {
    const cost = kit.printedCost(id);
    const state = table([id], [kit.unit('a', 'oso-forestal', 'player', 1, 7)]);
    expect(kit.refusal(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'mano-0', position: { x: 1, y: 7 } })).toBeDefined();
    const after = kit.deploy(state, id, 3);
    expect(after.players.player.resources.filter(source => source.exhausted)).toHaveLength(cost);
    expect(kit.get(after, 'mano-0').position).toEqual({ x: 3, y: 7 });
  });

  it("Fuente Vacío · entra lista y no se puede jugar otra este turno", () => {
    const id = 'fuente-vacio';
    const after = kit.act(table([id, id]), { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-0' });
    expect(after.players.player.resources.at(-1)).toMatchObject({ cardId: id, exhausted: false });
    expect(kit.refusal(after, { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-1' })).toBeDefined();
  });

  it("Leviatán Abismal · se mueve nada más entrar", () => {
    const id = 'leviatan-abismal';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Heraldo de la Fractura · se mueve nada más entrar", () => {
    const id = 'heraldo-fractura';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Caminante del Umbral · ataca nada más entrar", () => {
    const id = 'caminante-umbral';
    const after = kit.deploy(table([id], [enemy('r', 3, 6)]), id, 3);
    expect(getValidAttacks(after, 'mano-0').pieceIds).toContain('r');
  });

  it("Arquitecta del Vacío · ataca nada más entrar", () => {
    const id = 'arquitecta-del-vacio';
    const after = kit.deploy(table([id], [enemy('r', 3, 6)]), id, 3);
    expect(getValidAttacks(after, 'mano-0').pieceIds).toContain('r');
  });

  it("Cabra de los Riscos Imposibles · se mueve nada más entrar", () => {
    const id = 'cabra-de-los-riscos-imposibles';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Milun, Mensajero del Vacío · ataca nada más entrar", () => {
    const id = 'milun-mensajero-del-vacio';
    const after = kit.deploy(table([id], [enemy('r', 3, 6)]), id, 3);
    expect(getValidAttacks(after, 'mano-0').pieceIds).toContain('r');
  });

  it("Rokan Mide la Sombra del Portal · ofrece escrutar 1", () => {
    const id = 'rokan-mide-la-sombra-del-portal';
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', amount: 1 });
  });

  it.each([
    ['rokan-mide-la-sombra-del-portal', 1],
  ] as const)('%s abre el escrutinio impreso al entrar', (id, amount) => {
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.pending(after)).toMatchObject({ kind: 'scry', owner: 'player', amount });
  });
});
