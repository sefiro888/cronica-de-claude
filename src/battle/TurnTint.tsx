import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { Color, type HemisphereLight } from 'three'

const WARM = new Color('#ffb46a')
const COLD = new Color('#6f9dff')

/**
 * Iluminación de turno (V52): una luz hemisférica muy suave que tiñe la mesa
 * de cálido en tu turno y de frío en el del rival. Está siempre montada y
 * solo cambia color e intensidad: añadir o quitar luces obligaría a recompilar
 * los sombreadores en mitad de la partida.
 */
export function TurnTint({ mine }: { mine: boolean }) {
  const light = useRef<HemisphereLight>(null)
  useFrame((_, delta) => {
    const current = light.current
    if (!current) return
    const blend = 1 - Math.exp(-delta * 2.2)
    current.color.lerp(mine ? WARM : COLD, blend)
    current.intensity += ((mine ? 0.16 : 0.2) - current.intensity) * blend
  })
  return <hemisphereLight ref={light} name="turn-tint" args={['#ffb46a', '#1a1410', 0.16]} />
}
