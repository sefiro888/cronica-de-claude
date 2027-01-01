import { useFrame } from '@react-three/fiber'
import { useRef, type RefObject } from 'react'
import { AdditiveBlending, Matrix4, QuadraticBezierCurve3, Vector3, type BufferGeometry, type Camera, type Group, type Mesh, type MeshBasicMaterial, type MeshStandardMaterial } from 'three'
import { helixModel, ringModel, shockModel, splinterModel } from './archery'
import { clamp01, phase, reveal, soft, useMaterial } from './BodyStrikes'
import { streakModel } from './weaponModels'

/** Lo que vuela y se clava: flechas, virotes, lanzas y púas. Cada uno lo prepara quien lo lanza; aquí está el camino, el aire que abre y el temblor al clavarse. */
export type Spot = readonly [x: number, y: number]
const FACE = new Vector3(0, 0, 1)
const right = new Vector3()
const up = new Vector3()
/** Hacia la cámara. Lo deja puesto `landing`. */
export const near = new Vector3()
const at = new Vector3()
const way = new Vector3()
const spare = new Vector3()
const side = new Vector3()
const axes = new Matrix4()

/** Dónde da de verdad un proyectil: el centro de la carta, corrido en pantalla y algo por delante para que la carta no lo tape. */
export const landing = (camera: Camera, to: readonly [number, number], [x, y]: Spot, into: Vector3) => {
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
const light = (mesh: Mesh | null | undefined, amount: number) => { if (mesh) (mesh.material as MeshBasicMaterial).opacity = amount }

/** Azar fijo: todo sale igual en cada golpe y no tiembla al volver a dibujar. */
export const chance = (index: number, salt: number) => { const value = Math.sin(index * 91.7 + salt * 47.3) * 43758.5453; return value - Math.floor(value) }

/** Lenguas de fuego que envuelven lo que arde. */
const TONGUES = 9
function Blaze({ heat, long }: { readonly heat: RefObject<number>; readonly long: number }) {
  const group = useRef<Group>(null)
  useFrame(() => {
    const hot = heat.current, now = performance.now() / 1000
    group.current?.children.forEach((child, index) => {
      const mesh = child as Mesh, lick = 0.5 + 0.5 * Math.sin(now * (17 + index * 2.3) + index * 1.9)
      mesh.visible = hot > 0.01
      mesh.position.set(0.04 - (index / TONGUES) * long * 0.9, 0, 0)
      mesh.rotation.set(index * 2.4 + now * 3, 0, (index % 2 ? 1 : -1) * (0.10 + 0.22 * lick))
      mesh.scale.set((0.55 + 0.55 * lick) * hot, 2.1 + 1.6 * lick, 2.1 + 1.6 * lick)
      light(mesh, hot * (0.45 + 0.4 * lick))
    })
  })
  return <group ref={group}>{Array.from({ length: TONGUES }, (_, index) => <mesh key={index} geometry={streakModel()} visible={false} renderOrder={10}>
    <meshBasicMaterial color={index % 3 === 0 ? '#fff2b0' : index % 3 === 1 ? '#ff9a2a' : '#ff5210'} vertexColors transparent opacity={0} blending={AdditiveBlending} depthWrite={false} />
  </mesh>)}</group>
}

interface FlightProps {
  readonly from: readonly [number, number]; readonly to: readonly [number, number]
  readonly model: BufferGeometry; readonly material: MeshStandardMaterial
  readonly clock: () => number
  /** Salida y llegada dentro del suceso. */
  readonly loose: number; readonly hit: number
  readonly size: number; readonly peak: number; readonly spot: Spot
  /** Cuánto se hunde la punta y cuánto tiembla el resto. */
  readonly depth: number; readonly quiver: number
  /** Color del aire que abre. */
  readonly spark: string
  /** Vueltas sobre su eje durante el vuelo: enteras, para que se clave de frente. */
  readonly turns?: number
  /** Desde dónde sale, en casillas por delante de quien dispara: la punta tiene que estar donde estaba al soltar. */
  readonly lead?: number
  /** Cae del cielo: cuánto se adelanta de lado. */
  readonly sky?: number
  readonly blaze?: boolean
  /** Lo que mide el objeto, para que el fuego lo envuelva entero. */
  readonly long?: number
  /** Sin aros ni espiral: en una lluvia van treinta a la vez. */
  readonly plain?: boolean
}

const RINGS = [0.16, 0.46, 0.76] as const
/** Vuela por una curva apuntando hacia donde va, abriendo el aire, y se queda clavado temblando. */
export function Flight({ from, to, model, material, clock, loose, hit, size, peak, spot, depth, quiver, spark, turns = 0, lead = 0.45, sky, blaze = false, long = 1, plain = false }: FlightProps) {
  const body = useRef<Group>(null)
  const spin = useRef<Group>(null)
  const shade = useRef<Mesh>(null)
  const aura = useRef<Mesh>(null)
  const streak = useRef<Mesh>(null)
  const core = useRef<Mesh>(null)
  const helix = useRef<Mesh>(null)
  const shock = useRef<Mesh>(null)
  const rings = useRef<Group>(null)
  const heat = useRef(0)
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
    landing(camera, to, spot, path.v2)
    way.set(to[0] - from[0], 0, to[1] - from[1]).normalize()
    if (sky === undefined) path.v0.set(from[0], 0.95, from[1]).addScaledVector(way, lead).addScaledVector(near, 0.3)
    else path.v0.copy(path.v2).addScaledVector(way, -sky).addScaledVector(up, 3.4)
    path.v1.addVectors(path.v0, path.v2).multiplyScalar(0.5)
    path.v1.y += peak
    // Los aros se quedan donde los abrió, aunque la flecha ya haya pasado.
    rings.current?.children.forEach((child, index) => {
      const ring = child as Mesh, passed = RINGS[index]!, age = (p - loose - (hit - loose) * passed) / 0.13
      ring.visible = age > 0 && age < 1
      if (!ring.visible) return
      path.getPoint(passed, ring.position)
      // Algo vueltos hacia quien juega: de canto, en el duelo, no se veían.
      path.getTangent(passed, spare).multiplyScalar(0.80).addScaledVector(near, 0.60).normalize()
      ring.quaternion.setFromUnitVectors(FACE, spare)
      ring.scale.setScalar(size * (0.06 + 0.34 * Math.sqrt(age)))
      light(ring, 0.95 * (1 - age))
    })
    if (!group.visible) { heat.current = 0; return }
    path.getPoint(t, at)
    path.getTangent(Math.min(0.999, t), way)
    // De cara a quien juega: con el giro más corto, al disparar hacia el fondo la punta y las plumas se veían de canto.
    spare.copy(near).addScaledVector(way, -near.dot(way)).normalize()
    side.crossVectors(spare, way)
    group.quaternion.setFromRotationMatrix(axes.makeBasis(way, side, spare))
    group.position.copy(at)
    if (t >= 1) group.position.addScaledVector(way, depth * size)
    // Vibra por la cola: la punta está presa.
    const shiver = Math.sin(stuck * 62) * Math.exp(-stuck * 6) * quiver
    spin.current.rotation.set(t * turns * Math.PI * 2, 0, t >= 1 ? shiver : 0)
    sink(material, fade, t >= 1 ? -depth : 99)
    const fast = t < 1 ? Math.min(1, t * 6) : 1 - clamp01(stuck * 16)
    heat.current = blaze ? t < 1 ? 1 : 0.75 * (1 - soft(phase(stuck, 0.30, 0.85))) : 0
    // Primero lo oscuro: sobre un campo nevado o de arena la luz sola no se veía.
    shade.current?.scale.set(size * (0.9 + 1.5 * fast), size * 4.4, size * 4.4)
    light(shade.current, fast * 0.42)
    light(aura.current, fast * 0.55)
    streak.current?.scale.set(size * (0.4 + 2.5 * fast), size * 2.6, size * 2.6)
    light(streak.current, fast)
    core.current?.scale.set(size * (0.3 + 1.7 * fast), size * 0.9, size * 0.9)
    light(core.current, fast)
    if (helix.current) {
      helix.current.rotation.x = -p * 95
      helix.current.scale.set(size * (0.35 + 0.75 * fast), size, size)
      light(helix.current, fast)
    }
    light(shock.current, fast * (0.75 + 0.25 * Math.sin(p * 320)))
  })
  const air = (color: string, dark = false) => <meshBasicMaterial color={color} vertexColors transparent opacity={0} {...(dark ? {} : { blending: AdditiveBlending })} depthWrite={false} />
  return <>
    {!plain && <group ref={rings}>{RINGS.map((_, index) => <mesh key={index} geometry={ringModel()} visible={false} renderOrder={8}>{air(spark)}</mesh>)}</group>}
    <group ref={body} visible={false}>
      <mesh ref={shade} geometry={streakModel()} position={[-0.10 * size, 0, 0]} renderOrder={7}>{air('#07060a', true)}</mesh>
      <mesh ref={aura} geometry={streakModel()} position={[0.02 * size, 0, 0]} scale={[1.3 * size, 3.4 * size, 3.4 * size]} renderOrder={8}>{air(spark)}</mesh>
      <mesh ref={streak} geometry={streakModel()} position={[-0.45 * size * long, 0, 0]} renderOrder={8}>{air(spark)}</mesh>
      {!plain && <>
        <mesh ref={core} geometry={streakModel()} position={[-0.60 * size * long, 0, 0]} renderOrder={8}>{air('#fff8ea')}</mesh>
        <mesh ref={helix} geometry={helixModel()} position={[-0.20 * size, 0, 0]} renderOrder={10}>{air(spark)}</mesh>
        <mesh ref={shock} geometry={shockModel()} scale={size} renderOrder={10}>{air('#ffffff')}</mesh>
      </>}
      <group ref={spin} scale={size}>
        <mesh geometry={model} material={material} renderOrder={9} />
        {blaze && <Blaze heat={heat} long={long} />}
      </group>
    </group>
  </>
}

const CHIPS = 9
/** Astillas que saltan al clavarse y caen dando vueltas. */
export function Splinters({ to, spot, clock, hit, tone, size }: { readonly to: readonly [number, number]; readonly spot: Spot; readonly clock: () => number; readonly hit: number; readonly tone: string; readonly size: number }) {
  const group = useRef<Group>(null)
  const wood = useMaterial(tone, { shine: 0.4, glow: 0.5 })
  useFrame(({ camera }) => {
    const t = phase(clock(), hit, hit + 0.30)
    if (!group.current) return
    group.current.visible = t > 0 && t < 1
    if (!group.current.visible) return
    reveal(1 - soft(phase(t, 0.6, 1)), wood)
    landing(camera, to, spot, group.current.position)
    group.current.quaternion.copy(camera.quaternion)
    group.current.children.forEach((chip, index) => {
      const turn = (index / CHIPS) * Math.PI * 2 + chance(index, 1) * 0.8, fling = (0.35 + chance(index, 2) * 0.75) * size, run = 1 - Math.pow(1 - t, 2.2)
      chip.position.set(Math.cos(turn) * fling * run, Math.sin(turn) * fling * run + 0.16 * run - 0.75 * t * t, 0.1)
      chip.rotation.set(t * 11 + index, 0, turn + t * (index % 2 ? 9 : -9))
      chip.scale.setScalar(size * (0.65 + chance(index, 3) * 0.9))
    })
  })
  return <group ref={group} visible={false}>{Array.from({ length: CHIPS }, (_, index) => <mesh key={index} geometry={splinterModel()} material={wood} renderOrder={10} />)}</group>
}
