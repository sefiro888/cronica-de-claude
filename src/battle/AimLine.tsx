import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { AdditiveBlending, type Group } from 'three'
import { glowTexture, type GlowTint } from './textures'

/** Separación entre puntos de la línea, en unidades del mundo. */
const DOT_SPACING = 0.32

/**
 * Línea de apuntado (V29): al pasar el ratón por un objetivo con una ficha
 * elegida, una hilera de puntos de luz fluye del atacante al objetivo antes
 * de confirmar. Reutiliza el resplandor aditivo ya compilado.
 */
export function AimLine({ from, to, reducedMotion = false, tint = 'ember', opacity = 0.85 }: { from: readonly [number, number]; to: readonly [number, number]; reducedMotion?: boolean; tint?: GlowTint; opacity?: number }) {
  const dots = useMemo(() => {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1])
    return Math.max(2, Math.round(length / DOT_SPACING))
  }, [from, to])
  const group = useRef<Group>(null)
  useFrame(({ clock }) => {
    group.current?.children.forEach((child, index) => {
      // Cada punto avanza por la recta y vuelve a empezar: parece que fluye.
      const t = reducedMotion ? (index + 0.5) / dots : ((index + clock.elapsedTime * 1.6) % dots) / dots
      const arc = Math.sin(t * Math.PI) * 0.85
      child.position.set(from[0] + (to[0] - from[0]) * t, 0.6 + arc, from[1] + (to[1] - from[1]) * t)
      child.scale.setScalar(0.24 + t * 0.12)
    })
  })
  return (
    <group ref={group} name="linea-apuntado">
      {Array.from({ length: dots }, (_, index) => (
        <sprite key={index} raycast={() => null}>
          <spriteMaterial map={glowTexture(tint)} transparent opacity={opacity} blending={AdditiveBlending} depthWrite={false} />
        </sprite>
      ))}
    </group>
  )
}
