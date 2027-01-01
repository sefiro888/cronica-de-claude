import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import type { Group, Object3D } from 'three'
import { BATTLE_CARD_BY_ID as CARD_BY_ID, type AnimationEvent, type BoardPiece, type PlayerId, type Position } from '../game'
import { ARRIVAL_END, arrivalMotion, arrivalStart } from './arrivalMotion'
import { FOOT, type SetCue } from './arrivalStage'
import type { CastImpact } from './castImpact'
import { SPECTACLE_SPELLS, spectacleOf, type SpectacleId } from './emblematicSpells'
import { gridToWorld } from './grid/gridCoordinates'
import { PEOPLE_STRIKE } from './peopleShaders'
import { SPECTACLES, spectacleParts, type SpectacleSite } from './spectacles'
import { bodiesOf, castOf, dismiss, orient, rehearsalOf, stage } from './stageCast'
import { useTransientEntries } from './useTransientEntries'

/**
 * Dibuja los conjuros que barren la mesa entera (ver `spectacles.ts`). Como las
 * entradas, vive fuera de la cola de sucesos: el daño sale en cuanto la ola ha
 * cruzado, y la resaca se retira por detrás sin hacer esperar a nadie.
 */

/** Lo que hay que tener listo antes de lanzarlo, pieza a pieza (ver strikeWarmup.ts). */
export const spectacleRehearsal = (spell: SpectacleId): readonly (() => readonly Object3D[])[] => rehearsalOf(spectacleParts(spell))

/** A quién alcanza. Por internet no llega el detalle de la jugada: entonces son todas las unidades de enfrente, que es a quienes dan los tres. */
export const spectacleTargets = (event: AnimationEvent, impact: CastImpact | undefined, board: readonly BoardPiece[]): readonly Position[] => impact
  ? impact.pieces.filter(({ changes }) => changes.some(({ tone }) => tone === 'harm' || tone === 'control')).map(({ movedFrom, position }) => movedFrom ?? position)
  : board.filter(({ owner, cardId }) => owner !== event.actorId && CARD_BY_ID[cardId]?.type !== 'structure').map(({ position }) => position)

interface SpectacleProps {
  readonly id: string
  readonly spell: SpectacleId
  /** 1 si lo lanza quien mira. */
  readonly side: 1 | -1
  readonly sites: readonly SpectacleSite[]
  readonly durationMs: number
  /** El invitado mira la mesa del revés. */
  readonly flipped: boolean
}
function Spectacle({ id, spell, side, sites, durationMs, flipped }: SpectacleProps) {
  const root = useRef<Group>(null)
  const cast = useMemo(() => castOf(SPECTACLES[spell]({ side, sites }), PEOPLE_STRIKE[SPECTACLE_SPELLS[spell].faction].own), [spell, side, sites])
  useEffect(() => () => dismiss(cast), [cast])
  const now = useMemo((): SetCue => { const card = arrivalMotion('fury', ARRIVAL_END, false); return { side, hand: 1, card, path: () => card } }, [side])
  useFrame(({ camera }) => {
    const node = root.current
    if (!node) return
    const t = (performance.now() - arrivalStart(id)) / Math.max(1, durationMs)
    node.visible = t < ARRIVAL_END
    if (!node.visible) return
    orient(node, flipped ? Math.PI : 0, camera)
    stage(cast, t, now)
  })
  return <group ref={root} name="conjuro-gigante" userData={{ spell }} position={[0, 0.15 - FOOT, 0]}>
    {cast.flatMap(bodiesOf).map((mesh) => <primitive key={mesh.uuid} object={mesh} />)}
  </group>
}

/** Los conjuros en marcha: cada uno sigue hasta recogerse aunque ya se estén contando los daños. */
export function SpellSpectacles({ event, impact, board, localPlayerId, elevationAt, reducedMotion }: {
  readonly event?: AnimationEvent
  readonly impact?: CastImpact
  readonly board: readonly BoardPiece[]
  readonly localPlayerId: PlayerId
  readonly elevationAt?: (position: Position) => number
  readonly reducedMotion: boolean
}) {
  const { entries, append } = useTransientEntries<SpectacleProps>(9000)
  const latest = useRef({ impact, board, elevationAt })
  useEffect(() => { latest.current = { impact, board, elevationAt } }, [impact, board, elevationAt])
  useEffect(() => {
    const spell = event?.type === 'spell' ? spectacleOf(event.cast?.sourceId) : undefined
    if (reducedMotion || !event || !spell) return
    const flipped = localPlayerId === 'ai', way = flipped ? -1 : 1, seen = latest.current
    append({
      id: event.id, spell, side: event.actorId === localPlayerId ? 1 : -1, durationMs: event.durationMs, flipped,
      sites: spectacleTargets(event, seen.impact, seen.board).map((cell) => { const [x, z] = gridToWorld(cell); return { x: x * way, z: z * way, high: seen.elevationAt?.(cell) ?? 0 } }),
    })
  }, [event, localPlayerId, reducedMotion, append])
  return <>{entries.map((entry) => <Spectacle key={entry.id} {...entry} />)}</>
}
