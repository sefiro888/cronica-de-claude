import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { AdditiveBlending, DoubleSide, MathUtils, type Group, type Material, type Mesh } from 'three'
import { FACTION_BY_ID } from '../game/factions'
import type { FactionId } from '../game/types'
import { FACTION_ORNAMENT } from './terrain/FactionRuinOrnament'

/**
 * Mejora 191 · escena de poder por facción. Al usar el poder del comandante,
 * del altar sube una columna de luz con el color de la facción y, encima, su
 * emblema en grande: el mismo de los remates de sus ruinas (estandarte,
 * cristal, runa, llama, gema o ídolo). Sube, gira y se desvanece. Solo
 * materiales básicos aditivos: sin luces ni sombras nuevas.
 */
const glowMaterial = (color: string) => <meshBasicMaterial color={color} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />

function Emblem({ faction, color }: { faction: FactionId; color: string }) {
  const kind = FACTION_ORNAMENT[faction]
  if (kind === 'banner') return <mesh rotation={[0, 0, 0]}><planeGeometry args={[.5, .7]} />{glowMaterial(color)}</mesh>
  if (kind === 'crystal') return <>
    <mesh><octahedronGeometry args={[.34, 0]} />{glowMaterial(color)}</mesh>
    <mesh position={[.3, -.12, 0]}><octahedronGeometry args={[.17, 0]} />{glowMaterial(color)}</mesh>
    <mesh position={[-.28, -.14, 0]}><octahedronGeometry args={[.14, 0]} />{glowMaterial(color)}</mesh>
  </>
  if (kind === 'runestone') return <>
    <mesh><torusGeometry args={[.32, .045, 8, 40]} />{glowMaterial(color)}</mesh>
    <mesh><torusGeometry args={[.18, .03, 8, 6]} />{glowMaterial(color)}</mesh>
  </>
  if (kind === 'brazier') return <>
    <mesh><coneGeometry args={[.28, .8, 14, 1, true]} />{glowMaterial(color)}</mesh>
    <mesh position={[0, -.08, 0]}><coneGeometry args={[.15, .5, 10, 1, true]} />{glowMaterial('#ffe6a6')}</mesh>
  </>
  if (kind === 'totem') return <mesh><octahedronGeometry args={[.36, 0]} />{glowMaterial(color)}</mesh>
  return <>
    <mesh><sphereGeometry args={[.26, 20, 14]} />{glowMaterial(color)}</mesh>
    <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[.42, .025, 6, 40]} />{glowMaterial(color)}</mesh>
  </>
}

export function PowerEmblem({ at, faction, durationMs, size = 1, name = 'emblema-poder', column: withColumn = true, base = .9, rise = 1.25 }: {
  at: readonly [number, number]; faction: FactionId; durationMs: number
  /** Escala del conjunto: la victoria (mejora 109) lo usa más grande. */
  size?: number
  name?: string
  /** Columna de luz bajo el emblema; la victoria va sin ella para no tapar el Nexo. */
  column?: boolean
  /** Altura de partida y cuánto sube: en la victoria la cámara está cerca y debe quedar bajo. */
  base?: number
  rise?: number
}) {
  const color = FACTION_BY_ID[faction].accentColor
  const started = useRef<number | null>(null)
  const emblem = useRef<Group>(null)
  const column = useRef<Mesh>(null)
  useFrame(() => {
    if (started.current === null) started.current = performance.now()
    const p = MathUtils.clamp((performance.now() - started.current) / Math.max(1, durationMs), 0, 1)
    // Aparece rápido, se sostiene y se apaga en el último tercio.
    const fade = Math.min(1, p / .18) * (1 - MathUtils.smoothstep(p, .66, 1))
    if (column.current) {
      column.current.scale.set(.6 + p * .5, Math.min(1, p / .25), .6 + p * .5)
      ;(column.current.material as Material & { opacity: number }).opacity = fade * .2
    }
    if (emblem.current) {
      emblem.current.position.y = base + MathUtils.smoothstep(p, 0, .5) * rise
      emblem.current.rotation.y = p * Math.PI * 1.5
      emblem.current.scale.setScalar(.4 + MathUtils.smoothstep(p, 0, .35) * .8)
      emblem.current.traverse((child) => {
        const material = (child as Mesh).material as (Material & { opacity: number }) | undefined
        if (material) material.opacity = fade * .85
      })
    }
  })
  return <group name={`${name}-${faction}`} position={[at[0], 0, at[1]]} scale={size}>
    {withColumn && <mesh ref={column} position={[0, .6, 0]}>
      <cylinderGeometry args={[.28, .4, 1.2, 24, 1, true]} />
      {glowMaterial(color)}
    </mesh>}
    <group ref={emblem}><Emblem faction={faction} color={color} /></group>
  </group>
}
