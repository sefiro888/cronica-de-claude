import type { ReactNode } from 'react'
import { type BufferGeometry, Mesh, MeshBasicMaterial } from 'three'
import { underlitVeil } from './arrivalVeils'
import { once } from './weaponModels'

/** Alto de una carta en unidades de la escena: en la mesa una ficha mide eso y los dibujos están hechos a esa medida. */
export const CARD_UNITS = 1.3
/** Altura a la que salen y llegan los golpes (ver buildStrike). */
export const STRIKE_HEIGHT = 0.78
/** Un poco desde arriba, como en la mesa: de frente, un muro plantado en el suelo no pisaba nada. */
const TILT = 0.35
/** La ficha de la escena, así inclinada, mide esto de alto; y su mitad queda a esta altura. */
const TALL = 1.09, HALF = 0.495
/** Cuánto mide en el duelo una unidad de las escenas que van de pie en la losa. */
export const DUEL_SIZE = CARD_UNITS / TALL
/** No se ve: solo tapa lo que pasa por detrás, como si la carta de la pantalla tuviera cuerpo. */
const shade = once(() => new MeshBasicMaterial({ colorWrite: false }))
const shadeForm = (): BufferGeometry => underlitVeil()

/** Para el ensayo de antes de la partida: es un programa más y se pedía en mitad del primer golpe. Diminuto, porque aunque no se vea tapa. */
export const duelShadeWarmup = once(() => { const witness = new Mesh(shadeForm(), shade()); witness.scale.setScalar(1e-4); return witness })

/** Pone una escena de la mesa sobre una de las cartas grandes del duelo. `roll` es lo que gira la cámara cuando las dos no están a la misma altura. */
export function DuelFrame({ x, depth, roll, solid = true, children }: { readonly x: number; readonly depth: number; readonly roll: number; readonly solid?: boolean; readonly children: ReactNode }) {
  return <group position={[x, STRIKE_HEIGHT, depth]} rotation={[0, 0, roll]}>
    <group position={[0, -HALF * DUEL_SIZE, 0]} rotation={[TILT, 0, 0]} scale={DUEL_SIZE}>
      {solid && <mesh geometry={shadeForm()} material={shade()} renderOrder={-9} position={[0, 0, -0.03]} frustumCulled={false} />}
      {children}
    </group>
  </group>
}
