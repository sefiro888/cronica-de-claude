import { BOARD_SIZE } from './board';
import { nextRandom } from './random';
import type { MatchState, Position, TerrainKind, TerrainTile } from './types';

/**
 * Terreno del campo de batalla.
 *
 * Reglas de reparto, pensadas para que el mapa condicione la partida sin
 * decidirla:
 *
 * 1. **Simétrico por rotación.** Cada casilla de terreno tiene su gemela en la
 *    posición opuesta del tablero. Si un jugador tiene unas ruinas delante de
 *    su Nexo, el otro las tiene igual: nadie hereda un mapa peor por sortearlo.
 * 2. **Nunca en las filas de despliegue.** Las filas 0 y 7 son donde entran las
 *    unidades; llenarlas de escombros bloquearía el juego.
 * 3. **Nunca en la columna del Nexo** (la del centro por la que se ataca de
 *    frente): el mapa no debe tapiar el objetivo de la partida.
 * 4. Las ruinas no se tocan entre sí, para no formar muros continuos que
 *    partan el tablero en dos.
 */

/** Cuántos pares de casillas de cada tipo se reparten. */
const RUBBLE_PAIRS = 2;
const COVER_PAIRS = 2;

/** Casilla opuesta por rotación de 180°: la gemela del reparto simétrico. */
export const mirrorPosition = (position: Position): Position => ({
  x: BOARD_SIZE - 1 - position.x,
  y: BOARD_SIZE - 1 - position.y,
});

const isDeployRow = (position: Position): boolean =>
  position.y === 0 || position.y === BOARD_SIZE - 1;

/** Columna central por la que se llega al Nexo (con 8 casillas, las dos del medio). */
const isNexusLane = (position: Position): boolean =>
  position.x === BOARD_SIZE / 2 - 1 || position.x === BOARD_SIZE / 2;

const adjacent = (a: Position, b: Position): boolean =>
  Math.abs(a.x - b.x) <= 1 && Math.abs(a.y - b.y) <= 1;

/**
 * Reparte el terreno de una partida a partir de su semilla: la misma semilla
 * da siempre el mismo mapa, así que una revancha se juega en el mismo campo.
 */
export const generateTerrain = (seed: number): readonly TerrainTile[] => {
  const tiles: TerrainTile[] = [];
  // `nextRandom` devuelve `{ state, value }`: el estado se encadena para que
  // cada tirada dependa de la anterior, igual que hace el barajado del mazo.
  let random = nextRandom(seed >>> 0);

  const roll = (max: number): number => {
    random = nextRandom(random.state);
    return Math.floor(random.value * max);
  };

  const place = (kind: TerrainKind, pairs: number) => {
    for (let pair = 0; pair < pairs; pair += 1) {
      // Varios intentos y se abandona: más vale un mapa con menos terreno que
      // un bucle infinito buscando hueco en un tablero apretado.
      for (let attempt = 0; attempt < 40; attempt += 1) {
        const position = { x: roll(BOARD_SIZE), y: roll(BOARD_SIZE) };
        const twin = mirrorPosition(position);
        if (isDeployRow(position) || isDeployRow(twin)) continue;
        if (isNexusLane(position)) continue;
        // Ni encima de otra casilla de terreno, ni pegada a ella si son ruinas.
        const choca = tiles.some((tile) => {
          if (tile.position.x === position.x && tile.position.y === position.y) return true;
          if (tile.position.x === twin.x && tile.position.y === twin.y) return true;
          return kind === 'rubble' && tile.kind === 'rubble'
            && (adjacent(tile.position, position) || adjacent(tile.position, twin));
        });
        if (choca) continue;
        // Una casilla no puede ser su propia gemela (centro exacto del tablero).
        if (position.x === twin.x && position.y === twin.y) continue;
        tiles.push({ kind, position }, { kind, position: twin });
        break;
      }
    }
  };

  place('rubble', RUBBLE_PAIRS);
  place('cover', COVER_PAIRS);
  return tiles;
};

/** Dos plataformas de seis casillas, cubierta central de cinco y paso lateral
 * de dos: ambos bandos tienen las mismas rutas y pueden colocar varias
 * unidades en paralelo. El agua no es
 * un obstáculo destructible; una unidad voladora puede cruzarla sin posarse. */
export const CORSAIR_HARBOR_ROWS = [
  '.######.',
  '########',
  '#####.##',
  '#####.##',
  '#####.##',
  '#####.##',
  '########',
  '.######.',
] as const;

export const isCorsairWater = (position: Position): boolean =>
  CORSAIR_HARBOR_ROWS[position.y]?.[position.x] === '.';

/** Agua y un par de ruinas rompibles en cada mitad. Mantenerlas fuera de las
 * filas de despliegue deja varios caminos abiertos desde el primer turno. */
const routeTerrain = (rows: readonly string[], rubble: Position, cover: Position): readonly TerrainTile[] => [
  ...rows.flatMap((row, y) => [...row].flatMap((cell, x) =>
    cell === '.' ? [{ kind: 'water' as const, position: { x, y } }] : [])),
  { kind: 'rubble', position: rubble }, { kind: 'rubble', position: mirrorPosition(rubble) },
  { kind: 'cover', position: cover }, { kind: 'cover', position: mirrorPosition(cover) },
];

export const generateCorsairTerrain = (): readonly TerrainTile[] =>
  routeTerrain(CORSAIR_HARBOR_ROWS, { x: 1, y: 2 }, { x: 6, y: 2 });

/** Dos terrazas de seis casillas, dos rampas anchas y una grieta escalonada.
 * El campo es simétrico por rotación: ambos Nexos tienen la misma salida. */
export const DWARVEN_GATE_ROWS = [
  '.######.',
  '########',
  '###..###',
  '####.###',
  '###.####',
  '###..###',
  '########',
  '.######.',
] as const;

export const isDwarvenVoid = (position: Position): boolean =>
  DWARVEN_GATE_ROWS[position.y]?.[position.x] === '.';

/** La rampa ocupa toda la tercera fila de cada lado, salvo el hueco central. */
export const dwarvenCellElevation = (position: Position): number =>
  position.y <= 1 || position.y >= 6 ? .42 : position.y === 2 || position.y === 5 ? .21 : 0;

/** `water` representa aquí un vacío infranqueable para terrestres; voladoras
 * y disparos conservan las reglas de cruce que ya usa el puerto corsario. */
export const generateDwarvenTerrain = (): readonly TerrainTile[] =>
  routeTerrain(DWARVEN_GATE_ROWS, { x: 2, y: 2 }, { x: 6, y: 3 });

/** Dos grietas longitudinales separan tres caminos de dos casillas. Los
 * cruces escalonados de las filas 3 y 4 dejan cambiar de carril a mitad de
 * campo sin convertir la ruta principal en una fila única.
 * El mapa se refleja al girar media vuelta para que ambos Nexos tengan las
 * mismas opciones de salida y de cruce. */
export const MYCELIUM_CROSSROADS_ROWS = [
  '.######.',
  '########',
  '##.##.##',
  '##.#####',
  '#####.##',
  '##.##.##',
  '########',
  '.######.',
] as const;

export const isMyceliumChasm = (position: Position): boolean =>
  MYCELIUM_CROSSROADS_ROWS[position.y]?.[position.x] === '.';

export const generateMyceliumTerrain = (): readonly TerrainTile[] =>
  routeTerrain(MYCELIUM_CROSSROADS_ROWS, { x: 0, y: 3 }, { x: 6, y: 2 });

/** Cuatro campos de rutas simétricas. Los huecos son terreno infranqueable,
 * pero los carriles siempre conservan varios accesos paralelos. */
export const NEW_FACTION_ROUTE_ROWS = {
  'centaur-steppe': [
    '.######.', '########', '##..####', '###.####',
    '####.###', '####..##', '########', '.######.',
  ],
  'minotaur-maze': [
    '.######.', '########', '#.######', '##.#####',
    '#####.##', '######.#', '########', '.######.',
  ],
  'orc-bastion': [
    '.######.', '########', '##.#####', '##..####',
    '####..##', '#####.##', '########', '.######.',
  ],
  'colossus-valley': [
    '.######.', '########', '###.####', '##.##.##',
    '##.##.##', '####.###', '########', '.######.',
  ],
} as const;

export type NewFactionRoute = keyof typeof NEW_FACTION_ROUTE_ROWS;
export const isNewFactionVoid = (layout: NewFactionRoute, position: Position): boolean =>
  NEW_FACTION_ROUTE_ROWS[layout][position.y]?.[position.x] === '.';

const NEW_FACTION_OBSTACLES: Readonly<Record<NewFactionRoute, { rubble: Position; cover: Position }>> = {
  'centaur-steppe': { rubble: { x: 1, y: 2 }, cover: { x: 6, y: 2 } },
  'minotaur-maze': { rubble: { x: 2, y: 2 }, cover: { x: 5, y: 2 } },
  'orc-bastion': { rubble: { x: 1, y: 2 }, cover: { x: 5, y: 2 } },
  'colossus-valley': { rubble: { x: 2, y: 2 }, cover: { x: 5, y: 2 } },
};

export const generateNewFactionTerrain = (layout: NewFactionRoute): readonly TerrainTile[] => {
  const { rubble, cover } = NEW_FACTION_OBSTACLES[layout];
  return [
    ...NEW_FACTION_ROUTE_ROWS[layout].flatMap((row, y) => [...row].flatMap((cell, x) =>
      cell === '.' ? [{ kind: 'water' as const, position: { x, y } }] : [])),
    { kind: 'rubble', position: rubble }, { kind: 'rubble', position: mirrorPosition(rubble) },
    { kind: 'cover', position: cover }, { kind: 'cover', position: mirrorPosition(cover) },
  ];
};

/** La ilustración goblin: cubierta de seis casillas, puente lateral y
 * plataforma del engranaje. Los puntos vacíos son el abismo de la cueva. */
export const GOBLIN_ILLUSTRATED_ROWS = [
  '######..',
  '#######.',
  '########',
  '########',
  '########',
  '########',
  '#######.',
  '######..',
] as const;

export const isGoblinVoid = (position: Position): boolean =>
  GOBLIN_ILLUSTRATED_ROWS[position.y]?.[position.x] === '.';

export const generateGoblinIllustratedTerrain = (): readonly TerrainTile[] =>
  routeTerrain(GOBLIN_ILLUSTRATED_ROWS, { x: 2, y: 2 }, { x: 3, y: 3 });

/** El abismo separa ambas rutas salvo en las escaleras. */
export const goblinRouteConnected = (from: Position, to: Position): boolean => {
  if (Math.abs(from.x - to.x) + Math.abs(from.y - to.y) !== 1) return false;
  if (isGoblinVoid(from) || isGoblinVoid(to)) return false;
  if (Math.min(from.x, to.x) === 5 && Math.max(from.x, to.x) === 6) return from.y === 1 || from.y === 6;
  if (Math.min(from.x, to.x) === 6 && Math.max(from.x, to.x) === 7) return from.y === 3 || from.y === 4;
  return true;
};

/** Qué terreno hay en una casilla, si hay alguno. */
export const terrainAt = (state: MatchState, position: Position): TerrainKind | undefined =>
  state.terrain.find((tile) => tile.position.x === position.x && tile.position.y === position.y)?.kind;

/** Las ruinas no se pisan: ni para mover, ni para desplegar, ni para caer empujado. */
export const isBlocked = (state: MatchState, position: Position): boolean =>
  terrainAt(state, position) === 'rubble' || terrainAt(state, position) === 'water' || (state.gates ?? []).some((gate) => !gate.open && gate.position.x === position.x && gate.position.y === position.y);

/** Cuánto daño a distancia ahorra la cobertura al que está encima. */
export const COVER_REDUCTION = 1;

/** ¿La casilla protege de los disparos? */
export const givesCover = (state: MatchState, position: Position): boolean =>
  terrainAt(state, position) === 'cover';
