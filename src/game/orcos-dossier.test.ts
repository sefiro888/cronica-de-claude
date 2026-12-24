import { describe, expect, it } from 'vitest';
import { CARD_BY_ID } from './cards';
import { STARTER_DECKS } from './decks';
import { applyAction, createMatch } from './engine';
import type { BoardPiece, GameAction, MatchState, Position, ResourceState, SpellTarget } from './types';

/**
 * Mejora 41 · Orcos: las ocho cartas complementarias de la Horda hacen lo
 * que dice su dosier (Despojos en `state.spoils`, Trofeos en el jugador).
 */

const orcos = STARTER_DECKS.find((deck) => deck.faction === 'orcos')!;
const rival = STARTER_DECKS.find((deck) => deck.faction === 'fury')!;
const BRAWLER = 'oso-forestal';
const SOURCE = Object.values(CARD_BY_ID).find((card) => card.type === 'mana' && card.faction === 'orcos')!.id;

const piece = (id: string, cardId: string, owner: 'player' | 'ai', x: number, y: number, extra: Partial<BoardPiece> = {}): BoardPiece => ({
  instanceId: id, cardId, owner, position: { x, y }, currentHealth: CARD_BY_ID[cardId]?.health ?? CARD_BY_ID[cardId]?.resistance ?? 1,
  attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [], ...extra,
});


const table = (cardIds: string | readonly string[], board: readonly BoardPiece[], extra: Partial<MatchState> = {}): MatchState => {
  const base = createMatch(orcos, rival, 41);
  const resources: ResourceState[] = Array.from({ length: 10 }, (_, index) => ({ instanceId: `src-${index}`, cardId: SOURCE, faction: 'orcos', exhausted: false }));
  const hand = (typeof cardIds === 'string' ? [cardIds] : cardIds).map((cardId, index) => ({ instanceId: index === 0 ? 'probada' : `probada-${index}`, cardId }));
  return { ...base, phase: 'main', activePlayer: 'player', turn: 3, terrain: [], board: [...board], mist: [],
    players: { ...base.players, player: { ...base.players.player, hand, resources, nexusHealth: 20, discard: [],
      unitDiscountPending: false, firstCardDiscountUsedThisTurn: true } }, ...extra };
};

const act = (state: MatchState, action: GameAction) => {
  const result = applyAction(state, action);
  expect(result.ok, result.error?.message).toBe(true);
  return result.state;
};

const cast = (state: MatchState, target?: SpellTarget) =>
  act(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'probada', ...(target ? { target } : {}) });

const choose = (state: MatchState, pick: { pieceId?: string; to?: Position }) => {
  const decision = state.pendingDecisions?.[0];
  expect(decision, 'hay una elección pendiente').toBeDefined();
  return act(state, { type: 'resolve-choice', playerId: 'player', decisionId: decision!.id, ...pick });
};

const attack = (state: MatchState, attackerId: string, defenderId: string) =>
  act(state, { type: 'attack-piece', playerId: 'player', attackerId, defenderId });

/** Pasa al comienzo del siguiente turno propio; `during` modifica el estado en el turno rival. */
const nextOwnTurn = (state: MatchState, during: (rivalTurn: MatchState) => MatchState = (rivalTurn) => rivalTurn) => {
  const first = act(state, { type: 'end-turn', playerId: 'player' });
  return act(during({ ...first, pendingDecisions: [], pendingSpark: undefined }), { type: 'end-turn', playerId: 'ai' });
};

const find = (state: MatchState, id: string) => state.board.find((unit) => unit.instanceId === id)!;

describe('Mejora 41 · Orcos según su dosier', () => {
  it('Chamana de la Ceniza puede quemar unos Despojos al comenzar tu turno para curar 2 al Nexo', () => {
    const turn = nextOwnTurn(table([], [piece('chamana', 'chamana-de-la-ceniza', 'player', 3, 6)], { spoils: [{ x: 5, y: 3 }] }));
    expect(turn.pendingDecisions?.[0]?.kind).toBe('spoils');
    const after = choose(turn, { to: { x: 5, y: 3 } });
    expect(after.players.player.nexusHealth).toBe(turn.players.player.nexusHealth + 2);
    expect(after.spoils).toEqual([]);
  });

  it('El Que Vuelve de la Pila regresa del descarte a unos Despojos con 10 Trofeos', () => {
    const base = table([], [], { spoils: [{ x: 4, y: 4 }] });
    const withPile = (trophies: number) => ({ ...base, players: { ...base.players, player: { ...base.players.player, trophies,
      discard: [{ instanceId: 'caido', cardId: 'el-que-vuelve-de-la-pila' }] } } });
    expect(nextOwnTurn(withPile(9)).board.some((unit) => unit.cardId === 'el-que-vuelve-de-la-pila')).toBe(false);
    const back = choose(nextOwnTurn(withPile(10)), { pieceId: 'caido', to: { x: 4, y: 4 } });
    expect(back.board.find((unit) => unit.cardId === 'el-que-vuelve-de-la-pila')?.position).toEqual({ x: 4, y: 4 });
    expect(back.spoils).toEqual([]);
    expect(back.players.player.discard.some((entry) => entry.instanceId === 'caido')).toBe(false);
  });

  it('Golpe al Caído hace 2 a una unidad, o 4 si ya estaba dañada', () => {
    const target = { kind: 'piece', pieceId: 'blanco' } as const;
    const fresh = cast(table('golpe-al-caido', [piece('blanco', BRAWLER, 'ai', 3, 2)]), target);
    expect(find(fresh, 'blanco').currentHealth).toBe(CARD_BY_ID[BRAWLER]!.health! - 2);
    const hurt = cast(table('golpe-al-caido', [piece('blanco', BRAWLER, 'ai', 3, 2, { currentHealth: 3 })]), target);
    expect(hurt.board.some((unit) => unit.instanceId === 'blanco')).toBe(false);
  });

  it('Carne para la Horda destruye una aliada y da +2/+2 permanente a hasta dos Orcos', () => {
    const orc = 'chamana-de-la-ceniza';
    const state = table('carne-para-la-horda', [piece('ofrenda', BRAWLER, 'player', 0, 5), piece('orco', orc, 'player', 3, 5), piece('otro', orc, 'player', 5, 5)]);
    const cast_ = cast(state, { kind: 'piece', pieceId: 'ofrenda' });
    expect(cast_.board.some((unit) => unit.instanceId === 'ofrenda')).toBe(false);
    const after = choose(choose(cast_, { pieceId: 'orco' }), { pieceId: 'otro' });
    expect([find(after, 'orco').permanentAttackBonus, find(after, 'otro').permanentHealthBonus]).toEqual([2, 2]);
  });

  it('La Última Carga quema los Trofeos: +1 de Ataque por cada 3 y Perforar para todas', () => {
    const base = table('la-ultima-carga', [piece('una', BRAWLER, 'player', 3, 5)]);
    const after = cast({ ...base, players: { ...base.players, player: { ...base.players.player, trophies: 7 } } });
    expect(after.players.player.trophies).toBe(0);
    expect(find(after, 'una').attackModifier).toBe(2);
    expect(find(after, 'una').grantedKeywords).toContain('pierce');
  });

  it('Hoguera del Campamento cura 2 a una aliada adyacente al comenzar tu turno', () => {
    const after = nextOwnTurn(table([], [piece('hoguera', 'hoguera-del-campamento', 'player', 3, 6), piece('herida', BRAWLER, 'player', 3, 5, { currentHealth: 1 })]));
    expect(find(after, 'herida').currentHealth).toBe(3);
  });

  it('Pozo de Despojos deja Despojos junto a él cuando muere una unidad, una vez por turno', () => {
    const state = table([], [piece('pozo', 'pozo-de-despojos', 'player', 0, 7),
      piece('a', BRAWLER, 'player', 3, 4, { currentHealth: 9 }), piece('presa', BRAWLER, 'ai', 3, 3, { currentHealth: 1 }),
      piece('b', BRAWLER, 'player', 5, 4, { currentHealth: 9 }), piece('otra', BRAWLER, 'ai', 5, 3, { currentHealth: 1 })]);
    const first = attack(state, 'a', 'presa');
    const nearPit = (s: MatchState) => (s.spoils ?? []).filter((cell) => Math.abs(cell.x - 0) + Math.abs(cell.y - 7) === 1).length;
    expect(nearPit(first)).toBe(1);
    expect(nearPit(attack(first, 'b', 'otra'))).toBe(1);
  });

  it('Arena de Desafíos da +1/+1 a tus unidades que la rodean al atacar a enemigas que también la rodean', () => {
    const board = [piece('luchadora', BRAWLER, 'player', 3, 5, { currentHealth: 9 }), piece('blanco', BRAWLER, 'ai', 3, 4, { currentHealth: 9 })];
    const plain = attack(table([], board), 'luchadora', 'blanco');
    const arena = attack(table([], [piece('arena', 'arena-de-desafios', 'player', 4, 5), ...board]), 'luchadora', 'blanco');
    expect(find(plain, 'blanco').currentHealth - find(arena, 'blanco').currentHealth).toBe(1);
    expect(find(arena, 'luchadora').currentHealth - find(plain, 'luchadora').currentHealth).toBe(1);
    const far = attack(table([], [piece('arena', 'arena-de-desafios', 'player', 0, 7), ...board]), 'luchadora', 'blanco');
    expect(find(far, 'blanco').currentHealth).toBe(find(plain, 'blanco').currentHealth);
  });
});
