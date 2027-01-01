import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { memo, useMemo, useRef } from 'react'
import { Matrix4, QuadraticBezierCurve3, Vector3, type InstancedMesh, type Mesh, type MeshBasicMaterial } from 'three'
import type { BoardPiece, PlayerId, Position } from '../game'
import { gridToWorldX, gridToWorldZ } from './grid/gridCoordinates'
import type { Reacher } from './reach'
import { supportMark, supportSummary, type Support } from './supports'
import styles from './BoardLinks.module.css'

/**
 * Hilos de luz de las dos ayudas que se leen al pasar el ratón: qué unidades
 * tuyas llegan a lo señalado (G17) y quién ayuda a quién (G19). Son más finos
 * y van más bajos que las flechas de amenaza: aquello avisa de un golpe y
 * esto solo cuenta cómo está la mesa.
 */
export interface ReachFocus {
  readonly target: Position | { readonly nexus: PlayerId }
  readonly reachers: readonly Reacher[]
  readonly text: string
}

export interface SupportFocus {
  readonly pieceId: string
  readonly links: readonly Support[]
}

const TINT = { now: '#ffd76a', moving: '#7fcfff', walk: '#7fcfff', help: '#8dffc1', given: '#ffd98a' } as const
const BEADS = 7

function Thread({ from, to, color, rise, still }: { readonly from: Vector3; readonly to: Vector3; readonly color: string; readonly rise: number; readonly still: boolean }) {
  const beads = useRef<InstancedMesh>(null)
  const thread = useRef<Mesh>(null)
  const curve = useMemo(() => {
    const middle = from.clone().add(to).multiplyScalar(.5)
    middle.y += rise + from.distanceTo(to) * .08
    return new QuadraticBezierCurve3(from, middle, to)
  }, [from, to, rise])
  const spot = useMemo(() => new Vector3(), [])
  const matrix = useMemo(() => new Matrix4(), [])
  useFrame(({ clock }) => {
    const time = still ? 0 : clock.elapsedTime
    if (thread.current) (thread.current.material as MeshBasicMaterial).opacity = still ? .6 : .48 + Math.sin(time * 3) * .1
    if (!beads.current) return
    for (let index = 0; index < BEADS; index += 1) {
      const along = (index / BEADS + time * .32) % 1
      curve.getPoint(along, spot)
      const size = .02 + .04 * Math.sin(Math.PI * along)
      matrix.makeScale(size, size, size).setPosition(spot)
      beads.current.setMatrixAt(index, matrix)
    }
    beads.current.instanceMatrix.needsUpdate = true
  })
  return <group>
    <mesh ref={thread} raycast={() => null} renderOrder={7}>
      <tubeGeometry args={[curve, 26, .017, 5, false]} />
      <meshBasicMaterial color={color} transparent opacity={.5} depthTest={false} depthWrite={false} />
    </mesh>
    <instancedMesh ref={beads} args={[undefined, undefined, BEADS]} raycast={() => null} frustumCulled={false} renderOrder={8}>
      <sphereGeometry args={[1, 8, 6]} />
      <meshBasicMaterial color="#ffffff" transparent opacity={.9} depthTest={false} depthWrite={false} />
    </instancedMesh>
  </group>
}

/** Cerco en el suelo de la unidad que llega: se la encuentra aunque el hilo quede detrás de otra carta. */
function Foot({ at, color }: { readonly at: Vector3; readonly color: string }) {
  return <mesh position={[at.x, .07, at.z]} rotation-x={-Math.PI / 2} raycast={() => null} renderOrder={6}>
    <ringGeometry args={[.5, .6, 40]} />
    <meshBasicMaterial color={color} transparent opacity={.8} depthWrite={false} />
  </mesh>
}

const over = ({ x, y }: Position, height: number) => new Vector3(gridToWorldX(x), height, gridToWorldZ(y))

export const BoardLinks = memo(function BoardLinks({ reach, supports, board, nexusZ, reducedMotion }: {
  readonly reach?: ReachFocus
  readonly supports?: SupportFocus
  readonly board: readonly BoardPiece[]
  readonly nexusZ: (owner: PlayerId) => number
  readonly reducedMotion: boolean
}) {
  const at = useMemo(() => new Map(board.map((piece) => [piece.instanceId, piece.position])), [board])
  const routes = useMemo(() => {
    if (!reach) return []
    const { target } = reach
    return reach.reachers.flatMap(({ pieceId, how }) => {
      const start = at.get(pieceId)
      if (!start) return []
      const goal = 'nexus' in target ? new Vector3(gridToWorldX(start.x), .8, nexusZ(target.nexus)) : over(target, how === 'walk' ? .12 : .55)
      return [{ pieceId, color: TINT[how], from: over(start, .3), to: goal }]
    })
  }, [reach, at, nexusZ])
  const helps = useMemo(() => (supports?.links ?? []).flatMap((support) => {
    const start = at.get(support.from)
    const goal = at.get(support.to)
    const received = support.to === supports?.pieceId
    // El rótulo va sobre la otra, no a mitad del hilo: entre vecinas se pisaban.
    const other = received ? start : goal
    if (!start || !goal || !other) return []
    return [{ key: `${support.from}>${support.to}`, received, from: over(start, .5), to: over(goal, .5), mark: supportMark(support), at: over(other, received ? 1.78 : 1.25) }]
  }), [supports, at])
  const helped = supports && at.get(supports.pieceId)
  const sign = reach && ('nexus' in reach.target ? new Vector3(0, 1.5, nexusZ(reach.target.nexus)) : over(reach.target, reach.reachers.some(({ how }) => how === 'walk') ? .08 : 1.75))
  return <group>
    {routes.map(({ pieceId, color, from, to }) => <group key={pieceId}>
      <Foot at={from} color={color} />
      <Thread from={from} to={to} color={color} rise={.35} still={reducedMotion} />
    </group>)}
    {helps.map(({ key, from, to, mark, received, at: spot }) => <group key={key}>
      <Thread from={from} to={to} color={received ? TINT.help : TINT.given} rise={received ? .75 : .45} still={reducedMotion} />
      <Html center position={spot} distanceFactor={8.6} zIndexRange={[13, 0]} className={styles.anchor}>
        <span className={styles.help} data-given={!received || undefined}>{mark}</span>
      </Html>
    </group>)}
    {/* Por encima de las cifras de las cartas (14 y 15): son frases y se leen enteras. */}
    {supports && helped && <Html center position={over(helped, 2.15)} distanceFactor={8.6} zIndexRange={[18, 16]} className={styles.anchor}>
      <span className={styles.reach} data-testid="quien-ayuda" role="status">{supportSummary(supports.links, supports.pieceId)}</span>
    </Html>}
    {reach && sign && <Html center position={sign} distanceFactor={8.6} zIndexRange={[18, 16]} className={styles.anchor}>
      <span className={styles.reach} data-testid="quien-llega" role="status">{reach.text}</span>
    </Html>}
  </group>
})
