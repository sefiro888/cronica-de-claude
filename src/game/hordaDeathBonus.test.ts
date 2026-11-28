import { describe, expect, it, vi } from 'vitest';
import type * as CardsModule from './cards';
import type { BoardPiece, MatchState } from './types';

vi.mock('./cards', async (importOriginal) => {
  const original = await importOriginal<typeof CardsModule>();
  return { ...original, CARD_BY_ID: { ...original.CARD_BY_ID, 'rufian-prueba': {
    ...original.CARD_BY_ID['sabueso-brasa']!, id: 'rufian-prueba', subtype: 'Orco',
    effects: [{ kind: 'passive', id: 'horde-extra-trophy-on-death', value: 1 }],
  }, 'rastreador-prueba': {
    ...original.CARD_BY_ID['sabueso-brasa']!, id: 'rastreador-prueba', subtype: 'Orco',
    effects: [{ kind: 'passive', id: 'horde-wounded-bonus', value: 2 }],
  }, 'arquero-prueba': {
    ...original.CARD_BY_ID['sabueso-brasa']!, id: 'arquero-prueba', subtype: 'Orco',
    effects: [{ kind: 'passive', id: 'horde-threshold-attack', value: 1 }],
  }, 'estandarte-prueba': {
    ...original.CARD_BY_ID['forja-carmesi']!, id: 'estandarte-prueba',
    effects: [{ kind: 'passive', id: 'horde-virtual-trophies', value: 2 }],
  }, 'rinoceronte-prueba': {
    ...original.CARD_BY_ID['gigante-de-la-escarcha']!, id: 'rinoceronte-prueba',
    effects: [{ kind: 'passive', id: 'horde-threshold-discount' }],
  }, 'berserker-prueba': {
    ...original.CARD_BY_ID['sabueso-brasa']!, id: 'berserker-prueba', subtype: 'Orco',
    effects: [{ kind: 'passive', id: 'horde-pierce-at-six' }],
  }, 'portador-prueba': {
    ...original.CARD_BY_ID['sabueso-brasa']!, id: 'portador-prueba', subtype: 'Orco', health: 3,
    effects: [{ kind: 'passive', id: 'horde-threshold-scaling' }],
  }, 'comedor-prueba': {
    ...original.CARD_BY_ID['sabueso-brasa']!, id: 'comedor-prueba', subtype: 'Orco',
    effects: [{ kind: 'passive', id: 'horde-devour-adjacent' }],
  }, 'tamborilero-prueba': {
    ...original.CARD_BY_ID['sabueso-brasa']!, id: 'tamborilero-prueba', subtype: 'Orco',
    effects: [{ kind: 'passive', id: 'horde-drummer-aura' }],
  }, 'guerrero-sin-impulso-prueba': {
    ...original.CARD_BY_ID['sabueso-brasa']!, id: 'guerrero-sin-impulso-prueba', subtype: 'Orco', keywords: [], effects: [],
  }, 'tambor-campamento-prueba': {
    ...original.CARD_BY_ID['forja-carmesi']!, id: 'tambor-campamento-prueba',
    effects: [{ kind: 'passive', id: 'horde-camp-drum' }],
  }, 'empalizada-prueba': {
    ...original.CARD_BY_ID['forja-carmesi']!, id: 'empalizada-prueba',
    effects: [{ kind: 'passive', id: 'horde-palisade-growth' }],
  }, 'tumulo-prueba': {
    ...original.CARD_BY_ID['forja-carmesi']!, id: 'tumulo-prueba',
    effects: [{ kind: 'passive', id: 'horde-upkeep-damage-at-ten', value: 2 }],
  }, 'matriarca-prueba': {
    ...original.CARD_BY_ID['sabueso-brasa']!, id: 'matriarca-prueba',
    effects: [{ kind: 'passive', id: 'horde-first-enemy-death-draw' }],
  }, 'verdugo-prueba': {
    ...original.CARD_BY_ID['gigante-de-la-escarcha']!, id: 'verdugo-prueba',
    effects: [{ kind: 'passive', id: 'horde-execution-refresh' }],
  }, 'otra-vez-prueba': {
    ...original.CARD_BY_ID['lluvia-ceniza']!, id: 'otra-vez-prueba', cost: { generic: 0, colored: {} },
    effects: [{ kind: 'passive', id: 'horde-spend-refresh-attacks', value: 5 }],
  }, 'reparto-prueba': {
    ...original.CARD_BY_ID['lluvia-ceniza']!, id: 'reparto-prueba', cost: { generic: 0, colored: {} },
    effects: [{ kind: 'passive', id: 'horde-draw-per-threshold' }],
  }, 'banquete-prueba': {
    ...original.CARD_BY_ID['lluvia-ceniza']!, id: 'banquete-prueba', cost: { generic: 0, colored: {} },
    effects: [{ kind: 'passive', id: 'horde-burn-spoils-heal', value: 2 }],
  }, 'grito-prueba': {
    ...original.CARD_BY_ID['lluvia-ceniza']!, id: 'grito-prueba', cost: { generic: 0, colored: {} },
    effects: [{ kind: 'passive', id: 'horde-war-cry' }],
  }, 'hogueras-prueba': {
    ...original.CARD_BY_ID['lluvia-ceniza']!, id: 'hogueras-prueba', cost: { generic: 0, colored: {} },
    effects: [{ kind: 'passive', id: 'horde-double-trophies-this-turn' }],
  } } };
});

import { applyAction, createMatch, effectiveCost, getValidMoves, previewAttackPiece } from './engine';
import { CARD_BY_ID } from './cards';
import { shouldUseHordeRally } from './ai';
import { effectiveAttack } from './fimbul';
import { hordeContinuousAttackBonus } from './horda';
import { STARTER_DECKS } from './decks';

const unit = (id: string, cardId: string, owner: 'player' | 'ai', y: number): BoardPiece => ({
  instanceId: id, cardId, owner, position: { x: 3, y }, currentHealth: owner === 'ai' ? 1 : 8,
  attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [],
});

describe('Rastreador contra unidades heridas', () => {
  it('añade daño solo contra unidades heridas y la previsión coincide con el combate', () => {
    const base = battle();
    const state = { ...base, board: [unit('rastreador', 'rastreador-prueba', 'player', 4),
      { ...unit('objetivo', 'gigante-de-la-escarcha', 'ai', 3), currentHealth: 6 }] };
    const preview = previewAttackPiece(state, 'rastreador', 'objetivo');
    expect(preview?.damageToDefender).toBe(4);
    const result = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'rastreador', defenderId: 'objetivo' });
    expect(result.state.board.find((entry) => entry.instanceId === 'objetivo')?.currentHealth).toBe(preview?.defenderHealthAfter);
    const healthy = { ...state, board: [state.board[0]!, { ...state.board[1]!, currentHealth: 7 }] };
    expect(previewAttackPiece(healthy, 'rastreador', 'objetivo')?.damageToDefender).toBe(2);
  });
});

describe('Comedor de Despojos', () => {
  it('recoge la marca creada por una baja adyacente y gana +1/+1 permanente', () => {
    const base = battle();
    const scavenger = { ...unit('comedor', 'comedor-prueba', 'player', 3), position: { x: 2, y: 3 }, currentHealth: 3 };
    const state = { ...base, board: [...base.board, scavenger] };
    const result = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'atacante', defenderId: 'rufian' });
    expect(result.ok).toBe(true);
    expect(result.state.spoils).not.toContainEqual({ x: 3, y: 3 });
    expect(result.state.board.find((piece) => piece.instanceId === 'comedor')).toMatchObject({ currentHealth: 4, attackModifier: 1, permanentHealthBonus: 1, permanentAttackBonus: 1 });
  });

  it('un Comedor silenciado no recoge la marca adyacente', () => {
    const base = battle();
    const scavenger = { ...unit('comedor', 'comedor-prueba', 'player', 3), position: { x: 2, y: 3 },
      statuses: [{ kind: 'silenced' as const, expiresOnTurn: base.turn + 1 }] };
    const result = applyAction({ ...base, board: [...base.board, scavenger] }, { type: 'attack-piece', playerId: 'player', attackerId: 'atacante', defenderId: 'rufian' });
    expect(result.state.spoils).toContainEqual({ x: 3, y: 3 });
  });
});

describe('Tamborilero de guerra', () => {
  it('concede ataque a las unidades aliadas adyacentes y el bono desaparece al silenciarlo', () => {
    const base = battle();
    const ally = unit('aliado', 'sabueso-brasa', 'player', 4);
    const drummer = { ...unit('tambor', 'tamborilero-prueba', 'player', 4), position: { x: 2, y: 4 } };
    const enemy = { ...unit('enemigo', 'gigante-de-la-escarcha', 'ai', 3), currentHealth: 7 };
    const state = { ...base, board: [ally, drummer, enemy] };
    expect(hordeContinuousAttackBonus(state, ally)).toBe(1);
    expect(previewAttackPiece(state, 'aliado', 'enemigo')?.damageToDefender).toBe(3);
    const muted = { ...state, board: [ally, { ...drummer, statuses: [{ kind: 'silenced' as const, expiresOnTurn: state.turn + 1 }] }, enemy] };
    expect(previewAttackPiece(muted, 'aliado', 'enemigo')?.damageToDefender).toBe(2);
  });

  it('a seis Trofeos permite moverse al entrar, sin conceder un ataque inmediato', () => {
    const base = battle();
    const ally = { ...unit('aliado', 'guerrero-sin-impulso-prueba', 'player', 4), enteredOnTurn: base.turn };
    const drummer = { ...unit('tambor', 'tamborilero-prueba', 'player', 4), position: { x: 2, y: 4 } };
    const enemy = { ...unit('enemigo', 'gigante-de-la-escarcha', 'ai', 3), currentHealth: 7 };
    const state = { ...base, board: [ally, drummer, enemy], players: { ...base.players, player: { ...base.players.player, trophies: 6 } } };
    expect(getValidMoves(state, 'aliado').length).toBeGreaterThan(0);
    expect(applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'aliado', defenderId: 'enemigo' }).ok).toBe(false);
    const below = { ...state, players: { ...state.players, player: { ...state.players.player, trophies: 5 } } };
    expect(getValidMoves(below, 'aliado')).toEqual([]);
  });

  it('el contraataque y su previsión incluyen el bono continuo de Trofeos', () => {
    const base = battle();
    const attacker = { ...unit('atacante', 'gigante-de-la-escarcha', 'player', 4), currentHealth: 7 };
    const defender = { ...unit('defensor', 'arquero-prueba', 'ai', 3), currentHealth: 6 };
    const state = { ...base, board: [attacker, defender], players: { ...base.players, ai: { ...base.players.ai, trophies: 3 } } };
    const preview = previewAttackPiece(state, 'atacante', 'defensor');
    expect(preview?.retaliationToAttacker).toBe(3);
    const result = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'atacante', defenderId: 'defensor' });
    expect(result.state.board.find((piece) => piece.instanceId === 'atacante')?.currentHealth).toBe(4);
  });

  it('no aplica al contraataque simultáneo los Trofeos obtenidos por la misma baja', () => {
    const base = battle();
    const attacker = { ...unit('atacante', 'gigante-de-la-escarcha', 'player', 4), currentHealth: 7 };
    const defender = { ...unit('defensor', 'arquero-prueba', 'ai', 3), currentHealth: 1 };
    const state = { ...base, board: [attacker, defender], players: { ...base.players, ai: { ...base.players.ai, trophies: 2 } } };
    const preview = previewAttackPiece(state, 'atacante', 'defensor');
    const result = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'atacante', defenderId: 'defensor' });
    expect(preview?.retaliationToAttacker).toBe(2);
    expect(result.state.board.find((piece) => piece.instanceId === 'atacante')?.currentHealth).toBe(5);
  });
});

describe('Tambor de la Horda', () => {
  it('refuerza a los Orcos propios solo desde el primer umbral y deja de hacerlo al ser silenciado', () => {
    const base = battle();
    const orc = unit('orco', 'guerrero-sin-impulso-prueba', 'player', 4);
    const nonOrc = { ...unit('bestia', 'sabueso-brasa', 'player', 4), position: { x: 4, y: 4 } };
    const rival = { ...unit('rival', 'guerrero-sin-impulso-prueba', 'ai', 3), position: { x: 5, y: 3 } };
    const drum = { ...unit('tambor', 'tambor-campamento-prueba', 'player', 7), position: { x: 0, y: 7 } };
    const state = { ...base, board: [orc, nonOrc, rival, drum], players: { ...base.players, player: { ...base.players.player, trophies: 3 } } };
    expect(hordeContinuousAttackBonus(state, orc)).toBe(1);
    expect(hordeContinuousAttackBonus(state, nonOrc)).toBe(0);
    expect(hordeContinuousAttackBonus(state, rival)).toBe(0);
    const below = { ...state, players: { ...state.players, player: { ...state.players.player, trophies: 2 } } };
    expect(hordeContinuousAttackBonus(below, orc)).toBe(0);
    const muted = { ...state, board: [orc, nonOrc, rival, { ...drum, statuses: [{ kind: 'silenced' as const, expiresOnTurn: state.turn + 1 }] }] };
    expect(hordeContinuousAttackBonus(muted, orc)).toBe(0);
  });

  it('a seis Trofeos permite a un Orco recién desplegado moverse aunque esté lejos del tambor', () => {
    const base = battle();
    const orc = { ...unit('orco', 'guerrero-sin-impulso-prueba', 'player', 4), enteredOnTurn: base.turn };
    const drum = { ...unit('tambor', 'tambor-campamento-prueba', 'player', 7), position: { x: 0, y: 7 } };
    const state = { ...base, board: [orc, drum], players: { ...base.players, player: { ...base.players.player, trophies: 6 } } };
    expect(getValidMoves(state, 'orco').length).toBeGreaterThan(0);
    const below = { ...state, players: { ...state.players, player: { ...state.players.player, trophies: 5 } } };
    expect(getValidMoves(below, 'orco')).toEqual([]);
  });

  it('suma tambores distintos y respeta los Trofeos virtuales del estandarte', () => {
    const base = battle();
    const orc = unit('orco', 'guerrero-sin-impulso-prueba', 'player', 4);
    const first = { ...unit('tambor-1', 'tambor-campamento-prueba', 'player', 7), position: { x: 0, y: 7 } };
    const second = { ...first, instanceId: 'tambor-2', position: { x: 1, y: 7 } };
    const banner = { ...unit('estandarte', 'estandarte-prueba', 'player', 7), position: { x: 2, y: 7 } };
    const state = { ...base, board: [orc, first, second, banner], players: { ...base.players, player: { ...base.players.player, trophies: 1 } } };
    expect(hordeContinuousAttackBonus(state, orc)).toBe(2);
    expect(state.players.player.trophies).toBe(1);
  });
});

describe('Empalizada de Huesos', () => {
  it('gana resistencia permanente por una unidad enemiga o aliada destruida en una casilla adyacente', () => {
    const base = battle();
    const attacker = { ...unit('atacante', 'gigante-de-la-escarcha', 'player', 4), currentHealth: 7 };
    const victim = { ...unit('victima', 'sabueso-brasa', 'ai', 3), currentHealth: 1 };
    const palisade = { ...unit('empalizada', 'empalizada-prueba', 'player', 3), position: { x: 2, y: 3 }, currentHealth: 4 };
    const first = applyAction({ ...base, board: [attacker, victim, palisade] }, { type: 'attack-piece', playerId: 'player', attackerId: 'atacante', defenderId: 'victima' });
    expect(first.state.board.find((piece) => piece.instanceId === 'empalizada')).toMatchObject({ currentHealth: 5, permanentHealthBonus: 1 });
    const enemy = { ...unit('enemigo', 'gigante-de-la-escarcha', 'ai', 2), currentHealth: 7 };
    const ally = { ...unit('aliado', 'sabueso-brasa', 'player', 3), currentHealth: 1 };
    const secondState = { ...first.state, activePlayer: 'ai' as const, board: [...first.state.board.filter((piece) => piece.instanceId !== 'atacante'), enemy, ally] };
    const second = applyAction(secondState, { type: 'attack-piece', playerId: 'ai', attackerId: 'enemigo', defenderId: 'aliado' });
    expect(second.ok).toBe(true);
    expect(second.state.board.find((piece) => piece.instanceId === 'empalizada')).toMatchObject({ currentHealth: 6, permanentHealthBonus: 2 });
  });

  it('no crece por estructuras ni cuando está silenciada', () => {
    const base = battle();
    const attacker = { ...unit('atacante', 'gigante-de-la-escarcha', 'player', 4), currentHealth: 7 };
    const structure = { ...unit('estructura', 'forja-carmesi', 'ai', 3), currentHealth: 1 };
    const palisade = { ...unit('empalizada', 'empalizada-prueba', 'player', 3), position: { x: 2, y: 3 }, currentHealth: 4 };
    const result = applyAction({ ...base, board: [attacker, structure, palisade] }, { type: 'attack-piece', playerId: 'player', attackerId: 'atacante', defenderId: 'estructura' });
    expect(result.state.board.find((piece) => piece.instanceId === 'empalizada')?.currentHealth).toBe(4);
    const silenced = { ...palisade, statuses: [{ kind: 'silenced' as const, expiresOnTurn: base.turn + 1 }] };
    const victim = { ...unit('victima', 'sabueso-brasa', 'ai', 3), currentHealth: 1 };
    const muted = applyAction({ ...base, board: [attacker, victim, silenced] }, { type: 'attack-piece', playerId: 'player', attackerId: 'atacante', defenderId: 'victima' });
    expect(muted.state.board.find((piece) => piece.instanceId === 'empalizada')?.currentHealth).toBe(4);
  });
});

describe('Gran Túmulo', () => {
  it('daña al Nexo al acabar el turno propio si se alcanza el tercer umbral', () => {
    const base = battle();
    const tumulus = { ...unit('tumulo', 'tumulo-prueba', 'player', 7), position: { x: 0, y: 7 }, currentHealth: 4 };
    const state = { ...base, board: [tumulus], players: { ...base.players, player: { ...base.players.player, trophies: 10 } } };
    const result = applyAction(state, { type: 'end-turn', playerId: 'player' });
    expect(result.ok).toBe(true);
    expect(result.state.players.ai.nexusHealth).toBe(state.players.ai.nexusHealth - 2);
    const below = { ...state, players: { ...state.players, player: { ...state.players.player, trophies: 9 } } };
    expect(applyAction(below, { type: 'end-turn', playerId: 'player' }).state.players.ai.nexusHealth).toBe(state.players.ai.nexusHealth);
  });

  it('puede ganar la partida y no activa silenciado ni en el turno rival', () => {
    const base = battle();
    const tumulus = { ...unit('tumulo', 'tumulo-prueba', 'player', 7), position: { x: 0, y: 7 }, currentHealth: 4 };
    const state = { ...base, board: [tumulus], players: { player: { ...base.players.player, trophies: 10 }, ai: { ...base.players.ai, nexusHealth: 2 } } };
    const lethal = applyAction(state, { type: 'end-turn', playerId: 'player' });
    expect(lethal.state).toMatchObject({ phase: 'finished', winner: 'player' });
    const silenced = { ...tumulus, statuses: [{ kind: 'silenced' as const, expiresOnTurn: state.turn + 1 }] };
    expect(applyAction({ ...state, board: [silenced] }, { type: 'end-turn', playerId: 'player' }).state.phase).not.toBe('finished');
    const rivalTurn = { ...state, activePlayer: 'ai' as const };
    expect(applyAction(rivalTurn, { type: 'end-turn', playerId: 'ai' }).state.players.ai.nexusHealth).toBe(2);
  });
});

describe('Verdugo de la Horda', () => {
  it('recupera un ataque al destruir una unidad, una sola vez por turno', () => {
    const base = battle();
    const executioner = { ...unit('verdugo', 'verdugo-prueba', 'player', 4), currentHealth: 7 };
    const firstVictim = { ...unit('primera', 'sabueso-brasa', 'ai', 3), currentHealth: 1 };
    const secondVictim = { ...firstVictim, instanceId: 'segunda', position: { x: 4, y: 4 } };
    const state = { ...base, board: [executioner, firstVictim, secondVictim] };
    const first = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'verdugo', defenderId: 'primera' });
    expect(first.state.board.find((piece) => piece.instanceId === 'verdugo')).toMatchObject({ attackedThisTurn: false, hordeExecutionUsedTurn: state.turn });
    const second = applyAction(first.state, { type: 'attack-piece', playerId: 'player', attackerId: 'verdugo', defenderId: 'segunda' });
    expect(second.ok).toBe(true);
    expect(second.state.board.find((piece) => piece.instanceId === 'verdugo')?.attackedThisTurn).toBe(true);
  });

  it('no recupera el ataque si cae en el contraataque', () => {
    const base = battle();
    const executioner = { ...unit('verdugo', 'verdugo-prueba', 'player', 4), currentHealth: 1 };
    const victim = { ...unit('victima', 'sabueso-brasa', 'ai', 3), currentHealth: 1 };
    const result = applyAction({ ...base, board: [executioner, victim] }, { type: 'attack-piece', playerId: 'player', attackerId: 'verdugo', defenderId: 'victima' });
    expect(result.ok).toBe(true);
    expect(result.state.board.some((piece) => piece.instanceId === 'verdugo')).toBe(false);
  });

  it('no recupera el ataque al destruir una estructura', () => {
    const base = battle();
    const executioner = { ...unit('verdugo', 'verdugo-prueba', 'player', 4), currentHealth: 7 };
    const structure = { ...unit('estructura', 'forja-carmesi', 'ai', 3), currentHealth: 1 };
    const result = applyAction({ ...base, board: [executioner, structure] }, { type: 'attack-piece', playerId: 'player', attackerId: 'verdugo', defenderId: 'estructura' });
    expect(result.ok).toBe(true);
    expect(result.state.board.find((piece) => piece.instanceId === 'verdugo')?.attackedThisTurn).toBe(true);
  });
});

describe('Matriarca del Hueso', () => {
  it('también roba en el turno rival cuando una unidad enemiga cae al contraatacar', () => {
    const base = battle();
    const matriarch = { ...unit('matriarca', 'matriarca-prueba', 'player', 7), position: { x: 0, y: 7 } };
    const defender = { ...unit('defensor', 'gigante-de-la-escarcha', 'player', 4), currentHealth: 7 };
    const attacker = { ...unit('atacante', 'sabueso-brasa', 'ai', 3), currentHealth: 1 };
    const state = { ...base, activePlayer: 'ai' as const, board: [matriarch, defender, attacker] };
    const result = applyAction(state, { type: 'attack-piece', playerId: 'ai', attackerId: 'atacante', defenderId: 'defensor' });
    expect(result.ok).toBe(true);
    expect(result.state.players.player.hand.length).toBe(state.players.player.hand.length + 1);
  });

  it('cada copia activa roba solo en la primera baja enemiga del turno', () => {
    const base = battle();
    const matriarch = { ...unit('matriarca', 'matriarca-prueba', 'player', 7), position: { x: 0, y: 7 } };
    const other = { ...matriarch, instanceId: 'otra-matriarca', position: { x: 1, y: 7 } };
    const killer = { ...unit('asesino', 'gigante-de-la-escarcha', 'player', 4), currentHealth: 7 };
    const victim = { ...unit('victima', 'sabueso-brasa', 'ai', 3), currentHealth: 1 };
    const initial = { ...base, board: [matriarch, other, killer, victim] };
    const before = initial.players.player.hand.length;
    const first = applyAction(initial, { type: 'attack-piece', playerId: 'player', attackerId: 'asesino', defenderId: 'victima' });
    expect(first.state.players.player.hand.length).toBe(before + 2);
    const secondKiller = { ...killer, instanceId: 'segundo', position: { x: 4, y: 4 } };
    const secondVictim = { ...victim, instanceId: 'segunda', position: { x: 4, y: 3 } };
    const next = { ...first.state, board: [...first.state.board, secondKiller, secondVictim] };
    const second = applyAction(next, { type: 'attack-piece', playerId: 'player', attackerId: 'segundo', defenderId: 'segunda' });
    expect(second.state.players.player.hand.length).toBe(before + 2);
  });

  it('no roba si entra después de la primera baja enemiga ni si está silenciada', () => {
    const base = battle();
    const killer = { ...unit('asesino', 'gigante-de-la-escarcha', 'player', 4), currentHealth: 7 };
    const victim = { ...unit('victima', 'sabueso-brasa', 'ai', 3), currentHealth: 1 };
    const matriarch = { ...unit('matriarca', 'matriarca-prueba', 'player', 7), position: { x: 0, y: 7 },
      statuses: [{ kind: 'silenced' as const, expiresOnTurn: base.turn + 1 }] };
    const state = { ...base, board: [killer, victim, matriarch] };
    const first = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'asesino', defenderId: 'victima' });
    expect(first.state.players.player.hand.length).toBe(state.players.player.hand.length);
    const next = { ...first.state, board: [{ ...killer, instanceId: 'segundo' }, { ...victim, instanceId: 'segunda' }, { ...matriarch, statuses: [] }] };
    const second = applyAction(next, { type: 'attack-piece', playerId: 'player', attackerId: 'segundo', defenderId: 'segunda' });
    expect(second.state.players.player.hand.length).toBe(state.players.player.hand.length);
  });
});

describe('poder experimental de Ghorak', () => {
  it('gasta Trofeos reales y recupera solo ataques realizados este turno', () => {
    const base = battle();
    const attacker = { ...unit('luchador', 'sabueso-brasa', 'player', 6), attackedThisTurn: true, attackedOnTurn: base.turn };
    const breaker = { ...unit('minero', 'sabueso-brasa', 'player', 7), position: { x: 4, y: 7 }, attackedThisTurn: true };
    const state = { ...base, board: [attacker, breaker], players: { ...base.players, player: { ...base.players.player,
      trophies: 6, hand: [{ instanceId: 'poder', cardId: 'otra-vez-prueba' }] } } };
    const result = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'poder' });
    expect(result.ok).toBe(true);
    expect(result.state.players.player.trophies).toBe(1);
    expect(result.state.board.find((piece) => piece.instanceId === 'luchador')?.attackedThisTurn).toBe(false);
    expect(result.state.board.find((piece) => piece.instanceId === 'minero')?.attackedThisTurn).toBe(true);
  });

  it('rechaza el coste sin consumir la carta si faltan Trofeos', () => {
    const base = battle();
    const spell = { instanceId: 'poder', cardId: 'otra-vez-prueba' };
    const state = { ...base, players: { ...base.players, player: { ...base.players.player, trophies: 4, hand: [spell] } } };
    const result = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'poder' });
    expect(result.ok).toBe(false);
    expect(result.state.players.player.hand).toEqual([spell]);
  });

  it('la IA solo contempla el poder si puede pagar y aprovechar un ataque recuperado', () => {
    const base = battle();
    const attacker = { ...base.board[0]!, attackedThisTurn: true, attackedOnTurn: base.turn };
    const state = { ...base, board: [attacker, base.board[1]!], players: { ...base.players, player: { ...base.players.player, trophies: 5 } } };
    expect(shouldUseHordeRally(state, 'player', 5)).toBe(true);
    expect(shouldUseHordeRally({ ...state, board: [attacker] }, 'player', 5)).toBe(false);
    expect(shouldUseHordeRally({ ...state, players: { ...state.players, player: { ...state.players.player, trophies: 4 } } }, 'player', 5)).toBe(false);
  });

  it('la IA no gasta los Trofeos si al bajar de umbral cae la única unidad que podría atacar', () => {
    const base = battle();
    const attacker = { ...unit('portador', 'portador-prueba', 'player', 4), currentHealth: 1,
      hordeHealthApplied: 1, attackedThisTurn: true, attackedOnTurn: base.turn };
    const state = { ...base, board: [attacker, base.board[1]!], players: { ...base.players, player: { ...base.players.player, trophies: 5 } } };
    expect(shouldUseHordeRally(state, 'player', 5)).toBe(false);
    expect(state.board[0]?.currentHealth).toBe(1);
    expect(state.players.player.trophies).toBe(5);
  });
});

describe('hechizos de la Horda', () => {
  it('La Noche de las Hogueras cambia el Trofeo base a dos solo hasta el final del turno', () => {
    const base = battle();
    const attacker = { ...unit('atacante', 'gigante-de-la-escarcha', 'player', 4), currentHealth: 7 };
    const victim = { ...unit('victima', 'sabueso-brasa', 'ai', 3), currentHealth: 1 };
    const state = { ...base, board: [attacker, victim], players: { ...base.players, player: { ...base.players.player,
      hand: [{ instanceId: 'hogueras1', cardId: 'hogueras-prueba' }, { instanceId: 'hogueras2', cardId: 'hogueras-prueba' }] } } };
    const first = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'hogueras1' });
    const second = applyAction(first.state, { type: 'play-card', playerId: 'player', cardInstanceId: 'hogueras2' });
    const kill = applyAction(second.state, { type: 'attack-piece', playerId: 'player', attackerId: 'atacante', defenderId: 'victima' });
    expect(kill.state.players.player.trophies).toBe(3); // dos por la baja y uno extra del comandante
    expect(kill.state.players.ai.trophies).toBe(1);
    const next = { ...kill.state, turn: state.turn + 1, activePlayer: 'player' as const,
      board: [{ ...attacker, attackedThisTurn: false }, { ...victim, instanceId: 'otra' }] };
    const later = applyAction(next, { type: 'attack-piece', playerId: 'player', attackerId: 'atacante', defenderId: 'otra' });
    expect(later.state.players.player.trophies).toBe(5); // uno por la baja y uno del comandante
  });

  it('el Grito refuerza unidades actuales y posteriores, se acumula y termina con el turno', () => {
    const base = battle();
    const ally = unit('aliado', 'guerrero-sin-impulso-prueba', 'player', 4);
    const state = { ...base, board: [ally], players: { ...base.players, player: { ...base.players.player, trophies: 6,
      hand: [{ instanceId: 'grito1', cardId: 'grito-prueba' }, { instanceId: 'grito2', cardId: 'grito-prueba' }] } } };
    const first = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'grito1' });
    expect(first.ok).toBe(true);
    expect(hordeContinuousAttackBonus(first.state, ally)).toBe(2);
    const second = applyAction(first.state, { type: 'play-card', playerId: 'player', cardInstanceId: 'grito2' });
    const laterAlly = { ...ally, instanceId: 'posterior', position: { x: 2, y: 5 } };
    expect(hordeContinuousAttackBonus(second.state, laterAlly)).toBe(4);
    const ended = applyAction(second.state, { type: 'end-turn', playerId: 'player' });
    expect(hordeContinuousAttackBonus(ended.state, ally)).toBe(0);
  });

  it('el Grito conserva el valor fijado al lanzarlo aunque cambien los Trofeos', () => {
    const base = battle();
    const ally = unit('aliado', 'guerrero-sin-impulso-prueba', 'player', 4);
    const state = { ...base, board: [ally], players: { ...base.players, player: { ...base.players.player, trophies: 5,
      hand: [{ instanceId: 'grito', cardId: 'grito-prueba' }] } } };
    const result = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'grito' });
    const later = { ...result.state, players: { ...result.state.players, player: { ...result.state.players.player, trophies: 6 } } };
    expect(hordeContinuousAttackBonus(later, ally)).toBe(1);
  });

  it.each([[0, 1], [3, 1], [6, 2], [10, 3]])('reparte %i Trofeos en %i robos sin gastarlos', (trophies, count) => {
    const base = battle();
    const state = { ...base, players: { ...base.players, player: { ...base.players.player, trophies,
      hand: [{ instanceId: 'reparto', cardId: 'reparto-prueba' }] } } };
    const result = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'reparto' });
    expect(result.ok).toBe(true);
    expect(result.state.players.player.hand).toHaveLength(count);
    expect(result.state.players.player.trophies).toBe(trophies);
  });

  it('quema todos los Despojos y cura dos por marca sin superar el máximo', () => {
    const base = battle();
    const state = { ...base, spoils: [{ x: 1, y: 1 }, { x: 2, y: 2 }, { x: 3, y: 3 }],
      players: { ...base.players, player: { ...base.players.player, nexusHealth: 32,
        hand: [{ instanceId: 'banquete', cardId: 'banquete-prueba' }] } } };
    const result = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'banquete' });
    expect(result.ok).toBe(true);
    expect(result.state.spoils).toEqual([]);
    expect(result.state.players.player.nexusHealth).toBe(34);
    expect(state.spoils).toHaveLength(3);
  });

  it('reparte usando umbrales virtuales sin añadir Trofeos a la reserva', () => {
    const base = battle();
    const banner = { ...unit('estandarte', 'estandarte-prueba', 'player', 7), position: { x: 0, y: 7 } };
    const state = { ...base, board: [banner], players: { ...base.players, player: { ...base.players.player, trophies: 4,
      hand: [{ instanceId: 'reparto', cardId: 'reparto-prueba' }] } } };
    const result = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'reparto' });
    expect(result.state.players.player.hand).toHaveLength(2);
    expect(result.state.players.player.trophies).toBe(4);
  });

  it('sin Despojos, el banquete no cura', () => {
    const base = battle();
    const state = { ...base, spoils: [], players: { ...base.players, player: { ...base.players.player, nexusHealth: 20,
      hand: [{ instanceId: 'banquete', cardId: 'banquete-prueba' }] } } };
    const result = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'banquete' });
    expect(result.state.players.player.nexusHealth).toBe(20);
  });
});

describe('umbrales de Trofeos de la Horda', () => {
  it('aplica el primer umbral con un estandarte, pero lo pierde al silenciarlo', () => {
    const base = battle();
    const banner = { ...unit('estandarte', 'estandarte-prueba', 'player', 7), position: { x: 1, y: 7 } };
    const state = { ...base, players: { ...base.players, player: { ...base.players.player, trophies: 1 } },
      board: [unit('arquero', 'arquero-prueba', 'player', 4), unit('objetivo', 'gigante-de-la-escarcha', 'ai', 3), banner] };
    expect(previewAttackPiece(state, 'arquero', 'objetivo')?.damageToDefender).toBe(3);
    expect(hordeContinuousAttackBonus(state, state.board[0]!)).toBe(1);
    expect(effectiveAttack(state.board[0]!, CARD_BY_ID['arquero-prueba']!, state)).toBe(3);
    const muted = { ...state, board: state.board.map((entry) => entry.instanceId === 'estandarte'
      ? { ...entry, statuses: [{ kind: 'silenced' as const, expiresOnTurn: state.turn + 1 }] } : entry) };
    expect(previewAttackPiece(muted, 'arquero', 'objetivo')?.damageToDefender).toBe(2);
    expect(hordeContinuousAttackBonus(muted, muted.board[0]!)).toBe(0);
    expect(state.players.player.trophies).toBe(1);
  });

  it('reduce solo el coste genérico por cada umbral sin alterar los Trofeos reales', () => {
    const base = battle();
    const state = { ...base, players: { ...base.players, player: { ...base.players.player, trophies: 10 } } };
    const card = CARD_BY_ID['rinoceronte-prueba']!;
    const cost = effectiveCost(state, 'player', card);
    expect(cost.generic).toBe(Math.max(0, card.cost.generic - 3));
    expect(cost.colored).toEqual(card.cost.colored);
    expect(state.players.player.trophies).toBe(10);
  });

  it('Perforar depende de los Trofeos disponibles al comenzar el ataque', () => {
    const base = battle();
    const state = { ...base, board: [unit('berserker', 'berserker-prueba', 'player', 4), unit('objetivo', 'sabueso-brasa', 'ai', 3)],
      players: { ...base.players, player: { ...base.players.player, trophies: 6 } } };
    expect(previewAttackPiece(state, 'berserker', 'objetivo')?.pierceOverkill).toBe(1);
    const hit = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'berserker', defenderId: 'objetivo' });
    expect(hit.state.players.ai.nexusHealth).toBe(state.players.ai.nexusHealth - 1);
    const below = { ...state, players: { ...state.players, player: { ...state.players.player, trophies: 5 } } };
    expect(previewAttackPiece(below, 'berserker', 'objetivo')?.pierceOverkill).toBe(0);
    const without = applyAction(below, { type: 'attack-piece', playerId: 'player', attackerId: 'berserker', defenderId: 'objetivo' });
    expect(without.state.players.ai.nexusHealth).toBe(below.players.ai.nexusHealth);
  });

  it('el Portador gana Vida al alcanzar un umbral y la pierde al dejar de alcanzarlo', () => {
    const base = battle();
    const portador = { ...unit('portador', 'portador-prueba', 'player', 7), currentHealth: 3, position: { x: 0, y: 7 } };
    const state = { ...base, board: [...base.board, portador], players: { ...base.players, player: { ...base.players.player, trophies: 2 } } };
    const result = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'atacante', defenderId: 'rufian' });
    expect(result.state.board.find((entry) => entry.instanceId === 'portador')).toMatchObject({ currentHealth: 4, hordeHealthApplied: 1 });
    const spent = { ...result.state, players: { ...result.state.players, player: { ...result.state.players.player, trophies: 0 } } };
    const ended = applyAction(spent, { type: 'end-turn', playerId: 'player' });
    expect(ended.state.board.find((entry) => entry.instanceId === 'portador')).toMatchObject({ currentHealth: 3, hordeHealthApplied: 0 });
  });
});
const battle = (): MatchState => {
  const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 12);
  return { ...base, terrain: [], board: [unit('atacante', 'sabueso-brasa', 'player', 4), unit('rufian', 'rufian-prueba', 'ai', 3)],
    players: { player: { ...base.players.player, commanderId: 'ghorak-el-que-cuenta-cascos' },
      ai: { ...base.players.ai, commanderId: 'ghorak-el-que-cuenta-cascos' } } };
};

describe('Trofeo adicional del Rufián', () => {
  it('se suma a la baja normal para su dueño y no se concede al rival', () => {
    const state = battle();
    const result = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'atacante', defenderId: 'rufian' });
    expect(result.ok).toBe(true);
    expect(result.state.players.ai.trophies).toBe(2);
    expect(result.state.players.player.trophies).toBe(2);
  });

  it('no concede el Trofeo adicional si la unidad está silenciada', () => {
    const state = battle();
    const board = state.board.map((entry) => entry.instanceId === 'rufian'
      ? { ...entry, statuses: [{ kind: 'silenced' as const, expiresOnTurn: state.turn + 1 }] } : entry);
    const result = applyAction({ ...state, board }, { type: 'attack-piece', playerId: 'player', attackerId: 'atacante', defenderId: 'rufian' });
    expect(result.ok).toBe(true);
    expect(result.state.players.ai.trophies).toBe(1);
  });
});
