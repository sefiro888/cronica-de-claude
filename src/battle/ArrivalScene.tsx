import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Euler, Quaternion, Vector3, type Group, type Mesh, type Object3D } from 'three'
import { BATTLE_CARD_BY_ID as CARD_BY_ID, type AnimationEvent, type BoardPiece, type CardDefinition, type FactionId, type PlayerId, type Position } from '../game'
import { floorOf, slabUnder } from './arrivalFloor'
import { BARE_FLOOR } from './arrivalMatter'
import { ARRIVAL_END, ARRIVAL_LANDING, arrivalMotion, arrivalStart, type ArrivalCue, type ArrivalPose } from './arrivalMotion'
import { ARRIVAL_SETS, HASTE, honoursOf, type Honour } from './arrivalSets'
import { FOOT, type Part, type SetCue } from './arrivalStage'
import { ElementStrike, StrikePeople } from './ElementStrike'
import { gridToWorldX, gridToWorldZ } from './grid/gridCoordinates'
import { PEOPLE_STRIKE } from './peopleShaders'
import { bodiesOf, castOf, dismiss, orient, rehearsalOf, SLAB_FIRST, stage, type Actor } from './stageCast'
import { useTransientEntries } from './useTransientEntries'

/**
 * Dibuja la escena con la que llega una carta (ver `arrivalSets.ts`). Vive fuera
 * de la cola de sucesos: cuando la ficha ya está en su sitio la partida sigue, y
 * las losas acaban de cerrarse por detrás sin hacer esperar a nadie.
 */

const partsOf = (people: FactionId, honour: Honour, haste: boolean): readonly Part[] => [...ARRIVAL_SETS[people].parts, ...honoursOf(honour, PEOPLE_STRIKE[people].own), ...(haste ? HASTE : [])]
/** Lo que hay que tener listo antes de que llegue nadie de este pueblo, pieza a pieza (ver strikeWarmup.ts). */
export const arrivalRehearsal = (people: FactionId): readonly (() => readonly Object3D[])[] => rehearsalOf(partsOf(people, 'mythic', true))

// --- Dónde está cada pieza -----------------------------------------------

const UP = new Vector3(0, 1, 0)
const facing = new Quaternion(), twist = new Quaternion(), euler = new Euler(0, 0, 0, 'YXZ'), eye = new Vector3()

/**
 * Pone la ficha en su pose. Los gestos están pensados de cara a la cámara, y las
 * cartas de las orillas se giran hacia ella: sin deshacer ese giro, el cabo y
 * quien cuelga de él iban cada uno por su lado.
 */
export const poseBody = (body: Object3D, pose: ArrivalPose, angle: number) => {
  const c = Math.cos(angle), s = Math.sin(angle)
  body.position.set(pose.x * c + pose.z * s, pose.height, pose.z * c - pose.x * s)
  facing.setFromAxisAngle(UP, angle)
  twist.setFromEuler(euler.set(pose.lean, pose.turn, pose.roll))
  body.quaternion.copy(facing).multiply(twist).multiply(facing.invert())
  body.scale.set(pose.scale, pose.scale * pose.stretch, pose.scale)
}
/** De qué lado viene y hacia dónde le queda el centro de la mesa a quien mira. */
export const arrivalCue = (cell: Position, mine: boolean, flipped: boolean): ArrivalCue => ({ side: mine ? 1 : -1, hand: (cell.x < 4) !== flipped ? 1 : -1 })
/** Cuánto pesa: una mítica o un comandante levantan más polvo que un peón. */
export const arrivalWeight = (card: Pick<CardDefinition, 'rarity'> | undefined, commander: boolean): number => commander ? 1 : card?.rarity === 'mythic' ? 0.95 : card?.rarity === 'rare' ? 0.7 : card?.rarity === 'uncommon' ? 0.5 : 0.35

/** Cuánto se celebra: una única, como una mítica. */
export const arrivalHonour = (card: Pick<CardDefinition, 'rarity' | 'unique'> | undefined, commander: boolean): Honour => (commander || card?.unique ? 'mythic' : card?.rarity === 'mythic' || card?.rarity === 'rare' || card?.rarity === 'uncommon' ? card.rarity : 'plain')

/** Viste los trozos y el cascote con la losa que tienen debajo. */
const dressFloor = (cast: readonly Actor[], slab: Mesh | undefined, turn: number) => {
  const floor = (slab && floorOf(slab, turn)) ?? BARE_FLOOR
  for (const actor of cast) if (actor.kind === 'slab' || (actor.kind === 'solid' && actor.part.made?.floor)) actor.material.userData.knobs.setFloor(floor)
}
/** Lo que dura un estallido después de pegar, en duraciones de la entrada. Con más, los cascotes seguían volando delante de la ilustración. */
const SETTLES = 0.66

interface ArrivalSceneProps {
  /** Clave del suceso: con ella comparte reloj con la ficha. */
  readonly id: string
  readonly people: FactionId
  readonly cell: Position
  readonly mine: boolean
  readonly flipped?: boolean
  readonly weight: number
  readonly honour?: Honour
  /** Llega con Impulso. */
  readonly haste?: boolean
  readonly durationMs: number
  readonly elevation?: number
}
export function ArrivalScene({ id, people, cell, mine, flipped = false, weight, honour = 'plain', haste = false, durationMs, elevation = 0 }: ArrivalSceneProps) {
  const root = useRef<Group>(null), square = useRef<Group>(null)
  /** La losa de debajo y cuánto gira la escena sobre ella. Se busca una vez: recorrer la mesa entera en cada fotograma se notaba. */
  const ground = useRef<{ readonly slab: Mesh | undefined; readonly turn: number } | undefined>(undefined)
  const cast = useMemo(() => castOf(partsOf(people, honour, haste), PEOPLE_STRIKE[people].own), [people, honour, haste])
  // Son objetos hechos a mano y R3F no libera lo que entra por <primitive>. Las formas no se sueltan: las comparten todas las entradas.
  useEffect(() => () => dismiss(cast), [cast])
  useEffect(() => () => { if (ground.current?.slab) ground.current.slab.renderOrder = 0; ground.current = undefined }, [cell.x, cell.y])
  const cue = useMemo(() => arrivalCue(cell, mine, flipped), [cell, mine, flipped])
  const path = useMemo(() => (t: number) => arrivalMotion(people, t, false, cue), [people, cue])
  const groups = useMemo(() => [cast.filter(({ part }) => !part.squared), cast.filter(({ part }) => part.squared)] as const, [cast])
  const x = gridToWorldX(cell.x), z = gridToWorldZ(cell.y)
  useFrame(({ camera, scene }) => {
    const node = root.current, flat = square.current
    if (!node?.parent || !flat) return
    const t = (performance.now() - arrivalStart(id)) / Math.max(1, durationMs)
    node.visible = flat.visible = t < ARRIVAL_END
    if (!node.visible) { if (ground.current?.slab) ground.current.slab.renderOrder = 0; return }
    node.parent.worldToLocal(eye.copy(camera.position))
    const angle = Math.atan2(eye.x - x, eye.z - z)
    if (!ground.current) {
      const slab = slabUnder(scene, cell)
      if (slab) slab.renderOrder = SLAB_FIRST
      // Trampillas y fosas van a escuadra con la casilla: el giro hacia la cámara, redondeado a cuartos de vuelta.
      ground.current = { slab, turn: Math.round(angle / (Math.PI / 2)) * (Math.PI / 2) }
    }
    const { slab, turn } = ground.current, now: SetCue = { ...cue, card: path(t), path }
    dressFloor(cast, slab, turn)
    orient(flat, turn, camera)
    stage(groups[1], t, now)
    orient(node, angle, camera)
    stage(groups[0], t, now)
  })
  const spot3: [number, number, number] = [x, 0.15 - FOOT + elevation, z]
  return <>
    <group ref={root} name="entrada-de-pueblo" userData={{ people }} position={spot3}>
      {groups[0].flatMap(bodiesOf).map((mesh) => <primitive key={mesh.uuid} object={mesh} />)}
    </group>
    <group ref={square} name="entrada-a-escuadra" position={spot3}>
      {groups[1].flatMap(bodiesOf).map((mesh) => <primitive key={mesh.uuid} object={mesh} />)}
    </group>
    <StrikePeople.Provider value={people}>
      <group position={[0, elevation, 0]}>
        {ARRIVAL_SETS[people].bursts.map(({ element, shape = 'burst', at = ARRIVAL_LANDING, from = 0, until = at + SETTLES, weight: heft, strength = 0.75, flash = 0.3 }, index) =>
          <ElementStrike key={index} element={element} shape={shape} from={[x, z]} to={[x, z]} durationMs={durationMs * until} delay={from / until} hitAt={(at - from) / (until - from)}
            weight={heft * (0.7 + 0.45 * weight)} strength={strength} flash={flash} />)}
      </group>
    </StrikePeople.Provider>
  </>
}

interface Entry extends Omit<ArrivalSceneProps, 'flipped'> { readonly id: string }
/** Quién llega a la mesa con escena propia: las unidades. Las estructuras se construyen y el aura del Vacío solo avisa de la que viene detrás. */
export const arrivalPeople = (event: AnimationEvent | undefined, cardId: string | undefined): FactionId | undefined => {
  if (event?.type !== 'summon' || !event.to || event.effectId === 'commander-void-aura') return undefined
  const card = cardId ? CARD_BY_ID[cardId] : undefined
  return card?.type === 'structure' ? undefined : card?.faction ?? event.faction
}

/** Las entradas en marcha: cada una sigue hasta recogerse aunque ya haya empezado otra. */
export function Arrivals({ event, board, localPlayerId, elevationAt, reducedMotion }: {
  readonly event?: AnimationEvent
  readonly board: readonly BoardPiece[]
  readonly localPlayerId: PlayerId
  readonly elevationAt?: (position: Position) => number
  readonly reducedMotion: boolean
}) {
  const { entries, append } = useTransientEntries<Entry>(5200)
  const latest = useRef({ board, elevationAt })
  useEffect(() => { latest.current = { board, elevationAt } }, [board, elevationAt])
  useEffect(() => {
    if (reducedMotion || !event?.to) return
    const piece = latest.current.board.find((candidate) => candidate.instanceId === event.targetId)
    const cardId = piece?.cardId ?? event.cardId, people = arrivalPeople(event, cardId), card = cardId ? CARD_BY_ID[cardId] : undefined
    if (!people) return
    append({
      id: event.id, people, cell: event.to, mine: (piece?.owner ?? event.actorId) === localPlayerId, durationMs: event.durationMs,
      weight: arrivalWeight(card, Boolean(piece?.commander)), honour: arrivalHonour(card, Boolean(piece?.commander)), haste: Boolean(card?.keywords.includes('impulse')), elevation: latest.current.elevationAt?.(event.to) ?? 0,
    })
  }, [event, localPlayerId, reducedMotion, append])
  return <>{entries.map((entry) => <ArrivalScene key={entry.id} {...entry} flipped={localPlayerId === 'ai'} />)}</>
}
