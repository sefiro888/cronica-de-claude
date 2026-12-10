import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { BufferAttribute as ThreeBufferAttribute, BufferGeometry, Points as ThreePoints, PointsMaterial as ThreePointsMaterial } from 'three'
import type { BufferAttribute, Object3D, PointLight, Points, PointsMaterial } from 'three'
import type { AnimationEvent } from '../game'
import { BOARD_WORLD_SIZE } from './grid/gridCoordinates'
import { glowTexture } from './textures'

/**
 * El escenario acusa los golpes fuertes.
 *
 * Hasta ahora solo reaccionaban la ficha golpeada y la cámara: el resto del
 * sitio seguía impasible aunque cayera un Nexo. Con un golpe pesado (una
 * baja, daño al Nexo o 4 o más de daño) las luces del escenario parpadean un
 * instante, como antorchas que se agitan con el temblor, y desde lo alto cae
 * una cortina de polvo y cascotes finos sobre el tablero.
 *
 * Barato a propósito: el polvo es un único `Points` de 90 partículas que solo
 * se mueve mientras dura la sacudida; las luces se tocan multiplicando su
 * intensidad, sin crear ninguna.
 */

const DUST_COUNT = 90

/**
 * El polvo empieza oculto y Three.js no compila lo que no se ve: su programa
 * se compilaba con el primer golpe fuerte, en mitad del combate (medido en
 * `fluidez.spec.ts`: dos programas nuevos durante el ataque). Este testigo
 * con el mismo material lo deja preparado en `PrepareCombatEffects`.
 */
let dustKeeper: ThreePoints | undefined
export function arenaDustWarmup(): ThreePoints {
  if (!dustKeeper) {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new ThreeBufferAttribute(new Float32Array(3), 3))
    dustKeeper = new ThreePoints(geometry, new ThreePointsMaterial({ map: glowTexture('gold'), size: 0.05, transparent: true, depthWrite: false, sizeAttenuation: true }))
    dustKeeper.frustumCulled = false
  }
  return dustKeeper
}
const REACTION_MS = 1400

/** Fuerza de la reacción del escenario para un evento; 0 si no la merece. */
export const arenaReactionFor = (event: AnimationEvent | undefined): number => {
  if (!event) return 0
  if (event.type === 'nexus-damage') return 1
  if (event.type === 'destroy') return 0.75
  if (event.type === 'damage' && (event.amount ?? 0) >= 4) return 0.45 + Math.min(1, ((event.amount ?? 0) - 4) / 4) * 0.3
  return 0
}

const seeds = Array.from({ length: DUST_COUNT }, (_, index) => {
  const r = (n: number) => {
    const x = Math.sin((index + 1) * n) * 43758.5453
    return x - Math.floor(x)
  }
  return { x: (r(12.9) - 0.5) * BOARD_WORLD_SIZE * 1.1, z: (r(78.2) - 0.5) * BOARD_WORLD_SIZE * 1.1, delay: r(37.7) * 0.35, speed: 0.7 + r(5.3) * 0.8, drift: (r(91.1) - 0.5) * 0.4 }
})

export function ArenaReaction({ event, reducedMotion, tint = '#c9b79a' }: {
  event?: AnimationEvent
  reducedMotion: boolean
  /** Color del polvo: piedra clara por defecto; cada escenario puede pasar el suyo. */
  tint?: string
}) {
  const run = useRef<{ start: number; strength: number } | null>(null)
  /** Luces tocadas en la reacción en curso y el `start` en que se recogieron. */
  const lights = useRef<{ start: number; list: { light: PointLight; base: number }[] }>({ start: -1, list: [] })
  const points = useRef<Points>(null)
  const positions = useMemo(() => new Float32Array(DUST_COUNT * 3), [])

  useEffect(() => {
    const strength = reducedMotion ? 0 : arenaReactionFor(event)
    if (strength > 0) run.current = { start: performance.now(), strength }
  }, [event, reducedMotion])

  useFrame(({ scene }) => {
    const current = run.current
    const dust = points.current
    if (!current) {
      if (dust && dust.visible) dust.visible = false
      return
    }
    // Las luces se buscan al empezar cada reacción: los escenarios montan y
    // desmontan antorchas, y guardar referencias viejas apuntaría a luces que
    // ya no están en la escena.
    const touched = lights.current
    if (touched.start !== current.start) {
      // Una reacción nueva antes de acabar la anterior: restaurar primero.
      for (const { light, base } of touched.list) light.intensity = base
      touched.list = []
      scene.traverse((object: Object3D) => {
        const light = object as PointLight
        if (light.isPointLight && light.intensity > 0) touched.list.push({ light, base: light.intensity })
      })
      touched.start = current.start
    }
    const t = (performance.now() - current.start) / REACTION_MS
    if (t >= 1) {
      // Devuelve cada luz a su intensidad: el parpadeo nunca debe dejar el
      // escenario más oscuro de lo que estaba.
      for (const { light, base } of touched.list) light.intensity = base
      touched.list = []
      run.current = null
      if (dust) dust.visible = false
      return
    }
    // Parpadeo irregular que se apaga en el primer 40 %.
    const flickerEnvelope = Math.max(0, 1 - t / 0.4)
    const flicker = 1 - current.strength * flickerEnvelope * (0.35 + 0.3 * Math.sin(t * 90) * Math.sin(t * 37 + 1.3))
    for (const { light, base } of touched.list) light.intensity = base * Math.max(0.2, flicker)
    if (!dust) return
    dust.visible = true
    const attribute = dust.geometry.getAttribute('position') as BufferAttribute
    for (let index = 0; index < DUST_COUNT; index += 1) {
      const seed = seeds[index]!
      const local = Math.max(0, t - seed.delay)
      attribute.setXYZ(index, seed.x + seed.drift * local, 3.2 - local * local * 4.2 * seed.speed - local * 0.6, seed.z)
    }
    attribute.needsUpdate = true
    ;(dust.material as PointsMaterial).opacity = current.strength * 0.55 * Math.min(1, t * 6) * (1 - t)
  })

  return (
    <points ref={points} visible={false} frustumCulled={false} raycast={() => null}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      {/* Mezcla normal, no aditiva: el polvo tapa un poco la luz, no brilla. */}
      <pointsMaterial map={glowTexture('gold')} color={tint} size={0.05} transparent opacity={0} depthWrite={false} sizeAttenuation />
    </points>
  )
}
