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
    ['maldicion-sombra', 3] as const,
    ['ritual-sanguino', 2] as const,
    ['guadana-espectral', 4] as const,
    ['diezmo-de-sangre', 2] as const,
    ['descarte-en-el-espejo', 3] as const,
    ['hilo-violeta-entre-tumbas-vacias', 4] as const,
    ['ultima-savia-robada', 4] as const,
    ['velo-de-ceniza-en-el-sendero', 3] as const,
    ['veneno-que-sigue-la-sombra', 2] as const,
  ])('%s exige el coste impreso antes de aplicar descuentos', (id, cost) => {
    const resources = table([id]).players.player.resources;
    const printed = CARD_BY_ID[id]!.cost;
    expect(planManaPayment(resources.slice(0, cost), printed).payable).toBe(true);
    if (cost) expect(planManaPayment(resources.slice(0, cost - 1), printed).payable).toBe(false);
  });

  it.each([
    ['murcielago-sombra', 2] as const,
    ['espectro-siniestro', 3] as const,
    ['esqueleto-guerrero', 2] as const,
    ['nigromante-oscuro', 4] as const,
    ['vampiro-siniestro', 3] as const,
    ['pesadilla-mortal', 5] as const,
    ['sabueso-tumba', 2] as const,
    ['sacerdote-carrona', 3] as const,
    ['cripta-olvidada', 3] as const,
    ['senor-osario', 6] as const,
    ['senora-de-la-mortaja', 5] as const,
    ['carronero-del-osario', 1] as const,
    ['mausoleo-hambriento', 3] as const,
    ['arana-del-osario-entre-lapidas', 2] as const,
    ['cementerio-de-ecos', 4] as const,
    ['ciempies-del-osario', 4] as const,
    ['cripta-del-ultimo-eco', 4] as const,
    ['invernadero-del-eclipse', 3] as const,
    ['ivar-y-la-campana-muda', 4] as const,
    ['lechuza-del-veneno-lento', 3] as const,
    ['maloch-boticario-de-sombras', 4] as const,
    ['murcielago-de-la-tumba-hueca', 2] as const,
    ['polilla-de-las-cenizas-calladas', 2] as const,
    ['rata-del-vidrio-funerario', 2] as const,
    ['sapo-de-tinta-bajo-una-luna-inexistente', 2] as const,
    ['serpiente-de-las-flores-toxicas', 3] as const,
    ['toren-el-sepulturero-sin-voz', 3] as const,
    ['vask-el-jardinero-de-venenos', 5] as const,
  ])('%s cobra la Esencia impresa y respeta las casillas ocupadas', (id, cost) => {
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
