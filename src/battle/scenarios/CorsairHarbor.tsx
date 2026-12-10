import { useTexture } from '@react-three/drei'
import { BudgetSparkles } from '../BudgetSparkles'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { DoubleSide } from 'three'
import type { Mesh } from 'three'
import { withBase } from '../../utils/assets'
import type { GraphicsQuality } from '../../store/preferences'
import { CORSAIR_HARBOR_ROWS } from '../../game/terrain'
import { CELL_SIZE, gridToWorldX, gridToWorldZ } from '../grid/gridCoordinates'
import { ReflectiveWater } from '../materials/ReflectiveWater'
import { AtmosphericPlumes, type PlumeVent } from '../materials/AtmosphericPlumes'
import { DistantVista } from './architecture/DistantVista'
import { ScenarioAmbientLight, ScenarioDirectionalLight, ScenarioHemisphereLight } from './ScenarioLights'

const FOG: readonly PlumeVent[] = [
  { position: [-4.9, -0.55, -1.9], spread: 2.4, height: 1.1, density: .16, color: '#8aaca7', seed: 11 },
  { position: [5, -0.53, 1], spread: 2.1, height: 1, density: .18, color: '#8eada8', seed: 19 },
  { position: [1.38, -0.57, 0], spread: 1.2, height: .35, density: .1, color: '#a2c6bb', seed: 31 },
]

const deckSections = CORSAIR_HARBOR_ROWS.flatMap((row, y) =>
  [...row.matchAll(/#+/g)].map((match) => ({
    key: `${y}-${match.index}`,
    x: gridToWorldX(match.index + (match[0].length - 1) / 2),
    z: gridToWorldZ(y),
    width: match[0].length * CELL_SIZE,
  })))

function Lantern({ x, z }: { x: number; z: number }) {
  const flame = useRef<Mesh>(null)
  useFrame(({ clock }) => {
    if (flame.current) flame.current.scale.y = 1 + Math.sin(clock.elapsedTime * 2.7 + x) * .08
  })
  return <group position={[x, 0, z]} raycast={() => null}>
    <mesh position={[0, .3, 0]} castShadow><cylinderGeometry args={[.065, .085, .64, 8]} /><meshStandardMaterial color="#27211d" roughness={.85} /></mesh>
    <mesh position={[0, .7, 0]}><boxGeometry args={[.22, .34, .22]} /><meshStandardMaterial color="#2f302e" roughness={.7} metalness={.3} /></mesh>
    <mesh ref={flame} position={[0, .7, 0]}><sphereGeometry args={[.075, 8, 8]} /><meshBasicMaterial color="#ffca76" toneMapped={false} /></mesh>
    <pointLight position={[0, .7, 0]} color="#ffc47d" intensity={.65} distance={2.6} decay={2} />
  </group>
}

function Cannon({ x, z, angle }: { x: number; z: number; angle: number }) {
  return <group position={[x, -.02, z]} rotation={[0, angle, 0]} raycast={() => null}>
    <mesh position={[0, .1, 0]} castShadow><boxGeometry args={[.42, .18, .36]} /><meshStandardMaterial color="#392d25" roughness={.82} /></mesh>
    <mesh position={[0, .25, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
      <cylinderGeometry args={[.115, .15, .66, 12]} />
      <meshStandardMaterial color="#353c3e" roughness={.46} metalness={.56} />
    </mesh>
    {[-.2, .2].map((side) => <mesh key={side} position={[side, .08, .12]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[.12, .12, .055, 10]} /><meshStandardMaterial color="#282220" roughness={.8} />
    </mesh>)}
  </group>
}

function Railing({ x, z, length }: { x: number; z: number; length: number }) {
  return <group position={[x, 0, z]} raycast={() => null}>
    {[-length / 2, 0, length / 2].map((end) => <mesh key={end} position={[0, .23, end]} castShadow>
      <boxGeometry args={[.11, .54, .11]} /><meshStandardMaterial color="#32271f" roughness={.82} />
    </mesh>)}
    {[.24, .44].map((height) => <mesh key={height} position={[0, height, 0]}>
      <boxGeometry args={[.055, .045, length]} /><meshStandardMaterial color="#68513b" roughness={.8} />
    </mesh>)}
  </group>
}

function MastAndSail() {
  const sail = useTexture(withBase('/assets/scenarios/puerto-corsarios-vela-v1.webp'))
  return <group position={[-5, 0, -1.2]} raycast={() => null}>
    <mesh position={[0, 1.65, 0]} castShadow><cylinderGeometry args={[.065, .1, 3.7, 10]} /><meshStandardMaterial color="#34261e" roughness={.9} /></mesh>
    <mesh position={[0, 2.65, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
      <cylinderGeometry args={[.036, .052, 2.4, 8]} /><meshStandardMaterial color="#4b3528" roughness={.9} />
    </mesh>
    <mesh position={[.1, 1.8, -.05]} rotation={[0, .23, 0]} castShadow>
      <planeGeometry args={[2.25, 2.25]} />
      <meshStandardMaterial map={sail} transparent alphaTest={.12} roughness={.96} side={DoubleSide} />
    </mesh>
    <mesh position={[0, 3.65, 0]} castShadow><boxGeometry args={[.55, .28, .035]} /><meshStandardMaterial color="#49252a" roughness={.95} side={DoubleSide} /></mesh>
  </group>
}

function Figurehead() {
  const carving = useTexture(withBase('/assets/scenarios/puerto-corsarios-mascaron-v1.webp'))
  return <mesh position={[-4.6, .9, 3.25]} rotation={[0, .24, 0]} raycast={() => null}>
    <planeGeometry args={[1.65, 2.45]} />
    <meshStandardMaterial map={carving} transparent alphaTest={.1} roughness={.9} side={DoubleSide} />
  </mesh>
}

/** Escenario jugable: el tablero no se agranda. Las losas interactivas forman
 * una cubierta central de cinco de ancho y una pasarela lateral de dos; los
 * soportes siguen exactamente ese contorno y dejan ver el agua entre rutas. */
export function CorsairHarbor({ quality, reducedMotion }: { quality: GraphicsQuality; reducedMotion: boolean }) {
  return <>
    <ScenarioAmbientLight intensity={.35} color="#9eb6bc" />
    <ScenarioHemisphereLight intensity={.47} color="#aacbd0" groundColor="#352e28" />
    <ScenarioDirectionalLight position={[-8, 10, 4]} intensity={1.8} color="#d9d5be"
      castShadow={quality !== 'low'} shadow-mapSize-width={quality === 'high' ? 2048 : 1024}
      shadow-mapSize-height={quality === 'high' ? 2048 : 1024}
      shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12} />
    <ScenarioDirectionalLight position={[7, 5, -8]} intensity={.52} color="#75b9c6" />
    <DistantVista image={`/assets/scenarios/puerto-corsarios-vista-v2${quality === 'low' ? '-low' : ''}.webp`} />
    <ReflectiveWater quality={quality} reducedMotion={reducedMotion} reflectBoard ocean level={-.72} radius={11.5} color="#112b32" />
    <group name="corsair-deck-supports" raycast={() => null}>
      <mesh position={[-1.38, -.43, 0]} scale={[.85, 1, 1.12]} castShadow receiveShadow>
        <cylinderGeometry args={[2.55, 2.2, .58, 20]} />
        <meshStandardMaterial color="#241a18" roughness={.86} metalness={.06} />
      </mesh>
      {deckSections.map((section) => <group key={section.key} position={[section.x, -.19, section.z]}>
        <mesh receiveShadow castShadow={quality !== 'low'}>
          <boxGeometry args={[section.width - .025, .29, CELL_SIZE - .025]} />
          <meshStandardMaterial color="#261c19" roughness={.86} metalness={.08} />
        </mesh>
        <mesh position={[0, .12, 0]}>
          <boxGeometry args={[section.width, .035, CELL_SIZE]} />
          <meshStandardMaterial color="#6f5842" roughness={.68} metalness={.22} />
        </mesh>
      </group>)}
      {[-4.18, 4.18].map((z) => <group key={z} position={[0, -.43, z]}>
        <mesh receiveShadow castShadow={quality !== 'low'}>
          <cylinderGeometry args={[1.16, 1.36, .52, 12]} />
          <meshStandardMaterial color="#393c3b" roughness={.88} metalness={.05} />
        </mesh>
        <mesh position={[0, .26, 0]}>
          <cylinderGeometry args={[1.18, 1.18, .055, 12]} />
          <meshStandardMaterial color="#877358" roughness={.65} metalness={.28} />
        </mesh>
      </group>)}
    </group>
    {/* Las piezas de atrezzo quedan fuera de las casillas y de los Nexos. */}
    <Lantern x={-4.35} z={-3.1} /><Lantern x={4.4} z={-3.1} />
    <Lantern x={-4.35} z={3.1} /><Lantern x={4.4} z={3.1} />
    <Cannon x={-4.45} z={-1.35} angle={Math.PI / 2} />
    <Cannon x={-4.45} z={1.35} angle={Math.PI / 2} />
    <MastAndSail />
    <Figurehead />
    <Railing x={-3.78} z={0} length={5.5} />
    <Railing x={3.79} z={0} length={5.5} />
    <Railing x={1.83} z={0} length={3.3} />
    {/* Borde de las plataformas: indica el cambio de ruta sin ocupar ninguna casilla. */}
    {[-1.84, 1.84].map((z) => <mesh key={z} position={[-1.38, .015, z]} raycast={() => null}>
      <boxGeometry args={[4.55, .06, .08]} />
      <meshStandardMaterial color="#9c7553" roughness={.62} metalness={.21} />
    </mesh>)}
    {[-2.7, 0, 2.7].map((z) => <group key={z} position={[4.28, -.1, z]} raycast={() => null}>
      <mesh position={[0, .18, 0]} castShadow><boxGeometry args={[.13, .5, .13]} /><meshStandardMaterial color="#352a23" roughness={.85} /></mesh>
      <mesh position={[0, .38, 0]}><sphereGeometry args={[.085, 8, 8]} /><meshStandardMaterial color="#aa8660" metalness={.4} roughness={.5} /></mesh>
    </group>)}
    <AtmosphericPlumes vents={FOG} quality={quality} reducedMotion={reducedMotion} />
    {quality !== 'low' && <BudgetSparkles count={quality === 'high' ? 30 : 14} position={[0, .4, 0]}
      scale={[10, 1.5, 8]} size={1} speed={reducedMotion ? 0 : .15} opacity={.2} color="#96c8bb" />}
  </>
}
