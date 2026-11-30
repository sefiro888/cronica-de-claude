import { describe, expect, it } from 'vitest';
import { BOARD_SIZE } from './board';
import { CARD_BY_ID } from './cards';
import { STARTER_DECKS } from './decks';
import { applyAction, createMatch, getValidAttacks, getValidDeploymentPositions, getValidMoves } from './engine';
import { CORSAIR_HARBOR_ROWS, DWARVEN_GATE_ROWS, MYCELIUM_CROSSROADS_ROWS, NEW_FACTION_ROUTE_ROWS, dwarvenCellElevation, generateNewFactionTerrain, generateTerrain, goblinRouteConnected, isCorsairWater, isDwarvenVoid, isGoblinVoid, isMyceliumChasm, mirrorPosition, terrainAt } from './terrain';
import type { BoardPiece, MatchState, PlayerId, Position, TerrainTile } from './types';

const pieza = (instanceId: string, cardId: string, owner: PlayerId, position: Position): BoardPiece => {
  const card = CARD_BY_ID[cardId]!;
  return {
    instanceId, cardId, owner, position,
    currentHealth: card.health ?? card.resistance ?? 1,
    attackModifier: 0, movedThisTurn: false, attackedThisTurn: false,
    enteredOnTurn: 0, statuses: [],
  };
};

/** Partida en fase principal con el terreno que se le indique. */
const conTerreno = (terrain: readonly TerrainTile[], board: readonly BoardPiece[] = []): MatchState => ({
  ...createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 11),
  phase: 'main',
  activePlayer: 'player',
  terrain,
  board,
});

describe('rutas de las cuatro facciones nuevas', () => {
  for (const [layout, rows] of Object.entries(NEW_FACTION_ROUTE_ROWS) as [keyof typeof NEW_FACTION_ROUTE_ROWS, readonly string[]][]) {
    it(`${layout} conserva salidas simétricas y todos sus caminos conectados`, () => {
      expect(rows[0]).toBe('.######.');
      expect(rows[7]).toBe('.######.');
      expect(rows.some((row) => row.slice(1, 7).includes('.'))).toBe(true);
      const terrain = generateNewFactionTerrain(layout);
      expect(terrain.filter((tile) => tile.kind === 'rubble')).toHaveLength(2);
      expect(terrain.filter((tile) => tile.kind === 'cover')).toHaveLength(2);
      for (const tile of terrain) {
        expect(terrain.some((other) => other.position.x === 7 - tile.position.x && other.position.y === 7 - tile.position.y)).toBe(true);
      }
      const blocked = new Set(terrain.filter((tile) => tile.kind === 'rubble').map((tile) => `${tile.position.x},${tile.position.y}`));
      const open = new Set(rows.flatMap((row, y) => [...row].flatMap((cell, x) => cell === '#' && !blocked.has(`${x},${y}`) ? [`${x},${y}`] : [])));
      const seen = new Set<string>();
      const queue = ['3,0'];
      while (queue.length) {
        const cell = queue.shift()!;
        if (seen.has(cell)) continue;
        seen.add(cell);
        const [x = 0, y = 0] = cell.split(',').map(Number);
        for (const [dx = 0, dy = 0] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const next = `${x + dx},${y + dy}`;
          if (open.has(next) && !seen.has(next)) queue.push(next);
        }
      }
      expect(seen.size).toBe(open.size);
      const match = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 42, { boardLayout: layout });
      expect(match.terrain).toEqual(terrain);
      const deployments = getValidDeploymentPositions({ ...match, phase: 'main' }, 'player');
      expect(deployments).toHaveLength(6);
    });
  }
});

describe('reparto del terreno', () => {
  it('la misma semilla da siempre el mismo mapa', () => {
    expect(generateTerrain(1234)).toEqual(generateTerrain(1234));
  });

  it('es simétrico: cada casilla tiene su gemela opuesta', () => {
    for (const seed of [1, 7, 42, 999, 31337]) {
      const tiles = generateTerrain(seed);
      for (const tile of tiles) {
        const gemela = mirrorPosition(tile.position);
        const encontrada = tiles.find(
          (candidate) => candidate.position.x === gemela.x && candidate.position.y === gemela.y,
        );
        expect(encontrada, `semilla ${seed}: falta la gemela de (${tile.position.x},${tile.position.y})`).toBeDefined();
        expect(encontrada?.kind).toBe(tile.kind);
      }
    }
  });

  it('nunca ocupa las filas de despliegue ni la columna del Nexo', () => {
    for (let seed = 1; seed <= 60; seed += 1) {
      for (const tile of generateTerrain(seed)) {
        expect(tile.position.y, `semilla ${seed}`).not.toBe(0);
        expect(tile.position.y, `semilla ${seed}`).not.toBe(BOARD_SIZE - 1);
        expect([BOARD_SIZE / 2 - 1, BOARD_SIZE / 2], `semilla ${seed}`).not.toContain(tile.position.x);
      }
    }
  });

  it('nunca pone dos casillas de terreno encima de la misma', () => {
    for (let seed = 1; seed <= 60; seed += 1) {
      const claves = generateTerrain(seed).map((tile) => `${tile.position.x},${tile.position.y}`);
      expect(new Set(claves).size, `semilla ${seed}`).toBe(claves.length);
    }
  });

  it('cada partida nace con su mapa repartido', () => {
    const match = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 4242);
    expect(match.terrain.length).toBeGreaterThan(0);
    expect(match.terrain).toEqual(generateTerrain(4242));
  });
});

describe('puerto corsario jugable', () => {
  const harbor = () => createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 4242, { boardLayout: 'corsair-harbor' });

  it('mantiene dos salidas amplias, una cubierta central y un desvío lateral', () => {
    const state = harbor();
    expect(state.boardLayout).toBe('corsair-harbor');
    expect(CORSAIR_HARBOR_ROWS).toHaveLength(8);
    expect(getValidDeploymentPositions(state, 'player')).toHaveLength(6);
    expect(getValidDeploymentPositions(state, 'ai')).toHaveLength(6);
    for (const y of [2, 3, 4, 5]) {
      expect(isCorsairWater({ x: 5, y })).toBe(true);
      expect([0, 1, 2, 3, 4, 6, 7].every((x) => !isCorsairWater({ x, y }))).toBe(true);
    }
    expect(state.terrain.filter((tile) => tile.kind === 'rubble')).toHaveLength(2);
    expect(state.terrain.filter((tile) => tile.kind === 'cover')).toHaveLength(2);
    expect(state.terrain.filter((tile) => tile.kind === 'water').every((tile) => isCorsairWater(tile.position))).toBe(true);
  });

  it('no deja pisar el canal ni cruzarlo por tierra; se puede disparar sobre el agua', () => {
    const state = { ...harbor(), turn: 3, board: [
      pieza('tirador', 'elemental-tormenta', 'player', { x: 4, y: 4 }),
      pieza('blanco', 'centinela-cristal', 'ai', { x: 6, y: 4 }),
    ] };
    expect(getValidMoves(state, 'tirador')).not.toContainEqual({ x: 5, y: 4 });
    const shot = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'tirador', defenderId: 'blanco' });
    expect(shot.ok).toBe(true);
  });
});

describe('Puerta Profunda jugable', () => {
  const gate = () => createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 4242, { boardLayout: 'dwarven-gate' });

  it('tiene salidas de seis, dos rampas amplias y un campo simétrico', () => {
    const state = gate();
    expect(DWARVEN_GATE_ROWS).toHaveLength(8);
    expect(getValidDeploymentPositions(state, 'player')).toHaveLength(6);
    expect(getValidDeploymentPositions(state, 'ai')).toHaveLength(6);
    for (const tile of state.terrain) {
      expect(state.terrain.some((other) => other.kind === tile.kind && other.position.x === 7 - tile.position.x && other.position.y === 7 - tile.position.y)).toBe(true);
      if (tile.kind !== 'water') expect(isDwarvenVoid(tile.position)).toBe(false);
    }
    expect(state.terrain.filter((tile) => tile.kind === 'rubble')).toHaveLength(2);
    expect(state.terrain.filter((tile) => tile.kind === 'cover')).toHaveLength(2);
    expect([0, 1, 2, 5, 6, 7].every((x) => !isDwarvenVoid({ x, y: 2 }))).toBe(true);
    expect(isDwarvenVoid({ x: 3, y: 2 })).toBe(true);
    expect(dwarvenCellElevation({ x: 3, y: 1 })).toBeGreaterThan(dwarvenCellElevation({ x: 2, y: 2 }));
    expect(dwarvenCellElevation({ x: 2, y: 2 })).toBeGreaterThan(dwarvenCellElevation({ x: 2, y: 3 }));
  });

  it('permite bajar por las dos rampas y bloquea el salto sobre la grieta', () => {
    const base = { ...gate(), turn: 3 };
    for (const x of [1, 6]) {
      const state = { ...base, board: [pieza(`rampa-${x}`, 'sabueso-brasa', 'player', { x, y: 1 })] };
      expect(getValidMoves(state, `rampa-${x}`)).toContainEqual({ x, y: 2 });
    }
    const gap = { ...base, board: [pieza('grieta', 'sabueso-brasa', 'player', { x: 3, y: 1 })] };
    expect(getValidMoves(gap, 'grieta')).not.toContainEqual({ x: 3, y: 2 });
  });

  it('conserva el cruce volador y el tiro a distancia sobre el hueco', () => {
    const base = { ...gate(), turn: 3 };
    const flyer = { ...base, board: [pieza('ave', 'fenix-pavesa', 'player', { x: 3, y: 1 })] };
    expect(getValidMoves(flyer, 'ave')).toContainEqual({ x: 3, y: 3 });
    const shot = { ...base, board: [
      pieza('tirador', 'elemental-tormenta', 'player', { x: 3, y: 3 }),
      pieza('blanco', 'centinela-cristal', 'ai', { x: 5, y: 3 }),
    ] };
    expect(getValidAttacks(shot, 'tirador').pieceIds).toContain('blanco');
  });
});

describe('Cruces del Micelio jugable', () => {
  const crossroads = () => createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 4242, { boardLayout: 'mycelium-crossroads' });

  it('ofrece tres carriles amplios, cruces escalonados y salidas simétricas', () => {
    const state = crossroads();
    expect(MYCELIUM_CROSSROADS_ROWS).toHaveLength(8);
    expect(getValidDeploymentPositions(state, 'player')).toHaveLength(6);
    expect(getValidDeploymentPositions(state, 'ai')).toHaveLength(6);
    expect(state.terrain.filter((tile) => tile.kind === 'rubble')).toHaveLength(2);
    expect(state.terrain.filter((tile) => tile.kind === 'cover')).toHaveLength(2);
    for (const tile of state.terrain.filter((tile) => tile.kind === 'water')) {
      const mirror = mirrorPosition(tile.position);
      expect(isMyceliumChasm(mirror)).toBe(true);
    }
    expect(state.terrain.filter((tile) => tile.kind !== 'water').every((tile) => !isMyceliumChasm(tile.position))).toBe(true);
    for (const y of [2, 5]) {
      expect([0, 1, 3, 4, 6, 7].every((x) => !isMyceliumChasm({ x, y }))).toBe(true);
      expect(isMyceliumChasm({ x: 2, y })).toBe(true);
      expect(isMyceliumChasm({ x: 5, y })).toBe(true);
    }
    expect(isMyceliumChasm({ x: 5, y: 3 })).toBe(false);
    expect(isMyceliumChasm({ x: 2, y: 4 })).toBe(false);
  });

  it('bloquea el salto terrestre y deja cambiar de carril por los cruces', () => {
    const base = { ...crossroads(), turn: 3 };
    const blocked = { ...base, board: [pieza('bloqueada', 'sabueso-brasa', 'player', { x: 1, y: 2 })] };
    expect(getValidMoves(blocked, 'bloqueada')).not.toContainEqual({ x: 2, y: 2 });
    const crossing = { ...base, board: [pieza('cruce', 'sabueso-brasa', 'player', { x: 4, y: 3 })] };
    expect(getValidMoves(crossing, 'cruce')).toContainEqual({ x: 5, y: 3 });
    const flyer = { ...base, board: [pieza('ave', 'fenix-pavesa', 'player', { x: 1, y: 2 })] };
    expect(getValidMoves(flyer, 'ave')).toContainEqual({ x: 3, y: 2 });
  });
});

describe('desguace goblin ilustrado', () => {
  const stage = () => createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 4242, { boardLayout: 'goblin-illustrated' });

  it('despliega varias cartas en ambas plataformas y deja libre la escalera', () => {
    const state = stage();
    expect(getValidDeploymentPositions(state, 'player')).toHaveLength(6);
    expect(getValidDeploymentPositions(state, 'ai')).toHaveLength(6);
    expect(state.terrain.filter((tile) => tile.kind === 'rubble')).toHaveLength(2);
    expect(state.terrain.filter((tile) => tile.kind === 'cover')).toHaveLength(2);
    expect(state.terrain.filter((tile) => tile.kind !== 'water').every((tile) => !isGoblinVoid(tile.position))).toBe(true);
    expect(goblinRouteConnected({ x: 5, y: 1 }, { x: 6, y: 1 })).toBe(true);
    expect(goblinRouteConnected({ x: 5, y: 6 }, { x: 6, y: 6 })).toBe(true);
    expect(goblinRouteConnected({ x: 5, y: 3 }, { x: 6, y: 3 })).toBe(false);
  });

  it('permite bajar al puente por la escalera y evita el salto sobre el abismo', () => {
    const base = { ...stage(), turn: 3 };
    const stairs = { ...base, board: [pieza('stairs', 'sabueso-brasa', 'player', { x: 5, y: 1 })] };
    const gap = { ...base, board: [pieza('gap', 'sabueso-brasa', 'player', { x: 5, y: 3 })] };
    expect(getValidMoves(stairs, 'stairs')).toContainEqual({ x: 6, y: 1 });
    expect(getValidMoves(gap, 'gap')).not.toContainEqual({ x: 6, y: 3 });
  });

  it('no permite golpear cuerpo a cuerpo a través del hueco', () => {
    const state = { ...stage(), turn: 3, board: [
      pieza('atacante', 'sabueso-brasa', 'player', { x: 5, y: 3 }),
      pieza('defensor', 'centinela-cristal', 'ai', { x: 6, y: 3 }),
    ] };
    expect(getValidAttacks(state, 'atacante').pieceIds).not.toContain('defensor');
  });
});

describe('ruinas', () => {
  const ruinas = [{ kind: 'rubble' as const, position: { x: 3, y: 4 } }];

  it('no se puede terminar el movimiento encima', () => {
    const state = conTerreno(ruinas, [pieza('u1', 'sabueso-brasa', 'player', { x: 3, y: 5 })]);
    const destinos = getValidMoves(state, 'u1');
    expect(destinos.some((cell) => cell.x === 3 && cell.y === 4)).toBe(false);
  });

  it('tampoco volando: los escombros no son un obstáculo que se sobrevuele', () => {
    const state = conTerreno(ruinas, [pieza('v1', 'fenix-pavesa', 'player', { x: 3, y: 5 })]);
    expect(getValidMoves(state, 'v1').some((cell) => cell.x === 3 && cell.y === 4)).toBe(false);
  });

  it('cortan el paso: no se puede cruzar por encima', () => {
    const state = conTerreno(ruinas, [pieza('u1', 'ariete-volcanico', 'player', { x: 3, y: 6 })]);
    // La casilla de más allá de las ruinas queda inalcanzable en línea recta.
    expect(getValidMoves(state, 'u1').some((cell) => cell.x === 3 && cell.y === 3)).toBe(false);
  });

  it('no se puede desplegar sobre ellas', () => {
    const enFilaPropia = [{ kind: 'rubble' as const, position: { x: 2, y: 7 } }];
    const state = conTerreno(enFilaPropia);
    const casillas = getValidDeploymentPositions(state, 'player');
    expect(casillas.some((cell) => cell.x === 2 && cell.y === 7)).toBe(false);
    // El resto de la fila sigue disponible.
    expect(casillas.some((cell) => cell.x === 3 && cell.y === 7)).toBe(true);
  });

  it('cortan la línea de tiro de los ataques a distancia', () => {
    const state = conTerreno(ruinas, [
      pieza('tirador', 'elemental-tormenta', 'player', { x: 3, y: 5 }),
      pieza('blanco', 'centinela-cristal', 'ai', { x: 3, y: 3 }),
    ]);
    const result = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'tirador', defenderId: 'blanco' });
    expect(result.ok).toBe(false);
  });
});

describe('cobertura', () => {
  const cobertura = [{ kind: 'cover' as const, position: { x: 3, y: 3 } }];

  it('resta 1 de daño a los disparos recibidos', () => {
    const board = [
      pieza('tirador', 'elemental-tormenta', 'player', { x: 3, y: 5 }),
      pieza('blanco', 'golem-azur', 'ai', { x: 3, y: 3 }),
    ];
    const conCobertura = applyAction(conTerreno(cobertura, board), {
      type: 'attack-piece', playerId: 'player', attackerId: 'tirador', defenderId: 'blanco',
    });
    const sinCobertura = applyAction(conTerreno([], board), {
      type: 'attack-piece', playerId: 'player', attackerId: 'tirador', defenderId: 'blanco',
    });
    expect(conCobertura.ok && sinCobertura.ok).toBe(true);
    const vidaCon = conCobertura.state.board.find((p) => p.instanceId === 'blanco')?.currentHealth ?? 0;
    const vidaSin = sinCobertura.state.board.find((p) => p.instanceId === 'blanco')?.currentHealth ?? 0;
    expect(vidaCon).toBe(vidaSin + 1);
  });

  it('no protege del cuerpo a cuerpo: ahí ya estás encima', () => {
    const board = [
      pieza('bruto', 'sabueso-brasa', 'player', { x: 3, y: 4 }),
      pieza('blanco', 'golem-azur', 'ai', { x: 3, y: 3 }),
    ];
    const conCobertura = applyAction(conTerreno(cobertura, board), {
      type: 'attack-piece', playerId: 'player', attackerId: 'bruto', defenderId: 'blanco',
    });
    const sinCobertura = applyAction(conTerreno([], board), {
      type: 'attack-piece', playerId: 'player', attackerId: 'bruto', defenderId: 'blanco',
    });
    const vidaCon = conCobertura.state.board.find((p) => p.instanceId === 'blanco')?.currentHealth;
    const vidaSin = sinCobertura.state.board.find((p) => p.instanceId === 'blanco')?.currentHealth;
    expect(vidaCon).toBe(vidaSin);
  });

  it('sí se puede pisar y desplegar en ella', () => {
    const state = conTerreno([{ kind: 'cover', position: { x: 2, y: 7 } }], [
      pieza('u1', 'sabueso-brasa', 'player', { x: 2, y: 6 }),
    ]);
    expect(getValidDeploymentPositions(state, 'player').some((c) => c.x === 2 && c.y === 7)).toBe(true);
    expect(terrainAt(state, { x: 2, y: 7 })).toBe('cover');
  });
});
