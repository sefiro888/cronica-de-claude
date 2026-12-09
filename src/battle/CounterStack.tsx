import { memo } from 'react'

/** Grosor y radio de cada ficha de la pila. */
const CHIP_HEIGHT = 0.04
const CHIP_RADIUS = 0.1

/**
 * Contadores 3D (V44): cargas como fichas físicas apiladas junto a la base de
 * la carta, para leer el número desde el tablero sin mirar la etiqueta.
 * Materiales estándar sencillos, siempre del mismo tipo: no añade
 * sombreadores nuevos. Como mucho seis fichas; más ya no se distinguen.
 */
export const CounterStack = memo(function CounterStack({ count, color, rim, x, z }: { count: number; color: string; rim: string; x: number; z: number }) {
  const chips = Math.min(6, Math.max(0, Math.floor(count)))
  if (!chips) return null
  return (
    <group position={[x, 0.02, z]} name="contadores">
      {Array.from({ length: chips }, (_, index) => (
        // Cada ficha va un poco desplazada: una pila real nunca está perfecta.
        <mesh key={index} position={[Math.sin(index * 2.1) * 0.008, CHIP_HEIGHT * (index + 0.5), Math.cos(index * 1.7) * 0.008]} castShadow raycast={() => null}>
          <cylinderGeometry args={[CHIP_RADIUS, CHIP_RADIUS, CHIP_HEIGHT * 0.86, 18]} />
          <meshStandardMaterial color={index % 2 ? rim : color} metalness={0.35} roughness={0.45} />
        </mesh>
      ))}
    </group>
  )
})
