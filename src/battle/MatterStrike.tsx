import { useFrame, useThree } from '@react-three/fiber'
import { useContext, useMemo, useRef, useState } from 'react'
import { FOOT } from './arrivalStage'
import type { StyleProps } from './AttackStyles'
import { DUEL_SIZE, DuelFrame } from './DuelFrame'
import { ElementStrike, StrikePeople, StrikePlane, type StrikeShape } from './ElementStrike'
import type { ElementKind } from './elements'
import { HIT, LAUNCH } from './elementShaders'
import { MATTER_HIT, MATTER_RIM, matterParts, matterSceneOf, type MatterKind } from './matterScenes'
import { HIT_SIZE, lookFrom, Moment } from './Moments'

interface MatterStrikeProps extends StyleProps { readonly element: ElementKind; readonly shape?: StrikeShape; readonly delay?: number }

/** Lo que tarda el chorro en llegar, del mismo reloj que los demás elementos. */
const TRAVEL = (HIT - LAUNCH) / MATTER_HIT
/** Con la cola, la escena acaba algo después que el golpe: quien la monte tiene que esperarla. */
export const MATTER_TAIL = LAUNCH + 1.6 * TRAVEL

let made = 0
function MatterScene({ kind, from: [fromX, fromZ], to: [toX, toZ], durationMs, weight, shape, delay = 0 }: Omit<MatterStrikeProps, 'element'> & { readonly kind: MatterKind }) {
  const wall = useContext(StrikePlane) === 'wall'
  const view = useThree((state) => state.get)
  const [id] = useState(() => `materia-${made += 1}`)
  const waitMs = durationMs * (delay + LAUNCH * (1 - delay)), start = useRef<number | null>(null)
  const [due, setDue] = useState(waitMs <= 0)
  useFrame(() => {
    if (due) return
    start.current ??= performance.now()
    if (performance.now() - start.current >= waitMs) setDue(true)
  })
  const scene = useMemo(() => {
    const { camera } = view(), way = shape === 'sky' ? 'sky' : shape === 'burst' || (fromX === toX && fromZ === toZ) ? 'burst' : 'jet', light = delay > 0
    if (wall) {
      const across = toX - fromX
      return { roll: camera.rotation.z, angle: 0, parts: matterParts(kind, { dx: Math.sign(across) || 1, dz: 0, far: Math.abs(across) / DUEL_SIZE, way, weight, duel: true, light }) }
    }
    const { angle, far, dx, dz } = lookFrom(camera, toX, toZ, toX - fromX, toZ - fromZ)
    return { roll: 0, angle, parts: matterParts(kind, { dx, dz, far: far / HIT_SIZE, way, weight, duel: false, light }) }
    // Se decide al empezar: si se mueve la cámara o cambia la ventana, la escena no vuelve a montarse.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])
  if (!due) return null
  const body = { id, parts: scene.parts, rim: MATTER_RIM[kind], durationMs: durationMs * (1 - delay) * TRAVEL, angle: scene.angle }
  return wall ? <DuelFrame x={toX} depth={-3} roll={scene.roll}><Moment {...body} at={[0, 0, 0]} /></DuelFrame>
    : <Moment {...body} at={[toX, 0.15 - FOOT, toZ]} size={HIT_SIZE} />
}

/** Un elemento lanzado: con cuerpo si tiene escena (ver matterScenes.ts) y, si no, con sus programas de siempre. */
export function MatterStrike({ element, ...strike }: MatterStrikeProps) {
  const kind = matterSceneOf(element, useContext(StrikePeople))
  return kind ? <MatterScene kind={kind} {...strike} /> : <ElementStrike element={element} {...strike} />
}
