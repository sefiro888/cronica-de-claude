import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import type { FactionId } from '../game'
import { liveliness, type StructureKind } from './structureKind'
import { StructureRig } from './structureRig'

/** Lo que pasa en el pedestal de una estructura mientras sigue en pie (G38). El dibujo está en `structureRig`. */
export function StructureLife({ kind, faction, health, maximum, phase, still }: {
  readonly kind: StructureKind
  readonly faction: FactionId
  readonly health: number
  readonly maximum: number
  /** Desfase por ficha: dos torres iguales no se mueven a la vez. */
  readonly phase: number
  readonly still: boolean
}) {
  const rig = useMemo(() => new StructureRig(kind, faction, phase), [kind, faction, phase])
  useEffect(() => () => rig.dispose(), [rig])
  const lively = liveliness(health, maximum)
  useFrame(({ clock, camera, gl }) => rig.update({ seconds: (still ? 4 : clock.elapsedTime) + phase * 3, lively, camera, pixels: gl.domElement.height }))
  return <primitive object={rig.root} />
}
