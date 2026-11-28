import { describe, expect, it } from 'vitest';
import { clearChargePath, closedGateAt, connectedMycelium, createMist, expireMistAtTurnStart, isStraightCharge, mistRangedReduction, retreatOptions } from './newFactionMechanics';

describe('prototipos aislados de mecánicas de facción', () => {
  it('solo reconoce carga en un recorrido propio recto de al menos dos pasos', () => {
    expect(isStraightCharge([{ x: 0, y: 2 }, { x: 1, y: 2 }, { x: 2, y: 2 }])).toBe(true);
    expect(isStraightCharge([{ x: 4, y: 3 }, { x: 4, y: 2 }, { x: 4, y: 1 }])).toBe(true);
    expect(isStraightCharge([{ x: 0, y: 0 }, { x: 1, y: 0 }])).toBe(false);
    expect(isStraightCharge([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }])).toBe(false);
    expect(isStraightCharge([{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }])).toBe(false);
    expect(isStraightCharge([{ x: 6, y: 0 }, { x: 7, y: 0 }, { x: 8, y: 0 }])).toBe(false);
  });
  it('la niebla reduce un disparo lejano pero no un ataque adyacente', () => {
    const mist = [{ x: 3, y: 3 }];
    expect(mistRangedReduction({ x: 3, y: 0 }, { x: 3, y: 3 }, mist)).toBe(1);
    expect(mistRangedReduction({ x: 3, y: 2 }, { x: 3, y: 3 }, mist)).toBe(0);
    expect(mistRangedReduction({ x: 0, y: 0 }, { x: 2, y: 2 }, mist)).toBe(0);
  });

  it('reemplaza la niebla de una casilla y caduca solo al empezar el turno de su creador', () => {
    const initial = createMist([], { x: 2, y: 3 }, 'player');
    const otherTile = createMist(initial, { x: 4, y: 3 }, 'player');
    const replaced = createMist(otherTile, { x: 2, y: 3 }, 'ai');
    expect(initial).toEqual([{ position: { x: 2, y: 3 }, creator: 'player' }]);
    expect(replaced).toHaveLength(2);
    expect(expireMistAtTurnStart(replaced, 'player')).toEqual([{ position: { x: 2, y: 3 }, creator: 'ai' }]);
    expect(expireMistAtTurnStart(replaced, 'ai')).toEqual([{ position: { x: 4, y: 3 }, creator: 'player' }]);
    expect(createMist(replaced, { x: 8, y: 0 }, 'ai')).toBe(replaced);
  });

  it('conecta una cadena ortogonal de micelio, sin cruzar un hueco o una diagonal', () => {
    const nodes = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 1 }, { x: 7, y: 7 }];
    expect(connectedMycelium(nodes, { x: 0, y: 0 })).toEqual(nodes.slice(0, 3));
    expect(connectedMycelium(nodes, { x: 4, y: 4 })).toEqual([]);
    expect(connectedMycelium(nodes.filter((tile) => tile.x !== 1), { x: 0, y: 0 })).toEqual([nodes[0]]);
  });

  it('una carga necesita una línea ortogonal libre y casillas dentro del tablero', () => {
    expect(clearChargePath({ x: 0, y: 2 }, { x: 3, y: 2 }, [])).toEqual([{ x: 1, y: 2 }, { x: 2, y: 2 }]);
    expect(clearChargePath({ x: 3, y: 2 }, { x: 0, y: 2 }, [])).toEqual([{ x: 2, y: 2 }, { x: 1, y: 2 }]);
    expect(clearChargePath({ x: 0, y: 2 }, { x: 3, y: 2 }, [{ x: 1, y: 2 }])).toBeUndefined();
    expect(clearChargePath({ x: 0, y: 0 }, { x: 2, y: 2 }, [])).toBeUndefined();
    expect(clearChargePath({ x: 0, y: 0 }, { x: 0, y: 1 }, [])).toBeUndefined();
    expect(clearChargePath({ x: 0, y: 0 }, { x: 0, y: 8 }, [])).toBeUndefined();
  });

  it('las puertas cerradas bloquean y las abiertas dejan libre su casilla', () => {
    const gates = [{ position: { x: 2, y: 2 }, open: false }, { position: { x: 2, y: 3 }, open: true }];
    expect(closedGateAt(gates, { x: 2, y: 2 })).toBe(true);
    expect(closedGateAt(gates, { x: 2, y: 3 })).toBe(false);
    expect(closedGateAt(gates, { x: 2, y: 4 })).toBe(false);
  });

  it('la retirada solo propone casillas ortogonales libres dentro del tablero', () => {
    expect(retreatOptions({ x: 0, y: 0 }, [{ x: 1, y: 0 }])).toEqual([{ x: 0, y: 1 }]);
    expect(retreatOptions({ x: 7, y: 7 }, [{ x: 6, y: 7 }, { x: 7, y: 6 }])).toEqual([]);
  });
});
