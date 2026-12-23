import { BudgetSparkles } from '../BudgetSparkles'
import { useMemo } from 'react'
import { NEW_FACTION_ROUTE_ROWS, type NewFactionRoute } from '../../game/terrain'
import type { GraphicsQuality } from '../../store/preferences'
import { CELL_SIZE, gridToWorldX, gridToWorldZ } from '../grid/gridCoordinates'
import { LiveFlame } from './architecture/LiveFlame'
import { DistantVista } from './architecture/DistantVista'
import { ScenarioAmbientLight, ScenarioDirectionalLight, ScenarioHemisphereLight } from './ScenarioLights'
import { useSupportMaps } from './supportMaps'

const LOOK = {
  'centaur-steppe': { vista: 'llanura-centauros', floor: 'suelo-centauros-v1', stone: '#9a876b', base: '#42392d', edge: '#847053', deep: '#252d23', light: '#f3cf94', fill: '#a8bb9b', mote: '#d5b678' },
  'minotaur-maze': { vista: 'laberinto-minotauros', floor: 'suelo-minotauros-v1', stone: '#8c6c5f', base: '#352b28', edge: '#947550', deep: '#211c22', light: '#e6b276', fill: '#b58c83', mote: '#d1a065' },
  'orc-bastion': { vista: 'bastion-orcos', floor: 'suelo-orcos-v1', stone: '#6e5853', base: '#282325', edge: '#644a43', deep: '#180f14', light: '#e09a70', fill: '#a58b8b', mote: '#d77a5b' },
  'colossus-valley': { vista: 'colosos', floor: 'suelo-colosos-v2', stone: '#958866', base: '#3c392d', edge: '#9e8a5b', deep: '#252a24', light: '#efd09d', fill: '#a6b99a', mote: '#e3bd68' },
} as const

type StageProps = { readonly layout: NewFactionRoute; readonly quality: GraphicsQuality; readonly reducedMotion: boolean }

function BorderDetail({ layout, x, z, reducedMotion }: { layout: NewFactionRoute; x: number; z: number; reducedMotion: boolean }) {
  if (layout === 'centaur-steppe') return <group position={[x, -.12, z]} raycast={() => null}>
    {[0, 1, 2, 3].map((index) => <mesh key={index} position={[(index - 1.5) * .16, .23 + index * .035, (index % 2) * .13]} rotation={[0, index * .7, .14]}>
      <coneGeometry args={[.085, .46 + index * .07, 5]} />
      <meshStandardMaterial color={index % 2 ? '#9e9159' : '#697454'} roughness={1} />
    </mesh>)}
    <mesh position={[.37, .08, -.15]} rotation={[0, .3, -.12]} castShadow><dodecahedronGeometry args={[.21, 0]} /><meshStandardMaterial color="#827868" roughness={.95} /></mesh>
  </group>
  if (layout === 'minotaur-maze') return <group position={[x, -.12, z]} raycast={() => null}>
    <mesh position={[0, .5, 0]} castShadow><cylinderGeometry args={[.23, .32, 1.05, 10]} /><meshStandardMaterial color="#746357" roughness={.91} /></mesh>
    <mesh position={[0, 1.03, 0]} castShadow><cylinderGeometry args={[.38, .36, .14, 10]} /><meshStandardMaterial color="#ab8359" metalness={.25} roughness={.68} /></mesh>
    <mesh position={[0, 1.16, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[.22, .045, 7, 16, Math.PI]} /><meshStandardMaterial color="#c8a478" metalness={.35} roughness={.6} /></mesh>
    <LiveFlame position={[0, 1.1, 0]} size={.4} intensity={.7} distance={2.8} reducedMotion={reducedMotion} />
  </group>
  if (layout === 'orc-bastion') return <group position={[x, -.18, z]} raycast={() => null}>
    {[-.24, 0, .24].map((offset, index) => <mesh key={offset} position={[offset, .5, 0]} rotation={[0, 0, (index - 1) * .13]} castShadow>
      <coneGeometry args={[.14, 1.25, 5]} /><meshStandardMaterial color="#372c28" roughness={.93} />
    </mesh>)}
    <mesh position={[0, .48, .08]}><boxGeometry args={[.86, .12, .15]} /><meshStandardMaterial color="#67443d" roughness={.85} /></mesh>
    <LiveFlame position={[0, .54, .1]} size={.44} tip="#ff5a1c" light="#e8743c" intensity={.6} distance={2.8} reducedMotion={reducedMotion} />
  </group>
  return <group position={[x, -.18, z]} raycast={() => null}>
    <mesh position={[0, .18, 0]} castShadow><dodecahedronGeometry args={[.44, 0]} /><meshStandardMaterial color="#817b63" roughness={.93} /></mesh>
    <mesh position={[0, .53, 0]} scale={[.64, 1, .64]} castShadow><icosahedronGeometry args={[.23, 0]} /><meshStandardMaterial color="#d5a65c" emissive="#a86b23" emissiveIntensity={.2} transparent opacity={.84} roughness={.4} /></mesh>
  </group>
}

/** Rutas y soportes son geometría real: las casillas jugables se dibujan encima
 * desde Board3D y la cámara conserva su órbita y zoom habituales. */
export function NewFactionRoutes({ layout, quality, reducedMotion }: StageProps) {
  const look = LOOK[layout]
  const maps = useSupportMaps(look.floor)
  const ledges = useMemo(() => NEW_FACTION_ROUTE_ROWS[layout].flatMap((row, y) =>
    [...row.matchAll(/#+/g)].map((run) => ({
      key: `${y}-${run.index}`,
      x: gridToWorldX(run.index + (run[0].length - 1) / 2),
      z: gridToWorldZ(y),
      width: run[0].length * CELL_SIZE,
    }))), [layout])
  return <>
    <ScenarioAmbientLight intensity={.34} color={look.fill} />
    <ScenarioHemisphereLight intensity={.48} color={look.light} groundColor={look.deep} />
    <ScenarioDirectionalLight position={[-8, 11, 5]} intensity={1.6} color={look.light}
      castShadow={quality !== 'low'} shadow-mapSize-width={quality === 'high' ? 2048 : 1024}
      shadow-mapSize-height={quality === 'high' ? 2048 : 1024}
      shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12} />
    <ScenarioDirectionalLight position={[7, 5, -8]} intensity={.42} color={look.fill} />
    <DistantVista image={`/assets/scenarios/${look.vista}-vista-v1${quality === 'low' ? '-low' : ''}.webp`} />
    <group name={`${layout}-supports`} raycast={() => null}>
      <mesh position={[0, -1.35, 0]} receiveShadow><cylinderGeometry args={[5.65, 6.1, .58, 12]} /><meshStandardMaterial color={look.stone} map={maps.base} roughness={1} /></mesh>
      {ledges.map(({ key, x, z, width }) => <group key={key} position={[x, 0, z]}>
        <mesh position={[0, -.37, 0]} receiveShadow castShadow={quality !== 'low'}><boxGeometry args={[width - .03, .65, CELL_SIZE - .03]} /><meshStandardMaterial color={look.stone} map={maps.ledge} roughness={.93} /></mesh>
        <mesh position={[0, -.07, 0]}><boxGeometry args={[width, .05, CELL_SIZE]} /><meshStandardMaterial color={look.edge} roughness={.82} metalness={layout === 'minotaur-maze' ? .18 : .04} /></mesh>
      </group>)}
      <mesh position={[0, -.9, 0]} receiveShadow><boxGeometry args={[7.5, .05, 7.5]} /><meshStandardMaterial color={look.deep} roughness={.98} /></mesh>
    </group>
    <BorderDetail layout={layout} x={-5.1} z={-3.1} reducedMotion={reducedMotion} /><BorderDetail layout={layout} x={5.1} z={-3.1} reducedMotion={reducedMotion} />
    <BorderDetail layout={layout} x={-5.1} z={3.1} reducedMotion={reducedMotion} /><BorderDetail layout={layout} x={5.1} z={3.1} reducedMotion={reducedMotion} />
    {quality !== 'low' && <BudgetSparkles count={quality === 'high' ? 19 : 9} position={[0, .18, 0]}
      scale={[9, 1.5, 8]} size={1} speed={reducedMotion ? 0 : .1} opacity={.12} color={look.mote} />}
  </>
}
