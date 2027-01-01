import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react'
import { AdditiveBlending, Vector3, type Group, type Material, type Mesh, type MeshBasicMaterial, type Sprite } from 'three'
import type { StyleProps } from './AttackStyles'
import { ElementStrike } from './ElementStrike'
import { glowTexture } from './textures'
import { JAW_LOOK, jawModel, type JawKind } from './jawModels'
import { beakModel, birdHeadModel, bodyMaterial, bullHeadModel, hornsModel, spiritBreath, stingModel, wingsModel } from './weaponModels'

/**
 * Golpes que se dan con el cuerpo: la dentellada, la cornada, el picotazo y el
 * aguijonazo. Cada uno amaga, golpea y se retira; sin el amago, a la velocidad
 * de una partida solo se veía un objeto que aparecía y desaparecía.
 */
export const clamp01 = (value: number) => Math.max(0, Math.min(1, value))
/** Tramo [a, b] del progreso total, normalizado a 0–1. */
export const phase = (progress: number, a: number, b: number) => clamp01((progress - a) / (b - a))
export const soft = (t: number) => t * t * (3 - 2 * t)
/** Enseña o esconde varias piezas a la vez y dice cuánto se ven. Aparte, porque React no permite cambiar a mano lo que devuelve un hook. */
export const reveal = (amount: number, ...materials: readonly Material[]) => {
  for (const material of materials) material.opacity = amount
  return amount
}

export interface BodyProps extends StyleProps {
  /** Momento del contacto dentro del suceso, de 0 a 1. */
  readonly hitAt: number
}

export function useProgress(durationMs: number) {
  const start = useRef<number | null>(null)
  return () => {
    start.current ??= performance.now()
    return clamp01((performance.now() - start.current) / Math.max(1, durationMs))
  }
}

const here = new Vector3()
const there = new Vector3()
const spare = new Vector3()
/**
 * Pone a sus hijos delante de una carta, de cara a la cámara. Con `aim`, el eje
 * X apunta en pantalla hacia donde va el golpe: el mismo pico sirve para el
 * tablero, donde se ataca hacia arriba, y para el duelo, de izquierda a derecha.
 */
export function Facing({ at, from, toward, height = 0.74, lift = 0.7, children }: {
  readonly at: readonly [number, number]; readonly height?: number; readonly lift?: number; readonly children: ReactNode
  /** De dónde viene el golpe o, para quien dispara, hacia dónde va. */
  readonly from?: readonly [number, number]; readonly toward?: readonly [number, number]
}) {
  const holder = useRef<Group>(null)
  const aim = useRef<Group>(null)
  const camera = useThree((state) => state.camera)
  useFrame(() => {
    const group = holder.current
    if (!group) return
    spiritBreath.value = performance.now() / 1000
    here.set(at[0], height, at[1])
    if ((camera as { isOrthographicCamera?: boolean }).isOrthographicCamera) camera.getWorldDirection(there).negate()
    else there.copy(camera.position).sub(here).normalize()
    group.position.copy(here).addScaledVector(there, lift)
    group.quaternion.copy(camera.quaternion)
    const other = from ?? toward
    if (!aim.current || !other) return
    const aspect = camera.projectionMatrix.elements[5]! / camera.projectionMatrix.elements[0]!
    here.project(camera)
    there.set(other[0], height, other[1]).project(camera)
    if (toward) { spare.copy(here); here.copy(there); there.copy(spare) }
    const angle = Math.atan2(here.y - there.y, (here.x - there.x) * aspect)
    aim.current.rotation.z = angle
    // Hacia la izquierda iría del revés: se voltea sobre su propio eje.
    aim.current.scale.y = Math.cos(angle) < -0.2 ? -1 : 1
  })
  return <group ref={holder}><group ref={aim}>{children}</group></group>
}

export const useMaterial = (rim: string, options?: Parameters<typeof bodyMaterial>[1]) => {
  const key = JSON.stringify(options ?? null)
  const material = useMemo(() => bodyMaterial(rim, options), [rim, key]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => material.dispose(), [material])
  return material
}

/** Estelas de velocidad detrás de lo que embiste. */
function SpeedLines({ lines, opacity }: { readonly lines: readonly (readonly [x: number, y: number, long: number])[]; readonly opacity: RefObject<number> }) {
  const group = useRef<Group>(null)
  useFrame(() => { for (const child of group.current?.children ?? []) ((child as Mesh).material as MeshBasicMaterial).opacity = opacity.current })
  return <group ref={group}>{lines.map(([x, y, long], index) => (
    <sprite key={index} position={[x - long / 2, y, 0]} scale={[long, 0.035, 1]}>
      <spriteMaterial map={glowTexture('gold')} color="#fff4dc" transparent opacity={0} blending={AdditiveBlending} depthWrite={false} depthTest={false} />
    </sprite>
  ))}</group>
}

/** Ojos que brillan en la sombra: dos brasas del color del pueblo. */
function Eyes({ at, size, tone, show, slant = 0.42, slit }: { readonly at: readonly (readonly [number, number, number])[]; readonly size: readonly [number, number]; readonly tone: string; readonly show: RefObject<number>; readonly slant?: number; readonly slit?: 'up' | 'flat' }) {
  const group = useRef<Group>(null)
  useFrame(() => { group.current?.children.forEach((eye, index) => { ((eye as Mesh).material as MeshBasicMaterial).opacity = show.current * (index % 2 ? 1 : 0.85) }) })
  return <group ref={group}>{at.flatMap(([x, y, z], index) => [
    // Halo del color y pupila casi blanca: con solo el halo parecían manchas.
    <mesh key={`h${index}`} position={[x, y, z]} rotation={[0, 0, Math.sign(x || 1) * slant]} scale={[size[0] * 1.9, size[1] * 2.2, 1]} renderOrder={10}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={glowTexture('gold')} color={tone} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} depthTest={false} />
    </mesh>,
    <mesh key={`p${index}`} position={[x, y, z + 0.01]} rotation={[0, 0, Math.sign(x || 1) * slant]} scale={[size[0], size[1], 1]} renderOrder={11}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={glowTexture('gold')} color={slit ? tone : '#fff6d8'} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} depthTest={false} />
    </mesh>,
    ...(slit ? [<mesh key={`s${index}`} position={[x, y, z + 0.02]} scale={slit === 'up' ? [size[0] * 0.26, size[1] * 0.95, 1] : [size[0] * 0.62, size[1] * 0.34, 1]} renderOrder={12}>
      <circleGeometry args={[0.5, 20]} />
      <meshBasicMaterial color="#0b0602" transparent opacity={0} depthWrite={false} depthTest={false} />
    </mesh>] : []),
  ])}</group>
}

/** La cabeza asoma de la sombra, abre las fauces sobre la carta, las cierra de golpe y sacude la presa. */
export function BiteStrike({ jaw = 'beast', ...props }: BodyProps & { readonly jaw?: JawKind }) {
  const { to, tone, durationMs, weight, hitAt } = props
  const clock = useProgress(durationMs)
  const whole = useRef<Group>(null)
  const top = useRef<Group>(null)
  const low = useRef<Group>(null)
  const dark = useRef<Sprite>(null)
  const tongue = useRef<Mesh>(null)
  const throat = useRef<Mesh>(null)
  const look = useRef(0)
  const teeth = useMaterial(tone, { shine: 0.6, glow: 0.26 })
  const face = JAW_LOOK[jaw]
  const hide = useMaterial(tone, { shine: face.shine, glow: 0.3, spirit: face.coat })
  const flesh = useMaterial('#5a1822', { shine: 0.66, glow: 0.3 })
  const model = jawModel(jaw)
  const size = face.size + weight * 0.16
  useFrame(() => {
    const p = clock()
    if (!whole.current || !top.current || !low.current) return
    const come = soft(phase(p, hitAt * 0.06, hitAt * 0.46))
    const snap = Math.pow(phase(p, hitAt * 0.78, hitAt), 3)
    const rebound = Math.sin(phase(p, hitAt, hitAt + 0.1) * Math.PI) * 0.12
    const leave = soft(phase(p, hitAt + 0.26, hitAt + 0.42))
    const shake = phase(p, hitAt + 0.05, hitAt + 0.27)
    const open = (0.30 + 0.80 * come) * (1 - snap) + rebound + leave * 0.3
    const gap = 0.16 + open * 0.30
    top.current.rotation.x = -open * 0.62
    low.current.rotation.x = open * 0.95
    top.current.position.y = gap
    low.current.position.y = -gap * 0.94
    // Cerradas, tiran de un lado a otro como un perro con su presa.
    const tug = Math.sin(shake * Math.PI * 5) * (1 - shake) * (shake > 0 ? 1 : 0)
    whole.current.rotation.z = tug * 0.13 - 0.05
    whole.current.position.set(tug * 0.10, 0.06 * (1 - snap), 0)
    whole.current.scale.setScalar(size * (0.80 + 0.20 * come + 0.06 * snap))
    const shown = reveal(come * (1 - leave), teeth, flesh)
    reveal(shown * 0.96, hide)
    whole.current.visible = shown > 0.01
    if (throat.current) {
      throat.current.scale.y = gap * 1.05 + 0.07
      reveal(shown, throat.current.material as MeshBasicMaterial)
    }
    if (dark.current) dark.current.material.opacity = shown * (0.5 + 0.35 * snap)
    look.current = shown * (0.7 + 0.3 * snap)
    if (tongue.current) { tongue.current.visible = snap < 0.5; tongue.current.scale.z = 0.35 + 0.65 * come * (1 - snap); tongue.current.rotation.y = Math.sin(p * 90) * 0.25 }
  })
  return <>
    <ElementStrike element="bite" shape="blow" {...props} />
    <Facing at={to}>
      <group ref={whole} visible={false}>
        {/* Sombra de la boca: sobre una ilustración clara los dientes blancos no se veían. */}
        <sprite ref={dark} position={[0, 0.1, -0.5]} scale={[2.5, 2.3, 1]} renderOrder={8}>
          <spriteMaterial map={glowTexture('shadow')} color="#08040a" transparent opacity={0} depthWrite={false} depthTest={false} />
        </sprite>
        <mesh ref={throat} geometry={model.throat} position={[0, 0, -0.26]} renderOrder={8}>
          <meshBasicMaterial vertexColors transparent opacity={0} />
        </mesh>
        <group ref={low}>
          <mesh geometry={model.chin} material={hide} renderOrder={9} />
          <mesh geometry={model.bed} material={flesh} renderOrder={9} />
          <mesh geometry={model.lower} material={teeth} renderOrder={9} />
        </group>
        {model.tongue && <mesh ref={tongue} geometry={model.tongue} material={teeth} position={[0, -0.12, 0]} renderOrder={9} />}
        <group ref={top}>
          <mesh geometry={model.palate} material={flesh} renderOrder={9} />
          <mesh geometry={model.face} material={hide} renderOrder={9} />
          <mesh geometry={model.upper} material={teeth} renderOrder={9} />
          <Eyes show={look} tone={face.eyeTone ?? tone} at={face.eyes} size={face.eyeSize} slant={face.slant} slit={face.slit} />
        </group>
      </group>
    </Facing>
  </>
}

/** Donde entran los dos cuernos, en casillas de pantalla desde el centro de la carta. */
const HORN_TIPS = [[0.02, 0.30], [0.02, -0.10]] as const

/** El toro baja la testuz, escarba, carga, clava los dos cuernos y levanta la cabeza. */
export function GoreStrike(props: BodyProps) {
  const { from, to, tone, durationMs, weight, hitAt } = props
  const clock = useProgress(durationMs)
  const head = useRef<Group>(null)
  const rush = useRef(0)
  const look = useRef(0)
  const horn = useMaterial(tone, { shine: 0.55, glow: 0.3 })
  const hide = useMaterial(tone, { shine: 0.3, glow: 0.3, spirit: 'x' })
  useFrame(() => {
    const p = clock()
    if (!head.current) return
    const come = soft(phase(p, hitAt * 0.05, hitAt * 0.42))
    const paw = Math.sin(phase(p, hitAt * 0.30, hitAt * 0.62) * Math.PI * 2) * 0.05
    const charge = Math.pow(phase(p, hitAt * 0.60, hitAt), 2)
    const toss = soft(phase(p, hitAt + 0.03, hitAt + 0.22))
    const leave = soft(phase(p, hitAt + 0.26, hitAt + 0.44))
    const size = 0.92 + weight * 0.16
    head.current.position.set(-1.35 - 0.20 * come + paw + 1.18 * charge - 0.45 * leave, -0.14 - 0.14 * come + 0.06 * charge + 0.24 * toss, 0)
    head.current.rotation.z = -0.34 * come + 0.20 * charge + 0.55 * toss
    head.current.scale.setScalar(size)
    look.current = reveal(come * (1 - leave), horn)
    reveal(look.current * 0.95, hide)
    head.current.visible = look.current > 0.01
    rush.current = charge * (1 - phase(p, hitAt, hitAt + 0.1)) * 0.8
  })
  const back = to[0] < from[0]
  return <>
    {HORN_TIPS.map(([x, y], index) => <ElementStrike key={index} element="pierce" shape="blow" {...props} weight={0.25 + weight * 0.35} offset={[back ? -x : x, y]} hitAt={hitAt + index * 0.012} />)}
    <Facing at={to} from={from}>
      <SpeedLines opacity={rush} lines={[[-0.5, 0.50, 1.5], [-0.3, 0.10, 1.9], [-0.55, -0.40, 1.4]]} />
      <group ref={head} visible={false}>
        {/* Ladeada: de perfil los dos cuernos se tapaban y parecía uno solo. */}
        <group rotation={[0.62, 0.12, 0]}>
          <mesh geometry={bullHeadModel()} material={hide} renderOrder={9} />
          <mesh geometry={hornsModel()} material={horn} renderOrder={9} />
        </group>
        <Eyes show={look} tone={tone} at={[[-0.94, -0.06, 0.6]]} size={[0.15, 0.08]} slant={-0.5} />
      </group>
    </Facing>
  </>
}

/** Dónde cae cada picotazo, en casillas desde el centro de la carta, y con qué inclinación. */
const PECKS = [[0.03, 0.17, -0.16], [-0.07, -0.20, 0.18], [0.06, 0.0, 0]] as const
const PECK_GAP = 0.135

/** Tres picotazos seguidos, cada uno en un sitio, abriendo el pico entre uno y otro. */
export function PeckStrike(props: BodyProps) {
  const { from, to, tone, durationMs, weight, hitAt } = props
  const clock = useProgress(durationMs)
  const head = useRef<Group>(null)
  const top = useRef<Mesh>(null)
  const low = useRef<Mesh>(null)
  const material = useMaterial(tone, { shine: 0.68, glow: 0.32 })
  const plumage = useMaterial(tone, { shine: 0.35, glow: 0.3, spirit: 'x' })
  const look = useRef(0)
  const [upper, lower] = beakModel()
  useFrame(() => {
    const p = clock()
    if (!head.current || !top.current || !low.current) return
    const beat = (p - hitAt) / PECK_GAP
    const which = Math.max(0, Math.min(PECKS.length - 1, Math.round(beat)))
    const [x, y, lean] = PECKS[which]!
    // Cerca de cada golpe el pico entra; entre golpes recula y se abre.
    const away = Math.abs(beat - which)
    const back = soft(clamp01(away / 0.42))
    const come = soft(phase(p, hitAt * 0.2, hitAt * 0.6))
    const leave = soft(phase(p, hitAt + PECK_GAP * 2.35, hitAt + PECK_GAP * 3.3))
    head.current.position.set(x + 0.10 - 0.72 * back - 0.5 * (1 - come) - 0.4 * leave, y, 0)
    head.current.rotation.z = lean + back * 0.10
    head.current.scale.setScalar(1.06 + weight * 0.26)
    top.current.rotation.z = back * 0.13
    low.current.rotation.z = -back * 0.34
    look.current = reveal(come * (1 - leave), material, plumage)
    head.current.visible = look.current > 0.01
  })
  const aim = useMemo(() => Math.atan2(to[1] - from[1], to[0] - from[0]), [from, to])
  return <>
    {PECKS.map(([x, y], index) => <ElementStrike key={index} element="pierce" shape="blow" {...props} weight={0.1 + weight * 0.5} hitAt={hitAt + PECK_GAP * index}
      offset={[Math.abs(Math.cos(aim)) > 0.5 ? x * Math.sign(Math.cos(aim)) : 0, y]} />)}
    <Facing at={to} from={from}>
      <group ref={head} visible={false}>
        <mesh geometry={birdHeadModel()} material={plumage} renderOrder={9} />
        <mesh ref={low} geometry={lower} material={material} renderOrder={9} />
        <mesh ref={top} geometry={upper} material={material} renderOrder={9} />
        <Eyes show={look} tone={tone} at={[[-1.06, 0.17, 0.3]]} size={[0.11, 0.11]} slant={0} />
      </group>
    </Facing>
  </>
}

/** Ronda un instante, se clava y bombea. */
export function StingStrike(props: BodyProps) {
  const { from, to, tone, durationMs, weight, hitAt } = props
  const clock = useProgress(durationMs)
  const body = useRef<Group>(null)
  const drop = useRef<Sprite>(null)
  const wings = useRef<Mesh>(null)
  const material = useMaterial(tone, { shine: 0.74, glow: 0.3 })
  const veil = useMaterial(tone, { shine: 0.8, glow: 0.5 })
  useFrame(() => {
    const p = clock()
    if (!body.current) return
    const come = soft(phase(p, hitAt * 0.1, hitAt * 0.45))
    const lunge = Math.pow(phase(p, hitAt * 0.76, hitAt), 2)
    const pump = phase(p, hitAt + 0.04, hitAt + 0.30)
    const leave = soft(phase(p, hitAt + 0.32, hitAt + 0.5))
    const buzz = (1 - lunge) * Math.sin(p * 420) * 0.018
    body.current.position.set(-1.0 + 0.25 * come + 0.92 * lunge - 0.8 * leave, 0.16 * (1 - lunge) + buzz, 0)
    body.current.rotation.z = -0.20 * (1 - lunge) - 0.06
    const swell = 1 + 0.07 * Math.sin(pump * Math.PI * 6) * (pump > 0 && pump < 1 ? 1 : 0)
    body.current.scale.set(1.05 + weight * 0.3, (1.05 + weight * 0.3) * swell, 1.05 + weight * 0.3)
    const shown = reveal(come * (1 - leave), material)
    body.current.visible = shown > 0.01
    reveal(shown * 0.8, veil)
    if (wings.current) wings.current.rotation.x = Math.sin(p * 260) * 0.5
    if (drop.current) { drop.current.position.x = -0.42 + 0.42 * ((pump * 3) % 1); drop.current.material.opacity = pump > 0 && pump < 1 ? 0.95 : 0 }
  })
  return <>
    <ElementStrike element="pierce" shape="blow" {...props} weight={weight * 0.6} />
    <Facing at={to} from={from}>
      <group ref={body} visible={false}>
        <mesh geometry={stingModel()} material={material} renderOrder={9} />
        <mesh ref={wings} geometry={wingsModel()} material={veil} renderOrder={9} />
        <sprite ref={drop} scale={[0.20, 0.13, 1]} position={[-0.3, 0, 0.1]} renderOrder={10}>
          <spriteMaterial map={glowTexture('nature')} color="#c8ff4a" transparent opacity={0} blending={AdditiveBlending} depthWrite={false} depthTest={false} />
        </sprite>
      </group>
    </Facing>
  </>
}
