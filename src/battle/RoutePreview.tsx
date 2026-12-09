import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { AdditiveBlending, type Group, type Mesh, type MeshBasicMaterial } from 'three'
import type { Position } from '../game'
import { gridToWorldX, gridToWorldZ } from './grid/gridCoordinates'
import { glowTexture } from './textures'

/** Retraso entre casilla y casilla al pintar la ruta. */
const STEP_MS = 70

/**
 * Ruta prevista (V15): al pasar el ratón por un destino de movimiento, las
 * casillas que va a pisar la ficha se encienden una tras otra. Los
 * movimientos son en línea recta, así que la ruta es la recta entre ambas.
 * Reutiliza el resplandor aditivo ya compilado.
 */
export function RoutePreview({ from, to, reducedMotion = false }: { from: Position; to: Position; reducedMotion?: boolean }) {
  const cells = useMemo(() => {
    const dx = Math.sign(to.x - from.x)
    const dy = Math.sign(to.y - from.y)
    const route: Position[] = []
    let x = from.x
    let y = from.y
    for (let steps = 0; steps < 16 && (x !== to.x || y !== to.y); steps += 1) {
      x += dx
      y += dy
      route.push({ x, y })
    }
    return route
  }, [from.x, from.y, to.x, to.y])
  const startedAt = useRef<number | null>(null)
  const group = useRef<Group>(null)
  useFrame(({ clock }) => {
    startedAt.current ??= performance.now()
    const elapsed = performance.now() - startedAt.current
    group.current?.children.forEach((child, index) => {
      const shown = reducedMotion ? 1 : Math.max(0, Math.min(1, (elapsed - index * STEP_MS) / 160))
      const pulse = reducedMotion ? 1 : 0.85 + Math.sin(clock.elapsedTime * 4 - index * 0.8) * 0.15
      ;(child as Mesh).scale.setScalar((index === cells.length - 1 ? 0.62 : 0.42) * shown * pulse)
      ;((child as Mesh).material as MeshBasicMaterial).opacity = 0.75 * shown
    })
  })
  return (
    <group ref={group} name="ruta-prevista">
      {cells.map((cell, index) => (
        <mesh key={`${cell.x},${cell.y}`} position={[gridToWorldX(cell.x), 0.2, gridToWorldZ(cell.y)]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={glowTexture('arcane')} color={index === cells.length - 1 ? '#ffe9a8' : '#8fd4ff'} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}
