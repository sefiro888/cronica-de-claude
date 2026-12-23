import { useFrame } from '@react-three/fiber'
import { memo, useMemo, useRef } from 'react'
import { DoubleSide, type Group } from 'three'
import type { MatchState } from '../../game'
import { myceliumLinks } from '../../game/mycelium'
import { gridToWorldX, gridToWorldZ, TILE_SIZE } from './gridCoordinates'

function MistVolumeLayer() {
  const layer = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (layer.current) layer.current.rotation.y = clock.elapsedTime * 0.28
  })
  return (
    <group ref={layer} position={[0, .06, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, .4]} raycast={() => null}>
        <circleGeometry args={[TILE_SIZE * .44, 18]} />
        <meshBasicMaterial color="#c4fff5" transparent opacity={.16} depthWrite={false} side={DoubleSide} />
      </mesh>
    </group>
  )
}

/** Estas marcas no bloquean clics ni ocultan el suelo; el estado sigue siendo la autoridad. */
export const FactionGroundMarkers = memo(function FactionGroundMarkers({ mist, spoils, gates, board }: {
  mist: MatchState['mist']
  spoils: MatchState['spoils']
  gates: MatchState['gates']
  board: MatchState['board']
}) {
  const links = useMemo(() => myceliumLinks(board), [board])
  return <group name="faction-ground-markers">
    {links.map(({ from, to }) => {
      const x1 = gridToWorldX(from.position.x), z1 = gridToWorldZ(from.position.y)
      const x2 = gridToWorldX(to.position.x), z2 = gridToWorldZ(to.position.y)
      return <mesh key={`mycelium-${from.instanceId}-${to.instanceId}`} position={[(x1 + x2) / 2, .105, (z1 + z2) / 2]} raycast={() => null}>
        <boxGeometry args={[Math.abs(x2 - x1) + .07, .018, Math.abs(z2 - z1) + .07]} />
        <meshBasicMaterial color="#e5c36c" transparent opacity={.82} depthWrite={false} toneMapped={false} />
      </mesh>
    })}
    {mist?.map(({ position }) => <group key={`mist-${position.x}-${position.y}`} position={[gridToWorldX(position.x), .095, gridToWorldZ(position.y)]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
        <circleGeometry args={[TILE_SIZE * .38, 24]} />
        <meshBasicMaterial color="#a1f2e2" transparent opacity={.2} depthWrite={false} side={DoubleSide} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, .002, 0]} raycast={() => null}>
        <ringGeometry args={[TILE_SIZE * .39, TILE_SIZE * .415, 32]} />
        <meshBasicMaterial color="#a7fff0" transparent opacity={.8} depthWrite={false} side={DoubleSide} toneMapped={false} />
      </mesh>
      <MistVolumeLayer />
    </group>)}
    {spoils?.map((position) => <group key={`spoils-${position.x}-${position.y}`} position={[gridToWorldX(position.x), .1, gridToWorldZ(position.y)]}>
      <mesh rotation={[-Math.PI / 2, 0, Math.PI / 4]} raycast={() => null}>
        <ringGeometry args={[TILE_SIZE * .25, TILE_SIZE * .3, 4]} />
        <meshBasicMaterial color="#eeb869" transparent opacity={.9} depthWrite={false} side={DoubleSide} toneMapped={false} />
      </mesh>
      <mesh position={[0, .025, 0]} raycast={() => null}>
        <octahedronGeometry args={[.09]} />
        <meshStandardMaterial color="#a93e25" emissive="#702312" emissiveIntensity={.55} roughness={.7} />
      </mesh>
    </group>)}
    {gates?.map((gate) => <group key={gate.id} position={[gridToWorldX(gate.position.x), .07, gridToWorldZ(gate.position.y)]}>
      {[-.34, .34].map((x) => <mesh key={x} position={[x, .25, 0]} raycast={() => null}>
        <boxGeometry args={[.12, .5, .14]} /><meshStandardMaterial color="#77634e" roughness={.78} metalness={.28} />
      </mesh>)}
      <mesh position={[0, .5, 0]} raycast={() => null}><boxGeometry args={[.8, .1, .16]} /><meshStandardMaterial color="#ab844d" roughness={.65} metalness={.5} /></mesh>
      {!gate.open && <mesh position={[0, .25, 0]} raycast={() => null}><boxGeometry args={[.57, .42, .08]} /><meshStandardMaterial color="#49352a" roughness={.8} metalness={.2} /></mesh>}
    </group>)}
  </group>
})
