import { memo, useMemo } from 'react'
import type { MatchState, PlayerId, Position } from '../../game'
import { myceliumLinks } from '../../game/mycelium'
import { CorsairMist } from '../ground/CorsairMist'
import { DwarvenDoor } from '../ground/DwarvenDoor'
import { MyceliumThreads } from '../ground/MyceliumThreads'
import { SunkenPool } from '../ground/SunkenPool'
import { DEVOUR_MS, SpoilsPile } from '../ground/SpoilsPile'
import { useDeparted } from '../ground/useDeparted'

type Mist = NonNullable<MatchState['mist']>[number]
const cellKey = ({ x, y }: Position) => `${x}-${y}`
const mistKey = ({ position }: Mist) => cellKey(position)

/**
 * Lo que las facciones dejan en el suelo. Nada de esto bloquea clics ni tapa
 * la casilla, y el estado sigue siendo la autoridad: aquí solo se dibuja lo
 * que hay y se despide lo que acaba de irse.
 */
export const FactionGroundMarkers = memo(function FactionGroundMarkers({ mist, spoils, gates, sunken, board, localPlayerId, reducedMotion, elevationOf }: {
  mist: MatchState['mist']
  spoils: MatchState['spoils']
  gates: MatchState['gates']
  sunken: MatchState['sunkenUnits']
  board: MatchState['board']
  localPlayerId: PlayerId
  reducedMotion: boolean
  /** Altura de la casilla: en la Puerta Profunda hay terrazas. */
  elevationOf: (position: Position) => number
}) {
  const links = useMemo(() => myceliumLinks(board), [board])
  const occupied = useMemo(() => new Set(board.map((piece) => cellKey(piece.position))), [board])
  const devoured = useDeparted(spoils, cellKey, DEVOUR_MS)
  const lifting = useDeparted(mist, mistKey, 950)
  return <group name="faction-ground-markers">
    <MyceliumThreads links={links} elevationOf={elevationOf} reducedMotion={reducedMotion} />
    {mist?.map(({ position }) => <group key={`mist-${cellKey(position)}`} position={[0, elevationOf(position), 0]}><CorsairMist position={position} reducedMotion={reducedMotion} /></group>)}
    {lifting.map(({ id, item }) => <group key={`lift-${id}`} position={[0, elevationOf(item.position), 0]}><CorsairMist position={item.position} leaving reducedMotion={reducedMotion} /></group>)}
    {sunken?.map((unit) => <group key={`sunken-${unit.instanceId}`} position={[0, elevationOf(unit.origin), 0]}><SunkenPool position={unit.origin} own={unit.owner === localPlayerId} reducedMotion={reducedMotion} /></group>)}
    {spoils?.map((position) => <group key={`spoils-${cellKey(position)}`} position={[0, elevationOf(position), 0]}><SpoilsPile position={position} occupied={occupied.has(cellKey(position))} reducedMotion={reducedMotion} /></group>)}
    {devoured.map(({ id, item }) => <group key={`devoured-${id}`} position={[0, elevationOf(item), 0]}><SpoilsPile position={item} occupied={false} devoured reducedMotion={reducedMotion} /></group>)}
    {gates?.map((gate) => <group key={gate.id} position={[0, elevationOf(gate.position), 0]}><DwarvenDoor gate={gate} own={gate.owner === localPlayerId} reducedMotion={reducedMotion} /></group>)}
  </group>
})
