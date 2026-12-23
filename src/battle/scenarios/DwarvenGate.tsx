import { BudgetSparkles } from '../BudgetSparkles'
import type { GraphicsQuality } from '../../store/preferences'
import { DWARVEN_GATE_ROWS, dwarvenCellElevation } from '../../game/terrain'
import { CELL_SIZE, gridToWorldX, gridToWorldZ } from '../grid/gridCoordinates'
import { AtmosphericPlumes, type PlumeVent } from '../materials/AtmosphericPlumes'
import { LiveFlame } from './architecture/LiveFlame'
import { DistantVista } from './architecture/DistantVista'
import { ScenarioAmbientLight, ScenarioDirectionalLight, ScenarioHemisphereLight } from './ScenarioLights'

const STEAM: readonly PlumeVent[] = [
  { position: [-5, -.5, -1], spread: 1.6, height: 1.8, density: .1, color: '#a99783', seed: 41 },
  { position: [5, -.5, 1], spread: 1.6, height: 1.8, density: .1, color: '#a99783', seed: 53 },
]

const platforms = DWARVEN_GATE_ROWS.flatMap((row, y) => [...row.matchAll(/#+/g)].map((part) => {
  const x = part.index + (part[0].length - 1) / 2
  return { key: `${y}-${part.index}`, x: gridToWorldX(x), z: gridToWorldZ(y),
    width: part[0].length * CELL_SIZE, elevation: dwarvenCellElevation({ x, y }), y }
}))

function Beacon({ x, z, reducedMotion }: { x: number; z: number; reducedMotion?: boolean }) {
  return <group position={[x, -.2, z]} raycast={() => null}>
    <mesh castShadow position={[0, .36, 0]}><cylinderGeometry args={[.28, .37, .72, 8]} />
      <meshStandardMaterial color="#34302c" roughness={.84} metalness={.16} /></mesh>
    <mesh position={[0, .74, 0]}><cylinderGeometry args={[.21, .27, .08, 8]} />
      <meshStandardMaterial color="#9d6e3f" roughness={.48} metalness={.62} /></mesh>
    <mesh position={[0, .79, 0]}><cylinderGeometry args={[.17, .2, .05, 8]} />
      <meshBasicMaterial color="#ff8a35" toneMapped={false} /></mesh>
    <LiveFlame position={[0, .78, 0]} size={.42} intensity={1} distance={3.4} reducedMotion={reducedMotion} />
  </group>
}

/** El soporte repite exactamente el mapa lógico. Las terrazas y las rampas
 * llevan encima las losas y las cartas; el hueco queda realmente vacío. */
export function DwarvenGate({ quality, reducedMotion }: { quality: GraphicsQuality; reducedMotion: boolean }) {
  return <>
    <ScenarioAmbientLight intensity={.32} color="#a8a09a" />
    <ScenarioHemisphereLight intensity={.45} color="#c4b7a5" groundColor="#322923" />
    <ScenarioDirectionalLight position={[-7, 10, 6]} intensity={1.65} color="#e1c59d"
      castShadow={quality !== 'low'} shadow-mapSize-width={quality === 'high' ? 2048 : 1024}
      shadow-mapSize-height={quality === 'high' ? 2048 : 1024}
      shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12} />
    <ScenarioDirectionalLight position={[7, 6, -5]} intensity={.48} color="#a8b9c1" />
    <DistantVista image={`/assets/scenarios/puerta-profunda-vista-v1${quality === 'low' ? '-low' : ''}.webp`} />
    <group name="dwarven-gate-supports" raycast={() => null}>
      <mesh position={[0, -1.33, 0]} receiveShadow castShadow={quality !== 'low'}>
        <cylinderGeometry args={[5.35, 5.85, .7, 12]} />
        <meshStandardMaterial color="#282622" roughness={.98} metalness={.02} />
      </mesh>
      <mesh position={[0, -.95, 0]} receiveShadow>
        <cylinderGeometry args={[5.2, 5.2, .1, 12]} />
        <meshStandardMaterial color="#302b27" roughness={.91} metalness={.08} />
      </mesh>
      {platforms.map(({ key, x, z, width, elevation, y }) => {
        const top = elevation - .055
        const bottom = -.52
        return <group key={key} position={[x, 0, z]}>
          <mesh receiveShadow castShadow={quality !== 'low'} position={[0, (top + bottom) / 2, 0]}>
            <boxGeometry args={[width - .025, top - bottom, CELL_SIZE - .025]} />
            <meshStandardMaterial color="#282522" roughness={.93} metalness={.07} />
          </mesh>
          <mesh position={[0, top - .035, 0]}>
            <boxGeometry args={[width, .055, CELL_SIZE]} />
            <meshStandardMaterial color="#805b39" roughness={.62} metalness={.44} />
          </mesh>
          {(y === 2 || y === 5) && <>
            {[-.29, 0, .29].map((offset) => <mesh key={offset} position={[0, elevation + .068, offset]}>
              <boxGeometry args={[width - .08, .02, .03]} />
              <meshStandardMaterial color="#bc905b" roughness={.58} metalness={.38} />
            </mesh>)}
          </>}
        </group>
      })}
      {/* El abismo queda oscuro: un resplandor plano distraía de las rutas. */}
      <mesh position={[0, -.67, 0]} receiveShadow>
        <boxGeometry args={[7.35, .08, 7.35]} />
        <meshStandardMaterial color="#181614" emissive="#3c2619" emissiveIntensity={.08} roughness={.97} />
      </mesh>
    </group>
    <Beacon x={-4.85} z={-3.1} reducedMotion={reducedMotion} /><Beacon x={4.85} z={-3.1} reducedMotion={reducedMotion} />
    <Beacon x={-4.85} z={3.1} reducedMotion={reducedMotion} /><Beacon x={4.85} z={3.1} reducedMotion={reducedMotion} />
    <AtmosphericPlumes vents={STEAM} quality={quality} reducedMotion={reducedMotion} />
    {quality !== 'low' && <BudgetSparkles count={quality === 'high' ? 24 : 12} position={[0, .6, 0]}
      scale={[9, 1.5, 8]} size={1} speed={reducedMotion ? 0 : .18} opacity={.16} color="#edbe7e" />}
  </>
}
