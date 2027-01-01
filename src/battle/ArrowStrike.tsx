import { useFrame } from '@react-three/fiber'
import { useContext, useRef, type RefObject } from 'react'
import { AdditiveBlending, type Group, type Mesh, type MeshBasicMaterial, type Sprite } from 'three'
import { arrowOf, BOW_CURVES, bowOf, ringModel, type Archery } from './archery'
import type { StyleProps } from './AttackStyles'
import { Facing, phase, reveal, soft, useMaterial, useProgress } from './BodyStrikes'
import { HIT } from './elementShaders'
import { ElementStrike, StrikePlane } from './ElementStrike'
import { chance, Flight, Splinters, type Spot } from './Flight'
import { glowTexture } from './textures'
import { streakModel } from './weaponModels'

/**
 * El disparo de arco: se tensa entero a la vista, las chispas se juntan en la
 * punta, suelta con un golpe de aire y la flecha se clava temblando. El
 * propietario lo marcó para rehacer (1 ene.): el arco era del tamaño y el color
 * de la carta, y la flecha, un palito que tardaba en llegar.
 */

/** Cuándo suelta la cuerda dentro del golpe. Lo que queda hasta `HIT` es el vuelo: con 0,27 la flecha iba paseando. */
export const LOOSE = 0.35
/** Empuñadura por delante del centro de la carta: la pala justo fuera de su borde, que antes se confundían. */
const GRIP = 0.60
const ARROW = 1.02
/** Donde está la punta al soltar. */
const MUZZLE = GRIP + 0.26

/** La cuerda, en dos tramos que van de cada punta del arco a los dedos, y su resplandor al tensarse. */
function BowString({ nock, tip, show, charge, spark }: { readonly nock: RefObject<number>; readonly tip: RefObject<Spot>; readonly show: RefObject<number>; readonly charge: RefObject<number>; readonly spark: string }) {
  const halves = useRef<Group>(null)
  useFrame(() => {
    halves.current?.children.forEach((half, index) => {
      const sign = index % 2 ? -1 : 1, [tipX, tipY] = tip.current, dx = nock.current - tipX, dy = -sign * tipY
      half.position.set((tipX + nock.current) / 2, (sign * tipY) / 2, 0.01)
      half.rotation.z = Math.atan2(dy, dx)
      half.scale.x = Math.hypot(dx, dy)
      ;((half as Mesh).material as MeshBasicMaterial).opacity = index < 2 ? show.current : show.current * charge.current * 0.75
    })
  })
  return <group ref={halves}>{[0, 1, 2, 3].map((index) => (
    <mesh key={index} renderOrder={index < 2 ? 9 : 10}>
      <planeGeometry args={[1, index < 2 ? 0.017 : 0.07]} />
      {index < 2 ? <meshBasicMaterial color="#fff6dc" transparent opacity={0} /> : <meshBasicMaterial map={glowTexture('gold')} color={spark} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} />}
    </mesh>
  ))}</group>
}

const GATHER = 12
/** Mientras tensa, la luz corre hacia la punta; al soltar queda un destello en estrella. */
function Charge({ clock, spark, tipAt }: { readonly clock: () => number; readonly spark: string; readonly tipAt: RefObject<number> }) {
  const motes = useRef<Group>(null)
  const star = useRef<Group>(null)
  const halo = useRef<Sprite>(null)
  const air = useRef<Group>(null)
  useFrame(() => {
    const p = clock()
    const draw = phase(p, 0.07, LOOSE - 0.02)
    motes.current?.children.forEach((child, index) => {
      const mote = child as Mesh, run = (draw * 2.1 + chance(index, 1)) % 1, far = (1 - run) * (0.55 + chance(index, 2) * 0.45), turn = index * 2.399
      mote.visible = draw > 0.05 && draw < 1
      mote.position.set(tipAt.current + Math.cos(turn) * far, Math.sin(turn) * far, 0.05)
      mote.rotation.z = turn + Math.PI
      mote.scale.set(0.10 + 0.24 * run, 0.55, 0.55)
      ;(mote.material as MeshBasicMaterial).opacity = Math.sin(run * Math.PI) * Math.min(1, draw * 2.5) * 0.95
    })
    const after = phase(p, LOOSE, LOOSE + 0.09)
    const blink = after > 0 ? 1 - after : Math.pow(draw, 2.2)
    if (star.current) {
      star.current.visible = blink > 0.02
      star.current.position.set(after > 0 ? MUZZLE - GRIP : tipAt.current, 0, 0.08)
      star.current.rotation.z = p * 5
      const size = after > 0 ? 0.50 + after * 0.55 : 0.10 + 0.34 * blink
      star.current.children.forEach((ray, index) => {
        ray.scale.set(size * (index < 2 ? 1 : 0.62), 0.9, 0.9)
        ;((ray as Mesh).material as MeshBasicMaterial).opacity = blink
      })
    }
    if (halo.current) {
      halo.current.position.set(tipAt.current, 0, 0.06)
      halo.current.scale.setScalar(0.25 + 0.75 * blink)
      halo.current.material.opacity = blink * 0.9
    }
    // Golpe de aire al soltar: dos aros de canto que se abren uno tras otro.
    air.current?.children.forEach((child, index) => {
      const ring = child as Mesh, age = phase(p, LOOSE + index * 0.022, LOOSE + 0.14 + index * 0.03)
      ring.visible = age > 0 && age < 1
      ring.position.x = 0.18 + index * 0.16 + age * 0.22
      ring.scale.setScalar(0.10 + (0.52 - index * 0.16) * Math.sqrt(age))
      ;(ring.material as MeshBasicMaterial).opacity = (1 - age) * (1 - age) * 0.9
    })
  })
  const shine = (color: string) => <meshBasicMaterial color={color} vertexColors transparent opacity={0} blending={AdditiveBlending} depthWrite={false} />
  return <>
    <group ref={motes}>{Array.from({ length: GATHER }, (_, index) => <mesh key={index} geometry={streakModel()} visible={false} renderOrder={10}>{shine(index % 3 ? spark : '#ffffff')}</mesh>)}</group>
    <sprite ref={halo} renderOrder={10}><spriteMaterial map={glowTexture('gold')} color={spark} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} /></sprite>
    <group ref={star} visible={false}>{Array.from({ length: 8 }, (_, index) => (
      // Cuatro rayos largos y cuatro cortos, con la luz en el centro.
      <mesh key={index} geometry={streakModel()} rotation={[0, 0, index < 4 ? index * (Math.PI / 2) : Math.PI / 4 + index * (Math.PI / 2)]} renderOrder={11}>{shine(index < 4 ? '#ffffff' : spark)}</mesh>
    ))}</group>
    <group ref={air}>{[0, 1].map((index) => <mesh key={index} geometry={ringModel()} rotation={[0, 1.12, 0]} visible={false} renderOrder={10}>{shine(index ? '#ffffff' : spark)}</mesh>)}</group>
  </>
}

/** El arco delante de quien dispara. `aloft` lo levanta para tirar al cielo. */
function Bow({ archery, clock, count, aloft, ...props }: StyleProps & { readonly archery: Archery; readonly clock: () => number; readonly count: number; readonly aloft: number }) {
  const { from, to, tone } = props
  const { bow: look, arrow, spark } = archery
  const { tip, draw: far } = BOW_CURVES[look.kind]
  const bolt = look.kind === 'crossbow'
  const bow = useRef<Group>(null)
  const limbs = useRef<Mesh>(null)
  const nocked = useRef<Group>(null)
  const dark = useRef<Sprite>(null)
  const nock = useRef(0)
  const ends = useRef<Spot>(tip)
  const show = useRef(0)
  const charge = useRef(0)
  const tipAt = useRef(0)
  const wood = useMaterial(tone, { shine: 0.55, glow: 0.3 })
  const shaft = useMaterial(tone, { shine: 0.55, glow: 0.36 })
  useFrame(() => {
    if (!bow.current || !limbs.current || !nocked.current) return
    const p = clock()
    const come = soft(phase(p, 0, 0.08))
    // Empieza despacio y aguanta un instante arriba: ahí está la tensión.
    const draw = Math.pow(soft(phase(p, 0.05, LOOSE - 0.05)), 1.25)
    const gone = phase(p, LOOSE, LOOSE + 0.22)
    const twang = gone > 0 ? Math.sin(gone * 46) * Math.exp(-gone * 6.5) : 0
    const bend = gone > 0 ? twang * 0.30 : draw
    const strain = draw > 0.9 && gone <= 0 ? Math.sin(p * 520) * 0.006 : 0
    const leave = soft(phase(p, LOOSE + 0.15, LOOSE + 0.32))
    const sx = 1 + bend * (bolt ? 0.5 : 0.62), sy = 1 - bend * 0.11
    limbs.current.scale.set(bolt ? 1 : sx, bolt ? 1 : sy, 1)
    ends.current = bolt ? [tip[0] - bend * 0.03, tip[1] - bend * 0.02] : [tip[0] * sx, tip[1] * sy]
    nock.current = ends.current[0] - (gone > 0 ? twang * 0.10 : draw * far)
    charge.current = gone > 0 ? Math.exp(-gone * 9) : draw
    bow.current.visible = come > 0 && leave < 0.99
    show.current = reveal(come * (1 - leave), wood)
    reveal(come, shaft)
    bow.current.position.set(GRIP - 0.16 * (1 - come) - draw * 0.05 + (gone > 0 ? 0.13 * Math.sin(Math.min(1, gone * 4) * Math.PI) * Math.exp(-gone * 3) : 0) - leave * 0.12, strain, 0)
    bow.current.scale.setScalar(0.86 + 0.14 * come)
    // Al tirar al cielo la flecha sale también; en un tiro normal sigue en su vuelo.
    nocked.current.visible = gone <= 0 || aloft > 0 && gone < 0.8
    nocked.current.position.x = nock.current + (gone > 0 ? gone * 6 : 0)
    tipAt.current = nock.current + ARROW
    if (dark.current) dark.current.material.opacity = show.current * 0.6
  })
  const fan = aloft ? 3 : count
  return <Facing at={from} toward={to} height={0.95} lift={0.3}>
    <group rotation={[0, 0, aloft]}>
      <group ref={bow} visible={false}>
        {/* Sin esta sombra el arco se perdía contra la carta y contra la nieve. */}
        <sprite ref={dark} position={[-0.06, 0, -0.16]} scale={[1.5, 2.5, 1]} renderOrder={7}><spriteMaterial map={glowTexture('shadow')} color="#08060a" transparent opacity={0} depthWrite={false} /></sprite>
        <mesh ref={limbs} geometry={bowOf(look)} material={wood} renderOrder={9} />
        <BowString nock={nock} tip={ends} show={show} charge={charge} spark={spark} />
        {/* La punta va en el origen del modelo: se corre una flecha entera para que lo que esté en la cuerda sea la muesca. */}
        <group ref={nocked}>{Array.from({ length: fan }, (_, index) => (
          <group key={index} rotation={[0, 0, (index - (fan - 1) / 2) * 0.11]}><mesh geometry={arrowOf(arrow)} material={shaft} position={[ARROW, 0, 0.03]} scale={ARROW} renderOrder={10} /></group>
        ))}</group>
        <Charge clock={clock} spark={spark} tipAt={tipAt} />
      </group>
    </group>
  </Facing>
}

const SPOTS: readonly Spot[] = [[-0.03, 0.07], [0.13, -0.21], [-0.14, 0.27]]
/** Repartidas por la carta y alrededor: las de fuera se clavan en el suelo. */
const RAIN: readonly Spot[] = [[-0.04, 0.10], [0.17, -0.20], [-0.19, -0.12], [0.20, 0.27], [-0.26, 0.30], [0.05, -0.36], [0.33, 0.02], [-0.36, 0.06]]

interface VolleyProps extends StyleProps {
  readonly archery: Archery
  /** Caen del cielo en vez de ir derechas. */
  readonly rain?: boolean
  /** Retraso dentro del suceso; solo el primero de varios blancos enseña el arco. */
  readonly delay?: number
}

/** El arco se tensa, suelta y las flechas se clavan una detrás de otra. */
export function ArrowVolley({ archery, rain = false, delay = 0, ...props }: VolleyProps) {
  const clock = useProgress(props.durationMs)
  const wall = useContext(StrikePlane) === 'wall'
  const count = rain ? 4 + Math.round(props.weight * 4) : 1 + Math.round(props.weight * 2)
  return <>
    {delay === 0 && <Bow {...props} archery={archery} clock={clock} count={count} aloft={rain ? wall ? 0.85 : 0.35 : 0} />}
    {Array.from({ length: count }, (_, index) => <Arrow key={index} {...props} archery={archery} clock={clock} index={index} rain={rain} delay={delay} />)}
  </>
}

function Arrow({ archery, clock, index, rain, delay, ...props }: StyleProps & { readonly archery: Archery; readonly clock: () => number; readonly index: number; readonly rain: boolean; readonly delay: number }) {
  const spots = rain ? RAIN : SPOTS
  const spot = spots[index % spots.length]!
  const late = delay + (rain ? index * 0.030 : index * 0.045)
  const hit = HIT + late
  // Cada flecha clavada tiene su propia hondura: con el mismo material todas se cortarían a la vez.
  const shaft = useMaterial(props.tone, { shine: 0.55, glow: 0.36 })
  const { arrow, spark, temper, blaze } = archery
  const first = index === 0
  return <>
    {(!rain || index % 2 === 0) && <ElementStrike element="pierce" shape="blow" {...props} weight={rain ? 0.1 : first ? 0.35 + props.weight * 0.5 : 0.25} spread={rain ? 0.7 : 1} hitAt={hit} offset={spot} />}
    {first && temper && <ElementStrike element={temper} shape="burst" {...props} weight={props.weight * 0.5} spread={blaze ? 1.2 : 0.9} hitAt={hit} />}
    <Flight from={props.from} to={props.to} model={arrowOf(arrow)} material={shaft} clock={clock} loose={rain ? hit - 0.13 : LOOSE + late} hit={hit} size={ARROW} peak={rain ? 0 : 0.20 + index * 0.13} spot={spot}
      depth={0.19} quiver={rain ? 0.10 : 0.20} spark={spark} turns={rain ? 0 : 2} lead={MUZZLE} sky={rain ? 1.1 + chance(index, 4) * 0.5 : undefined} blaze={blaze} plain={rain} />
    {!rain && <Splinters to={props.to} spot={spot} clock={clock} hit={hit} tone={props.tone} size={first ? 1 : 0.7} />}
  </>
}
