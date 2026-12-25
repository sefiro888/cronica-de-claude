import { describe, expect, it } from 'vitest';
import { chooseNextAiAction } from './ai';
import { act, field, unit, type FieldOptions } from './cardTestKit';

/**
 * La IA con los hechizos y poderes de Alba y Grillete. Antes apuntaba por
 * costumbre a la unidad más fuerte: jugaba «Rescate a Tiempo» sobre una sana o
 * «Sin Honor» sobre una que ya no podía atacar.
 */
const aimed = (options: FieldOptions, wanted: 'play-card' | 'commander-power' = 'play-card'): string | undefined => {
  let state = field(options);
  for (let step = 0; step < 12; step += 1) {
    const action = chooseNextAiAction(state, new Set(), 'normal', 'player');
    if (action.type === wanted && 'target' in action) return action.target?.kind === 'piece' ? action.target.pieceId : 'sin objetivo';
    if (action.type === wanted) return 'sin objetivo';
    if (action.type === 'end-turn') return undefined;
    state = act(state, action);
  }
  return undefined;
};
const KYROS = 'kyros-el-que-salio-del-laberinto';
const NEFRU = 'nefru-la-escriba-justa';
const used = { commanderPowerUsed: true };
/** Una carta que no puede jugar: con la mano vacía tiraría lo que fuera, porque eso le da cinco nuevas. */
const EXTRA = 'emboscada';

describe('la IA sabe a quién señalar con Alba y Grillete', () => {
  it('da la Gesta al Campeón que está más cerca de ser Leyenda', () => {
    expect(aimed({ faction: 'alba', hand: ['primera-gesta'], player: used, board: [
      unit('nuevo', KYROS, 'player', 1, 7), unit('casi', NEFRU, 'player', 6, 7, { gestaCount: 2 }),
    ] })).toBe('casi');
  });

  it('rescata a la que está a punto de caer, y guarda la carta si todas están sanas', () => {
    const board = (health: number) => [unit('sana', KYROS, 'player', 1, 7), unit('tocada', 'oso-forestal', 'player', 6, 7, { currentHealth: health })];
    expect(aimed({ faction: 'alba', hand: ['rescate-a-tiempo', EXTRA], player: used, board: board(1) })).toBe('tocada');
    expect(aimed({ faction: 'alba', hand: ['rescate-a-tiempo', EXTRA], player: used, board: board(4) })).toBeUndefined();
  });

  it('Sin Honor solo en una recién llegada que ya tiene a quién pegar', () => {
    const board = (enteredOnTurn: number) => [unit('m', 'mercenario-sin-bandera', 'player', 3, 4, { enteredOnTurn, attackedThisTurn: enteredOnTurn !== 5 }), unit('e', 'oso-forestal', 'ai', 3, 3)];
    expect(aimed({ faction: 'grillete', hand: ['sin-honor', EXTRA], player: used, board: board(5) })).toBe('m');
    expect(aimed({ faction: 'grillete', hand: ['sin-honor', EXTRA], player: used, board: board(1) })).toBeUndefined();
  });

  it('Ysolde llama a un Campeón en cuanto puede; Corvan espera a una pieza que lo valga', () => {
    expect(aimed({ faction: 'alba', deck: [NEFRU, 'oso-forestal'] }, 'commander-power')).toBe('sin objetivo');
    const prey = [unit('grande', 'dragon-caldera', 'ai', 3, 2, { currentHealth: 4 }), unit('chica', 'ratero-del-muelle', 'ai', 5, 2)];
    expect(aimed({ faction: 'grillete', board: prey, player: { infamia: 4 } }, 'commander-power')).toBe('grande');
    expect(aimed({ faction: 'grillete', board: prey, player: { infamia: 2 } }, 'commander-power')).toBeUndefined();
  });
});
