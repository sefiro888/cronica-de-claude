import { useFrame } from '@react-three/fiber'
import { useEffect, useRef, type RefObject } from 'react'
import { AdditiveBlending, type Group, type Mesh, type MeshBasicMaterial, type Sprite } from 'three'
import { looseFeatherModel, shankModel, thighModel, TOE_SPLAY, toeModels, wingModel, type Plumage } from './birdModels'
import { Facing, phase, reveal, soft, useMaterial, useProgress, type BodyProps } from './BodyStrikes'
import { TALON } from './blowShaders'
import { ElementStrike } from './ElementStrike'
import { glowTexture } from './textures'
import { streakModel } from './weaponModels'

/** La marca mide 1,95 casillas y crece con el peso del golpe (ver buildStrike): la garra, igual, o no caería en sus agujeros. */
const markUnit = (weight: number) => 0.975 * (1.2 + weight * 0.25)
/** La pata se ve algo de lado: de frente, los garfios se encogían y parecían muñones. */
const YAW = 0.42
/** Azar fijo, para que las plumas caigan igual cada vez y no tiemblen al redibujar. */
const chance = (index: number, salt: number) => { const value = Math.sin(index * 91.7 + salt * 47.3) * 43758.5453; return value - Math.floor(value) }
const LOOSE = 11

/** El aire que corta al caer: agujas de luz de arriba abajo. */
const GUSTS = [[-0.52, 0.55, 1.5], [-0.20, 0.95, 1.9], [0.16, 0.70, 1.7], [0.50, 0.45, 1.4], [-0.74, 0.20, 1.0], [0.78, 0.15, 1.1]] as const
function Gusts({ rush }: { readonly rush: RefObject<number> }) {
  const group = useRef<Group>(null)
  useFrame(() => group.current?.children.forEach((child, index) => {
    const line = child as Mesh
    const [x, y, long] = GUSTS[index]!
    line.visible = rush.current > 0.01
    line.position.set(x, y - rush.current * 0.5, 0.1)
    line.scale.set(long * (0.4 + 0.6 * rush.current), 0.42, 0.42)
    ;(line.material as MeshBasicMaterial).opacity = rush.current * 0.8
  }))
  return <group ref={group}>{GUSTS.map((_, index) => <mesh key={index} geometry={streakModel()} rotation={[0, 0, -Math.PI / 2]} visible={false} renderOrder={8}>
    <meshBasicMaterial color="#fff6e0" vertexColors transparent opacity={0} blending={AdditiveBlending} depthWrite={false} />
  </mesh>)}</group>
}

/**
 * El ave despliega las alas encima de la presa, cae con la garra abierta, la
 * cierra y tira hacia arriba de un aletazo, dejando plumas en el aire.
 */
export function TalonStrike({ plumage, ...props }: BodyProps & { readonly plumage: Plumage }) {
  const { to, tone, durationMs, weight, hitAt } = props
  const clock = useProgress(durationMs)
  const bird = useRef<Group>(null)
  const wings = useRef<Group>(null)
  const foot = useRef<Group>(null)
  const toes = useRef<Group>(null)
  const dark = useRef<Sprite>(null)
  const fallen = useRef<Group>(null)
  const rush = useRef(0)
  const glow = plumage.glow ?? 0.2
  const down = useMaterial(tone, { shine: 0.34, glow })
  const horn = useMaterial(tone, { shine: 0.58, glow: Math.max(0.24, glow * 0.6) })
  const loose = useMaterial(tone, { shine: 0.34, glow: glow + 0.2 })
  useEffect(() => { down.color.set(plumage.coat); loose.color.set(plumage.coat); horn.color.set(plumage.foot) }, [down, horn, loose, plumage])
  const unit = markUnit(weight)
  // Un halcón no abre las alas del Roc: a la misma medida tapaba media mesa.
  const wide = 0.74 + weight * 0.30
  useFrame(() => {
    if (!bird.current || !wings.current || !foot.current || !toes.current) return
    const p = clock()
    const t = (p - hitAt) / (1 - hitAt)
    const come = soft(phase(p, hitAt * 0.04, hitAt * 0.46))
    const hang = soft(phase(p, hitAt * 0.10, hitAt * 0.62))
    const stoop = Math.pow(phase(p, hitAt * 0.72, hitAt), 2.2)
    const grip = soft(phase(t, -0.02, 0.10))
    const tug = soft(phase(t, TALON.from, TALON.until))
    const leave = soft(phase(t, 0.44, 0.72))
    // La presa se resiste mientras tira de ella.
    const shiver = Math.sin(t * 95) * 0.018 * tug * (1 - leave)
    foot.current.position.set(shiver, (0.92 + 0.16 * hang) * (1 - stoop) + TALON.rise * tug + 1.1 * leave, 0)
    foot.current.rotation.set(0, YAW, 0.10 * (1 - stoop) - 0.05 * tug)
    toes.current.children.forEach((toe, index) => {
      const open = (1 - grip) * (0.35 + 0.65 * hang)
      // Abierta, los dedos se separan y se levantan; al cerrarse se juntan y se hunden.
      toe.rotation.set(0, -0.62 * open + 0.06, TOE_SPLAY[index]! * (1 + (index === 3 ? -0.04 : 0.20) * open), 'ZYX')
    })
    // Un aletazo al recoger las alas para caer y otro, el fuerte, para arrancar.
    const beat = mix3(0.62, 0.34, -0.30, soft(phase(p, hitAt * 0.35, hitAt)), soft(phase(t, 0.10, 0.34))) + 0.55 * soft(phase(t, 0.40, 0.66))
    const spread = 0.42 + 0.58 * come
    wings.current.position.y = (1.02 - 0.22 * stoop + 0.20 * tug + 0.9 * leave)
    wings.current.children.forEach((side, index) => {
      side.rotation.z = (index ? -1 : 1) * beat
      side.scale.set((index ? -1 : 1) * spread * wide, 0.92 * wide, 1)
      side.rotation.y = (index ? -1 : 1) * (0.25 - 0.5 * stoop + 0.45 * soft(phase(t, 0.10, 0.34)))
    })
    const shown = reveal(come * (1 - leave), down, horn)
    bird.current.visible = shown > 0.01
    if (dark.current) dark.current.material.opacity = shown * 0.62
    rush.current = Math.sin(phase(p, hitAt * 0.70, hitAt + 0.05) * Math.PI) * 0.85
    if (!fallen.current) return
    const out = reveal(Math.min(1, Math.max(0, t) * 14) * (1 - soft(phase(t, 0.66, 1))), loose)
    fallen.current.visible = out > 0.01
    fallen.current.children.forEach((plume, index) => {
      const late = 0.16 * chance(index, 6) * (index % 3 ? 1 : 0), age = Math.max(0, t - late), burst = 1 - Math.pow(1 - Math.min(1, age * 2.6), 3)
      const side = (index % 2 ? 1 : -1) * (0.25 + chance(index, 1) * 0.75)
      const sway = Math.sin(age * 7 + index * 2.1)
      plume.position.set(side * burst * 1.05 + sway * 0.13 * burst, 0.35 + (chance(index, 2) - 0.35) * 0.85 * burst - age * age * 0.95, (chance(index, 3) - 0.5) * 0.5)
      // Caen de lado a lado como un barquito, no en línea recta.
      plume.rotation.set(sway * 0.9 + index, 0.5 * Math.cos(age * 7 + index), index * 1.3 + age * (index % 2 ? 3.2 : -3.2))
      plume.scale.setScalar(0.75 + chance(index, 4) * 0.75)
    })
  })
  const toeModel = toeModels()
  return <>
    <ElementStrike element="talon" shape="blow" {...props} tone={plumage.coat} />
    <Facing at={to}>
      <group scale={unit}>
        <Gusts rush={rush} />
        <group ref={bird} visible={false}>
          {/* Sin esta sombra, las plumas claras se perdían sobre un campo nevado. */}
          <sprite ref={dark} position={[0, 0.72, -0.6]} scale={[3.3, 1.9, 1]} renderOrder={8}>
            <spriteMaterial map={glowTexture('shadow')} color="#08060a" transparent opacity={0} depthWrite={false} depthTest={false} />
          </sprite>
          <group ref={wings} position={[0, 1, -0.3]}>
            {[0, 1].map((side) => <group key={side} position={[0, 0, 0]}><mesh geometry={wingModel()} material={down} position={[0.10, 0, 0]} renderOrder={9} /></group>)}
          </group>
          <group ref={foot}>
            <group rotation={[0, 0, -Math.PI / 2]}>
              <mesh geometry={thighModel()} material={down} renderOrder={9} />
              <mesh geometry={shankModel()} material={horn} renderOrder={9} />
              <group ref={toes}>{toeModel.map((model, index) => <mesh key={index} geometry={model} material={horn} renderOrder={9} />)}</group>
            </group>
          </group>
        </group>
        <group ref={fallen} visible={false}>{Array.from({ length: LOOSE }, (_, index) => <mesh key={index} geometry={looseFeatherModel()} material={loose} renderOrder={10} />)}</group>
      </group>
    </Facing>
  </>
}

/** Tres posturas seguidas: de `a` a `b` y de ahí a `c`. */
const mix3 = (a: number, b: number, c: number, first: number, second: number) => a + (b - a) * first + (c - b) * second
