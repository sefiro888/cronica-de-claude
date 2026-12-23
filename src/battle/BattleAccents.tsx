import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { AdditiveBlending, DoubleSide, MathUtils, QuadraticBezierCurve3, Vector3 } from 'three'
import type { Group, Mesh, MeshBasicMaterial } from 'three'
import type { FactionId } from '../game'

/** Acentos breves inspirados en la puesta en escena de Argon. Sin luces ni partículas persistentes. */
function useProgress(durationMs: number) {
  const started = useRef<number | null>(null)
  const progress = useRef(0)
  useFrame(() => {
    if (started.current === null) started.current = performance.now()
    progress.current = MathUtils.clamp((performance.now() - started.current) / Math.max(1, durationMs), 0, 1)
  })
  return progress
}

export function VictoryClimax({ at, tone, durationMs }: { at: readonly [number, number]; tone: string; durationMs: number }) {
  const progress = useProgress(durationMs)
  const rings = useRef<Group>(null)
  const crown = useRef<Mesh>(null)
  useFrame(() => {
    const p = progress.current
    rings.current?.children.forEach((child, index) => {
      const local = MathUtils.clamp((p - index * 0.13) / (0.87 - index * 0.13), 0, 1)
      child.visible = local > 0 && local < 1
      child.scale.setScalar(0.35 + local * (index ? 5 : 6.5))
      ;((child as Mesh).material as MeshBasicMaterial).opacity = (1 - local) * (index ? 0.65 : 0.85)
    })
    if (crown.current) {
      const flare = Math.sin(Math.PI * MathUtils.clamp((p - 0.1) / 0.8, 0, 1))
      crown.current.scale.set(0.5 + flare * 1.8, 0.4 + flare * 2.2, 0.5 + flare * 1.8)
      ;(crown.current.material as MeshBasicMaterial).opacity = flare * 0.4
    }
  })
  return <group position={[at[0], 0.18, at[1]]}>
    <group ref={rings} rotation={[-Math.PI / 2, 0, 0]}>
      {[0, 1].map((index) => <mesh key={index}>
        <ringGeometry args={[0.38, 0.48, 36]} />
        <meshBasicMaterial color={index ? tone : '#fff1be'} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
      </mesh>)}
    </group>
    <mesh ref={crown} position={[0, 0.42, 0]}>
      <sphereGeometry args={[0.6, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
      <meshBasicMaterial color={tone} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
    </mesh>
  </group>
}

export function GuardDeflection({ at, durationMs, shielded = false }: { at: readonly [number, number]; durationMs: number; shielded?: boolean }) {
  const progress = useProgress(durationMs)
  const dome = useRef<Mesh>(null)
  const ring = useRef<Mesh>(null)
  useFrame(() => {
    const p = progress.current
    const fade = Math.sin(Math.PI * p)
    if (dome.current) {
      dome.current.scale.setScalar(0.6 + p * 0.75)
      ;(dome.current.material as MeshBasicMaterial).opacity = fade * 0.68
    }
    if (ring.current) {
      ring.current.scale.setScalar(0.7 + p * 1.4)
      ;(ring.current.material as MeshBasicMaterial).opacity = fade * 0.58
    }
  })
  return <group position={[at[0], 0.2, at[1]]}>
    <mesh ref={dome} position={[0, 0.25, 0]}>
      <sphereGeometry args={[0.55, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.54]} />
      <meshBasicMaterial color={shielded ? '#8be9ff' : '#f5cb70'} wireframe transparent opacity={0} blending={AdditiveBlending} depthWrite={false} />
    </mesh>
    <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.32, 0.42, 20]} />
      <meshBasicMaterial color={shielded ? '#8be9ff' : '#f5cb70'} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
    </mesh>
  </group>
}

export function EssenceStream({ from, to, durationMs }: { from: readonly [number, number]; to: readonly [number, number]; durationMs: number }) {
  const progress = useProgress(durationMs)
  const orbs = useRef<Group>(null)
  const curve = new QuadraticBezierCurve3(new Vector3(from[0], 0.5, from[1]), new Vector3((from[0] + to[0]) / 2, 1.65, (from[1] + to[1]) / 2), new Vector3(to[0], 0.65, to[1]))
  const point = new Vector3()
  useFrame(() => {
    orbs.current?.children.forEach((child, index) => {
      const t = MathUtils.clamp((progress.current - index * 0.1) / 0.58, 0, 1)
      child.visible = t > 0 && t < 1
      if (!child.visible) return
      curve.getPoint(t, point)
      child.position.copy(point)
      child.scale.setScalar((0.07 + Math.sin(Math.PI * t) * 0.1) * (index % 2 ? 0.8 : 1))
      ;((child as Mesh).material as MeshBasicMaterial).opacity = Math.sin(Math.PI * t) * 0.9
    })
  })
  return <group ref={orbs}>
    {[0, 1, 2, 3].map((index) => <mesh key={index} visible={false}>
      <sphereGeometry args={[1, 8, 6]} />
      <meshBasicMaterial color={index % 2 ? '#f5cc80' : '#9df5b2'} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} />
    </mesh>)}
  </group>
}

/** Una silueta por familia sin añadir luces, partículas ni llamadas de dibujo. */
function commanderMotif(faction?: FactionId) {
  if (faction === 'marea' || faction === 'corsarios' || faction === 'fimbul') return { sides: 32, arc: Math.PI * 0.86, width: 3.2, pace: 0.92 }
  if (faction === 'forja' || faction === 'goblins' || faction === 'enanos' || faction === 'tercios') return { sides: 8, arc: Math.PI * 0.72, width: 2.2, pace: 1.12 }
  if (faction === 'orcos' || faction === 'colosos' || faction === 'minotauros' || faction === 'bestiario' || faction === 'grillete') return { sides: 6, arc: Math.PI * 0.9, width: 2.5, pace: 0.78 }
  if (faction === 'nature' || faction === 'hongos' || faction === 'centauros' || faction === 'samsara') return { sides: 20, arc: Math.PI * 1.15, width: 2.7, pace: 0.96 }
  if (faction === 'arcane' || faction === 'void' || faction === 'shadow' || faction === 'jade') return { sides: 12, arc: Math.PI * 0.66, width: 2.6, pace: 1.2 }
  return { sides: 24, arc: Math.PI, width: 2.3, pace: 1 }
}

/** El poder aparece primero en el altar y avanza hacia el centro del campo. */
export function CommanderPulse({ at, tone, durationMs, faction }: { at: readonly [number, number]; tone: string; durationMs: number; faction?: FactionId }) {
  const progress = useProgress(durationMs)
  const altar = useRef<Mesh>(null)
  const wave = useRef<Mesh>(null)
  const direction = at[1] > 0 ? -1 : 1
  const motif = commanderMotif(faction)
  useFrame(() => {
    const p = progress.current
    if (altar.current) {
      altar.current.scale.setScalar(0.5 + p * 2.4)
      ;(altar.current.material as MeshBasicMaterial).opacity = (1 - p) * 0.78
    }
    if (wave.current) {
      const travel = MathUtils.clamp((p - 0.12) / 0.78 * motif.pace, 0, 1)
      wave.current.visible = travel > 0 && travel < 1
      wave.current.position.z = at[1] + direction * travel * Math.abs(at[1])
      wave.current.scale.set(0.7 + travel * motif.width, 0.7 + travel * 0.9, 1)
      ;(wave.current.material as MeshBasicMaterial).opacity = Math.sin(Math.PI * travel) * 0.6
    }
  })
  return <group>
    <mesh ref={altar} position={[at[0], 0.15, at[1]]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.38, 0.5, motif.sides]} />
      <meshBasicMaterial color={tone} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
    </mesh>
    <mesh ref={wave} position={[at[0], 0.18, at[1]]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.45, 0.57, motif.sides, 1, 0, motif.arc]} />
      <meshBasicMaterial color={tone} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
    </mesh>
  </group>
}

/** Ola baja que sigue la ruta de un empuje, sin partículas ni luces nuevas. */
export function ForcedPushWake({ from, to, durationMs }: { from: readonly [number, number]; to: readonly [number, number]; durationMs: number }) {
  const progress = useProgress(durationMs)
  const crest = useRef<Mesh>(null)
  const yaw = Math.atan2(to[0] - from[0], to[1] - from[1])
  useFrame(() => {
    if (!crest.current) return
    const p = progress.current
    crest.current.position.set(MathUtils.lerp(from[0], to[0], p), 0.22 + 0.15 * Math.sin(Math.PI * p), MathUtils.lerp(from[1], to[1], p))
    crest.current.scale.set(0.7 + p * 0.45, 0.7 + 0.5 * Math.sin(Math.PI * p), 1)
    ;(crest.current.material as MeshBasicMaterial).opacity = Math.sin(Math.PI * p) * 0.76
  })
  return <mesh ref={crest} rotation={[-Math.PI / 3, yaw, 0]}>
    <ringGeometry args={[0.26, 0.45, 18, 1, 0, Math.PI]} />
    <meshBasicMaterial color="#78e6dd" transparent opacity={0} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
  </mesh>
}

/** Cuatro marcas alrededor de una carta única; dejan libre su ilustración. */
export function UniqueArrival({ at, tone, durationMs }: { at: readonly [number, number]; tone: string; durationMs: number }) {
  const progress = useProgress(durationMs)
  const marks = useRef<Group>(null)
  useFrame(() => {
    const p = progress.current
    const visible = Math.sin(Math.PI * MathUtils.clamp((p - 0.3) / 0.7, 0, 1))
    if (!marks.current) return
    marks.current.rotation.y = p * Math.PI * 0.7
    marks.current.children.forEach((child, index) => {
      child.position.y = 0.2 + visible * (0.25 + index * 0.04)
      child.scale.setScalar(Math.max(0.001, visible * 0.23))
      ;((child as Mesh).material as MeshBasicMaterial).opacity = visible * 0.85
    })
  })
  return <group ref={marks} position={[at[0], 0, at[1]]}>
    {[0, 1, 2, 3].map((index) => <mesh key={index} position={[Math.cos(index * Math.PI / 2) * 0.62, 0, Math.sin(index * Math.PI / 2) * 0.62]}>
      <tetrahedronGeometry args={[1, 0]} />
      <meshBasicMaterial color={tone} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} />
    </mesh>)}
  </group>
}

