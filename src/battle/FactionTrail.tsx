import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, type RefObject } from 'react'
import type { InstancedMesh} from 'three';
import { AdditiveBlending, Color, Object3D, type Group } from 'three'

const MOTES = 34
const SPAN = 0.95
const dummy = new Object3D()

/**
 * F36 · rastro del color de la facción. Al elegir una unidad, su color la rodea
 * y sube en espiral; al moverse, las motas se quedan atrás y dibujan el camino.
 * Cada mota nace donde está la ficha en ese instante: la estela sale sola.
 */
export function FactionTrail({ color, anchor }: { color: string; anchor: RefObject<Group | null> }) {
  const mesh = useRef<InstancedMesh>(null)
  const motes = useMemo(() => Array.from({ length: MOTES }, (_, index) => ({
    born: -index / MOTES * SPAN, angle: index * 2.399, radius: 0.36 + (index % 5) * 0.028, x: 0, y: -9, z: 0,
  })), [])
  const tint = useMemo(() => new Color(color).lerp(new Color('#ffffff'), 0.22), [color])
  useFrame(({ clock }) => {
    const target = mesh.current
    const from = anchor.current
    if (!target || !from) return
    const now = clock.elapsedTime
    motes.forEach((mote, index) => {
      let age = (now - mote.born) / SPAN
      if (age >= 1 || age < 0) {
        mote.born = now - (age > 1.5 || age < 0 ? (index / MOTES) * SPAN : 0)
        mote.angle += 2.399
        mote.x = from.position.x
        mote.y = from.position.y
        mote.z = from.position.z
        age = (now - mote.born) / SPAN
      }
      const spin = mote.angle + age * 2.6
      dummy.position.set(mote.x + Math.cos(spin) * mote.radius, mote.y - 0.12 + age * 0.62, mote.z + Math.sin(spin) * mote.radius)
      dummy.scale.setScalar(Math.sin(Math.min(1, age * 1.15) * Math.PI) * (0.02 + (index % 3) * 0.007))
      dummy.rotation.set(spin, spin * 0.7, 0)
      dummy.updateMatrix()
      target.setMatrixAt(index, dummy.matrix)
    })
    target.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, MOTES]} frustumCulled={false} raycast={() => null} name="rastro-faccion">
      <octahedronGeometry args={[1, 0]} />
      <meshBasicMaterial color={tint} transparent opacity={0.95} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
    </instancedMesh>
  )
}
