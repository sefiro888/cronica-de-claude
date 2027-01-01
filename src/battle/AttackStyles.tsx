import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { AdditiveBlending, Vector3, type Group, type Mesh, type MeshBasicMaterial, type Sprite } from 'three'
import { spearOf, type Spear } from './archery'
import { Facing, phase, reveal, soft, useMaterial, useProgress } from './BodyStrikes'
import { HIT } from './elementShaders'
import { ElementStrike } from './ElementStrike'
import { Flight, landing, near, Splinters, type Spot } from './Flight'
import { glowTexture } from './textures'
import { Sparks } from './ThrownStrikes'
import { musketModel, quillModel, streakModel } from './weaponModels'

/**
 * Lo que se dispara: lanzas, púas y balas (las flechas están en ArrowStrike.tsx).
 * Cada uno se prepara a la vista —el brazo se echa atrás, la mecha prende—,
 * vuela y se queda clavado donde da.
 *
 * Todos golpean en `HIT`, igual que los elementos, para que el duelo de cartas
 * grandes y la mesa sepan cuándo encoger a quien lo recibe.
 */
export interface StyleProps {
  readonly from: readonly [number, number]
  readonly to: readonly [number, number]
  readonly tone: string
  readonly durationMs: number
  /** 0–1: cuánto pesa el golpe (más flechas, más cascotes). */
  readonly weight: number
}

const AHEAD = new Vector3(1, 0, 0)
const at = new Vector3()
const way = new Vector3()

export const SPEAR_LOOSE = 0.31
/** Lanza: se echa atrás, sale con todo el peso y se queda vibrando. Cada pueblo tira la suya (ver archery.ts). */
export function SpearThrow({ spear, ...props }: StyleProps & { readonly spear: Spear }) {
  const { from, to, tone, durationMs, weight } = props
  const clock = useProgress(durationMs)
  const held = useRef<Group>(null)
  const dark = useRef<Sprite>(null)
  const trail = useRef<Mesh>(null)
  const steel = useMaterial(tone, { shine: 0.6, glow: 0.34 })
  const ready = useMaterial(tone, { shine: 0.6, glow: 0.34 })
  const size = 0.98 + weight * 0.16
  useFrame(() => {
    if (!held.current) return
    const p = clock()
    const come = soft(phase(p, 0, 0.09))
    const back = soft(phase(p, 0.06, SPEAR_LOOSE - 0.06))
    // El brazo arranca antes de soltar: sin este empujón la lanza salía sola.
    const shove = Math.pow(phase(p, SPEAR_LOOSE - 0.05, SPEAR_LOOSE), 2)
    held.current.visible = p < SPEAR_LOOSE && come > 0
    held.current.position.x = 1.24 - back * 0.56 + shove * 0.52
    held.current.position.y = back * 0.05
    held.current.rotation.z = 0.16 * (1 - shove) - back * 0.07
    held.current.rotation.x = Math.sin(p * 420) * 0.02 * back
    reveal(come, ready)
    if (dark.current) dark.current.material.opacity = come * 0.55
    if (trail.current) (trail.current.material as MeshBasicMaterial).opacity = shove * 0.8
  })
  return <>
    <Facing at={from} toward={to} height={0.95} lift={0.3}>
      <group ref={held} visible={false} scale={size}>
        <sprite ref={dark} position={[-0.85, 0, -0.12]} scale={[2.5, 0.62, 1]} renderOrder={7}><spriteMaterial map={glowTexture('shadow')} color="#08060a" transparent opacity={0} depthWrite={false} /></sprite>
        <mesh geometry={spearOf(spear)} material={ready} renderOrder={9} />
        <mesh ref={trail} geometry={streakModel()} position={[-0.3, 0, 0]} scale={[1.9, 3, 3]} renderOrder={8}><meshBasicMaterial color={spear.spark} vertexColors transparent opacity={0} blending={AdditiveBlending} depthWrite={false} /></mesh>
      </group>
    </Facing>
    <ElementStrike element={spear.temper ?? 'sand'} shape="burst" {...props} weight={weight * 0.5} />
    <ElementStrike element="pierce" shape="blow" {...props} weight={0.6 + weight * 0.4} spread={1.2} />
    <Flight from={from} to={to} model={spearOf(spear)} material={steel} clock={clock} loose={SPEAR_LOOSE} hit={HIT} size={size} peak={0.34} spot={[0, 0.02]} depth={0.27} quiver={0.13} spark={spear.spark} turns={1} lead={1.20} blaze={spear.blaze} long={1.8} />
    <Splinters to={to} spot={[0, 0.02]} clock={clock} hit={HIT} tone={tone} size={1.25} />
  </>
}

const QUILL_SPOTS: readonly Spot[] = [[0, 0.05], [0.16, 0.24], [-0.17, -0.2], [0.14, -0.27], [-0.15, 0.3], [0.02, -0.08], [0.2, 0.0], [-0.2, 0.06]]
/** Púas de hueso: se levantan en abanico, apuntan y salen en ráfaga. */
export function BarbVolley(props: StyleProps) {
  const { from, to, tone, durationMs, weight } = props
  const clock = useProgress(durationMs)
  const fan = useRef<Group>(null)
  const ready = useMaterial(tone, { shine: 0.6, glow: 0.45 })
  const count = 5 + Math.round(weight * 3)
  useFrame(() => {
    const p = clock()
    fan.current?.children.forEach((quill, index) => {
      const lean = ((index - (count - 1) / 2) / count) * 1.9
      const rise = soft(phase(p, index * 0.012, 0.14 + index * 0.012))
      const turn = soft(phase(p, 0.14, 0.24))
      quill.visible = rise > 0 && p < 0.25 + index * 0.028
      quill.position.set(Math.cos(lean) * 0.52 * rise, Math.sin(lean) * 0.72 * rise, 0)
      quill.rotation.z = lean * (1 - turn)
    })
  })
  return <>
    <Facing at={from} toward={to} height={0.9} lift={0.3}>
      <group ref={fan}>{Array.from({ length: count }, (_, index) => <mesh key={index} geometry={quillModel()} material={ready} visible={false} renderOrder={9} />)}</group>
    </Facing>
    {Array.from({ length: count }, (_, index) => <Quill key={index} {...props} tone={tone} to={to} clock={clock} index={index} />)}
  </>
}

function Quill({ clock, index, ...props }: StyleProps & { readonly clock: () => number; readonly index: number }) {
  const bone = useMaterial(props.tone, { shine: 0.6, glow: 0.45 })
  const spot = QUILL_SPOTS[index % QUILL_SPOTS.length]!
  const late = index * 0.028
  return <>
    <ElementStrike element="pierce" shape="blow" {...props} weight={0} spread={0.6} hitAt={HIT - 0.06 + late} offset={spot} />
    <Flight from={props.from} to={props.to} model={quillModel()} material={bone} clock={clock} loose={0.25 + late} hit={HIT - 0.06 + late} size={0.86} peak={0.5 - index * 0.12} spot={spot} depth={0.24} quiver={0.2} spark="#ffe9c0" plain={index % 3 > 0} />
  </>
}

const FIRE = 0.44
const atMuzzle = (_: number, out: Vector3) => { out.set(0.05, 0.02, 0.05) }
const SHOT_SPOTS: readonly Spot[] = [[0, 0.06], [0.13, -0.18], [-0.12, 0.25]]
/** Arcabuz: prende la mecha, retumba, retrocede y llena la boca de humo. */
export function GunShot(props: StyleProps) {
  const { from, to, tone, durationMs, weight } = props
  const clock = useProgress(durationMs)
  const gun = useRef<Group>(null)
  const pan = useRef<Sprite>(null)
  const flash = useRef<Group>(null)
  const iron = useMaterial(tone, { shine: 0.62, glow: 0.36 })
  const count = 1 + Math.round(weight * 2)
  const muzzle = useMemo((): readonly [number, number] => {
    const long = Math.max(0.001, Math.hypot(to[0] - from[0], to[1] - from[1]))
    return [from[0] + ((to[0] - from[0]) / long) * 0.95, from[1] + ((to[1] - from[1]) / long) * 0.95]
  }, [from, to])
  useFrame(() => {
    if (!gun.current) return
    const p = clock()
    const come = soft(phase(p, 0, 0.12))
    const shot = phase(p, FIRE, FIRE + 0.24)
    const kick = shot > 0 ? Math.exp(-shot * 6) * Math.min(1, shot * 26) : 0
    const leave = soft(phase(p, 0.74, 0.92))
    gun.current.visible = come > 0 && leave < 0.99
    gun.current.position.set(0.84 - 0.26 * (1 - come) - kick * 0.24 - leave * 0.2, kick * 0.07 - 0.14 * (1 - come), 0)
    gun.current.rotation.z = -0.22 * (1 - come) + kick * 0.16
    reveal(come * (1 - leave), iron)
    if (pan.current) {
      const lit = p > 0.22 && p < FIRE + 0.03
      pan.current.material.opacity = lit ? 0.75 + 0.25 * Math.sin(p * 400) : 0
      pan.current.scale.setScalar(0.16 + 0.1 * Math.abs(Math.sin(p * 260)))
    }
    if (flash.current) {
      const burst = phase(p, FIRE, FIRE + 0.11)
      flash.current.visible = burst > 0 && burst < 1
      flash.current.scale.setScalar(0.95 + burst * (0.75 + weight * 0.5))
      for (const child of flash.current.children) ((child as Mesh).material as MeshBasicMaterial).opacity = 1 - burst * burst
    }
  })
  return <>
    <Facing at={from} toward={to} height={0.95} lift={0.3}>
      <group ref={gun} visible={false}>
        <mesh geometry={musketModel()} material={iron} renderOrder={9} />
        <sprite ref={pan} position={[-0.8, 0.13, 0.06]} renderOrder={10}>
          <spriteMaterial map={glowTexture('ember')} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} />
        </sprite>
        <group ref={flash} position={[0.03, 0.02, 0.05]} visible={false}>
          {/* Lengua de fuego hacia delante y otras más cortas en estrella. */}
          {([[0, 1.35, 4.2], [0.42, 0.80, 2.8], [-0.42, 0.80, 2.8], [1.05, 0.50, 2.2], [-1.05, 0.50, 2.2]] as const).map(([turn, long, wide], index) => (
            <mesh key={index} geometry={streakModel()} rotation={[0, 0, Math.PI + turn]} scale={[long, wide, wide]} position={[Math.cos(turn) * 0.02, 0, 0]} renderOrder={10}>
              <meshBasicMaterial color={index ? '#ff9a3c' : '#fff0c0'} vertexColors transparent blending={AdditiveBlending} depthWrite={false} />
            </mesh>
          ))}
          <sprite scale={1.15} renderOrder={10}><spriteMaterial map={glowTexture('ember')} transparent blending={AdditiveBlending} depthWrite={false} /></sprite>
        </group>
        <Sparks clock={clock} from={FIRE} until={FIRE + 0.03} origin={atMuzzle} count={16} size={0.15} fling={0.55} life={0.18} push={[1.5, 0.1, 0]} />
      </group>
    </Facing>
    <ElementStrike element="smoke" shape="puff" {...props} to={muzzle} weight={0.25} hitAt={FIRE} />
    {Array.from({ length: count }, (_, index) => <Bullet key={index} {...props} clock={clock} index={index} />)}
  </>
}

/** La bala no se ve; se ve la raya que deja y el agujero. */
function Bullet({ clock, index, ...props }: StyleProps & { readonly clock: () => number; readonly index: number }) {
  const { from, to } = props
  const line = useRef<Mesh>(null)
  const spot = SHOT_SPOTS[index % SHOT_SPOTS.length]!
  const late = index * 0.05
  useFrame(({ camera }) => {
    if (!line.current) return
    const p = clock()
    const go = phase(p, FIRE + late, HIT + late)
    const cool = phase(p, HIT + late - 0.03, HIT + late + 0.14)
    line.current.visible = go > 0 && cool < 1
    landing(camera, to, spot, at)
    way.set(to[0] - from[0], 0, to[1] - from[1]).normalize()
    path0.set(from[0], 0.97, from[1]).addScaledVector(way, 0.95).addScaledVector(near, 0.3)
    way.subVectors(at, path0)
    const long = way.length()
    line.current.quaternion.setFromUnitVectors(AHEAD, way.normalize())
    line.current.position.copy(path0).addScaledVector(way, long * go)
    line.current.scale.set(long * Math.max(0.02, go), 0.55 * (1 - cool * 0.6), 0.55 * (1 - cool * 0.6))
    ;(line.current.material as MeshBasicMaterial).opacity = (1 - cool) * 0.95
  })
  return <>
    <mesh ref={line} geometry={streakModel()} visible={false} renderOrder={9}>
      <meshBasicMaterial color="#fff0c4" vertexColors transparent opacity={0} blending={AdditiveBlending} depthWrite={false} />
    </mesh>
    <ElementStrike element="pierce" shape="blow" {...props} weight={0.25 + props.weight * 0.3} spread={0.9} hitAt={HIT + late} offset={spot} />
    {index === 0 && <ElementStrike element="smoke" shape="puff" {...props} weight={0} hitAt={HIT + 0.02} />}
  </>
}
const path0 = new Vector3()
