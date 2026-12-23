import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, DoubleSide, MathUtils } from 'three'
import type { Group, Mesh, MeshBasicMaterial, PointLight } from 'three'
import { EffectGlow } from './EffectGlow'
import { runeSealTexture, slashArcTexture } from './textures'

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))

function useEffectClock(durationMs: number) {
  const start = useRef<number | null>(null)
  return () => {
    if (start.current === null) start.current = performance.now()
    return clamp01((performance.now() - start.current) / Math.max(1, durationMs))
  }
}

/** B10 · Haz fino en el plano del tablero que une atacante y objetivo durante el ataque. */
export function DuelLink({ from, to, tone, durationMs }: {
  readonly from: readonly [number, number]
  readonly to: readonly [number, number]
  readonly tone: string
  readonly durationMs: number
}) {
  const clock = useEffectClock(durationMs)
  const mesh = useRef<Mesh>(null)
  const dx = to[0] - from[0]
  const dz = to[1] - from[1]
  const length = Math.max(0.05, Math.hypot(dx, dz))
  const yaw = -Math.atan2(dz, dx)
  useFrame(() => {
    const t = clock()
    if (!mesh.current) return
    const alpha = Math.sin(Math.PI * t) * 0.55
    mesh.current.visible = alpha > 0.01
    ;(mesh.current.material as MeshBasicMaterial).opacity = alpha
  })
  return (
    <mesh
      ref={mesh}
      position={[(from[0] + to[0]) / 2, 0.09, (from[1] + to[1]) / 2]}
      rotation={[-Math.PI / 2, 0, yaw]}
    >
      <planeGeometry args={[length, 0.09]} />
      <meshBasicMaterial color={tone} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
    </mesh>
  )
}

/** B4 · Haz continuo de Perforar desde la víctima hasta el Nexo enemigo. */
export function PierceBeam({ from, nexus, tone, durationMs }: {
  readonly from: readonly [number, number]
  readonly nexus: readonly [number, number]
  readonly tone: string
  readonly durationMs: number
}) {
  const clock = useEffectClock(durationMs)
  const beam = useRef<Mesh>(null)
  const dx = nexus[0] - from[0]
  const dz = nexus[1] - from[1]
  const length = Math.max(0.1, Math.hypot(dx, dz))
  const yaw = -Math.atan2(dz, dx)
  useFrame(() => {
    const t = clock()
    if (!beam.current) return
    const p = clamp01((t - 0.35) / 0.65)
    beam.current.visible = p > 0 && p < 1
    beam.current.scale.set(p, 1 + (1 - p) * 0.8, 1)
    ;(beam.current.material as MeshBasicMaterial).opacity = Math.sin(Math.PI * p) * 0.85
  })
  return (
    <mesh
      ref={beam}
      visible={false}
      position={[(from[0] + nexus[0]) / 2, 0.6, (from[1] + nexus[1]) / 2]}
      rotation={[-Math.PI / 2, 0, yaw]}
    >
      <planeGeometry args={[length, 0.34]} />
      <meshBasicMaterial map={slashArcTexture()} color={tone} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
    </mesh>
  )
}

/** B6 · Destello previo de aviso sobre el defensor cuando va a contraatacar. */
export function CounterWarnFlash({ at, durationMs }: { readonly at: readonly [number, number]; readonly durationMs: number }) {
  const clock = useEffectClock(durationMs)
  const ring = useRef<Mesh>(null)
  useFrame(() => {
    const t = clock()
    if (!ring.current) return
    const p = clamp01(t / 0.45)
    ring.current.visible = p > 0 && p < 1
    ring.current.scale.setScalar(0.55 + p * 0.8)
    ;(ring.current.material as MeshBasicMaterial).opacity = Math.sin(Math.PI * p) * 0.85
  })
  return (
    <mesh ref={ring} visible={false} position={[at[0], 0.14, at[1]]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.38, 0.48, 28]} />
      <meshBasicMaterial color="#ffe08a" transparent opacity={0} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
    </mesh>
  )
}

/** B11 · Chispas de desvío metálico cuando la Armadura reduce un golpe a 0. */
export function DeflectSpark({ at, durationMs }: { readonly at: readonly [number, number]; readonly durationMs: number }) {
  const clock = useEffectClock(durationMs)
  const group = useRef<Group>(null)
  const angles = useMemo(() => [-0.9, -0.35, 0.35, 0.9, 1.5, -1.5], [])
  useFrame(() => {
    const t = clock()
    group.current?.children.forEach((child, index) => {
      const a = angles[index]!
      const p = clamp01(t / 0.7)
      child.visible = p > 0 && p < 1
      child.position.set(Math.cos(a) * p * 0.65, 0.55 + Math.sin(Math.PI * p) * 0.35, Math.sin(a) * p * 0.65)
      child.rotation.set(p * 4, a, p * 3)
      ;(child as Mesh).scale.setScalar(1 - p * 0.7)
    })
  })
  return (
    <group ref={group} position={[at[0], 0.1, at[1]]}>
      {angles.map((_, index) => (
        <mesh key={index} visible={false}>
          <boxGeometry args={[0.04, 0.04, 0.14]} />
          <meshBasicMaterial color="#d8e4f0" transparent opacity={0.9} blending={AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}

/** B15 · Esquirlas cristalinas al romper Barrera o escudo de energía. */
export function BarrierShatter({ at, durationMs }: { readonly at: readonly [number, number]; readonly durationMs: number }) {
  const clock = useEffectClock(durationMs)
  const group = useRef<Group>(null)
  const shards = useMemo(() => Array.from({ length: 8 }, (_, index) => (index / 8) * Math.PI * 2), [])
  useFrame(() => {
    const t = clock()
    group.current?.children.forEach((child, index) => {
      const a = shards[index]!
      const p = clamp01(t / 0.8)
      child.visible = p > 0 && p < 1
      child.position.set(Math.cos(a) * (0.25 + p * 0.7), 0.72 + Math.sin(Math.PI * p) * 0.35 - p * 0.4, Math.sin(a) * (0.25 + p * 0.7))
      child.rotation.set(p * 5, a, p * 3)
      child.scale.setScalar(Math.max(0.01, 1 - p))
    })
  })
  return (
    <group ref={group} position={[at[0], 0, at[1]]}>
      {shards.map((_, index) => (
        <mesh key={index} visible={false}>
          <octahedronGeometry args={[0.075, 0]} />
          <meshBasicMaterial color="#9ee8ff" transparent opacity={0.88} blending={AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}

/** B26 · Sello rúnico que permanece sobre la losa al morir una Mítica o Única. */
export function LethalSigilMark({ at, tone, durationMs }: {
  readonly at: readonly [number, number]
  readonly tone: string
  readonly durationMs: number
}) {
  const clock = useEffectClock(Math.max(durationMs, 1400))
  const sigil = useRef<Mesh>(null)
  useFrame(() => {
    const t = clock()
    if (!sigil.current) return
    sigil.current.visible = t < 1
    sigil.current.rotation.z = t * 1.4
    ;(sigil.current.material as MeshBasicMaterial).opacity = (1 - Math.pow(t, 1.5)) * 0.7
  })
  return (
    <mesh ref={sigil} position={[at[0], 0.08, at[1]]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[0.98, 0.98]} />
      <meshBasicMaterial map={runeSealTexture()} color={tone} transparent opacity={0.85} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
    </mesh>
  )
}

/** B28 · Luz puntual breve para conjuros grandes que baña las cartas cercanas. */
export function SpellFlashLight({ at, tone, durationMs }: {
  readonly at: readonly [number, number]
  readonly tone: string
  readonly durationMs: number
}) {
  const clock = useEffectClock(durationMs)
  const light = useRef<PointLight>(null)
  useFrame(() => {
    const t = clock()
    if (light.current) light.current.intensity = Math.sin(Math.PI * t) * 14
  })
  return <EffectGlow ref={light} position={[at[0], 1.2, at[1]]} color={tone} intensity={0} distance={5.5} decay={2} />
}

/** B32 · Anillo de viento rápido al desplegar una unidad con Impulso / Prisa. */
export function HasteRing({ at, durationMs }: { readonly at: readonly [number, number]; readonly durationMs: number }) {
  const clock = useEffectClock(durationMs)
  const ring = useRef<Mesh>(null)
  useFrame(() => {
    const t = clock()
    if (!ring.current) return
    ring.current.visible = t < 1
    ring.current.position.y = 0.25 + t * 0.9
    ring.current.scale.setScalar(0.55 + t * 0.6)
    ring.current.rotation.z = t * 6
    ;(ring.current.material as MeshBasicMaterial).opacity = (1 - t) * 0.78
  })
  return (
    <mesh ref={ring} position={[at[0], 0.25, at[1]]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.42, 0.49, 24, 1, 0, Math.PI * 1.4]} />
      <meshBasicMaterial color="#e8f7ff" transparent opacity={0.78} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
    </mesh>
  )
}

/** B39 · Barrido suave de luz cruzando el tablero al cambiar de turno. */
export function TurnSweepLight({ turnKey, isPlayerTurn }: { readonly turnKey: number; readonly isPlayerTurn: boolean }) {
  const start = useRef<number | null>(null)
  const sweep = useRef<Mesh>(null)
  useEffect(() => {
    start.current = performance.now()
  }, [turnKey])
  useFrame(() => {
    if (!sweep.current) return
    if (start.current === null) {
      sweep.current.visible = false
      return
    }
    const t = clamp01((performance.now() - start.current) / 680)
    sweep.current.visible = t > 0 && t < 1
    const z = MathUtils.lerp(isPlayerTurn ? -4.8 : 4.8, isPlayerTurn ? 4.8 : -4.8, t)
    sweep.current.position.z = z
    ;(sweep.current.material as MeshBasicMaterial).opacity = Math.sin(Math.PI * t) * 0.28
  })
  return (
    <mesh ref={sweep} visible={false} position={[0, 0.09, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[10.5, 1.2]} />
      <meshBasicMaterial
        color={isPlayerTurn ? '#ffd97d' : '#8cb8ff'}
        transparent
        opacity={0}
        blending={AdditiveBlending}
        depthWrite={false}
        side={DoubleSide}
      />
    </mesh>
  )
}

/** B43 · Cúpula ondulante cuando un Nexo recibe un golpe no letal. */
export function NexusRippleDome({ at, tone, durationMs }: {
  readonly at: readonly [number, number]
  readonly tone: string
  readonly durationMs: number
}) {
  const clock = useEffectClock(durationMs)
  const dome = useRef<Mesh>(null)
  useFrame(() => {
    const t = clock()
    if (!dome.current) return
    dome.current.visible = t < 1
    dome.current.scale.setScalar(0.85 + Math.sin(Math.PI * t) * 0.45)
    ;(dome.current.material as MeshBasicMaterial).opacity = (1 - t) * 0.65
  })
  return (
    <mesh ref={dome} position={[at[0], 0.5, at[1]]}>
      <sphereGeometry args={[0.92, 18, 12]} />
      <meshBasicMaterial color={tone} wireframe transparent opacity={0.65} blending={AdditiveBlending} depthWrite={false} />
    </mesh>
  )
}

/** B20 · Esporas verdes que suben y giran al aplicar Contagio / Plaga. */
export function ContagionSpores({ at, durationMs }: { readonly at: readonly [number, number]; readonly durationMs: number }) {
  const clock = useEffectClock(durationMs)
  const group = useRef<Group>(null)
  const seeds = useMemo(() => Array.from({ length: 6 }, (_, i) => (i / 6) * Math.PI * 2), [])
  useFrame(() => {
    const t = clock()
    group.current?.children.forEach((child, i) => {
      const a = seeds[i]! + t * 3.2
      child.visible = t < 1
      child.position.set(Math.cos(a) * (0.28 + t * 0.2), 0.25 + t * 0.9, Math.sin(a) * (0.28 + t * 0.2))
      child.scale.setScalar(Math.max(0.01, (1 - t) * 0.9))
    })
  })
  return (
    <group ref={group} position={[at[0], 0, at[1]]}>
      {seeds.map((_, i) => (
        <mesh key={i} visible={false}>
          <sphereGeometry args={[0.055, 6, 5]} />
          <meshBasicMaterial color="#9cd85f" transparent opacity={0.85} blending={AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}

/** B27 · Doble onda expansiva para hechizos de área con 2+ objetivos. */
export function AreaWaveRing({ at, tone, durationMs }: {
  readonly at: readonly [number, number]
  readonly tone: string
  readonly durationMs: number
}) {
  const clock = useEffectClock(durationMs)
  const outer = useRef<Mesh>(null)
  const inner = useRef<Mesh>(null)
  useFrame(() => {
    const t = clock()
    const update = (mesh: Mesh | null, delay: number) => {
      if (!mesh) return
      const p = clamp01((t - delay) / (1 - delay))
      mesh.visible = p > 0 && p < 1
      mesh.scale.setScalar(0.4 + p * 2.4)
      ;(mesh.material as MeshBasicMaterial).opacity = (1 - p) * 0.6
    }
    update(outer.current, 0)
    update(inner.current, 0.16)
  })
  return (
    <group position={[at[0], 0.11, at[1]]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh ref={outer} visible={false}>
        <planeGeometry args={[1.25, 1.25]} />
        <meshBasicMaterial map={runeSealTexture()} color={tone} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
      </mesh>
      <mesh ref={inner} visible={false}>
        <ringGeometry args={[0.42, 0.5, 36]} />
        <meshBasicMaterial color="#fff3cf" transparent opacity={0} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
      </mesh>
    </group>
  )
}

/** B31 · Anillos oscuros que se cierran sobre la unidad silenciada. */
export function SilenceCloseRings({ at, durationMs }: { readonly at: readonly [number, number]; readonly durationMs: number }) {
  const clock = useEffectClock(durationMs)
  const ring = useRef<Mesh>(null)
  useFrame(() => {
    const t = clock()
    if (!ring.current) return
    ring.current.visible = t < 1
    ring.current.scale.setScalar(1.3 - t * 0.95)
    ring.current.position.y = 0.85 - t * 0.35
    ;(ring.current.material as MeshBasicMaterial).opacity = Math.sin(Math.PI * t) * 0.85
  })
  return (
    <mesh ref={ring} visible={false} position={[at[0], 0.85, at[1]]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[1.05, 1.05]} />
      <meshBasicMaterial map={runeSealTexture()} color="#8f78b8" transparent opacity={0} depthWrite={false} side={DoubleSide} />
    </mesh>
  )
}

/** B30 · Destello de rareza sobre el altar/mazo al robar Rara o Mítica. */
export function RareDrawSparkle({ at, rarity, durationMs }: {
  readonly at: readonly [number, number]
  readonly rarity: 'rare' | 'mythic'
  readonly durationMs: number
}) {
  const clock = useEffectClock(durationMs)
  const star = useRef<Mesh>(null)
  const color = rarity === 'mythic' ? '#ffd76a' : '#7ac8ff'
  useFrame(() => {
    const t = clock()
    if (!star.current) return
    star.current.visible = t < 1
    star.current.position.y = 0.7 + t * 0.8
    star.current.rotation.y = t * 5
    star.current.scale.setScalar(Math.sin(Math.PI * t) * 1.15)
  })
  return (
    <mesh ref={star} visible={false} position={[at[0], 0.7, at[1]]}>
      <octahedronGeometry args={[0.24, 0]} />
      <meshBasicMaterial color={color} transparent opacity={0.9} blending={AdditiveBlending} depthWrite={false} />
    </mesh>
  )
}

/** B34 · Voluta breve de humo ascendente tras la muerte de una unidad. */
export function GraveSmoke({ at, tone, durationMs }: {
  readonly at: readonly [number, number]
  readonly tone: string
  readonly durationMs: number
}) {
  const clock = useEffectClock(durationMs)
  const group = useRef<Group>(null)
  const puffs = useMemo(() => [0, 1.8, 3.6, 5.1], [])
  useFrame(() => {
    const t = clock()
    group.current?.children.forEach((child, i) => {
      const a = puffs[i]!
      child.visible = t < 1
      child.position.set(Math.cos(a) * t * 0.28, 0.2 + t * (0.9 + i * 0.14), Math.sin(a) * t * 0.28)
      child.scale.setScalar(0.16 + t * 0.22)
      ;(child as Mesh).rotation.y = t * 2
    })
  })
  return (
    <group ref={group} position={[at[0], 0, at[1]]}>
      {puffs.map((_, i) => (
        <mesh key={i} visible={false}>
          <dodecahedronGeometry args={[0.3, 0]} />
          <meshBasicMaterial color={tone} transparent opacity={0.28} depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}

/** B14 · Cúpula hexagonal al bloquear daño con Armadura. */
export function ArmorDome({ at, durationMs }: { readonly at: readonly [number, number]; readonly durationMs: number }) {
  const clock = useEffectClock(durationMs)
  const dome = useRef<Mesh>(null)
  useFrame(() => {
    const t = clock()
    if (!dome.current) return
    const p = clamp01(t / 0.7)
    dome.current.visible = p > 0 && p < 1
    dome.current.scale.setScalar(0.8 + p * 0.35)
    ;(dome.current.material as MeshBasicMaterial).opacity = Math.sin(Math.PI * p) * 0.65
  })
  return (
    <mesh ref={dome} visible={false} position={[at[0], 0.62, at[1]]}>
      <icosahedronGeometry args={[0.62, 0]} />
      <meshBasicMaterial color="#b8dcff" wireframe transparent opacity={0} blending={AdditiveBlending} depthWrite={false} />
    </mesh>
  )
}

/** B22 · Destello helado en ataques de Fimbul. */
export function ChallengeFrostSpark({ at, durationMs }: { readonly at: readonly [number, number]; readonly durationMs: number }) {
  const clock = useEffectClock(durationMs)
  const burst = useRef<Mesh>(null)
  useFrame(() => {
    const t = clock()
    if (!burst.current) return
    const p = clamp01((t - 0.32) / 0.55)
    burst.current.visible = p > 0 && p < 1
    burst.current.rotation.z = p * 2.5
    burst.current.scale.setScalar(0.4 + p * 0.9)
    ;(burst.current.material as MeshBasicMaterial).opacity = (1 - p) * 0.85
  })
  return (
    <mesh ref={burst} visible={false} position={[at[0], 0.72, at[1]]}>
      <planeGeometry args={[1.1, 1.1]} />
      <meshBasicMaterial map={runeSealTexture()} color="#9be8ff" transparent opacity={0} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
    </mesh>
  )
}
