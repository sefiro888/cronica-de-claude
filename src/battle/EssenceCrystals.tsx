import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, Color, DoubleSide, Euler, Matrix4, Quaternion, Vector3, type InstancedMesh } from 'three'
import { FACTION_BY_ID } from '../game/factions'
import type { PlayerId, ResourceState } from '../game/types'
import { BURST_STYLE, type BurstStyle } from './essenceBurst'
import { essenceGem, essenceGlass } from './essenceGem'
import { NEXUS_WORLD } from './grid/gridCoordinates'

/**
 * Mejora 228 · la reserva de Esencia en el campo. Alrededor del altar de cada
 * jugador flota un arco de cristales: uno por fuente, con el color de su
 * facción. Los disponibles brillan y giran; los agotados se apagan y bajan
 * al suelo. Una malla instanciada por jugador: una sola llamada de dibujo.
 *
 * 11 dic. (petición del propietario): gastar Esencia tiene que notarse y
 * cada facción reconocerse. El cristal se hincha con un fogonazo, deja una
 * onda de luz en el suelo y salta en esquirlas de su color, que se mueven
 * según el estilo de su facción (`BURST_STYLE`): brasas que suben, cristal
 * roto, esporas, remolino, rayos, arena, salpicadura o cascotes. Al
 * recargarse en tu turno, el cristal vuelve con un rebote. Esquirlas y ondas
 * son otras dos mallas instanciadas siempre montadas (se precompilan con la
 * escena) y no se añade ninguna luz.
 */
export const MAX_CRYSTALS = 12
const RADIUS = 1.05
const SPREAD = Math.PI * .78
/** Medio ancho y media altura de la gema encendida; gastada, se queda más baja. Con 0,09 de ancho, las seis de un lado se tocaban. */
const WIDE = .066
const TALL = .18
const SPENT_TALL = .12
/** Duración del estallido al gastar y del rebote al recargar, en segundos. */
export const BURST_SECONDS = 1.35
const RECHARGE_SECONDS = .5
export const SHARDS_PER_CRYSTAL = 16

export { BURST_STYLE, type BurstStyle } from './essenceBurst'

/** Posición en el arco: la mitad a cada lado del altar, nunca delante de él. */
export const crystalSlot = (index: number, count: number, owner: PlayerId): readonly [number, number] => {
  const [nx, nz] = NEXUS_WORLD[`${owner}-nexus`]!
  const side = index % 2 === 0 ? 1 : -1
  const rank = Math.floor(index / 2)
  const perSide = Math.max(1, Math.ceil(count / 2))
  const angle = Math.PI / 2 - (SPREAD / 2) * (.35 + .65 * (rank + .5) / perSide)
  // Hacia el exterior del tablero: el jugador abajo (z positivo), el rival arriba.
  const outward = Math.sign(nz) || 1
  return [nx + side * Math.cos(angle) * RADIUS, nz + outward * Math.sin(angle) * RADIUS * .35]
}

/** Tamaño de partida de la esquirla y cómo se apaga, por estilo. */
const STYLE_SIZE: Readonly<Record<BurstStyle, number>> = {
  embers: .08, shatter: .12, spores: .085, spiral: .095, radiant: .085, sand: .07, splash: .095, rubble: .16,
}

/**
 * Trayectoria de una esquirla `shard` a los `t` segundos del estallido, según
 * el estilo de la facción. Devuelve el desplazamiento y la escala (que se
 * encoge hasta 0 al acabar).
 */
export const shardFlight = (shard: number, t: number, style: BurstStyle = 'shatter'): { dx: number; dy: number; dz: number; size: number } => {
  const angle = (shard / SHARDS_PER_CRYSTAL) * Math.PI * 2 + shard * .7
  const progress = Math.min(1, Math.max(0, t / BURST_SECONDS))
  const fade = t <= 0 || progress >= 1 ? 0 : (1 - progress) * (progress < .1 ? progress / .1 : 1)
  const size = STYLE_SIZE[style] * fade
  const odd = shard % 2
  const tier = shard % 3
  switch (style) {
    case 'embers': {
      // Chispas que suben deprisa y titilan, abriéndose poco.
      const speed = .18 + tier * .08
      return { dx: Math.cos(angle) * speed * t, dy: (1.5 + odd * .7) * t - .25 * t * t, dz: Math.sin(angle) * speed * t,
        size: size * (.7 + .3 * Math.abs(Math.sin(t * 30 + shard))) }
    }
    case 'spores': {
      // Esporas lentas que flotan y bajan balanceándose.
      const speed = .25 + tier * .07
      return { dx: Math.cos(angle) * speed * t + Math.sin(t * 6 + shard) * .05, dy: .6 * t - .55 * t * t,
        dz: Math.sin(angle) * speed * t + Math.cos(t * 6 + shard) * .05, size }
    }
    case 'spiral': {
      // Remolino que sube girando y se abre.
      const turn = angle + t * 9
      const radius = .12 + t * .5
      return { dx: Math.cos(turn) * radius, dy: (.9 + odd * .3) * t, dz: Math.sin(turn) * radius, size }
    }
    case 'radiant': {
      // Rayos rectos y rápidos en un anillo horizontal.
      const speed = 1.2 + odd * .3
      return { dx: Math.cos(angle) * speed * t, dy: .15 * t, dz: Math.sin(angle) * speed * t, size: size * (progress < .6 ? 1 : 1.4) }
    }
    case 'sand': {
      // Polvo bajo y ancho que se posa enseguida.
      const speed = .7 + tier * .15
      return { dx: Math.cos(angle) * speed * t, dy: Math.max(-.2, .45 * t - 1.3 * t * t), dz: Math.sin(angle) * speed * t, size }
    }
    case 'splash': {
      // Fuente de agua: sube alto, casi en vertical, y cae.
      const speed = .3 + tier * .1
      return { dx: Math.cos(angle) * speed * t, dy: (2.2 + odd * .4) * t - 3.6 * t * t, dz: Math.sin(angle) * speed * t, size }
    }
    case 'rubble': {
      // Cascotes pesados: poco vuelo, caen rápido y rebotan contra el suelo.
      const speed = .45 + tier * .12
      const dy = .9 * t - 3.2 * t * t
      return { dx: Math.cos(angle) * speed * t, dy: dy < -.22 ? -.22 : dy, dz: Math.sin(angle) * speed * t, size }
    }
    default: {
      // Cristal roto: esquirlas en todas direcciones con gravedad.
      const speed = .55 + tier * .18
      return { dx: Math.cos(angle) * speed * t, dy: (1.1 + odd * .5) * t - 2.4 * t * t, dz: Math.sin(angle) * speed * t, size }
    }
  }
}

/** Escala del cristal que estalla: concentración breve (0–80 ms), pico de
 * ruptura (80–160 ms) y caída rápida en el fogonazo. */
export const burstScale = (t: number): number => {
  if (t <= 0) return 1
  if (t < .07) return 1 - (t / .07) * .3
  if (t < .14) return .7 + ((t - .07) / .07) * 1.9
  if (t < .32) return 2.6 * (1 - (t - .14) / .18)
  return 0
}

/** Onda de luz en el suelo: crece y se adelgaza hasta desaparecer. */
export const ringScale = (t: number): number => (t <= 0 || t >= BURST_SECONDS * .7 ? 0 : .2 + (t / (BURST_SECONDS * .7)) * 1.1)

const matrix = new Matrix4()
const position = new Vector3()
const rotation = new Quaternion()
const euler = new Euler()
const scale = new Vector3()
const color = new Color()
const DIM = new Color('#2c2e36')
const WHITE = new Color('#ffffff')
const UP = new Vector3(0, 1, 0)
const FLAT = new Quaternion().setFromEuler(new Euler(-Math.PI / 2, 0, 0))

export function EssenceCrystals({ owner, resources, reducedMotion }: { owner: PlayerId; resources: readonly ResourceState[]; reducedMotion: boolean }) {
  const mesh = useRef<InstancedMesh>(null)
  const shards = useRef<InstancedMesh>(null)
  const rings = useRef<InstancedMesh>(null)
  const shown = useMemo(() => resources.slice(0, MAX_CRYSTALS), [resources])
  /** Cuándo empezó a estallar (o a recargarse) cada fuente, por su id. */
  const bursts = useRef(new Map<string, number>())
  const recharges = useRef(new Map<string, number>())
  const previous = useRef(new Map<string, boolean>())

  // Sin esto, el primer fotograma dibujaría esquirlas y ondas en el origen.
  useLayoutEffect(() => {
    if (shards.current) shards.current.count = 0
    if (rings.current) rings.current.count = 0
  }, [])

  useLayoutEffect(() => {
    const target = mesh.current
    if (!target) return
    const now = performance.now() / 1000
    shown.forEach((resource, index) => {
      const was = previous.current.get(resource.instanceId)
      if (!reducedMotion && was === false && resource.exhausted) bursts.current.set(resource.instanceId, -1)
      if (!reducedMotion && was === true && !resource.exhausted) recharges.current.set(resource.instanceId, now)
      previous.current.set(resource.instanceId, resource.exhausted)
      const accent = FACTION_BY_ID[resource.faction].accentColor
      color.set(accent)
      if (resource.exhausted) color.lerp(DIM, .82)
      else color.multiplyScalar(1.35)
      target.setColorAt(index, color)
      const burst = shards.current
      if (burst) {
        for (let shard = 0; shard < SHARDS_PER_CRYSTAL; shard++) {
          // Una de cada tres esquirlas va casi blanca: el brillo del fogonazo.
          color.set(accent).lerp(WHITE, shard % 3 === 0 ? .6 : .2)
          burst.setColorAt(index * SHARDS_PER_CRYSTAL + shard, color)
        }
        if (burst.instanceColor) burst.instanceColor.needsUpdate = true
      }
      const ring = rings.current
      if (ring) {
        color.set(accent).lerp(WHITE, .3)
        ring.setColorAt(index, color)
        ring.setColorAt(MAX_CRYSTALS + index, color)
        if (ring.instanceColor) ring.instanceColor.needsUpdate = true
      }
    })
    target.count = shown.length
    if (target.instanceColor) target.instanceColor.needsUpdate = true
  }, [shown, reducedMotion])

  useFrame(({ clock }) => {
    const target = mesh.current
    if (!target) return
    const t = reducedMotion ? 0 : clock.elapsedTime
    const now = performance.now() / 1000
    const burst = shards.current
    const ring = rings.current
    let flying = 0
    shown.forEach((resource, index) => {
      const [x, z] = crystalSlot(index, shown.length, owner)
      const lit = !resource.exhausted
      let burstAt = bursts.current.get(resource.instanceId)
      if (burstAt === -1) {
        burstAt = now
        bursts.current.set(resource.instanceId, now)
      }
      const since = burstAt === undefined ? Infinity : now - burstAt
      if (burstAt !== undefined && since > BURST_SECONDS) bursts.current.delete(resource.instanceId)
      const rechargeAt = recharges.current.get(resource.instanceId)
      const charging = rechargeAt === undefined ? Infinity : now - rechargeAt
      if (rechargeAt !== undefined && charging > RECHARGE_SECONDS) recharges.current.delete(resource.instanceId)
      if (since <= BURST_SECONDS) {
        const style = BURST_STYLE[resource.faction]
        // Fogonazo: el cristal se hincha a su altura de encendido y se
        // deshace; luego reaparece apagado en el suelo.
        const pop = burstScale(since)
        if (pop > 0) {
          position.set(x, .32, z)
          euler.set(0, since * 14 + index, 0)
          scale.set(WIDE * pop, TALL * pop, WIDE * pop)
        } else {
          position.set(x, .1, z)
          euler.set(.5, index, .35)
          scale.set(WIDE, SPENT_TALL, WIDE).multiplyScalar(Math.min(1, (since - .3) / .4))
        }
        rotation.setFromEuler(euler)
        target.setMatrixAt(index, matrix.compose(position, rotation, scale))
        if (burst) for (let shard = 0; shard < SHARDS_PER_CRYSTAL; shard++) {
          const flight = shardFlight(shard, since, style)
          position.set(x + flight.dx, .32 + flight.dy, z + flight.dz)
          euler.set(since * 9 + shard, since * 7, shard)
          rotation.setFromEuler(euler)
          // Los rayos se estiran en la dirección en que salen.
          if (style === 'radiant') {
            scale.set(flight.size * .5, flight.size * .5, flight.size * 3)
            rotation.setFromAxisAngle(UP, Math.PI / 2 - Math.atan2(flight.dz, flight.dx))
          } else scale.setScalar(flight.size)
          burst.setMatrixAt(index * SHARDS_PER_CRYSTAL + shard, matrix.compose(position, rotation, scale))
        }
        if (ring) {
          const size = ringScale(since)
          position.set(x, .03, z)
          scale.set(size, size, size)
          ring.setMatrixAt(index, matrix.compose(position, FLAT, scale))
          // Segunda onda desfasada 80 ms (Ruptura V2), usando la mitad superior
          // del instancedMesh para no duplicar llamadas de dibujo.
          const secondary = since > .08 ? ringScale(since - .08) * .68 : 0
          scale.set(secondary, secondary, secondary)
          ring.setMatrixAt(MAX_CRYSTALS + index, matrix.compose(position, FLAT, scale))
        }
        flying = Math.max(flying, index + 1)
        return
      }
      if (burst) for (let shard = 0; shard < SHARDS_PER_CRYSTAL; shard++) {
        burst.setMatrixAt(index * SHARDS_PER_CRYSTAL + shard, matrix.makeScale(0, 0, 0))
      }
      if (ring) {
        ring.setMatrixAt(index, matrix.makeScale(0, 0, 0))
        ring.setMatrixAt(MAX_CRYSTALS + index, matrix.makeScale(0, 0, 0))
      }
      // Rebote al recargar: sube del suelo y se pasa un poco de tamaño.
      const bounce = charging <= RECHARGE_SECONDS ? Math.sin((charging / RECHARGE_SECONDS) * Math.PI) * .45 : 0
      position.set(x, lit ? .32 + Math.sin(t * 1.4 + index) * .04 + bounce * .12 : .1, z)
      euler.set(lit ? 0 : .5, lit ? t * .9 + index : index, lit ? 0 : .35)
      rotation.setFromEuler(euler)
      scale.set(WIDE, lit ? TALL : SPENT_TALL, WIDE).multiplyScalar(1 + bounce)
      target.setMatrixAt(index, matrix.compose(position, rotation, scale))
    })
    target.instanceMatrix.needsUpdate = true
    // Solo se dibujan esquirlas y ondas hasta el último cristal que estalla.
    if (burst) {
      burst.count = flying * SHARDS_PER_CRYSTAL
      burst.instanceMatrix.needsUpdate = true
    }
    if (ring) {
      ring.count = flying > 0 ? MAX_CRYSTALS + flying : 0
      ring.instanceMatrix.needsUpdate = true
    }
  })

  return <>
    <instancedMesh ref={mesh} name={`cristales-esencia-${owner}`} args={[essenceGem(), essenceGlass(), MAX_CRYSTALS]} frustumCulled={false} />
    <instancedMesh ref={shards} name={`esquirlas-esencia-${owner}`} args={[undefined, undefined, MAX_CRYSTALS * SHARDS_PER_CRYSTAL]}
      frustumCulled={false} raycast={() => null}>
      <tetrahedronGeometry args={[1, 0]} />
      <meshBasicMaterial toneMapped={false} transparent opacity={.95} blending={AdditiveBlending} depthWrite={false} />
    </instancedMesh>
    <instancedMesh ref={rings} name={`ondas-esencia-${owner}`} args={[undefined, undefined, MAX_CRYSTALS * 2]}
      frustumCulled={false} raycast={() => null}>
      <ringGeometry args={[.78, 1, 32]} />
      <meshBasicMaterial toneMapped={false} transparent opacity={.75} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
    </instancedMesh>
  </>
}
