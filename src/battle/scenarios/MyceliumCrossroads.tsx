import { BudgetSparkles } from '../BudgetSparkles'
import type { GraphicsQuality } from '../../store/preferences'
import { MYCELIUM_CROSSROADS_ROWS } from '../../game/terrain'
import { CELL_SIZE, gridToWorldX, gridToWorldZ } from '../grid/gridCoordinates'
import { DistantVista } from './architecture/DistantVista'
import { ScenarioAmbientLight, ScenarioDirectionalLight, ScenarioHemisphereLight } from './ScenarioLights'
import { useSupportMaps } from './supportMaps'
import { MyceliumChasms } from './MyceliumChasms'

const ledges = MYCELIUM_CROSSROADS_ROWS.flatMap((row, y) =>
  [...row.matchAll(/#+/g)].map((run) => ({
    key: `${y}-${run.index}`,
    x: gridToWorldX(run.index + (run[0].length - 1) / 2),
    z: gridToWorldZ(y),
    width: run[0].length * CELL_SIZE,
  })))

function FungalLamp({ x, z, scale = 1 }: { x: number; z: number; scale?: number }) {
  return <group position={[x, -.15, z]} scale={scale} raycast={() => null}>
    <mesh position={[0, .34, 0]} castShadow>
      <cylinderGeometry args={[.10, .17, .68, 8]} />
      <meshStandardMaterial color="#534943" roughness={.9} />
    </mesh>
    <mesh position={[0, .64, 0]}>
      <cylinderGeometry args={[.08, .32, .045, 12]} />
      <meshStandardMaterial color="#d0a271" emissive="#b18156" emissiveIntensity={.42} roughness={.75} />
    </mesh>
    <mesh position={[0, .67, 0]} scale={[1, .46, 1]} castShadow>
      <sphereGeometry args={[.34, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshStandardMaterial color="#604c70" emissive="#654a76" emissiveIntensity={.16} roughness={.74} />
    </mesh>
    <pointLight position={[0, .53, 0]} color="#c695ee" intensity={.48} distance={2.8} decay={2} />
  </group>
}

/** Los soportes tienen el mismo contorno que las casillas válidas: al orbitar
 * se ven las tres rutas, sus cruces y las grietas reales desde cualquier lado. */
export function MyceliumCrossroads({ quality, reducedMotion }: { quality: GraphicsQuality; reducedMotion: boolean }) {
  const maps = useSupportMaps('suelo-hongos-v1')
  return <>
    <ScenarioAmbientLight intensity={.37} color="#ad9ac2" />
    <ScenarioHemisphereLight intensity={.48} color="#b9a8d1" groundColor="#29202f" />
    <ScenarioDirectionalLight position={[-7, 10, 5]} intensity={1.55} color="#d6bfdf"
      castShadow={quality !== 'low'} shadow-mapSize-width={quality === 'high' ? 2048 : 1024}
      shadow-mapSize-height={quality === 'high' ? 2048 : 1024}
      shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12} />
    <ScenarioDirectionalLight position={[6, 5, -7]} intensity={.43} color="#7ab8bf" />
    <DistantVista image="/assets/scenarios/caverna-micelio-vista-v1.webp" tint="#9b91a6" />
    <group name="mycelium-route-supports" raycast={() => null}>
      <mesh position={[0, -1.26, 0]} receiveShadow castShadow={quality !== 'low'}>
        <cylinderGeometry args={[5.4, 5.95, .64, 12]} />
        <meshStandardMaterial color="#6f6279" map={maps.base} roughness={.98} />
      </mesh>
      {ledges.map(({ key, x, z, width }) => <group key={key} position={[x, 0, z]}>
        <mesh position={[0, -.33, 0]} receiveShadow castShadow={quality !== 'low'}>
          <boxGeometry args={[width - .03, .56, CELL_SIZE - .03]} />
          <meshStandardMaterial color="#6f6279" map={maps.ledge} roughness={.91} />
        </mesh>
        <mesh position={[0, -.065, 0]}>
          <boxGeometry args={[width, .045, CELL_SIZE]} />
          <meshStandardMaterial color="#776b77" roughness={.76} metalness={.08} />
        </mesh>
      </group>)}
      {/* El brillo queda por debajo del suelo: muestra profundidad sin tapar cartas. */}
      <mesh position={[0, -.78, 0]} receiveShadow>
        <boxGeometry args={[7.4, .04, 7.4]} />
        <meshStandardMaterial color="#211d2b" emissive="#72518d" emissiveIntensity={.32} roughness={.92} />
      </mesh>
      {[-4.35, 4.35].map((x) => <mesh key={x} position={[x, -.36, 0]}>
        <boxGeometry args={[.15, .55, 7.5]} />
        <meshStandardMaterial color="#4c3f4a" roughness={.85} />
      </mesh>)}
    </group>
    <MyceliumChasms reducedMotion={reducedMotion} />
    <FungalLamp x={-4.8} z={-3.1} /><FungalLamp x={4.8} z={-3.1} />
    <FungalLamp x={-4.8} z={3.1} /><FungalLamp x={4.8} z={3.1} />
    {quality !== 'low' && <BudgetSparkles count={quality === 'high' ? 25 : 12}
      position={[0, .15, 0]} scale={[9, 1.4, 8]} size={1.2}
      speed={reducedMotion ? 0 : .12} opacity={.14} color="#cca8e1" />}
  </>
}
