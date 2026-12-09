import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { AdditiveBlending, type Group, type Mesh, type MeshBasicMaterial } from 'three'
import { glowTexture } from './textures'

const MEND_MS = 1600
const MOTES = 7

/**
 * Nexo que se cura (V50): no hay suceso de curación del Nexo, así que se
 * detecta por la subida de su Vida. Unas motas verdes suben en espiral por
 * el pedestal y se apagan. Reutiliza el material de resplandor aditivo que ya
 * está compilado: nada nuevo que compilar en mitad del combate.
 */
export function NexusMend({ health, reducedMotion = false }: { health: number; reducedMotion?: boolean }) {
  const previous = useRef(health)
  const startedAt = useRef(-Infinity)
  const group = useRef<Group>(null)
  useEffect(() => {
    if (health > previous.current && !reducedMotion) startedAt.current = performance.now()
    previous.current = health
  }, [health, reducedMotion])
  useFrame(({ camera }) => {
    const root = group.current
    if (!root) return
    const progress = (performance.now() - startedAt.current) / MEND_MS
    root.visible = progress >= 0 && progress < 1
    if (!root.visible) return
    root.children.forEach((child, index) => {
      const mote = child as Mesh
      const phase = Math.max(0, Math.min(1, progress * 1.25 - index * 0.035))
      const angle = phase * Math.PI * 2.2 + (index / MOTES) * Math.PI * 2
      const radius = 0.62 - phase * 0.3
      mote.position.set(Math.cos(angle) * radius, 0.2 + phase * 1.6, Math.sin(angle) * radius)
      mote.quaternion.copy(camera.quaternion)
      mote.scale.setScalar(0.22 + Math.sin(phase * Math.PI) * 0.2)
      ;(mote.material as MeshBasicMaterial).opacity = Math.sin(phase * Math.PI) * 0.9
    })
  })
  return (
    <group ref={group} name="nexus-mend" visible={false}>
      {Array.from({ length: MOTES }, (_, index) => (
        <mesh key={index} raycast={() => null}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={glowTexture('ember')} color="#6dff9c" transparent opacity={0} blending={AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}
