import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { CanvasTexture, SRGBColorSpace, type Group, type Mesh } from 'three'
import { BOARD_WORLD_SIZE } from './grid/gridCoordinates'

let mistTexture: CanvasTexture | undefined
/** Jirón de bruma: degradado radial blanco con grumos suaves; se crea una sola vez. */
const wispTexture = (): CanvasTexture => {
  if (mistTexture) return mistTexture
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const context = canvas.getContext('2d')!
  for (let blob = 0; blob < 7; blob += 1) {
    const x = 64 + Math.cos(blob * 2.4) * 22
    const y = 64 + Math.sin(blob * 2.4) * 14
    const gradient = context.createRadialGradient(x, y, 0, x, y, 40)
    gradient.addColorStop(0, 'rgba(255,255,255,0.32)')
    gradient.addColorStop(1, 'rgba(255,255,255,0)')
    context.fillStyle = gradient
    context.fillRect(0, 0, 128, 128)
  }
  mistTexture = new CanvasTexture(canvas)
  mistTexture.colorSpace = SRGBColorSpace
  return mistTexture
}

/**
 * Niebla en los bordes (V56): jirones bajos y translúcidos que derivan
 * despacio alrededor del tablero y funden su orilla con el escenario. Un
 * material básico con una textura de bruma hecha una vez: nada caro.
 */
export function EdgeMist({ count, reducedMotion = false, tone = '#d8d4cc' }: { count: number; reducedMotion?: boolean; tone?: string }) {
  const wisps = useMemo(() => Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2 + (index % 3) * 0.17
    return { angle, radius: BOARD_WORLD_SIZE * (0.7 + (index % 4) * 0.05), size: 2.2 + (index % 5) * 0.35, speed: 0.012 + (index % 3) * 0.006, phase: index * 1.37 }
  }), [count])
  const group = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (reducedMotion) return
    const time = clock.elapsedTime
    group.current?.children.forEach((child, index) => {
      const wisp = wisps[index]!
      const angle = wisp.angle + time * wisp.speed
      child.position.x = Math.cos(angle) * wisp.radius
      child.position.z = Math.sin(angle) * wisp.radius
      child.position.y = 0.45 + Math.sin(time * 0.4 + wisp.phase) * 0.06
      ;(child as Mesh).scale.setScalar(wisp.size * (0.9 + Math.sin(time * 0.3 + wisp.phase) * 0.1))
    })
  })
  return (
    <group ref={group} name="niebla-bordes">
      {wisps.map((wisp, index) => (
        <mesh key={index} position={[Math.cos(wisp.angle) * wisp.radius, 0.45, Math.sin(wisp.angle) * wisp.radius]}
          rotation={[-Math.PI / 2, 0, wisp.phase]} scale={wisp.size} raycast={() => null} renderOrder={-1}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={wispTexture()} color={tone} transparent opacity={0.55} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}
