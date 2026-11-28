import { describe, expect, it, vi } from 'vitest';
import type * as CardCatalog from './cards';
import type { BoardPiece } from './types';

// Carta sintética para probar el motor sin publicar un mazo incompleto.
vi.mock('./cards', async (importOriginal) => {
  const original = await importOriginal<typeof CardCatalog>();
  const template = original.CARD_BY_ID['sabueso-brasa']!;
  const hunter = original.CARD_BY_ID['fenix-pavesa']!;
  return { ...original, CARD_BY_ID: { ...original.CARD_BY_ID, 'test-hatchling': {
    ...template, id: 'test-hatchling', effects: [{ kind: 'passive', id: 'colosos-hatchling' }],
  }, 'test-predator': {
    ...template, id: 'test-predator', health: 3, effects: [{ kind: 'passive', id: 'colosos-predation' }, { kind: 'passive', id: 'colosos-hunger' }],
  }, 'test-hunter': {
    ...hunter, id: 'test-hunter', effects: [{ kind: 'passive', id: 'colosos-hunter' }, { kind: 'passive', id: 'colosos-pack' }],
  }, 'test-herbivore': {
    ...template, id: 'test-herbivore', health: 3, movement: 2,
    effects: [{ kind: 'passive', id: 'colosos-herbivore' }, { kind: 'passive', id: 'colosos-herd' }],
  } } };
});

import { STARTER_DECKS } from './decks';
import { applyAction, createMatch, getValidDevourTargets, previewAttackPiece } from './engine';
import { chooseBaselineAiAction } from './ai';

const herbivore = (instanceId: string, x: number, y: number, currentHealth = 3): BoardPiece => ({
  instanceId, cardId: 'test-herbivore', owner: 'player', position: { x, y }, currentHealth,
  attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [],
});

describe('Rebaño en el motor', () => {
  it('añade y retira Vida al conectar y separar herbívoros', () => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7);
    const initial = { ...base, terrain: [], board: [herbivore('a', 2, 5), herbivore('b', 3, 4)] };
    const joined = applyAction(initial, { type: 'move', playerId: 'player', pieceId: 'b', to: { x: 3, y: 5 } });
    expect(joined.ok).toBe(true);
    expect(joined.state.board.map((entry) => [entry.instanceId, entry.currentHealth, entry.herdHealthApplied]))
      .toEqual([['a', 4, 1], ['b', 4, 1]]);
    const movedAgain = { ...joined.state, board: joined.state.board.map((entry) => entry.instanceId === 'b' ? { ...entry, movedThisTurn: false } : entry) };
    const separated = applyAction(movedAgain, { type: 'move', playerId: 'player', pieceId: 'b', to: { x: 3, y: 4 } });
    expect(separated.ok).toBe(true);
    expect(separated.state.board.map((entry) => [entry.instanceId, entry.currentHealth, entry.herdHealthApplied]))
      .toEqual([['a', 3, 0], ['b', 3, 0]]);
  });

  it('resuelve una muerte cuando se pierde el último punto de Vida del apoyo', () => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7);
    const initial = { ...base, terrain: [], board: [
      { ...herbivore('a', 2, 5, 1), herdHealthApplied: 1 },
      { ...herbivore('b', 3, 5, 4), herdHealthApplied: 1 },
    ] };
    const result = applyAction(initial, { type: 'move', playerId: 'player', pieceId: 'b', to: { x: 3, y: 4 } });
    expect(result.ok).toBe(true);
    expect(result.state.board.some((entry) => entry.instanceId === 'a')).toBe(false);
    expect(result.state.players.player.discard.some((entry) => entry.instanceId === 'a')).toBe(true);
  });
});

describe('Manada en el motor', () => {
  it('aumenta un ataque contra una unidad junto a otro cazador aliado', () => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7);
    const attacker = { ...herbivore('hunter', 3, 5), cardId: 'test-hunter' };
    const support = { ...herbivore('support', 2, 3), cardId: 'test-hunter' };
    const target = { ...herbivore('target', 3, 3), owner: 'ai' as const, currentHealth: 7 };
    const state = { ...base, terrain: [], board: [attacker, support, target] };
    const withoutSupport = { ...state, board: [attacker, target] };
    expect(previewAttackPiece(withoutSupport, 'hunter', 'target')?.damageToDefender).toBe(2);
    const preview = previewAttackPiece(state, 'hunter', 'target');
    expect(preview?.damageToDefender).toBe(3);
    const result = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'hunter', defenderId: 'target' });
    expect(result.ok).toBe(true);
    expect(result.state.board.find((entry) => entry.instanceId === 'target')?.currentHealth).toBe(preview?.defenderHealthAfter);
  });
});

describe('Depredar en el motor', () => {
  it('concede +1/+1 al destruir una unidad y la previsión refleja el contraataque', () => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7);
    const attacker = { ...herbivore('predator', 3, 4, 2), cardId: 'test-predator' };
    const target = { ...herbivore('target', 3, 3, 1), cardId: 'sabueso-brasa', owner: 'ai' as const };
    const state = { ...base, terrain: [], board: [attacker, target] };
    const preview = previewAttackPiece(state, 'predator', 'target');
    const result = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'predator', defenderId: 'target' });
    expect(result.ok).toBe(true);
    expect(result.state.board.find((entry) => entry.instanceId === 'predator')).toMatchObject({
      currentHealth: preview?.attackerHealthAfter, predationGrowth: 1, permanentAttackBonus: 1, permanentHealthBonus: 1,
    });
  });

  it('no suma más allá de tres ni cobra por destruir estructuras', () => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7);
    const attacker = { ...herbivore('predator', 3, 4, 5), cardId: 'test-predator', predationGrowth: 3 };
    const enemy = { ...herbivore('target', 3, 3, 1), cardId: 'sabueso-brasa', owner: 'ai' as const };
    const state = { ...base, terrain: [], board: [attacker, enemy] };
    const result = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'predator', defenderId: 'target' });
    expect(result.ok).toBe(true);
    expect(result.state.board.find((entry) => entry.instanceId === 'predator')?.predationGrowth).toBe(3);
    const structure = { ...enemy, cardId: 'forja-carmesi' };
    const other = { ...state, board: [{ ...attacker, predationGrowth: 0 }, structure] };
    const structureHit = applyAction(other, { type: 'attack-piece', playerId: 'player', attackerId: 'predator', defenderId: 'target' });
    expect(structureHit.ok).toBe(true);
    expect(structureHit.state.board.find((entry) => entry.instanceId === 'predator')?.predationGrowth).toBe(0);
  });

  it('no concede crecimiento si la víctima sobrevive o si el depredador está silenciado', () => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7);
    const attacker = { ...herbivore('predator', 3, 4, 5), cardId: 'test-predator' };
    const enemy = { ...herbivore('target', 3, 3, 7), cardId: 'sabueso-brasa', owner: 'ai' as const };
    const survived = applyAction({ ...base, terrain: [], board: [attacker, enemy] },
      { type: 'attack-piece', playerId: 'player', attackerId: 'predator', defenderId: 'target' });
    expect(survived.ok).toBe(true);
    expect(survived.state.board.find((entry) => entry.instanceId === 'predator')?.predationGrowth).toBeUndefined();
    const silenced = { ...attacker, statuses: [{ kind: 'silenced' as const, expiresOnTurn: 2 }] };
    const killed = applyAction({ ...base, terrain: [], board: [silenced, { ...enemy, currentHealth: 1 }] },
      { type: 'attack-piece', playerId: 'player', attackerId: 'predator', defenderId: 'target' });
    expect(killed.ok).toBe(true);
    expect(killed.state.board.find((entry) => entry.instanceId === 'predator')?.predationGrowth).toBeUndefined();
  });
});

describe('Hambre en el motor', () => {
  it('la unidad propia que no atacó pierde Vida sin consumir su escudo', () => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7);
    const hungry = { ...herbivore('hungry', 2, 5), cardId: 'test-predator', statuses: [{ kind: 'shielded' as const, amount: 2 }] };
    const attacked = { ...herbivore('attacked', 4, 5), cardId: 'test-predator', attackedThisTurn: true };
    const enemy = { ...herbivore('enemy', 4, 2), cardId: 'test-predator', owner: 'ai' as const };
    const result = applyAction({ ...base, terrain: [], board: [hungry, attacked, enemy] }, { type: 'end-turn', playerId: 'player' });
    expect(result.ok).toBe(true);
    expect(result.state.board.find((entry) => entry.instanceId === 'hungry')).toMatchObject({ currentHealth: 2, statuses: [{ kind: 'shielded', amount: 2 }] });
    expect(result.state.board.find((entry) => entry.instanceId === 'attacked')?.currentHealth).toBe(3);
    expect(result.state.board.find((entry) => entry.instanceId === 'enemy')?.currentHealth).toBe(3);
  });

  it('la pérdida letal usa la resolución habitual de muerte', () => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7);
    const hungry = { ...herbivore('hungry', 2, 5, 1), cardId: 'test-predator' };
    const result = applyAction({ ...base, terrain: [], board: [hungry] }, { type: 'end-turn', playerId: 'player' });
    expect(result.ok).toBe(true);
    expect(result.state.board.some((entry) => entry.instanceId === 'hungry')).toBe(false);
    expect(result.state.players.player.discard.some((entry) => entry.instanceId === 'hungry')).toBe(true);
  });
});

describe('Alimentarse de un aliado', () => {
  it('admite una Cría y cura hasta la Vida máxima que incluyen las mejoras permanentes', () => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7);
    const predator = { ...herbivore('predator', 3, 4, 1), cardId: 'test-predator', permanentHealthBonus: 2 };
    const prey = { ...herbivore('prey', 2, 4, 1), cardId: 'test-hatchling' };
    const result = applyAction({ ...base, terrain: [], board: [predator, prey] },
      { type: 'devour-ally', playerId: 'player', attackerId: 'predator', targetId: 'prey' });
    expect(result.ok).toBe(true);
    expect(result.state.board.find((entry) => entry.instanceId === 'predator')?.currentHealth).toBe(5);
  });

  it('gasta el ataque, destruye la presa y cura sin conceder Depredar; Hambre sigue contando', () => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7);
    const predator = { ...herbivore('predator', 3, 4, 1), cardId: 'test-predator' };
    const prey = { ...herbivore('prey', 2, 4, 3), statuses: [{ kind: 'shielded' as const, amount: 3 }] };
    const state = { ...base, terrain: [], board: [predator, prey] };
    const result = applyAction(state, { type: 'devour-ally', playerId: 'player', attackerId: 'predator', targetId: 'prey' });
    expect(result.ok).toBe(true);
    expect(result.state.board.find((entry) => entry.instanceId === 'predator')).toMatchObject({
      currentHealth: 3, attackedThisTurn: true, predatorAteOnTurn: state.turn,
    });
    expect(result.state.board.find((entry) => entry.instanceId === 'predator')?.predationGrowth).toBeUndefined();
    expect(result.state.players.player.discard.some((entry) => entry.instanceId === 'prey')).toBe(true);
    const ended = applyAction(result.state, { type: 'end-turn', playerId: 'player' });
    expect(ended.state.board.find((entry) => entry.instanceId === 'predator')?.currentHealth).toBe(2);
  });

  it('no permite consumir dos veces ni acepta objetivos enemigos o no adyacentes', () => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7);
    const predator = { ...herbivore('predator', 3, 4), cardId: 'test-predator' };
    const prey = herbivore('prey', 2, 4);
    const distant = herbivore('distant', 1, 4);
    const second = herbivore('second', 4, 4);
    const enemy = { ...herbivore('enemy', 3, 3), owner: 'ai' as const };
    const state = { ...base, terrain: [], board: [predator, prey, distant, second, enemy] };
    expect(getValidDevourTargets(state, 'predator')).toEqual(['prey', 'second']);
    expect(applyAction(state, { type: 'devour-ally', playerId: 'player', attackerId: 'predator', targetId: 'enemy' }).ok).toBe(false);
    expect(applyAction(state, { type: 'devour-ally', playerId: 'player', attackerId: 'predator', targetId: 'distant' }).ok).toBe(false);
    const first = applyAction(state, { type: 'devour-ally', playerId: 'player', attackerId: 'predator', targetId: 'prey' });
    const resetAttack = { ...first.state, board: first.state.board.map((entry) => entry.instanceId === 'predator' ? { ...entry, attackedThisTurn: false } : entry) };
    expect(getValidDevourTargets(resetAttack, 'predator')).toEqual([]);
    expect(applyAction(resetAttack, { type: 'devour-ally', playerId: 'player', attackerId: 'predator', targetId: 'second' }).ok).toBe(false);
  });

  it('un ataque real posterior evita Hambre aunque antes se haya alimentado', () => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7);
    const predator = { ...herbivore('predator', 3, 4, 1), cardId: 'test-predator' };
    const prey = herbivore('prey', 2, 4);
    const enemy = { ...herbivore('enemy', 3, 3, 7), cardId: 'sabueso-brasa', owner: 'ai' as const };
    const first = applyAction({ ...base, terrain: [], board: [predator, prey, enemy] },
      { type: 'devour-ally', playerId: 'player', attackerId: 'predator', targetId: 'prey' });
    const resetAttack = { ...first.state, board: first.state.board.map((entry) => entry.instanceId === 'predator' ? { ...entry, attackedThisTurn: false } : entry) };
    const attacked = applyAction(resetAttack, { type: 'attack-piece', playerId: 'player', attackerId: 'predator', defenderId: 'enemy' });
    expect(attacked.ok).toBe(true);
    const healthAfterAttack = attacked.state.board.find((entry) => entry.instanceId === 'predator')?.currentHealth;
    const ended = applyAction(attacked.state, { type: 'end-turn', playerId: 'player' });
    expect(ended.state.board.find((entry) => entry.instanceId === 'predator')?.currentHealth).toBe(healthAfterAttack);
  });
});

describe('decisión de alimentarse de la IA', () => {
  it('considera curarse con una cría débil cuando no hay ataques, y evita hacerlo sin necesidad', () => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7);
    const predator = { ...herbivore('predator', 3, 3, 1), cardId: 'test-predator', owner: 'ai' as const };
    const prey = { ...herbivore('prey', 2, 3, 1), cardId: 'test-hatchling', owner: 'ai' as const };
    const state = { ...base, activePlayer: 'ai' as const, terrain: [], board: [predator, prey],
      players: { ...base.players, ai: { ...base.players.ai, hand: [], commanderPowerUsed: true } } };
    expect(chooseBaselineAiAction(state)).toMatchObject({ type: 'devour-ally', attackerId: 'predator', targetId: 'prey' });
    const healthy = { ...state, board: [{ ...predator, currentHealth: 3 }, prey] };
    expect(chooseBaselineAiAction(healthy).type).not.toBe('devour-ally');
    const valuablePrey = { ...state, board: [predator, { ...prey, currentHealth: 3 }] };
    expect(chooseBaselineAiAction(valuablePrey).type).not.toBe('devour-ally');
    const lowBenefit = { ...state, board: [{ ...predator, currentHealth: 2, permanentHealthBonus: 1 }, prey] };
    expect(chooseBaselineAiAction(lowBenefit).type).not.toBe('devour-ally');
  });
});
