import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { AdditiveBlending, DoubleSide, MathUtils, Path, Shape, type Group, type Mesh, type MeshBasicMaterial } from 'three'
import type { FactionId } from '../../game'
import { NEXUS_FORMS, type NexusForm } from '../nexusForms'

/** Alto al que se queda flotando sobre las ruinas. */
const REST = 1.35

const trace = (path: Path, form: NexusForm, scale: number) => {
  form.outline.split(' ').forEach((point, index) => {
    const [x = 0, y = 0] = point.split(',').map(Number)
    if (index === 0) path.moveTo(x * scale, y * scale)
    else path.lineTo(x * scale, y * scale)
  })
  path.closePath()
}

/** Mejora 109 · sobre el Nexo caído se alza, hecha de luz, la corona del Nexo que lo ha vencido. */
export function WinnerSigil({ at, faction, durationMs }: { at: readonly [number, number]; faction: FactionId; durationMs: number }) {
  const form: NexusForm = NEXUS_FORMS[faction]
  const [fill, band] = useMemo(() => {
    const inside = new Shape()
    trace(inside, form, 0.88)
    const frame = new Shape()
    trace(frame, form, 1)
    const cut = new Path()
    trace(cut, form, 0.88)
    frame.holes.push(cut)
    if (form.hole) {
      const eye = new Path()
      eye.absarc(0, 0, form.hole, 0, Math.PI * 2, true)
      inside.holes.push(eye)
    }
    return [inside, frame] as const
  }, [form])
  const started = useRef<number | null>(null)
  const sigil = useRef<Group>(null)
  useFrame(() => {
    if (!sigil.current) return
    started.current ??= performance.now()
    const age = performance.now() - started.current
    const p = MathUtils.clamp(age / Math.max(1, durationMs), 0, 1)
    const fade = Math.min(1, p / 0.16) * (1 - MathUtils.smoothstep(p, 0.8, 1))
    const rise = MathUtils.smoothstep(p, 0, 0.3)
    sigil.current.position.y = 0.4 + rise * (REST - 0.4) + Math.sin(age / 700) * 0.03
    sigil.current.rotation.y = (1 - rise) * Math.PI * 1.5 + Math.sin(age / 1100) * 0.25
    sigil.current.scale.setScalar(0.25 + rise * 0.37)
    sigil.current.children.forEach((child, index) => { ((child as Mesh).material as MeshBasicMaterial).opacity = fade * (index ? 0.95 : 0.26) })
  })
  return (
    <group name={`emblema-victoria-${faction}`} position={[at[0], 0, at[1]]}>
      <group ref={sigil}>
        {[fill, band].map((shape, index) => (
          <mesh key={index} raycast={() => null} frustumCulled={false}>
            <shapeGeometry args={[shape, 20]} />
            <meshBasicMaterial color={form.tint} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
          </mesh>
        ))}
      </group>
    </group>
  )
}
