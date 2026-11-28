import { isInsideBoard } from './board';
import type { BoardPiece, CardDefinition, MatchState, PlayerId, Position } from './types';

const same = (a: Position, b: Position): boolean => a.x === b.x && a.y === b.y;
const distance = (a: Position, b: Position): number => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export interface MistMarker {
  readonly position: Position;
  readonly creator: PlayerId;
}

/** Una marca reemplaza la anterior: nunca se apilan reducciones ni caducidades. */
export const createMist = (markers: readonly MistMarker[], position: Position, creator: PlayerId): readonly MistMarker[] => {
  if (!isInsideBoard(position)) return markers;
  return [...markers.filter((marker) => !same(marker.position, position)), { position, creator }];
};

/** Se llama al comenzar el turno de cada bando, no al terminar el turno anterior. */
export const expireMistAtTurnStart = (markers: readonly MistMarker[], activePlayer: PlayerId): readonly MistMarker[] =>
  markers.filter((marker) => marker.creator !== activePlayer);

/** Esta habilidad solo genera Niebla cuando la ficha sigue en el tablero tras
 * estabilizar el despliegue. La resolución normal de Niebla no acumula marcas. */
export const applyEntryMist = (state: MatchState, piece: BoardPiece, card: CardDefinition): MatchState => {
  if (card.type !== 'unit' || !state.board.some((entry) => entry.instanceId === piece.instanceId)
    || !card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'entry-mist-self')) return state;
  return { ...state, mist: createMist(state.mist ?? [], piece.position, piece.owner) };
};

/** Una carga exige un único movimiento propio, recto y con al menos dos pasos.
 * La ruta debe incluir origen y destino: comparar solo sus extremos permitiría
 * considerar carga un recorrido que haya girado por el camino. */
export const isStraightCharge = (route: readonly Position[]): boolean => {
  if (route.length < 3 || route.some((position) => !isInsideBoard(position))) return false;
  const origin = route[0]!;
  const first = route[1]!;
  const dx = first.x - origin.x;
  const dy = first.y - origin.y;
  if (Math.abs(dx) + Math.abs(dy) !== 1) return false;
  return route.every((position, index) =>
    position.x === origin.x + dx * index && position.y === origin.y + dy * index,
  );
};

/** Prototipo: la niebla protege a la ficha que la ocupa contra ataques no adyacentes,
 * con independencia de su dueño. Los hechizos necesitan su propia regla explícita. */
export const mistRangedReduction = (attacker: Position, target: Position, mist: readonly Position[]): number =>
  distance(attacker, target) > 1 && mist.some((tile) => same(tile, target)) ? 1 : 0;

/** La conexión es ortogonal y transitiva, nunca diagonal ni a través de casillas vacías. */
export const connectedMycelium = (tiles: readonly Position[], origin: Position): readonly Position[] => {
  const start = tiles.find((tile) => same(tile, origin));
  if (!start) return [];
  const result: Position[] = [start];
  for (let i = 0; i < result.length; i += 1) {
    const current = result[i]!;
    for (const next of tiles) {
      if (distance(current, next) === 1 && !result.some((tile) => same(tile, next))) result.push(next);
    }
  }
  return result;
};

/** Una puerta cerrada ocupa su casilla para ambos bandos; una abierta deja pasar. */
export const closedGateAt = (
  gates: readonly { readonly position: Position; readonly open: boolean }[], position: Position,
): boolean => gates.some((gate) => !gate.open && same(gate.position, position));

/** Destinos geométricos de una retirada de una casilla; el motor debe validar
 * que la habilidad pueda usarse, el dueño, el turno y cualquier otra restricción. */
export const retreatOptions = (from: Position, blocked: readonly Position[]): readonly Position[] =>
  [{ x: from.x + 1, y: from.y }, { x: from.x - 1, y: from.y },
    { x: from.x, y: from.y + 1 }, { x: from.x, y: from.y - 1 }]
    .filter((tile) => isInsideBoard(tile) && !blocked.some((entry) => same(entry, tile)));

/** Devuelve el recorrido despejado de una carga ortogonal, sin incluir origen ni
 * objetivo. Quien llama valida rango, piezas, habilidades y destino del ataque. */
export const clearChargePath = (
  from: Position, to: Position, occupiedOrBlocked: readonly Position[],
): readonly Position[] | undefined => {
  if (!isInsideBoard(from) || !isInsideBoard(to)) return undefined;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if ((dx === 0) === (dy === 0) || Math.abs(dx) + Math.abs(dy) < 2) return undefined;
  const stepX = Math.sign(dx);
  const stepY = Math.sign(dy);
  const path: Position[] = [];
  for (let n = 1; n < Math.abs(dx) + Math.abs(dy); n += 1) {
    const cell = { x: from.x + n * stepX, y: from.y + n * stepY };
    if (occupiedOrBlocked.some((blocked) => same(cell, blocked))) return undefined;
    path.push(cell);
  }
  return path;
};
