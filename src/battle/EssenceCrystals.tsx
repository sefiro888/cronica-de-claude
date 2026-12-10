import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { Color, Euler, Matrix4, Quaternion, Vector3, type InstancedMesh } from 'three'
import { FACTION_BY_ID } from '../game/factions'
import type { PlayerId, ResourceState } from '../game/types'
import { NEXUS_WORLD } from './grid/gridCoordinates'

/**
 * Mejora 228 · la reserva de Esencia en el campo. Alrededor del altar de cada
 * jugador flota un arco de cristales: uno por fuente, con el color de su
 * facción. Los disponibles brillan y giran; los agotados se apagan y bajan
 * al suelo. Una malla instanciada por jugador: una sola llamada de dibujo.
 */
export const MAX_CRYSTALS = 12
const RADIUS = 1.05
const SPREAD = Math.PI * .78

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

const matrix = new Matrix4()
const position = new Vector3()
const rotation = new Quaternion()
const euler = new Euler()
const scale = new Vector3()
const color = new Color()
const DIM = new Color('#2c2e36')

export function EssenceCrystals({ owner, resources, reducedMotion }: { owner: PlayerId; resources: readonly ResourceState[]; reducedMotion: boolean }) {
  const mesh = useRef<InstancedMesh>(null)
  const shown = useMemo(() => resources.slice(0, MAX_CRYSTALS), [resources])

  useLayoutEffect(() => {
    const target = mesh.current
    if (!target) return
    shown.forEach((resource, index) => {
      color.set(FACTION_BY_ID[resource.faction].accentColor)
      if (resource.exhausted) color.lerp(DIM, .82)
      else color.multiplyScalar(1.35)
      target.setColorAt(index, color)
    })
    target.count = shown.length
    if (target.instanceColor) target.instanceColor.needsUpdate = true
  }, [shown])

  useFrame(({ clock }) => {
    const target = mesh.current
    if (!target) return
    const t = reducedMotion ? 0 : clock.elapsedTime
    shown.forEach((resource, index) => {
      const [x, z] = crystalSlot(index, shown.length, owner)
      const lit = !resource.exhausted
      position.set(x, lit ? .32 + Math.sin(t * 1.4 + index) * .04 : .1, z)
      euler.set(lit ? 0 : .5, lit ? t * .9 + index : index, lit ? 0 : .35)
      rotation.setFromEuler(euler)
      scale.set(.09, lit ? .18 : .12, .09)
      target.setMatrixAt(index, matrix.compose(position, rotation, scale))
    })
    target.instanceMatrix.needsUpdate = true
  })

  return <instancedMesh ref={mesh} name={`cristales-esencia-${owner}`} args={[undefined, undefined, MAX_CRYSTALS]} frustumCulled={false}>
    <octahedronGeometry args={[1, 0]} />
    <meshBasicMaterial toneMapped={false} transparent opacity={.92} />
  </instancedMesh>
}
