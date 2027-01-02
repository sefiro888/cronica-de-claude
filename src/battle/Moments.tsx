import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { PlaneGeometry, type Camera, type Group, type MeshStandardMaterial, type Object3D } from 'three'
import { BATTLE_CARD_BY_ID as CARD_BY_ID, COMMANDER_BY_ID, type AnimationEvent, type BoardPiece, type FactionId, type Keyword, type PlayerId, type Position } from '../game'
import { activeBack } from '../progress/cardBacks'
import { useProgress } from '../progress/store'
import { useCollection } from '../store/collection'
import { aidsOf, castPeople, drawnBy, FIREWORK_SPELL, pulledBy, tollOf } from './aidFx'
import { AID_KINDS, aidParts, aidRim, drawnPose, drawParts, fireworkParts, SHOVE_STOP, shoveParts, tollParts, undertowParts, type AidCue } from './aidScenes'
import { ARRIVAL_END, arrivalMotion, arrivalStart } from './arrivalMotion'
import { FOOT, type Part, type SetCue } from './arrivalStage'
import { deckBack } from './deckBack'
import { creatureKind, damageKind, type CreatureKind } from './creatureFx'
import type { CastImpact } from './castImpact'
import { STRUCTURE_STRIKE_LEAD } from './eventTiming'
import { gridToWorldX, gridToWorldZ, NEXUS_WORLD, nexusWorldZ } from './grid/gridCoordinates'
import { HIT_KINDS, HIT_RIM, hitParts, type HitKind } from './hitScenes'
import { bodiesOf, castOf, dismiss, orient, rehearsalOf, stage } from './stageCast'
import { isElement, type StrikeMatter } from './elements'
import { MATTER_RIM, matterParts, matterSceneOf, type MatterKind } from './matterScenes'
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
export const lookFrom = ({ position }: Camera, x: number, z: number, wx: number, wz: number) => {
  const angle = Math.atan2(position.x - x, position.z - z), c = Math.cos(angle), s = Math.sin(angle), long = Math.hypot(wx, wz)
  return { angle, far: long, dx: (wx * c - wz * s) / (long || 1), dz: (wx * s + wz * c) / (long || 1) }
}

// --- Golpes ------------------------------------------------------------------

/** Duración base: con la cola, algo más de un segundo. Más largo, el golpe siguiente lo encontraba todavía ardiendo. */
const HIT_MS = 820
/** Cuánto se hace esperar cada golpe para caer con lo que lo da. */
const COUNTER_LEAD = 0.22
/** Un cuarto más que la ficha: por dentro de su silueta, el fuego se lo comía la ilustración. */
export const HIT_SIZE = 1.12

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
    const kind = hitKindOf(event), cold = kind === 'fire' && (event.faction ?? CARD_BY_ID[event.cardId ?? '']?.faction) === 'void'
    const wait = structureShot(event) ? event.durationMs * STRUCTURE_STRIKE_LEAD : event.retaliation ? event.durationMs * COUNTER_LEAD : 0
    append({
      id: `golpe-${event.id}`, rim: cold ? MATTER_RIM['void-fire'] : HIT_RIM[kind], durationMs: HIT_MS, angle, size: HIT_SIZE, at: [x, 0.15 - FOOT + (ground.current?.(to) ?? 0), z],
      parts: hitParts(kind, { dx, dz, weight: hitWeight(event.amount), body: creatureKind(event.targetCardId), cold }),
    }, wait)
  }, [event, reducedMotion, append, view])
  return <>{entries.map((entry) => <Moment key={entry.id} {...entry} />)}</>
}

/** La arena y el fuego del Vacío, para estas cartas y comandantes (ver MatterStrike.tsx). */
export const matterRehearsal = (sources: Iterable<readonly [people: FactionId, elements: readonly StrikeMatter[]]>): readonly (() => readonly Object3D[])[] => {
  const kinds = new Set<MatterKind>()
  for (const [people, elements] of sources) for (const element of elements) { const kind = isElement(element) ? matterSceneOf(element, people) : undefined; if (kind) kinds.add(kind) }
  // En grande lleva además lo que en la mesa no sale del suelo.
  return [...kinds].flatMap((kind) => [false, true].flatMap((duel) => rehearsalOf(matterParts(kind, { dx: 0, dz: -1, far: 2, way: 'jet', weight: 1, duel, light: false }))))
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

// --- Hechizos que ayudan ---------------------------------------------------------

/** Con la cola, algo más de segundo y medio: los números salen cuando la luz ya ha llegado. */
const AID_MS = 1000
/** Entre una carta y la siguiente, para que se vea a cuántas alcanza. */
const AID_GAP = 70
/** Un Nexo ocupa casi el doble que una carta. */
const NEXUS_SIZE = 1.75
/** Con más, cada una lleva la mitad de piezas. */
const CROWD = 3
/** El hechizo ya enseñó cómo se cura el Nexo: el aviso suelto que llega detrás no lo repite. */
const SAME_HEAL = 3500

const plainCue = (people: FactionId): AidCue => ({ people, nexus: false, dx: 0, dz: 1, far: 3, way: -1, many: false })
/** Lo que pueden enseñar estos pueblos al ayudar. */
export const aidRehearsal = (peoples: Iterable<FactionId>, cardIds: readonly string[]): readonly (() => readonly Object3D[])[] => {
  const mine = [...new Set(peoples)], aim = { dx: 0, dz: 1, far: 3 }
  return [
    ...mine.flatMap((people) => [...AID_KINDS.filter((kind) => kind !== 'mist' || people === 'corsarios').map((kind) => aidParts(kind, plainCue(people))), drawParts(people, 2, 1, false)]),
    ...(cardIds.includes(FIREWORK_SPELL) ? [fireworkParts(aim)] : []), ...(mine.includes('marea') ? [shoveParts(aim), undertowParts()] : []),
    ...(mine.some((people) => people === 'grillete' || people === 'shadow' || people === 'void') ? [tollParts(aim)] : []),
  ].flatMap(rehearsalOf)
}

const CARD_BACK_SHAPE = new PlaneGeometry(0.60, 0.896)

interface DrawnProps { readonly id: string; readonly people: FactionId; readonly count: number; readonly peek: boolean; readonly owner: PlayerId; readonly durationMs: number; readonly back: MeshStandardMaterial }
function DrawnCards({ id, people, count, peek, owner, durationMs, back }: DrawnProps) {
  const cards = useRef<Group>(null)
  const z = nexusWorldZ(owner), side = z > 0 ? 1 : -1
  const parts = useMemo(() => drawParts(people, count, side, peek), [people, count, side, peek])
  useFrame(({ camera }) => {
    const t = (performance.now() - arrivalStart(id)) / Math.max(1, durationMs)
    cards.current?.children.forEach((card, i) => {
      const pose = drawnPose(t, i, count, side, peek)
      card.visible = Boolean(pose)
      if (!pose) return
      card.position.set(pose.x, pose.y, pose.z)
      // Siempre de cara a quien juega, con la vuelta que traen al salir.
      card.quaternion.copy(camera.quaternion)
      card.rotateZ(pose.roll)
      card.rotateY(pose.spin)
      card.scale.setScalar(pose.size)
    })
  })
  return <group position={[0, 0.12, z]}>
    <Moment id={id} parts={parts} rim={aidRim(people)} durationMs={durationMs} at={[0, 0, 0]} angle={0} />
    <group ref={cards} name="cartas-robadas">{Array.from({ length: count }, (_, i) => <mesh key={i} visible={false} geometry={CARD_BACK_SHAPE} material={back} renderOrder={6} raycast={() => null} />)}</group>
  </group>
}

/** Lo que hace un hechizo cuando ayuda, los cohetes, el peaje de la sombra y el agua que empuja. */
export function AidMoments({ event, impact, decks, localPlayerId, elevationAt, reducedMotion }: Ground & {
  readonly event?: AnimationEvent
  readonly impact?: CastImpact
  /** De qué pueblo es el mazo de cada uno: así salen del Nexo sus cartas y no otras. */
  readonly decks: Readonly<Record<PlayerId, FactionId | undefined>>
  readonly localPlayerId: PlayerId
  readonly reducedMotion: boolean
}) {
  const { entries, append } = useTransientEntries<MomentProps>(4200)
  const { entries: drawn, append: draw } = useTransientEntries<DrawnProps>(4200)
  const view = useThree((state) => state.get)
  const backId = useProgress((state) => state.backId), claimed = useCollection((state) => state.claimed)
  const chosen = activeBack(backId, claimed)?.image
  const healed = useRef<Partial<Record<string, number>>>({})
  const mine = decks[localPlayerId], theirs = decks[localPlayerId === 'player' ? 'ai' : 'player']
  const back = useMemo(() => deckBack(mine, chosen), [mine, chosen]), rivalBack = useMemo(() => deckBack(theirs), [theirs])
  const now = useRef({ impact, elevationAt, back, rivalBack })
  useEffect(() => { now.current = { impact, elevationAt, back, rivalBack } }, [impact, elevationAt, back, rivalBack])
  useEffect(() => {
    if (reducedMotion || !event) return
    const { impact: seen, elevationAt: high } = now.current, { camera } = view(), home = NEXUS_WORLD[`${event.actorId}-nexus`]
    const floor = (cell?: Position) => 0.15 - FOOT + (cell ? high?.(cell) ?? 0 : 0)
    /** Una escena en este punto, mirando de dónde viene o a dónde va. */
    const scene = (id: string, [x, z]: readonly [number, number], toward: readonly [number, number], size: number, durationMs: number, rim: string, make: (aim: Pick<AidCue, 'dx' | 'dz' | 'far'>) => MomentProps['parts'], cell?: Position, wait = 0) => {
      const { angle, far, dx, dz } = lookFrom(camera, x, z, toward[0] - x, toward[1] - z)
      append({ id, rim, durationMs, angle, size, at: [x, floor(cell), z], parts: make({ dx, dz, far: far / size }) }, wait)
    }
    if (event.type === 'move' && event.effectId === 'forced-push') {
      for (const { from, to } of event.pushedRoutes ?? (event.from && event.to ? [{ from: event.from, to: event.to }] : []))
        scene(`empuje-${event.id}-${from.x}-${from.y}`, [gridToWorldX(from.x), gridToWorldZ(from.y)], [gridToWorldX(to.x), gridToWorldZ(to.y)], HIT_SIZE, event.durationMs / SHOVE_STOP, aidRim('marea'), shoveParts, from)
      return
    }
    if (event.type !== 'spell') return
    // Curas que no vienen de una carta: una estructura, el final del turno…
    if (event.effectId === 'nexo-curacion') {
      const spot = NEXUS_WORLD[event.targetId ?? ''], people = event.faction ?? CARD_BY_ID[event.cardId ?? '']?.faction ?? 'nature'
      if (spot && performance.now() - (healed.current[event.targetId!] ?? -SAME_HEAL) > SAME_HEAL) scene(`cura-${event.id}`, spot, spot, NEXUS_SIZE, AID_MS, aidRim(people), (aim) => aidParts('mend', { ...aim, people, nexus: true, way: -1, many: true }))
      return
    }
    const { cast } = event
    if (!cast || !home) return
    const people = event.faction ?? castPeople(cast) ?? COMMANDER_BY_ID[cast.sourceId]?.faction ?? 'order', start: readonly [number, number] = event.from ? [gridToWorldX(event.from.x), gridToWorldZ(event.from.y)] : home
    const long = Math.max(AID_MS, event.durationMs * 1.3), way = home[1] > 0 ? -1 : 1
    const aids = aidsOf(event, seen), many = aids.length > CROWD
    aids.forEach(({ kind, at, cell }, i) => {
      if (!cell) healed.current[at[1] === NEXUS_WORLD['player-nexus']![1] ? 'player-nexus' : 'ai-nexus'] = performance.now()
      // Las flechas avanzan hacia el rival, lo mire quien lo mire.
      scene(`ayuda-${event.id}-${i}`, at, start, cell ? HIT_SIZE : NEXUS_SIZE, long, aidRim(people), (aim) => aidParts(kind, { ...aim, people, nexus: !cell, way: localPlayerId === event.actorId ? -1 : 1, many }), cell, i * AID_GAP)
    })
    const taken = drawnBy(event)
    if (taken) draw({ id: `robo-${event.id}`, people, ...taken, owner: way < 0 ? 'player' : 'ai', durationMs: long, back: event.actorId === localPlayerId ? now.current.back : now.current.rivalBack })
    const toll = tollOf(event, seen)
    if (toll) scene(`peaje-${event.id}`, NEXUS_WORLD[toll]!, home, NEXUS_SIZE, long * 1.1, '#c89aff', tollParts)
    if (cast.sourceId === FIREWORK_SPELL && event.to) scene(`cohetes-${event.id}`, [gridToWorldX(event.to.x), gridToWorldZ(event.to.y)], start, HIT_SIZE, event.durationMs * 1.15, '#ffd27a', fireworkParts, event.to)
    for (const cell of pulledBy(event, seen)) scene(`resaca-${event.id}-${cell.x}-${cell.y}`, [gridToWorldX(cell.x), gridToWorldZ(cell.y)], start, HIT_SIZE, event.durationMs * 1.1, aidRim('marea'), undertowParts, cell)
  }, [event, localPlayerId, reducedMotion, append, draw, view])
  return <>{entries.map((entry) => <Moment key={entry.id} {...entry} />)}{drawn.map((entry) => <DrawnCards key={entry.id} {...entry} />)}</>
}
