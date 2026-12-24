import { describe, expect, it } from 'vitest';
import { planManaPayment } from './mana';
import { CARD_BY_ID } from './cards';
import * as kit from './cardTestKit';
import { getValidMoves, getValidAttacks } from './engine';

const table = (hand: string[], board: ReturnType<typeof kit.unit>[] = []) => kit.field({
  faction: 'shadow', hand: [...hand, 'oso-forestal'], board,
  // La mano de reserva y un comandante ajeno aíslan el texto de las pasivas por mano vacía.
  player: { commanderId: 'kaela-corazon-caldera', nexusHealth: 15 },
});
const enemy = (id: string, x: number, y: number, card = 'lancero-voluntario') => kit.unit(id, card, 'ai', x, y, { currentHealth: 20 });

describe('shadow · cartas', () => {
  it.each([
    'maldicion-sombra' as const,
    'ritual-sanguino' as const,
    'guadana-espectral' as const,
    'diezmo-de-sangre' as const,
    'descarte-en-el-espejo' as const,
    'hilo-violeta-entre-tumbas-vacias' as const,
    'ultima-savia-robada' as const,
    'velo-de-ceniza-en-el-sendero' as const,
    'veneno-que-sigue-la-sombra' as const,
  ])('%s exige el coste impreso antes de aplicar descuentos', (id) => {
    const resources = table([id]).players.player.resources;
    const cost = kit.printedCost(id);
    const printed = CARD_BY_ID[id]!.cost;
    expect(planManaPayment(resources.slice(0, cost), printed).payable).toBe(true);
    if (cost) expect(planManaPayment(resources.slice(0, cost - 1), printed).payable).toBe(false);
  });

  it.each([
    'murcielago-sombra' as const,
    'espectro-siniestro' as const,
    'esqueleto-guerrero' as const,
    'nigromante-oscuro' as const,
    'vampiro-siniestro' as const,
    'pesadilla-mortal' as const,
    'sabueso-tumba' as const,
    'sacerdote-carrona' as const,
    'cripta-olvidada' as const,
    'senor-osario' as const,
    'senora-de-la-mortaja' as const,
    'carronero-del-osario' as const,
    'mausoleo-hambriento' as const,
    'arana-del-osario-entre-lapidas' as const,
    'cementerio-de-ecos' as const,
    'ciempies-del-osario' as const,
    'cripta-del-ultimo-eco' as const,
    'invernadero-del-eclipse' as const,
    'ivar-y-la-campana-muda' as const,
    'lechuza-del-veneno-lento' as const,
    'maloch-boticario-de-sombras' as const,
    'murcielago-de-la-tumba-hueca' as const,
    'polilla-de-las-cenizas-calladas' as const,
    'rata-del-vidrio-funerario' as const,
    'sapo-de-tinta-bajo-una-luna-inexistente' as const,
    'serpiente-de-las-flores-toxicas' as const,
    'toren-el-sepulturero-sin-voz' as const,
    'vask-el-jardinero-de-venenos' as const,
  ])('%s cobra la Esencia impresa y respeta las casillas ocupadas', (id) => {
    const cost = kit.printedCost(id);
    const state = table([id], [kit.unit('a', 'oso-forestal', 'player', 1, 7)]);
    expect(kit.refusal(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'mano-0', position: { x: 1, y: 7 } })).toBeDefined();
    const after = kit.deploy(state, id, 3);
    expect(after.players.player.resources.filter(source => source.exhausted)).toHaveLength(cost);
    expect(kit.get(after, 'mano-0').position).toEqual({ x: 3, y: 7 });
  });

  it("Fuente Sombra · entra lista y no se puede jugar otra este turno", () => {
    const id = 'fuente-sombra';
    const after = kit.act(table([id, id]), { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-0' });
    expect(after.players.player.resources.at(-1)).toMatchObject({ cardId: id, exhausted: false });
    expect(kit.refusal(after, { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-1' })).toBeDefined();
  });

  it("Sabueso de la Tumba · se mueve nada más entrar", () => {
    const id = 'sabueso-tumba';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Sabueso de la Tumba · ataca nada más entrar", () => {
    const id = 'sabueso-tumba';
    const after = kit.deploy(table([id], [enemy('r', 3, 6)]), id, 3);
    expect(getValidAttacks(after, 'mano-0').pieceIds).toContain('r');
  });

  it("Carroñero del Osario · se mueve nada más entrar", () => {
    const id = 'carronero-del-osario';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Ciempiés del Osario · se mueve nada más entrar", () => {
    const id = 'ciempies-del-osario';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Sapo de Tinta bajo la Luna Ausente · roba 1 al entrar", () => {
    const id = 'sapo-de-tinta-bajo-una-luna-inexistente';
    const after = kit.deploy(table([id]), id, 3);
    expect(kit.handIds(after)).toHaveLength(2);
  });
});
