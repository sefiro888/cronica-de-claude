import { describe, expect, it } from 'vitest';
import { FACTION_HABITS, HABIT_ANSWERS, withHabit } from './aiHabits';
import { field, unit } from './cardTestKit';
import { PLAYABLE_FACTIONS } from './factions';
import type { GameAction } from './types';

describe('manías de los comandantes', () => {
  it('cada pueblo tiene la suya, con su explicación y cómo aprovecharla', () => {
    for (const { id } of PLAYABLE_FACTIONS) {
      expect(FACTION_HABITS[id].tell.length, id).toBeGreaterThan(30);
      expect(HABIT_ANSWERS[FACTION_HABITS[id].habit].length, id).toBeGreaterThan(20);
    }
  });

  it('entre dos sitios parecidos despliega en el suyo, y no lo hace con un enemigo encima', () => {
    const state = field({ faction: 'corsarios', hand: ['corsarios-abordador-del-velo', 'oso-forestal'] });
    const action: GameAction = { type: 'play-card', playerId: 'player', cardInstanceId: 'mano-0', position: { x: 5, y: 7 } };
    const changed = withHabit(state, action, 'corsarios', 'player');
    expect(changed.type === 'play-card' && changed.position ? changed.position.x : 9).toBeLessThan(5);
    const pressed = { ...state, board: [unit('cerca', 'oso-forestal', 'ai', 5, 6)] };
    expect(withHabit(pressed, action, 'corsarios', 'player')).toEqual(action);
  });

  it('entre dos presas a tiro, el que busca al herido va a por el herido', () => {
    const state = field({ faction: 'shadow', board: [
      unit('yo', 'oso-forestal', 'player', 3, 4), unit('sano', 'oso-forestal', 'ai', 3, 3, { currentHealth: 20 }), unit('herido', 'oso-forestal', 'ai', 4, 4, { currentHealth: 1 }),
    ] });
    const action: GameAction = { type: 'attack-piece', playerId: 'player', attackerId: 'yo', defenderId: 'sano' };
    expect(withHabit(state, action, 'shadow', 'player')).toEqual({ ...action, defenderId: 'herido' });
  });

  it('no cambia una jugada buena por un capricho caro', () => {
    // Quien busca al más fuerte no deja escapar una baja segura por darle un arañazo.
    const state = field({ faction: 'fimbul', board: [
      unit('yo', 'oso-forestal', 'player', 3, 4), unit('grande', 'oso-forestal', 'ai', 3, 3, { attackModifier: 6, currentHealth: 20 }), unit('presa', 'oso-forestal', 'ai', 4, 4, { attackModifier: 3, currentHealth: 1 }),
    ] });
    const kill: GameAction = { type: 'attack-piece', playerId: 'player', attackerId: 'yo', defenderId: 'presa' };
    expect(withHabit(state, kill, 'fimbul', 'player')).toBe(kill);
    expect(withHabit(state, kill, undefined, 'player')).toBe(kill);
  });
});
