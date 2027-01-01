import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { AdditiveBlending, QuadraticBezierCurve3, Vector3, type BufferGeometry, type Camera, type Group, type Mesh, type MeshBasicMaterial, type MeshStandardMaterial, type Sprite } from 'three'
import { clamp01, Facing, phase, reveal, soft, useMaterial, useProgress } from './BodyStrikes'
import { HIT } from './elementShaders'
import { ElementStrike } from './ElementStrike'
import { glowTexture } from './textures'
import { Sparks } from './ThrownStrikes'
import { arrowModel, BOW_TIPS, bowModel, fletchingModel, musketModel, quillModel, spearModel, streakModel } from './weaponModels'

/**
 * Lo que se dispara: flechas, balas, púas y lanzas (ver attackStyle.ts). Cada
 * uno se prepara a la vista —el arco se tensa, la mecha prende—, vuela y se
 * queda clavado donde da. Antes una flecha era un palito que aparecía ya en el
 * aire y el propietario pidió que tirar una flecha se viera bien.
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

type Spot = readonly [x: number, y: number]
const AHEAD = new Vector3(1, 0, 0)
const right = new Vector3()
const up = new Vector3()
const near = new Vector3()
const at = new Vector3()
const way = new Vector3()

/** Dónde da de verdad un proyectil: el centro de la carta, corrido en pantalla y algo por delante para que la carta no lo tape. */
const landing = (camera: Camera, to: readonly [number, number], [x, y]: Spot, into: Vector3) => {
  right.set(1, 0, 0).applyQuaternion(camera.quaternion)
  up.set(0, 1, 0).applyQuaternion(camera.quaternion)
  camera.getWorldDirection(near).negate()
  return into.set(to[0], 0.72, to[1]).addScaledVector(right, x).addScaledVector(up, y).addScaledVector(near, 0.3)
}

/** Lo clavado se recorta por dentro de la carta: `line` es dónde empieza a no verse. */
const sink = (material: MeshStandardMaterial, shown: number, line: number) => {
  reveal(shown, material)
  ;(material.userData.sunkAt as { value: number }).value = line
}

interface FlightProps {
  readonly from: readonly [number, number]; readonly to: readonly [number, number]
  readonly parts: readonly { readonly geometry: BufferGeometry; readonly material: MeshStandardMaterial }[]
  readonly clock: () => number
  /** Salida y llegada dentro del suceso. */
  readonly loose: number; readonly hit: number
  readonly size: number; readonly peak: number; readonly spot: Spot
  /** Cuánto se hunde la punta y cuánto tiembla el resto. */
  readonly depth: number; readonly quiver: number
  readonly tone: string
  /** Giro sobre su eje durante el vuelo. */
  readonly roll?: number
}

/** Vuela por una curva apuntando hacia donde va, con su estela, y se queda clavado temblando. */
function Flight({ from, to, parts, clock, loose, hit, size, peak, spot, depth, quiver, tone, roll = 0 }: FlightProps) {
  const body = useRef<Group>(null)
  const spin = useRef<Group>(null)
  const streak = useRef<Mesh>(null)
  const course = useRef<QuadraticBezierCurve3>(null)
  useFrame(({ camera }) => {
    const group = body.current
    if (!group || !spin.current) return
    const path = course.current ??= new QuadraticBezierCurve3(new Vector3(), new Vector3(), new Vector3())
    const p = clock()
    const t = phase(p, loose, hit)
    const stuck = phase(p, hit, 1)
    const fade = 1 - soft(phase(p, 0.84, 1))
    group.visible = p > loose && fade > 0.01
    if (!group.visible) return
    landing(camera, to, spot, path.v2)
    way.set(to[0] - from[0], 0, to[1] - from[1]).normalize()
    path.v0.set(from[0], 0.95, from[1]).addScaledVector(way, 0.45).addScaledVector(near, 0.3)
    path.v1.addVectors(path.v0, path.v2).multiplyScalar(0.5)
    path.v1.y += peak
    path.getPoint(t, at)
    path.getTangent(Math.min(0.999, t), way)
    group.quaternion.setFromUnitVectors(AHEAD, way)
    group.position.copy(at)
    if (t >= 1) group.position.addScaledVector(way, depth * size)
    // Vibra por la cola: la punta está presa.
    const shiver = Math.sin(stuck * 46) * Math.exp(-stuck * 7) * quiver
    spin.current.rotation.set(t * roll, 0, t >= 1 ? shiver : 0)
    spin.current.position.set(0, 0, 0)
    for (const { material } of parts) sink(material, fade, t >= 1 ? -depth : 99)
    if (streak.current) {
      const fast = t < 1 ? Math.min(1, t * 5) : 1 - clamp01(stuck * 9)
      streak.current.scale.set(size * (0.5 + 2.1 * fast), size * 1.5, size * 1.5)
      ;(streak.current.material as MeshBasicMaterial).opacity = fast * 0.75
    }
  })
  return <group ref={body} visible={false}>
    <mesh ref={streak} geometry={streakModel()} position={[-0.62 * size, 0, 0]} renderOrder={8}>
      <meshBasicMaterial color={tone} vertexColors transparent opacity={0} blending={AdditiveBlending} depthWrite={false} />
    </mesh>
    <group ref={spin} scale={size}>
      {parts.map(({ geometry, material }, index) => <mesh key={index} geometry={geometry} material={material} renderOrder={9} />)}
    </group>
  </group>
}

/** La cuerda, en dos tramos que van de cada punta del arco a los dedos. */
function BowString({ pull, show }: { readonly pull: RefObject<number>; readonly show: RefObject<number> }) {
  const halves = useRef<Group>(null)
  useFrame(() => {
    halves.current?.children.forEach((half, index) => {
      const sign = index === 0 ? 1 : -1
      const tipY = sign * BOW_TIPS.y
      const nock = BOW_TIPS.x - pull.current
      const dx = nock - BOW_TIPS.x
      half.position.set((BOW_TIPS.x + nock) / 2, tipY / 2, 0)
      half.rotation.z = Math.atan2(-tipY, dx)
      half.scale.x = Math.hypot(dx, tipY)
      ;((half as Mesh).material as MeshBasicMaterial).opacity = show.current
    })
  })
  return <group ref={halves}>{[0, 1].map((index) => (
    <mesh key={index} renderOrder={9}><planeGeometry args={[1, 0.016]} /><meshBasicMaterial color="#fff3d2" transparent /></mesh>
  ))}</group>
}

const ARROW_SPOTS: readonly Spot[] = [[-0.02, 0.06], [0.11, -0.22], [-0.12, 0.27]]
const LOOSE = 0.27

/** El arco se tensa, suelta y las flechas se clavan una detrás de otra. */
export function ArrowVolley(props: StyleProps) {
  const { from, to, tone, durationMs, weight } = props
  const clock = useProgress(durationMs)
  const count = 1 + Math.round(weight * 2)
  const bow = useRef<Group>(null)
  const limbs = useRef<Mesh>(null)
  const nocked = useRef<Group>(null)
  const pull = useRef(0)
  const show = useRef(0)
  const wood = useMaterial(tone, { shine: 0.5, glow: 0.42 })
  const shaft = useMaterial('#fff0cc', { shine: 0.5, glow: 0.5 })
  const feather = useMaterial(tone, { shine: 0.2, glow: 0.55 })
  useEffect(() => { feather.color.set(tone) }, [feather, tone])
  useFrame(() => {
    if (!bow.current || !limbs.current || !nocked.current) return
    const p = clock()
    const come = soft(phase(p, 0, 0.09))
    const draw = soft(phase(p, 0.05, LOOSE - 0.03))
    const gone = phase(p, LOOSE, LOOSE + 0.2)
    // Al soltar, la cuerda pasa de largo y vibra.
    pull.current = gone > 0 ? Math.sin(gone * 34) * Math.exp(-gone * 6) * 0.09 : draw * 0.44
    const leave = soft(phase(p, LOOSE + 0.12, LOOSE + 0.28))
    bow.current.visible = come > 0 && leave < 0.99
    show.current = reveal(come * (1 - leave), wood)
    bow.current.position.x = 0.36 - draw * 0.05 + (gone > 0 ? 0.06 * Math.exp(-gone * 8) : 0) - leave * 0.1
    limbs.current.scale.set(1 + pull.current * 0.8, 1 - pull.current * 0.2, 1)
    nocked.current.visible = gone <= 0
    nocked.current.position.x = BOW_TIPS.x - pull.current + 0.86
  })
  return <>
    <Facing at={from} toward={to} height={0.95} lift={0.3}>
      <group ref={bow} visible={false} scale={1.05}>
        <mesh ref={limbs} geometry={bowModel()} material={wood} renderOrder={9} />
        <BowString pull={pull} show={show} />
        <group ref={nocked} scale={0.86}>
          <mesh geometry={arrowModel()} material={shaft} renderOrder={9} />
          <mesh geometry={fletchingModel()} material={feather} renderOrder={9} />
        </group>
      </group>
    </Facing>
    {Array.from({ length: count }, (_, index) => (
      <Arrow key={index} {...props} clock={clock} index={index} />
    ))}
  </>
}

function Arrow({ clock, index, ...props }: StyleProps & { readonly clock: () => number; readonly index: number }) {
  const spot = ARROW_SPOTS[index % ARROW_SPOTS.length]!
  const late = index * 0.055
  // Cada flecha clavada tiene su propia hondura: con el mismo material todas se cortarían a la vez.
  const shaft = useMaterial('#fff0cc', { shine: 0.5, glow: 0.5 })
  const feather = useMaterial(props.tone, { shine: 0.2, glow: 0.55 })
  useEffect(() => { feather.color.set(props.tone) }, [feather, props.tone])
  const own = useMemo(() => [{ geometry: arrowModel(), material: shaft }, { geometry: fletchingModel(), material: feather }], [shaft, feather])
  return <>
    <ElementStrike element="pierce" shape="blow" {...props} weight={0.15 + props.weight * 0.3} spread={0.8} hitAt={HIT + late} offset={spot} />
    <Flight from={props.from} to={props.to} tone={props.tone} parts={own} clock={clock} loose={LOOSE + late} hit={HIT + late} size={0.86} peak={0.34 + index * 0.16} spot={spot} depth={0.2} quiver={0.16} roll={9} />
  </>
}

/** Lanza: se echa atrás, sale con todo el peso y se queda vibrando. */
export function SpearThrow(props: StyleProps) {
  const { from, to, tone, durationMs, weight } = props
  const clock = useProgress(durationMs)
  const held = useRef<Group>(null)
  const steel = useMaterial(tone, { shine: 0.62, glow: 0.42 })
  const ready = useMaterial(tone, { shine: 0.62, glow: 0.42 })
  const size = 0.95 + weight * 0.22
  useFrame(() => {
    if (!held.current) return
    const p = clock()
    const come = soft(phase(p, 0, 0.1))
    const back = soft(phase(p, 0.06, 0.24))
    held.current.visible = p < 0.27 && come > 0
    held.current.position.x = 0.75 - back * 0.42
    held.current.rotation.z = 0.12 - back * 0.06
    reveal(come, ready)
  })
  const parts = useMemo(() => [{ geometry: spearModel(), material: steel }], [steel])
  return <>
    <Facing at={from} toward={to} height={0.95} lift={0.3}>
      <group ref={held} visible={false} scale={size}><mesh geometry={spearModel()} material={ready} renderOrder={9} /></group>
    </Facing>
    <ElementStrike element="sand" shape="burst" {...props} weight={weight * 0.4} />
    <ElementStrike element="pierce" shape="blow" {...props} weight={0.5 + weight * 0.5} spread={1.15} />
    <Flight from={from} to={to} tone={tone} parts={parts} clock={clock} loose={0.27} hit={HIT} size={size} peak={0.42} spot={[0, 0.02]} depth={0.24} quiver={0.11} />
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
  const parts = useMemo(() => [{ geometry: quillModel(), material: bone }], [bone])
  const spot = QUILL_SPOTS[index % QUILL_SPOTS.length]!
  const late = index * 0.028
  return <>
    <ElementStrike element="pierce" shape="blow" {...props} weight={0} spread={0.6} hitAt={HIT - 0.06 + late} offset={spot} />
    <Flight from={props.from} to={props.to} tone={props.tone} parts={parts} clock={clock} loose={0.25 + late} hit={HIT - 0.06 + late} size={0.8} peak={0.5 - index * 0.12} spot={spot} depth={0.24} quiver={0.2} />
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
