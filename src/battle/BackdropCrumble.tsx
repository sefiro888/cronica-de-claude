import { useFrame } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { Matrix4, Quaternion, Vector3, Euler, type InstancedMesh } from 'three'
import type { AnimationEvent } from '../game'
import { arenaReactionFor } from './ArenaReaction'
import { BOARD_WORLD_HALF, NEXUS_WORLD, gridToWorld } from './grid/gridCoordinates'

/**
 * Mejora 210 · el escenario acumula destrozos. Cada golpe fuerte (una baja o
 * daño al Nexo) arranca cascotes del borde del tablero, en el lado donde
 * ocurre: caen rebotando y se quedan allí el resto de la partida, así que el
 * campo va quedando castigado. Todo es una sola malla instanciada (una
 * llamada de dibujo) con un máximo de `MAX_FRAGMENTS` piezas; cuando se llena,
 * las más antiguas se reutilizan.
 */
export const MAX_FRAGMENTS = 60
const PER_HIT = 5
const FALL_MS = 900

interface Fragment {
  readonly x: number
  readonly z: number
  readonly restY: number
  readonly size: number
  readonly spin: readonly [number, number, number]
  readonly born: number
}

/** Punto del borde más cercano al suceso, o nada si el suceso no tiene sitio. */
export const crumbleOrigin = (event: AnimationEvent): readonly [number, number] | undefined => {
  if (event.to) return gridToWorld(event.to)
  if (event.targetId && NEXUS_WORLD[event.targetId]) return NEXUS_WORLD[event.targetId]
  return undefined
}

export const borderPoint = ([x, z]: readonly [number, number], edge = BOARD_WORLD_HALF + .32): readonly [number, number] =>
  Math.abs(z) >= Math.abs(x)
    ? [Math.max(-BOARD_WORLD_HALF, Math.min(BOARD_WORLD_HALF, x)), Math.sign(z || 1) * edge]
    : [Math.sign(x) * edge, Math.max(-BOARD_WORLD_HALF, Math.min(BOARD_WORLD_HALF, z))]

const hidden = new Matrix4().makeScale(0, 0, 0)
const matrix = new Matrix4()
const position = new Vector3()
const scale = new Vector3()
const rotation = new Quaternion()
const euler = new Euler()

export function BackdropCrumble({ event, reducedMotion, tint = '#7d7266' }: { event?: AnimationEvent; reducedMotion: boolean; tint?: string }) {
  const mesh = useRef<InstancedMesh>(null)
  const fragments = useRef<Fragment[]>([])
  const next = useRef(0)
  const dirty = useRef(false)

  useLayoutEffect(() => {
    if (!mesh.current) return
    for (let index = 0; index < MAX_FRAGMENTS; index++) mesh.current.setMatrixAt(index, hidden)
    mesh.current.instanceMatrix.needsUpdate = true
  }, [])

  useEffect(() => {
    if (!event || arenaReactionFor(event) < .75) return
    const origin = crumbleOrigin(event)
    if (!origin) return
    const [bx, bz] = borderPoint(origin)
    const now = performance.now()
    let seed = (event.id.length * 7919 + Math.round(bx * 97) + Math.round(bz * 131)) % 9973
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (let index = 0; index < PER_HIT; index++) {
      const along = (random() - .5) * .9
      const across = (random() - .2) * .35
      const alongX = Math.abs(bz) > Math.abs(bx)
      // Al Nexo, a los lados de su altar: justo detrás, el propio Nexo los taparía.
      const besideNexus = event.type === 'nexus-damage' ? (index % 2 ? 1 : -1) * (.85 + random() * 1.3) : 0
      fragments.current[next.current] = {
        x: bx + besideNexus + (alongX ? along : Math.sign(bx) * across),
        z: bz + (alongX ? Math.sign(bz) * across : along),
        restY: .06 + random() * .04,
        size: .08 + random() * .08,
        spin: [random() * 6, random() * 6, random() * 6],
        // Con movimiento reducido aparecen ya en el suelo, sin caída.
        born: reducedMotion ? now - FALL_MS : now + index * 60,
      }
      next.current = (next.current + 1) % MAX_FRAGMENTS
    }
    dirty.current = true
  }, [event, reducedMotion])

  useFrame(() => {
    const target = mesh.current
    if (!target || !dirty.current) return
    const now = performance.now()
    let falling = false
    fragments.current.forEach((fragment, index) => {
      const t = Math.min(1, Math.max(0, (now - fragment.born) / FALL_MS))
      if (t < 1) falling = true
      // Caída con un rebote al final.
      const drop = t < .75 ? 1 - (t / .75) ** 2 : Math.sin((t - .75) / .25 * Math.PI) * .08
      position.set(fragment.x, fragment.restY + drop * 2.2, fragment.z)
      euler.set(fragment.spin[0] * (1 - t * .7), fragment.spin[1], fragment.spin[2] * (1 - t * .7))
      rotation.setFromEuler(euler)
      scale.setScalar(now < fragment.born ? 0 : fragment.size)
      target.setMatrixAt(index, matrix.compose(position, rotation, scale))
    })
    target.instanceMatrix.needsUpdate = true
    dirty.current = falling
  })

  return <instancedMesh ref={mesh} name="cascotes-del-escenario" args={[undefined, undefined, MAX_FRAGMENTS]} castShadow receiveShadow frustumCulled={false}>
    <dodecahedronGeometry args={[1, 0]} />
    <meshStandardMaterial color={tint} roughness={.95} flatShading />
  </instancedMesh>
}
