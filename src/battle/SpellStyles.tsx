import { EffectGlow } from './EffectGlow'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { AdditiveBlending, DoubleSide, Vector3 } from 'three'
import type { Group, Mesh, MeshBasicMaterial, Sprite } from 'three'
import { glowTexture } from './textures'

/**
 * Efectos propios de cada tipo de hechizo (ver spellStyle.ts). Cada uno usa
 * el reloj del evento de lanzamiento; los daños, curaciones y estados ya
 * resueltos llegan después en sus propios eventos con sus propios efectos.
 */
export interface SpellProps {
  /** De dónde sale: el Nexo de quien lanza. */
  readonly from: readonly [number, number]
  /** Objetivos (casillas en coordenadas de mundo). Vacío = sobre el lanzador. */
  readonly targets: readonly (readonly [number, number])[]
  readonly tone: string
  readonly durationMs: number
}

const clamp01 = (value: number) => Math.max(0, Math.min(1, value))
const phase = (t: number, a: number, b: number) => clamp01((t - a) / (b - a))
const bell = (t: number) => Math.sin(Math.PI * clamp01(t))

function useClock(durationMs: number) {
  const start = useRef<number | null>(null)
  return () => {
    if (start.current === null) start.current = performance.now()
    return clamp01((performance.now() - start.current) / Math.max(1, durationMs))
  }
}

/** Curación: columna de luz verde sobre cada objetivo y destellos que suben. */
export function HealingLight({ from, targets, durationMs }: SpellProps) {
  const clock = useClock(durationMs)
  const points = targets.length > 0 ? targets : [from]
  const columns = useRef<Group>(null)
  const motes = useRef<Group>(null)
  const seeds = useMemo(() => Array.from({ length: 10 }, (_, i) => ({ a: i * 2.4, r: 0.15 + (i % 3) * 0.12, d: i / 10 })), [])
  useFrame(() => {
    const t = clock()
    columns.current?.children.forEach((child) => {
      ;((child as Mesh).material as MeshBasicMaterial).opacity = bell(t) * 0.5
      child.scale.set(1 + bell(t) * 0.3, 1, 1 + bell(t) * 0.3)
    })
    motes.current?.children.forEach((child, index) => {
      const s = seeds[index % seeds.length]!
      const target = points[Math.floor(index / seeds.length)]!
      const k = (t * 1.4 + s.d) % 1
      child.position.set(target[0] + Math.cos(s.a + t * 4) * s.r, 0.3 + k * 2.2, target[1] + Math.sin(s.a + t * 4) * s.r)
      ;(child as Sprite).material.opacity = (1 - k) * bell(t)
    })
  })
  return (
    <>
      <group ref={columns}>
        {points.map((target, index) => (
          <mesh key={index} position={[target[0], 1.6, target[1]]}>
            <cylinderGeometry args={[0.35, 0.45, 3.2, 20, 1, true]} />
            <meshBasicMaterial color="#7dffb0" transparent opacity={0} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
          </mesh>
        ))}
      </group>
      <group ref={motes}>
        {points.flatMap((_, p) => seeds.map((__, index) => (
          <sprite key={`${p}-${index}`} scale={[0.14, 0.14, 1]}>
            <spriteMaterial map={glowTexture('nature')} color="#d8ffe0" transparent blending={AdditiveBlending} depthWrite={false} />
          </sprite>
        )))}
      </group>
      <EffectGlow position={[points[0]![0], 1.2, points[0]![1]]} color="#7dffb0" intensity={4} distance={4} decay={2} />
    </>
  )
}

/** Robo: cartas que salen del Nexo girando y vuelan hacia la cámara (la mano). */
export function DrawCards({ from, tone, durationMs }: SpellProps) {
  const clock = useClock(durationMs)
  const cards = useRef<Group>(null)
  useFrame(({ camera }) => {
    const t = clock()
    cards.current?.children.forEach((child, index) => {
      const k = phase(t, index * 0.12, 0.6 + index * 0.12)
      child.visible = k > 0 && k < 1
      // Suben del Nexo y se abren en abanico antes de salir hacia la mano.
      const spread = (index - 1) * 0.6
      const start = new Vector3(from[0], 1, from[1])
      const top = new Vector3(from[0] + spread, 2.6, from[1] - 0.5)
      const end = camera.position.clone().lerp(new Vector3(spread, 0, 3), 0.55)
      const position = k < 0.45 ? start.lerp(top, k / 0.45) : top.lerp(end, (k - 0.45) / 0.55)
      child.position.copy(position)
      child.rotation.set(-0.4, k * 6 + index, spread * 0.3)
    })
  })
  return (
    <group ref={cards}>
      {[0, 1, 2].map((index) => (
        <mesh key={index} visible={false}>
          <planeGeometry args={[0.42, 0.6]} />
          <meshBasicMaterial color={index === 1 ? '#fff4d6' : tone} transparent opacity={0.9} side={DoubleSide} />
        </mesh>
      ))}
    </group>
  )
}

/** Bendición: anillos dorados que suben por cada aliado mejorado. */
export function Blessing({ from, targets, durationMs }: SpellProps) {
  const clock = useClock(durationMs)
  const points = targets.length > 0 ? targets : [from]
  const rings = useRef<Group>(null)
  useFrame(() => {
    const t = clock()
    rings.current?.children.forEach((child, index) => {
      const k = phase(t, (index % 3) * 0.12, 0.6 + (index % 3) * 0.12)
      child.visible = k > 0 && k < 1
      child.position.y = 0.2 + k * 1.6
      child.scale.setScalar(1 - k * 0.4)
      ;((child as Mesh).material as MeshBasicMaterial).opacity = bell(k) * 0.85
    })
  })
  return (
    <group ref={rings}>
      {points.flatMap((target, p) => [0, 1, 2].map((index) => (
        <mesh key={`${p}-${index}`} position={[target[0], 0.2, target[1]]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
          <ringGeometry args={[0.38, 0.46, 40]} />
          <meshBasicMaterial color="#ffd76a" transparent opacity={0} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
        </mesh>
      )))}
    </group>
  )
}

/** Empuje: onda de choque que sale del lanzador hacia los objetivos. */
export function PushWave({ from, durationMs, tone }: SpellProps) {
  const clock = useClock(durationMs)
  const rings = useRef<Group>(null)
  useFrame(() => {
    const t = clock()
    rings.current?.children.forEach((child, index) => {
      const k = phase(t, index * 0.15, 0.7 + index * 0.15)
      child.visible = k > 0 && k < 1
      child.scale.setScalar(0.5 + k * 7)
      ;((child as Mesh).material as MeshBasicMaterial).opacity = (1 - k) * 0.7
    })
  })
  return (
    <group ref={rings} position={[from[0], 0.3, from[1]]}>
      {[0, 1, 2].map((index) => (
        <mesh key={index} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
          <ringGeometry args={[0.45, 0.6, 64]} />
          <meshBasicMaterial color={tone} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
        </mesh>
      ))}
    </group>
  )
}
