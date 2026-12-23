import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { memo, Suspense, useMemo, useRef } from 'react'
import { AdditiveBlending, MathUtils, Mesh, type Group, type MeshBasicMaterial, type MeshStandardMaterial, type Vector3 } from 'three'
import type { Position } from '../../game'
import { withBase } from '../../utils/assets'
import { gridToWorldX, gridToWorldZ } from '../grid/gridCoordinates'
import { withKtx2 } from '../ktx2'
import { ModelBoundary } from '../terrain/ModelBoundary'
import { glowTexture } from '../textures'
import { cellNoise, GROUND_MODELS, spoilVariant } from './groundModels'

/** Cuánto llena la losa: a la distancia de juego una casilla son unos 55 píxeles. */
const PILE_SCALE = 1.04
/** Lo que tarda la caída de la unidad que los deja: el montón sale cuando ya no hay ficha. */
const ARRIVAL_DELAY = 1.05
const ARRIVAL = 0.6
export const DEVOUR_MS = 950
const EMBERS = 6

type Piece = { readonly mesh: Mesh; readonly home: Vector3; readonly spin: number }

/** Rebote corto y pesado: hierro que cae, no una pelota. */
const settle = (t: number) => t < 0.6 ? 1 - (t / 0.6) ** 2 : 0.09 * Math.sin(((t - 0.6) / 0.4) * Math.PI)

function PileModel({ position, devoured, reducedMotion }: { position: Position; devoured: boolean; reducedMotion: boolean }) {
  const { scene } = useGLTF(withBase(GROUND_MODELS.spoils[spoilVariant(position)]!), false, false, withKtx2)
  const born = useRef<number | undefined>(undefined)
  const body = useRef<Group>(null)
  const pieces = useRef<Piece[]>([])
  const model = useMemo(() => {
    const copy = scene.clone(true)
    copy.traverse((child) => {
      if (!(child instanceof Mesh)) return
      child.castShadow = true
      child.receiveShadow = true
      child.raycast = () => {}
      const material = child.material as MeshStandardMaterial
      material.color.setScalar(1.9)
      material.emissiveIntensity = 1.7
    })
    return copy
  }, [scene])
  useFrame(({ clock }) => {
    if (!body.current) return
    if (!pieces.current.length) {
      body.current.traverse((child) => {
        if (child instanceof Mesh) pieces.current.push({ mesh: child, home: child.position.clone(), spin: (pieces.current.length % 2 ? 1 : -1) * (4 + pieces.current.length) })
      })
    }
    born.current ??= clock.elapsedTime
    const age = clock.elapsedTime - born.current
    if (reducedMotion) {
      body.current.visible = !devoured
      return
    }
    if (!devoured) {
      const t = MathUtils.clamp((age - ARRIVAL_DELAY) / ARRIVAL, 0, 1)
      body.current.visible = t > 0
      body.current.position.y = settle(t) * 0.55
      return
    }
    body.current.visible = true
    // Devorados: cada trozo sube en espiral hacia la boca del orco y se acaba.
    const t = MathUtils.clamp(age * 1000 / DEVOUR_MS, 0, 1)
    pieces.current.forEach(({ mesh, home, spin }, index) => {
      const own = MathUtils.clamp((t - index * 0.05) / 0.7, 0, 1)
      const pull = own * own
      const turn = pull * 3.4
      const reach = 1 - pull
      mesh.position.set(
        (home.x * Math.cos(turn) - home.z * Math.sin(turn)) * reach,
        home.y + pull * 0.62,
        (home.x * Math.sin(turn) + home.z * Math.cos(turn)) * reach,
      )
      mesh.rotation.set(pull * spin * 0.4, pull * spin, 0)
      mesh.scale.setScalar(Math.max(0.001, 1 - pull))
    })
  })
  const mirrored = cellNoise(position, 3) < 0.5 ? 1 : -1
  return (
    <group rotation={[0, (cellNoise(position, 5) - 0.5) * 0.5, 0]} scale={[mirrored * PILE_SCALE, PILE_SCALE, PILE_SCALE]}>
      <group ref={body} visible={false}><primitive object={model} /></group>
    </group>
  )
}

/** Resplandor y pavesas: lo que se ve aunque haya una ficha encima. */
function PileEmbers({ position, devoured, occupied, reducedMotion }: { position: Position; devoured: boolean; occupied: boolean; reducedMotion: boolean }) {
  const glow = useRef<Mesh>(null)
  const ring = useRef<Mesh>(null)
  const embers = useRef<Group>(null)
  const born = useRef<number | undefined>(undefined)
  const texture = glowTexture('ember')
  const phase = cellNoise(position, 7)
  useFrame(({ clock }) => {
    const time = clock.elapsedTime
    born.current ??= time
    const age = time - born.current
    const gone = devoured ? MathUtils.clamp(age * 1000 / DEVOUR_MS, 0, 1) : 0
    const shown = devoured || reducedMotion ? 1 : MathUtils.clamp((age - ARRIVAL_DELAY - ARRIVAL * 0.5) / 0.5, 0, 1)
    if (glow.current) {
      const breath = reducedMotion ? 0 : Math.sin(time * 1.7 + phase * 6) * 0.09
      ;(glow.current.material as MeshBasicMaterial).opacity = shown * (devoured ? Math.sin(Math.min(1, gone * 1.4) * Math.PI) * 0.95 : (occupied ? 0.62 : 0.44) + breath)
      glow.current.scale.setScalar(devoured ? 1.3 - gone * 0.7 : occupied ? 1.16 : 1)
    }
    if (ring.current) {
      ring.current.visible = devoured && !reducedMotion
      ring.current.scale.setScalar(1.25 - gone * 1.05)
      ;(ring.current.material as MeshBasicMaterial).opacity = Math.sin(gone * Math.PI) * 0.9
    }
    embers.current?.children.forEach((child, index) => {
      const seed = (index * 0.618 + phase) % 1
      if (devoured) {
        // Las brasas también se van hacia arriba, en remolino.
        const angle = seed * Math.PI * 2 + gone * 7
        const reach = 0.42 * (1 - gone)
        child.position.set(Math.cos(angle) * reach, 0.08 + gone * (0.45 + seed * 0.35), Math.sin(angle) * reach)
        child.scale.setScalar(Math.max(0.001, Math.sin(gone * Math.PI) * 0.19))
        return
      }
      const life = (time * (0.26 + seed * 0.2) + seed) % 1
      const angle = seed * Math.PI * 2 + life * 0.8
      const reach = occupied ? 0.38 : 0.1 + seed * 0.2
      child.position.set(Math.cos(angle) * reach, 0.05 + life * 0.42, Math.sin(angle) * reach)
      child.scale.setScalar(Math.max(0.001, Math.sin(life * Math.PI) * 0.075 * shown))
    })
  })
  return <>
    <mesh ref={glow} position={[0, 0.016, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
      <planeGeometry args={[0.98, 0.98]} />
      <meshBasicMaterial map={texture} color="#ff6a2c" transparent opacity={0} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
    </mesh>
    <mesh ref={ring} visible={false} position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
      <ringGeometry args={[0.36, 0.42, 40]} />
      <meshBasicMaterial color="#ff5a2a" transparent opacity={0} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
    </mesh>
    {!reducedMotion && <group ref={embers}>
      {Array.from({ length: EMBERS }, (_, index) => (
        <sprite key={index} scale={0.001} raycast={() => null}>
          <spriteMaterial map={texture} color="#ffb060" transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
        </sprite>
      ))}
    </group>}
  </>
}

/**
 * Despojos de una unidad caída. Bajos y repartidos por la losa para que se
 * distinga qué hay encima; con una ficha en la casilla se guarda el montón y
 * queda solo el rescoldo a sus pies, que avisa de que siguen ahí.
 */
export const SpoilsPile = memo(function SpoilsPile({ position, occupied, devoured = false, reducedMotion }: {
  position: Position; occupied: boolean; devoured?: boolean; reducedMotion: boolean
}) {
  return (
    <group name={devoured ? 'despojos-devorados' : 'despojos'} position={[gridToWorldX(position.x), 0.07, gridToWorldZ(position.y)]}>
      <PileEmbers position={position} devoured={devoured} occupied={occupied && !devoured} reducedMotion={reducedMotion} />
      {(devoured || !occupied) && <ModelBoundary fallback={null}>
        <Suspense fallback={null}><PileModel position={position} devoured={devoured} reducedMotion={reducedMotion} /></Suspense>
      </ModelBoundary>}
    </group>
  )
})
