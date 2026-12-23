import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { memo, Suspense, useMemo, useRef } from 'react'
import { AdditiveBlending, Group, MathUtils, Mesh, type MeshBasicMaterial, type MeshStandardMaterial } from 'three'
import type { GateState } from '../../game'
import { withBase } from '../../utils/assets'
import { gridToWorldX, gridToWorldZ, TILE_SIZE } from '../grid/gridCoordinates'
import { withKtx2 } from '../ktx2'
import { ModelBoundary } from '../terrain/ModelBoundary'
import { glowTexture } from '../textures'
import { GROUND_MODELS } from './groundModels'

/** Quicio de cada hoja, medido en el modelo. */
const HINGE_X = 0.318
/** Abiertas del todo sin tocar la jamba. */
const OPEN_ANGLE = 1.72
const RISE = 0.7

/** Mientras se descarga: dos jambas y un dintel del mismo color. */
function PlainDoor() {
  return <>
    {[-0.4, 0.4].map((x) => <mesh key={x} position={[x, 0.28, 0]} raycast={() => null}><boxGeometry args={[0.15, 0.56, 0.2]} /><meshStandardMaterial color="#77706a" roughness={0.85} /></mesh>)}
    <mesh position={[0, 0.63, 0]} raycast={() => null}><boxGeometry args={[0.95, 0.14, 0.2]} /><meshStandardMaterial color="#77706a" roughness={0.85} /></mesh>
  </>
}

function DoorModel({ open, reducedMotion }: { open: boolean; reducedMotion: boolean }) {
  const { scene } = useGLTF(withBase(GROUND_MODELS.gate[0]), false, false, withKtx2)
  const swing = useRef(open ? 1 : 0)
  const speed = useRef(0)
  const root = useRef<Group>(null)
  const model = useMemo(() => {
    const copy = scene.clone(true)
    const leaves: Mesh[] = []
    copy.traverse((child) => {
      if (!(child instanceof Mesh)) return
      child.castShadow = true
      child.receiveShadow = true
      child.raycast = () => {}
      const material = child.material as MeshStandardMaterial
      material.color.setScalar(1.6)
      material.emissiveIntensity = 1.5
      // El marco está centrado; las hojas, a un lado y a otro.
      if (Math.abs(child.position.x) > 0.08) leaves.push(child)
    })
    for (const leaf of leaves) {
      const side = Math.sign(leaf.position.x)
      const hinge = new Group()
      hinge.name = side < 0 ? 'hoja-izquierda' : 'hoja-derecha'
      hinge.position.set(side * HINGE_X, 0, 0)
      leaf.parent?.add(hinge)
      hinge.add(leaf)
      leaf.position.x -= side * HINGE_X
    }
    return copy
  }, [scene])
  useFrame((_, delta) => {
    if (!root.current) return
    const target = open ? 1 : 0
    if (reducedMotion) swing.current = target
    else {
      // Bronce macizo: arranca despacio y al llegar cabecea un poco.
      const step = Math.min(delta, 0.05)
      speed.current += ((target - swing.current) * 34 - speed.current * 7.5) * step
      swing.current += speed.current * step
      if (!open && swing.current < 0) { swing.current = 0; speed.current *= -0.25 }
    }
    const left = root.current.getObjectByName('hoja-izquierda')
    const right = root.current.getObjectByName('hoja-derecha')
    if (left) left.rotation.y = swing.current * OPEN_ANGLE
    if (right) right.rotation.y = -swing.current * OPEN_ANGLE
  })
  return <group ref={root}><primitive object={model} /></group>
}

/** Puerta de los enanos: sube del suelo, y sus hojas se abren o se cierran de verdad. */
export const DwarvenDoor = memo(function DwarvenDoor({ gate, own, reducedMotion }: { gate: GateState; own: boolean; reducedMotion: boolean }) {
  const rise = useRef<Group>(null)
  const veil = useRef<Mesh>(null)
  const born = useRef<number | undefined>(undefined)
  const light = useRef(gate.open ? 1 : 0)
  useFrame(({ clock }, delta) => {
    born.current ??= clock.elapsedTime
    const t = reducedMotion ? 1 : MathUtils.clamp((clock.elapsedTime - born.current) / RISE, 0, 1)
    if (rise.current) {
      const eased = 1 - (1 - t) ** 3
      rise.current.position.y = (eased - 1) * 0.72
      rise.current.position.x = t < 1 ? Math.sin(t * 46) * 0.008 * (1 - t) : 0
    }
    light.current = reducedMotion ? (gate.open ? 1 : 0) : MathUtils.damp(light.current, gate.open ? 1 : 0, 4, delta)
    if (veil.current) (veil.current.material as MeshBasicMaterial).opacity = light.current * (0.4 + (reducedMotion ? 0 : Math.sin(clock.elapsedTime * 1.9) * 0.07))
  })
  const tone = own ? '#ffc46b' : '#ff7d5c'
  return (
    <group name={gate.open ? 'puerta-abierta' : 'puerta-cerrada'} position={[gridToWorldX(gate.position.x), 0.07, gridToWorldZ(gate.position.y)]}>
      {/* Umbral: dorado si es tuya, rojizo si es del rival. */}
      <mesh position={[0, 0.016, -0.05]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
        <planeGeometry args={[TILE_SIZE * 1.12, TILE_SIZE * 1.05]} />
        <meshBasicMaterial map={glowTexture('gold')} color={tone} transparent opacity={0.42} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </mesh>
      {/* Al fondo de la casilla: quien cruce una puerta abierta queda delante. */}
      <group position={[0, 0, -TILE_SIZE * 0.24]} scale={0.94}>
        <group ref={rise}>
          <ModelBoundary fallback={<PlainDoor />}>
            <Suspense fallback={<PlainDoor />}><DoorModel open={gate.open} reducedMotion={reducedMotion} /></Suspense>
          </ModelBoundary>
        </group>
        <mesh ref={veil} position={[0, 0.3, -0.02]} raycast={() => null}>
          <planeGeometry args={[0.95, 0.85]} />
          <meshBasicMaterial map={glowTexture('gold')} color={tone} transparent opacity={0} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
})
