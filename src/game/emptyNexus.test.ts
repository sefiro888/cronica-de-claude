import { describe, expect, it } from 'vitest';
import { commanderCardId } from './battleCards';
import { act, cast, field, unit } from './cardTestKit';
import { CARD_BY_ID } from './cards';
import { lostNexusDamage } from './emptyNexus';
import { previewAttackPiece } from './engine';
import type { AnimationEvent, BoardPiece, CardDefinition, FactionId, MatchState } from './types';

const GOBLIN_BOLT = 'chispazo-por-la-puerta-de-atras';

/** Mesa con las reglas de hoy; `out` saca al comandante rival y deja su Nexo vacío. */
const table = (faction: FactionId, out: boolean, options: Partial<Parameters<typeof field>[0]> = {}): MatchState => {
  const base: MatchState = { ...field({ faction, ...options }), commanderTrial: true };
  const leader: BoardPiece = { ...unit('commander-ai', 'oso-forestal', 'ai', 7, 0), cardId: commanderCardId(base.players.ai.commanderId), commander: true, currentHealth: base.players.ai.nexusHealth };
  return out ? { ...base, board: [...base.board, leader] } : base;
};
const lostIn = (state: MatchState): readonly AnimationEvent[] => state.animations.filter((event) => event.type === 'nexus-immune');

describe('daño a un Nexo vacío', () => {
  it('la regla no cambia, pero el golpe perdido se anuncia con lo que costó', () => {
    const before = table('goblins', true, { hand: [GOBLIN_BOLT] });
    const after = cast(before, GOBLIN_BOLT);
    expect(after.players.ai.nexusHealth).toBe(before.players.ai.nexusHealth);
    expect(lostIn(after)).toMatchObject([{ targetId: 'ai-nexus', amount: 2, cardId: GOBLIN_BOLT }]);
    expect(after.animations.some((event) => event.type === 'nexus-damage')).toBe(false);
  });

  it('con el comandante en su Nexo no hay nada que avisar', () => {
    const before = table('goblins', false, { hand: [GOBLIN_BOLT] });
    const after = cast(before, GOBLIN_BOLT);
    expect(after.players.ai.nexusHealth).toBe(before.players.ai.nexusHealth - 2);
    expect(lostIn(after)).toHaveLength(0);
    expect(lostNexusDamage(before, 'player', CARD_BY_ID[GOBLIN_BOLT])).toBeUndefined();
  });

  it('lo que haría la estructura al acabar el turno también se anuncia, y su cura sigue valiendo', () => {
    const before = table('shadow', true, { board: [unit('mausoleo', 'mausoleo-hambriento', 'player', 2, 6)], player: { nexusHealth: 20 } });
    const after = act(before, { type: 'end-turn', playerId: 'player' });
    expect(lostIn(after)).toMatchObject([{ targetId: 'ai-nexus', amount: 1, cardId: 'mausoleo-hambriento' }]);
    expect(after.players.player.nexusHealth).toBe(21);
  });
});

describe('aviso antes de jugar la carta', () => {
  const warn = (id: string) => lostNexusDamage(table('goblins', true), 'player', CARD_BY_ID[id]);

  it('distingue la que se gasta entera, la que además hace otra cosa y la que dañaría más tarde', () => {
    expect(warn(GOBLIN_BOLT)).toEqual({ now: 2, later: false, rest: false });
    expect(warn('peaje-del-abismo')).toEqual({ now: 2, later: false, rest: true });
    expect(warn('bomba-que-vuelve-al-dueno')).toEqual({ now: 1, later: false, rest: true });
    expect(warn('mausoleo-hambriento')).toEqual({ now: 0, later: true, rest: true });
    expect(warn('oso-forestal')).toBeUndefined();
  });

  // Una carta nueva que dañe el Nexo rival y no esté en la lista se gastaría en silencio.
  it('no se olvida de ninguna carta que diga que daña el Nexo rival', () => {
    const harms = (card: CardDefinition) => /(daño al|daño golpea al|pierde[^.]*|golpea(?:rá)? (?:al|el)|pasa al) Nexo (enemigo|rival)|Nexo (enemigo|rival) pierde/i.test(card.rules);
    const silent = Object.values(CARD_BY_ID).filter((card) => harms(card) && !card.keywords.includes('pierce') && !warn(card.id)).map((card) => card.id);
    expect(silent).toEqual([]);
    expect(Object.values(CARD_BY_ID).filter(harms).length).toBeGreaterThan(12);
  });
});

describe('Perforar contra un Nexo vacío', () => {
  const clash = (out: boolean) => {
    const state = table('nature', out, { board: [unit('elefante', 'elefante-de-guerra', 'player', 3, 4), unit('presa', 'oso-forestal', 'ai', 3, 3, { currentHealth: 1 })] });
    return previewAttackPiece(state, 'elefante', 'presa')!;
  };
  it('el aviso de ataque no promete un daño que no va a llegar', () => {
    const inside = clash(false);
    expect(inside.pierceOverkill).toBeGreaterThan(0);
    expect(inside.pierceLost).toBeUndefined();
    expect(clash(true)).toMatchObject({ pierceOverkill: 0, pierceLost: inside.pierceOverkill });
  });
});
