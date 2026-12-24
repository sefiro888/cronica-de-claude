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
    ['juicio-divino', 4] as const,
    ['bendicion-escudo', 2] as const,
    ['columna-luz', 4] as const,
    ['sentencia-solar', 3] as const,
    ['juramento-de-bronce-bajo-la-lluvia', 3] as const,
    ['linea-que-no-cede', 3] as const,
    ['mandato-del-escudo-compartido', 4] as const,
    ['reparacion-del-baluarte', 2] as const,
  ])('%s exige el coste impreso antes de aplicar descuentos', (id, cost) => {
    const resources = table([id]).players.player.resources;
    const printed = CARD_BY_ID[id]!.cost;
    expect(planManaPayment(resources.slice(0, cost), printed).payable).toBe(true);
    if (cost) expect(planManaPayment(resources.slice(0, cost - 1), printed).payable).toBe(false);
  });

  it.each([
    ['angel-celestial', 3] as const,
    ['aguila-celestial', 3] as const,
    ['pegaso-celestial', 4] as const,
    ['paladin-glorioso', 5] as const,
    ['clerigo-luz', 2] as const,
    ['grifo-orden', 4] as const,
    ['lancero-alba', 2] as const,
    ['bastion-marmoreo', 4] as const,
    ['centinela-solar', 4] as const,
    ['heraldo-juicio', 5] as const,
    ['arcangel-del-veredicto', 6] as const,
    ['muro-de-plegarias', 3] as const,
    ['escudera-del-alba', 1] as const,
    ['abeja-de-cera-guardiana-de-la-fortaleza', 2] as const,
    ['buey-de-la-muralla', 4] as const,
    ['caracol-de-las-almenas', 1] as const,
    ['cisne-guardian-del-puente', 2] as const,
    ['elefante-sosteniendo-el-arco-de-piedra', 6] as const,
    ['geral-guardian-de-las-llaves', 4] as const,
    ['halcon-de-las-campanas', 3] as const,
    ['hector-el-cantero-del-alba', 3] as const,
    ['idris-centinela-de-campanas', 3] as const,
    ['la-cupula-de-la-tercera-guardia', 5] as const,
    ['las-puertas-al-amanecer', 4] as const,
    ['mastin-de-las-dos-puertas', 2] as const,
    ['maur-el-ingeniero-de-puentes', 4] as const,
    ['piedra-que-recuerda-el-muro', 2] as const,
    ['taller-nocturno-de-escudos-vacios', 3] as const,
    ['tortuga-del-baluarte-bajo-la-lluvia', 4] as const,
  ])('%s cobra la Esencia impresa y respeta las casillas ocupadas', (id, cost) => {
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
  });
});
