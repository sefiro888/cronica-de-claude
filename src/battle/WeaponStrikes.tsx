import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import type { Group, Mesh } from 'three'
import { bladeCoat, bladeModel, crushModel, toolCoat, type BladeKind, type CrushKind } from './armoury'
import { clamp01, Facing, phase, reveal, soft, useMaterial, useProgress, type BodyProps } from './BodyStrikes'
import { ElementStrike, strikeSeed } from './ElementStrike'
import { pawModels, PINCER_HINGE, pincerModels, type PawLook, type ShellLook } from './pawModels'
import { mix } from './weaponModels'

/**
 * Golpes que se dan con un arma o con la zarpa. El dibujo de la marca (ver
 * blowShaders.ts) y el arma llevan las mismas cuentas: la hoja va en la punta
 * del tajo y las garras en la punta del desgarro, o parecería que la herida se
 * abre sola.
 */

/** La marca mide 1,95 casillas de lado a lado y crece con el peso del golpe (ver buildStrike). */
const markUnit = (weight: number) => 0.975 * (1.2 + weight * 0.25)

/** El arco del tajo es un trozo de circunferencia: aquí está su centro, que es donde queda la mano. */
const ARC_CENTRE = -1.08
const ARC_RADIUS = 1.25
const ARC_LEAN = [-0.62, 0.66, -0.05] as const
/** Lo que tarda la hoja en cruzar y lo que se adelanta un tajo al siguiente (los mismos números que `slash` en blowShaders.ts). */
const ARC_RUN = 0.32
const ARC_EDGE = Math.asin(1.1 / ARC_RADIUS)
/** Cuánta luz propia lleva cada hoja: la lava y el cristal alumbran; el acero, no. */
const GLEAM: Readonly<Partial<Record<BladeKind, number>>> = { lava: 1.1, crystal: 0.85, mantis: 0.5, leaf: 0.5, khopesh: 0.5, scythe: 0.45 }

function Swing({ blade, tint, index, seed, clock, ...props }: BodyProps & { readonly blade: BladeKind; readonly tint?: string; readonly index: number; readonly seed: number; readonly clock: () => number }) {
  const { tone, weight, hitAt } = props
  const hand = useRef<Group>(null)
  const roll = useRef<Mesh>(null)
  const steel = useMaterial(tone, { shine: 0.76, metal: 0.3, glow: GLEAM[blade] ?? 0.36, spirit: bladeCoat(blade) })
  useEffect(() => { steel.color.set(tint ?? '#ffffff') }, [steel, tint])
  // Un brazo de mantis es más corto que una espada, y alza los dos a la vez.
  const mantis = blade === 'mantis'
  const unit = markUnit(weight)
  const size = unit * (mantis ? 1.16 : 1)
  const back = index === 1 ? -1 : 1
  const lean = ARC_LEAN[index]! + (((seed * (3 + index * 5)) % 1) - 0.5) * 0.24
  useFrame(() => {
    if (!hand.current || !roll.current) return
    const p = clock()
    const t = ((p - hitAt) / (1 - hitAt) - index * 0.15) / ARC_RUN
    const run = t <= 0 ? 0 : 1 - Math.pow(1 - Math.min(1, t), 3)
    let angle = Math.asin((-1.1 + 2.2 * run) / ARC_RADIUS)
    let show = 1 - soft(phase(t, 1.05, 2.1))
    // Mientras amaga, la mano está en alto y por fuera: abajo lo tapaba el parte de combate.
    let aloft = 0
    if (t < 0) {
      if (index === 0 || (mantis && index === 1)) {
        // Se alza por detrás del hombro y cae de golpe.
        const raise = soft(phase(p, hitAt * 0.18, hitAt * 0.72))
        const late = index * 0.15 * (1 - hitAt)
        const drop = Math.pow(phase(p, hitAt * 0.80 + late, hitAt + late), 2)
        angle = -ARC_EDGE - 0.10 - 0.16 * raise + 0.26 * drop
        show = soft(phase(p, hitAt * 0.14, hitAt * 0.5))
        aloft = 1 - drop
      } else show = phase(t, -0.4, 0)
    } else if (t > 1) angle += 0.16 * soft(phase(t, 1, 2.2))
    hand.current.position.set(-Math.sin(lean) * ARC_CENTRE * unit - aloft * 0.16, Math.cos(lean) * ARC_CENTRE * unit + aloft * 0.62, 0)
    hand.current.rotation.z = Math.PI / 2 + lean - back * angle
    hand.current.scale.set(size, size * back, size)
    // Gira sobre su eje al cruzar: es lo que hace correr el brillo por la hoja.
    roll.current.rotation.x = 0.55 - 0.95 * run
    reveal(show, steel)
    hand.current.visible = show > 0.01
  })
  return <group ref={hand} visible={false}><mesh ref={roll} geometry={bladeModel(blade)} material={steel} renderOrder={9} /></group>
}

/** El arma de su pueblo se alza, cruza la carta y vuelve; si el golpe es fuerte, remata con un tercer tajo. */
export function SlashStrike({ blade, tint, ...props }: BodyProps & { readonly blade: BladeKind; readonly tint?: string }) {
  const clock = useProgress(props.durationMs)
  const seed = strikeSeed(props.from, props.to)
  return <>
    <ElementStrike element="slash" shape="blow" {...props} />
    <Facing at={props.to}>
      {Array.from({ length: props.weight >= 0.55 ? 3 : 2 }, (_, index) => <Swing key={index} {...props} blade={blade} tint={tint} index={index} seed={seed} clock={clock} />)}
    </Facing>
  </>
}

/** Con el martillo ya en la carta, hacia dónde queda el mango; y dónde lo agarra la mano, en medidas del modelo. */
const REST = Math.PI / 3
const GRIP_Y = 1.62
const FACE = [-0.3, 0.23] as const

/** Martillo o maza que bajan en arco desde lo alto; el puño y la pata caen a plomo. Aplastan, rebotan y se levantan. */
export function CrushStrike({ tool, tint, ...props }: BodyProps & { readonly tool: CrushKind; readonly tint?: string }) {
  const { from, to, tone, durationMs, weight, hitAt } = props
  const clock = useProgress(durationMs)
  const hand = useRef<Group>(null)
  const head = useRef<Mesh>(null)
  const body = useMaterial(tone, { shine: tool === 'hammer' || tool === 'mace' ? 0.62 : 0.2, metal: tool === 'hammer' ? 0.3 : 0, glow: 0.34, spirit: toolCoat(tool) })
  useEffect(() => { body.color.set(tint ?? '#ffffff') }, [body, tint])
  const size = 0.86 + weight * 0.34
  const swings = tool === 'hammer' || tool === 'mace'
  useFrame(() => {
    if (!hand.current || !head.current) return
    const p = clock()
    const come = soft(phase(p, hitAt * 0.08, hitAt * 0.42))
    const raise = soft(phase(p, hitAt * 0.15, hitAt * 0.66))
    const fall = Math.pow(phase(p, hitAt * 0.70, hitAt), 2.4)
    const after = phase(p, hitAt, hitAt + 0.16)
    // Rebota una pizca: sin ello parecía que la carta era de goma y no de piedra.
    const bounce = Math.sin(after * Math.PI) * 0.16 * (1 - after * 0.4)
    const shiver = after > 0 && after < 1 ? Math.sin(after * 40) * 0.02 * (1 - after) : 0
    const lift = soft(phase(p, hitAt + 0.24, hitAt + 0.44))
    hand.current.visible = reveal(come * (1 - lift), body) > 0.01
    if (swings) {
      const turn = REST + (1.55 + 0.38 * raise) * (1 - fall) + bounce + lift * 0.5
      const [fx, fy] = [FACE[0], FACE[1] - GRIP_Y]
      hand.current.position.set(-(Math.cos(REST) * fx - Math.sin(REST) * fy) * size + shiver, -(Math.sin(REST) * fx + Math.cos(REST) * fy) * size, 0)
      hand.current.rotation.z = turn
      head.current.position.set(0, -GRIP_Y, 0)
    } else {
      // Los cascos amagan más bajos: son pequeños y desde arriba del todo no se veían venir.
      const high = ((tool === 'hoof' ? 0.92 : 1.35) + 0.35 * raise) * (1 - fall) + bounce * 0.8 + lift * 0.9
      const squash = 1 - 0.12 * Math.sin(phase(p, hitAt, hitAt + 0.07) * Math.PI)
      hand.current.position.set(-0.28 * (1 - fall) + shiver, high - 0.16, 0)
      hand.current.rotation.z = 0.16 * (1 - fall)
      head.current.scale.set(1 / squash, squash, 1 / squash)
      head.current.rotation.set(tool === 'foot' ? 0.18 : 0.1, tool === 'fist' ? -0.35 : 0, 0)
    }
    hand.current.scale.setScalar(size)
  })
  const back = to[0] < from[0]
  return <>
    <ElementStrike element="crush" shape="blow" {...props} />
    <Facing at={to}>
      <group scale={[back ? -1 : 1, 1, 1]}><group ref={hand} visible={false}><mesh ref={head} geometry={crushModel(tool)} material={body} renderOrder={9} /></group></group>
    </Facing>
  </>
}

/** Inclinación de los cuatro desgarros (ver `claw` en blowShaders.ts) y lo que tardan en abrirse. */
const CLAW_LEAN = 0.5
const CLAW_RUN = 0.22

/** La zarpa se alza a la vista con las uñas fuera, baja cruzando la carta y deja los cuatro surcos detrás. */
export function ClawStrike({ paw: look, ...props }: BodyProps & { readonly paw: PawLook }) {
  const { to, tone, durationMs, weight, hitAt } = props
  const clock = useProgress(durationMs)
  const arm = useRef<Group>(null)
  const wrist = useRef<Group>(null)
  const nail = useMaterial(tone, { shine: 0.66, glow: 0.36 })
  const hide = useMaterial(tone, { shine: 0.3, glow: 0.34, spirit: look.coat ?? 'x' })
  const [hand, nails] = pawModels(look)
  const unit = markUnit(weight)
  useFrame(() => {
    if (!arm.current || !wrist.current) return
    const p = clock()
    const t = ((p - hitAt) / (1 - hitAt)) / CLAW_RUN
    const come = soft(phase(p, hitAt * 0.06, hitAt * 0.36))
    const raise = soft(phase(p, hitAt * 0.12, hitAt * 0.72))
    const loose = Math.pow(phase(p, hitAt * 0.80, hitAt), 2)
    const cocked = raise * (1 - loose)
    const run = t <= 0 ? 0 : 1 - Math.pow(1 - clamp01(t), 2.4)
    const y = 0.82 - 1.87 * run - 0.22 * soft(phase(t, 1, 2.2))
    const x = Math.sin(y * 2.1 + 0.4) * 0.08
    const leave = soft(phase(t, 1.0, 2.0))
    // Amaga al lado de la carta y tendida: por encima se salía de la escena y solo asomaban las puntas de las uñas.
    arm.current.position.set(mix(-0.52 - 0.34 * raise, Math.cos(CLAW_LEAN) * x - Math.sin(CLAW_LEAN) * y, loose) * unit, mix(0.22 + 0.24 * raise, Math.sin(CLAW_LEAN) * x + Math.cos(CLAW_LEAN) * y, loose) * unit, 0)
    arm.current.rotation.z = CLAW_LEAN - Math.PI / 2 + mix(0.55 + 0.42 * raise, 0, loose)
    // Con la muñeca echada hacia atrás se ven los dedos de frente; al bajar se tiende sobre la carta.
    wrist.current.rotation.set(0.30 * cocked, -0.72 * cocked + 0.16 * run, 0)
    arm.current.scale.setScalar(unit * (1 + 0.10 * cocked))
    const shown = reveal(come * (1 - leave), nail)
    reveal(shown * 0.98, hide)
    arm.current.visible = shown > 0.01
  })
  return <>
    <ElementStrike element="claw" shape="blow" {...props} />
    <Facing at={to}>
      <group ref={arm} visible={false}>
        <group ref={wrist}>
          <mesh geometry={hand} material={hide} renderOrder={9} />
          <mesh geometry={nails} material={nail} renderOrder={9} />
        </group>
      </group>
    </Facing>
  </>
}

/** La pinza entra abierta de par en par desde quien ataca, se cierra de un chasquido, aprieta y retuerce. */
export function PincerStrike({ shell, ...props }: BodyProps & { readonly shell: ShellLook }) {
  const { from, to, tone, durationMs, weight, hitAt } = props
  const clock = useProgress(durationMs)
  const hand = useRef<Group>(null)
  const thumb = useRef<Mesh>(null)
  const armour = useMaterial(tone, { shine: 0.66, glow: shell.glow, spirit: 'shell' })
  const [palm, finger] = pincerModels(shell)
  const unit = markUnit(weight) * 0.98
  useFrame(() => {
    if (!hand.current || !thumb.current) return
    const p = clock()
    const come = soft(phase(p, hitAt * 0.08, hitAt * 0.50))
    const gape = soft(phase(p, hitAt * 0.20, hitAt * 0.66))
    const lunge = Math.pow(phase(p, hitAt * 0.68, hitAt * 0.95), 2)
    const snap = Math.pow(phase(p, hitAt * 0.86, hitAt), 3)
    const squeeze = phase(p, hitAt, hitAt + 0.22)
    const leave = soft(phase(p, hitAt + 0.30, hitAt + 0.46))
    // Aprieta a tirones, como quien parte una nuez.
    const crunch = squeeze > 0 && squeeze < 1 ? Math.abs(Math.sin(squeeze * Math.PI * 3)) * 0.07 * (1 - squeeze * 0.5) : 0
    const twist = Math.sin(squeeze * Math.PI) * 0.16
    hand.current.position.set((-0.62 - 0.16 * gape) * (1 - lunge) + 0.16 - leave * 0.9, 0, 0)
    hand.current.rotation.set(twist * 1.6, 0, 0.10 * (1 - lunge) - twist)
    thumb.current.rotation.z = (0.34 + 0.62 * gape) * (1 - snap) + crunch + leave * 0.5
    hand.current.visible = reveal(come * (1 - leave), armour) > 0.01
  })
  return <>
    <ElementStrike element="crush" shape="blow" {...props} />
    <Facing at={to} from={from}>
      <group ref={hand} visible={false} scale={unit}>
        <mesh geometry={palm} material={armour} renderOrder={9} />
        <mesh ref={thumb} geometry={finger} material={armour} position={[PINCER_HINGE[0], PINCER_HINGE[1], 0.01]} renderOrder={9} />
      </group>
    </Facing>
  </>
}
