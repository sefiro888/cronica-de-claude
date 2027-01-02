import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import type { Camera, Group, Object3D } from 'three'
import { BATTLE_CARD_BY_ID as CARD_BY_ID, type AnimationEvent, type BoardPiece, type Keyword, type Position } from '../game'
import { ARRIVAL_END, arrivalMotion, arrivalStart } from './arrivalMotion'
import { FOOT, type Part, type SetCue } from './arrivalStage'
import { creatureKind, damageKind, type CreatureKind } from './creatureFx'
import { STRUCTURE_STRIKE_LEAD } from './eventTiming'
import { gridToWorldX, gridToWorldZ, nexusWorldZ } from './grid/gridCoordinates'
import { HIT_KINDS, HIT_RIM, hitParts, type HitKind } from './hitScenes'
import { bodiesOf, castOf, dismiss, orient, rehearsalOf, stage } from './stageCast'
import { structureShot } from './strikeMatters'
import { justArrived, type TraitFx } from './traitFx'
import { IMPULSE_STOP, TRAIT_RIM, traitParts, type TraitKind } from './traitScenes'
import { useTransientEntries } from './useTransientEntries'

/**
 * Escenas cortas sobre una carta: un golpe que entra, una habilidad que actúa,
 * un hechizo que ayuda. Se hacen con las mismas piezas que las entradas de los
 * pueblos y viven fuera de la cola de sucesos: dentro, el hielo desaparecía de
 * golpe al acabar el suceso, antes de haberse deshecho.
 */
export interface MomentProps {
  /** El mismo en todos los sitios donde se vea: comparten reloj. */
  readonly id: string
  readonly parts: readonly Part[]
  readonly rim: string
  readonly durationMs: number
  readonly at: readonly [x: number, y: number, z: number]
  /** Hacia dónde mira la escena. */
  readonly angle: number
  readonly size?: number
}
const STILL: SetCue = (() => { const card = arrivalMotion('fury', ARRIVAL_END, false); return { side: 1, hand: 1, card, path: () => card } })()

export function Moment({ id, parts, rim, durationMs, at, angle, size = 1 }: MomentProps) {
  const root = useRef<Group>(null)
  const cast = useMemo(() => castOf(parts, rim), [parts, rim])
  useEffect(() => () => dismiss(cast), [cast])
  useFrame(({ camera }) => {
    const node = root.current
    if (!node) return
    const t = (performance.now() - arrivalStart(id)) / Math.max(1, durationMs)
    node.visible = t < ARRIVAL_END
    if (!node.visible) return
    orient(node, angle, camera)
    stage(cast, t, STILL)
  })
  return <group ref={root} name="momento" position={[at[0], at[1], at[2]]} scale={size}>
    {cast.flatMap(bodiesOf).map((mesh) => <primitive key={mesh.uuid} object={mesh} />)}
  </group>
}

/** Una escena mira siempre a la cámara: hacia dónde girarla y hacia dónde queda en ella un rumbo de la mesa. */
const lookFrom = ({ position }: Camera, x: number, z: number, wx: number, wz: number) => {
  const angle = Math.atan2(position.x - x, position.z - z), c = Math.cos(angle), s = Math.sin(angle), long = Math.hypot(wx, wz)
  return { angle, far: long, dx: (wx * c - wz * s) / (long || 1), dz: (wx * s + wz * c) / (long || 1) }
}

// --- Golpes ------------------------------------------------------------------

/** Duración base: con la cola, algo más de un segundo. Más largo, el golpe siguiente lo encontraba todavía ardiendo. */
const HIT_MS = 820
/** Cuánto se hace esperar cada golpe para caer con lo que lo da. */
const COUNTER_LEAD = 0.22
/** Un cuarto más que la ficha: por dentro de su silueta, el fuego se lo comía la ilustración. */
const HIT_SIZE = 1.12

/** Lo que hay que tener listo antes del primer golpe, pieza a pieza. Lo que salta depende de quien lo recibe. */
export const hitRehearsal = (bodies: Iterable<CreatureKind>): readonly (() => readonly Object3D[])[] => {
  const cue = { dx: 0, dz: -1, weight: 1 } as const
  return [...HIT_KINDS.filter((kind) => kind !== 'physical').map((kind) => hitParts(kind, { ...cue, body: 'flesh' })), ...[...new Set(bodies)].map((body) => hitParts('physical', { ...cue, body }))].flatMap(rehearsalOf)
}

export const hitKindOf = (event: AnimationEvent): HitKind => (event.amount ?? 0) <= 0 ? 'nothing' : damageKind(event)
/** Un rasguño, casi nada; seis o más, todo. */
export const hitWeight = (amount = 0) => Math.max(0, Math.min(1, (amount - 1) / 5))

export function HitMoments({ event, elevationAt, reducedMotion }: {
  readonly event?: AnimationEvent
  readonly elevationAt?: (position: Position) => number
  readonly reducedMotion: boolean
}) {
  const { entries, append } = useTransientEntries<MomentProps>(HIT_MS * ARRIVAL_END + 120)
  const view = useThree((state) => state.get)
  const ground = useRef(elevationAt)
  useEffect(() => { ground.current = elevationAt }, [elevationAt])
  useEffect(() => {
    if (reducedMotion || event?.type !== 'damage' || !event.to) return
    const { to, from } = event, x = gridToWorldX(to.x), z = gridToWorldZ(to.y)
    const { angle, dx, dz } = lookFrom(view().camera, x, z, from ? x - gridToWorldX(from.x) : 0, from ? z - gridToWorldZ(from.y) : 0)
    const kind = hitKindOf(event)
    const wait = structureShot(event) ? event.durationMs * STRUCTURE_STRIKE_LEAD : event.retaliation ? event.durationMs * COUNTER_LEAD : 0
    append({
      id: `golpe-${event.id}`, rim: HIT_RIM[kind], durationMs: HIT_MS, angle, size: HIT_SIZE, at: [x, 0.15 - FOOT + (ground.current?.(to) ?? 0), z],
      parts: hitParts(kind, { dx, dz, weight: hitWeight(event.amount), body: creatureKind(event.targetCardId) }),
    }, wait)
  }, [event, reducedMotion, append, view])
  return <>{entries.map((entry) => <Moment key={entry.id} {...entry} />)}</>
}

// --- Habilidades -------------------------------------------------------------

const TRAIT_OF: Readonly<Partial<Record<Keyword, TraitKind>>> = { guard: 'guard', pierce: 'pierce', lifelink: 'lifelink', stun: 'stun', 'swift-strike': 'swift', impulse: 'impulse' }
/** Lo que enseñan las palabras clave de estas cartas. El Escudo lo puede dar cualquiera, así que va siempre. */
export const traitRehearsal = (cardIds: Iterable<string>): readonly (() => readonly Object3D[])[] => {
  const kinds = new Set<TraitKind>(['shield'])
  for (const id of cardIds) for (const keyword of CARD_BY_ID[id]?.keywords ?? []) { const kind = TRAIT_OF[keyword]; if (kind) kinds.add(kind) }
  return [...kinds].flatMap((kind) => rehearsalOf(traitParts(kind, { dx: 0, dz: -1, far: 2, duel: false })))
}

interface Ground { readonly elevationAt?: (position: Position) => number }

function TraitMoment({ fx, elevationAt }: Ground & { readonly fx: TraitFx }) {
  const view = useThree((state) => state.get)
  const made = useMemo((): MomentProps | undefined => {
    const { attacker, defender } = fx.exchange, here = fx.exchange[fx.on].piece?.position, there = (fx.on === 'attacker' ? defender : attacker).piece?.position
    if (!here) return undefined
    const x = gridToWorldX(here.x), z = gridToWorldZ(here.y)
    // Lo que va al Nexo cruza la mesa; lo demás mira a la otra carta.
    const [tx, tz] = fx.kind === 'pierce' ? [0, nexusWorldZ(defender.owner)] : fx.kind === 'lifelink' ? [0, nexusWorldZ(attacker.owner)]
      : there ? [gridToWorldX(there.x), gridToWorldZ(there.y)] : [0, nexusWorldZ((fx.on === 'attacker' ? defender : attacker).owner)]
    // Guardia y Escudo miran por dónde les viene el golpe; las demás, hacia dónde van.
    const away = fx.kind === 'guard' || fx.kind === 'shield' ? -1 : 1
    const { angle, far, dx, dz } = lookFrom(view().camera, x, z, (tx - x) * away, (tz - z) * away)
    return { id: fx.id, rim: TRAIT_RIM[fx.kind], durationMs: fx.durationMs, angle, size: HIT_SIZE, at: [x, 0.15 - FOOT + (elevationAt?.(here) ?? 0), z], parts: traitParts(fx.kind, { dx, dz, far: far / HIT_SIZE, duel: false }) }
    // Se decide una vez, al empezar: si la cámara se mueve, la escena no se vuelve a montar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fx.id])
  return made ? <Moment {...made} /> : null
}
/** Las habilidades que actúan en un duelo, en la mesa. En grande las dibuja StrikeStage, con el mismo reloj. */
export const TraitMoments = ({ effects, elevationAt, reducedMotion }: Ground & { readonly effects: readonly TraitFx[]; readonly reducedMotion: boolean }) =>
  reducedMotion ? null : <>{effects.map((fx) => <TraitMoment key={fx.id} fx={fx} elevationAt={elevationAt} />)}</>

/** Lo más que dura el rastro, con las animaciones al paso más lento. */
const TRAIL_MS = 2200

/** Impulso: la que se mueve el mismo turno en que llega deja el rastro de la carrera. */
export function ImpulseMoments({ event, board, turn, elevationAt, reducedMotion }: Ground & { readonly event?: AnimationEvent; readonly board: readonly BoardPiece[]; readonly turn: number; readonly reducedMotion: boolean }) {
  const { entries, append } = useTransientEntries<MomentProps>(TRAIL_MS)
  const view = useThree((state) => state.get)
  const now = useRef({ board, turn, elevationAt })
  useEffect(() => { now.current = { board, turn, elevationAt } }, [board, turn, elevationAt])
  useEffect(() => {
    if (reducedMotion || event?.type !== 'move' || event.effectId !== 'card-slide' || !event.from || !event.to) return
    const piece = now.current.board.find(({ instanceId }) => instanceId === event.actorId)
    if (!piece || !justArrived(piece, now.current.turn) || !(CARD_BY_ID[piece.cardId]?.keywords.includes('impulse') || piece.grantedKeywords?.includes('impulse'))) return
    const x = gridToWorldX(event.from.x), z = gridToWorldZ(event.from.y), { angle, far, dx, dz } = lookFrom(view().camera, x, z, gridToWorldX(event.to.x) - x, gridToWorldZ(event.to.y) - z)
    append({ id: `impulso-${event.id}`, rim: TRAIT_RIM.impulse, durationMs: Math.min(TRAIL_MS / ARRIVAL_END, event.durationMs / IMPULSE_STOP), angle, size: HIT_SIZE, at: [x, 0.15 - FOOT + (now.current.elevationAt?.(event.from) ?? 0), z],
      parts: traitParts('impulse', { dx, dz, far: far / HIT_SIZE, duel: false }) })
  }, [event, reducedMotion, append, view])
  return <>{entries.map((entry) => <Moment key={entry.id} {...entry} />)}</>
}
