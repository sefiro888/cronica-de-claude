import { describe, expect, it } from 'vitest';
import { planManaPayment } from './mana';
import { CARD_BY_ID } from './cards';
import * as kit from './cardTestKit';
import { getValidMoves } from './engine';

const table = (hand: string[], board: ReturnType<typeof kit.unit>[] = []) => kit.field({
  faction: 'order', hand: [...hand, 'oso-forestal'], board,
  // La mano de reserva y un comandante ajeno aíslan el texto de las pasivas por mano vacía.
  player: { commanderId: 'kaela-corazon-caldera', nexusHealth: 15 },
});
const enemy = (id: string, x: number, y: number, card = 'lancero-voluntario') => kit.unit(id, card, 'ai', x, y, { currentHealth: 20 });

describe('order · cartas', () => {
  it.each([
    'juicio-divino' as const,
    'bendicion-escudo' as const,
    'columna-luz' as const,
    'sentencia-solar' as const,
    'juramento-de-bronce-bajo-la-lluvia' as const,
    'linea-que-no-cede' as const,
    'mandato-del-escudo-compartido' as const,
    'reparacion-del-baluarte' as const,
  ])('%s exige el coste impreso antes de aplicar descuentos', (id) => {
    const resources = table([id]).players.player.resources;
    const cost = kit.printedCost(id);
    const printed = CARD_BY_ID[id]!.cost;
    expect(planManaPayment(resources.slice(0, cost), printed).payable).toBe(true);
    if (cost) expect(planManaPayment(resources.slice(0, cost - 1), printed).payable).toBe(false);
  });

  it.each([
    'angel-celestial' as const,
    'aguila-celestial' as const,
    'pegaso-celestial' as const,
    'paladin-glorioso' as const,
    'clerigo-luz' as const,
    'grifo-orden' as const,
    'lancero-alba' as const,
    'bastion-marmoreo' as const,
    'centinela-solar' as const,
    'heraldo-juicio' as const,
    'arcangel-del-veredicto' as const,
    'muro-de-plegarias' as const,
    'escudera-del-alba' as const,
    'abeja-de-cera-guardiana-de-la-fortaleza' as const,
    'buey-de-la-muralla' as const,
    'caracol-de-las-almenas' as const,
    'cisne-guardian-del-puente' as const,
    'elefante-sosteniendo-el-arco-de-piedra' as const,
    'geral-guardian-de-las-llaves' as const,
    'halcon-de-las-campanas' as const,
    'hector-el-cantero-del-alba' as const,
    'idris-centinela-de-campanas' as const,
    'la-cupula-de-la-tercera-guardia' as const,
    'las-puertas-al-amanecer' as const,
    'mastin-de-las-dos-puertas' as const,
    'maur-el-ingeniero-de-puentes' as const,
    'piedra-que-recuerda-el-muro' as const,
    'taller-nocturno-de-escudos-vacios' as const,
    'tortuga-del-baluarte-bajo-la-lluvia' as const,
  ])('%s cobra la Esencia impresa y respeta las casillas ocupadas', (id) => {
    const cost = kit.printedCost(id);
    const state = table([id], [kit.unit('a', 'oso-forestal', 'player', 1, 7)]);
    expect(kit.refusal(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'mano-0', position: { x: 1, y: 7 } })).toBeDefined();
    const after = kit.deploy(state, id, 3);
    expect(after.players.player.resources.filter(source => source.exhausted)).toHaveLength(cost);
    expect(kit.get(after, 'mano-0').position).toEqual({ x: 3, y: 7 });
  });

  it("Fuente Orden · entra lista y no se puede jugar otra este turno", () => {
    const id = 'fuente-orden';
    const after = kit.act(table([id, id]), { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-0' });
    expect(after.players.player.resources.at(-1)).toMatchObject({ cardId: id, exhausted: false });
    expect(kit.refusal(after, { type: 'play-resource', playerId: 'player', cardInstanceId: 'mano-1' })).toBeDefined();
  });

  it("Pégaso Celestial · se mueve nada más entrar", () => {
    const id = 'pegaso-celestial';
    const after = kit.deploy(table([id]), id, 3);
    expect(getValidMoves(after, 'mano-0').length).toBeGreaterThan(0);
  });

  it("Muro de Plegarias · protege a la más frágil", () => {
    const id = 'muro-de-plegarias';
    const after = kit.endTurn(table([], [kit.unit('a', id, 'player', 2, 5), kit.unit('b', 'oso-forestal', 'player', 4, 5, { currentHealth: 1 })]));
    expect(kit.shieldOf(after, 'b')).toBe(2);
  });

  it("Sentencia Solar · distingue bandos y alcanza ambos extremos", () => {
    const id = 'sentencia-solar';
    const after = kit.cast(table([id], [enemy('a', 0, 0), enemy('b', 7, 7), kit.unit('c', 'oso-forestal', 'player', 5, 6, { currentHealth: 2 })]), id);
    expect(after.board.map(piece => piece.currentHealth)).toEqual([17, 17, 2]);
  });

  it("Maur, Ingeniero de Puentes · busca la estructura aunque no esté arriba", () => {
    const id = 'maur-el-ingeniero-de-puentes';
    const after = kit.deploy(kit.field({ faction: 'order', hand: [id], deck: ['oso-forestal', 'altar-combustion'] }), id, 3);
    expect(kit.handIds(after)).toContain('altar-combustion');
  });

  it("Asterin · Inflige 3 de daño a todas las unidades enemigas y cura 3 a tu Nexo.", () => {
    const after = kit.act(kit.field({ faction: 'order', player: { nexusHealth: 15, commanderId: 'asterin-protector-luz' }, board: [enemy('r', 4, 4)] }), { type: 'commander-power', playerId: 'player' });
    expect(after.players.player.nexusHealth).toBe(18);
    expect(kit.get(after, 'r').currentHealth).toBe(17);
  });

  it.each([
    ['angel-celestial', 1], ['escudera-del-alba', 2],
    ['cisne-guardian-del-puente', 1], ['geral-guardian-de-las-llaves', 2],
  ] as const)('%s recibe su escudo al entrar', (id, amount) => {
    const after = kit.deploy(table([id], [enemy('r', 0, 0)]), id, 3);
    expect(kit.shieldOf(after, 'mano-0')).toBe(amount);
    expect(kit.shieldOf(after, 'r')).toBe(0);
  });

  it.each([
    ['linea-que-no-cede', 1, 1], ['mandato-del-escudo-compartido', 2, 0],
  ] as const)('%s protege a las aliadas de ambos extremos', (id, shield, draw) => {
    const before = table([id], [
      kit.unit('a', 'oso-forestal', 'player', 0, 0),
      kit.unit('b', 'oso-forestal', 'player', 7, 7), enemy('r', 4, 4),
    ]);
    const after = kit.cast(before, id);
    expect(['a', 'b', 'r'].map(piece => kit.shieldOf(after, piece))).toEqual([shield, shield, 0]);
    expect(kit.handIds(after)).toHaveLength(kit.handIds(before).length - 1 + draw);
  });

  it('Bendición del Escudo devuelve cuatro de Vida solo al Nexo propio', () => {
    const id = 'bendicion-escudo';
    const before = table([id]);
    const after = kit.cast(before, id);
    expect(after.players.player.nexusHealth).toBe(19);
    expect(after.players.ai.nexusHealth).toBe(before.players.ai.nexusHealth);
  });
});
