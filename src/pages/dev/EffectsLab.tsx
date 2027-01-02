import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { DoubleSide, TextureLoader, SRGBColorSpace, type Group } from 'three'
import { arrivalCue, arrivalHonour, arrivalRehearsal, ArrivalScene, arrivalWeight, poseBody } from '../../battle/ArrivalScene'
import { arrivalMotion, arrivalStart } from '../../battle/arrivalMotion'
import { CARD_FACE_HEIGHT, CARD_FACE_WIDTH, CARD_SCALE, CARD_STAND_RISE, CARD_STAND_TILT } from '../../battle/cardStandee'
import { BLOW_MARKS, ELEMENTS } from '../../battle/elements'
import { elementWarmup, peopleWarmup } from '../../battle/ElementStrike'
import { EventEffects } from '../../battle/EventEffects'
import type { CastImpact } from '../../battle/castImpact'
import { SPECTACLE_SPELLS, type SpectacleId } from '../../battle/emblematicSpells'
import { FIREWORK_SPELL } from '../../battle/aidFx'
import { AidMoments, aidRehearsal, HitMoments, hitRehearsal, matterRehearsal, traitRehearsal } from '../../battle/Moments'
import { spectacleRehearsal, SpellSpectacles } from '../../battle/SpellSpectacle'
import { useTraitFx } from '../../battle/traitFx'
import { spotlightFor, type CombatExchange, type Spotlight } from '../../battle/presentation'
import { BATTLE_CARD_BY_ID as CARD_BY_ID, COMMANDER_BY_ID, COMMANDERS, FACTIONS, type AnimationEvent, type MatchState } from '../../game'
import { gridToWorldX as boardX, gridToWorldZ as boardZ, TILE_SIZE } from '../../battle/grid/gridCoordinates'
import { useThreshold } from '../../layout/thresholdStore'
import { withBase } from '../../utils/assets'
import { CastSpotlight } from '../battle/CastSpotlight'
import { CombatDuel } from '../battle/CombatDuel'
import { StrikeStage } from '../battle/StrikeStage'

/**
 * Banco de pruebas de los efectos. Solo existe en desarrollo (ver App.tsx): no
 * se publica. Enseña el duelo y la mesa de verdad con cartas puestas a mano,
 * para revisar y fotografiar cada efecto sin jugar una partida hasta que salga.
 * Se maneja desde `window.efectos`.
 */
interface Scene {
  readonly id: number
  readonly exchange?: CombatExchange
  readonly spotlight?: Spotlight
  readonly event?: AnimationEvent
  readonly all?: boolean
  readonly impact?: CastImpact
  readonly pieces?: readonly { readonly cardId: string; readonly x: number; readonly y: number }[]
  readonly arrivals?: { readonly list: readonly Arriving[]; readonly durationMs: number }
}
interface Arriving { readonly cardId: string; readonly x: number; readonly y: number; readonly rival?: boolean }

declare global {
  interface Window {
    efectos?: {
      duelo: (attacker: string, defender: string, options?: { readonly strikeMs?: number; readonly counterMs?: number; readonly phase?: 'intro' | 'clash'; readonly damage?: number }) => void
      /** Carta o comandante que se presenta; `objetivo` es una carta o un Nexo («ai-nexus»). */
      hechizo: (sourceId: string, objetivo?: string, rival?: boolean) => void
      /** Sin suceso solo pone las fichas: así las ilustraciones están cargadas cuando empieza el efecto. */
      mesa: (event: AnimationEvent | undefined, pieces: NonNullable<Scene['pieces']>, impact?: CastImpact) => void
      /** Varias cartas llegando a la vez, tan despacio como se pida, con la cámara de la partida. */
      llegadas: (list: readonly Arriving[], durationMs?: number) => void
      /** Dibuja a la vez los programas de todos los elementos, golpes y pueblos: si uno no compila, el navegador lo dice. */
      todos: () => void
      /** Ensaya estos golpes como al abrir una partida (ver strikeWarmup.ts). */
      ensaya: (sourceIds: readonly string[]) => void
      nada: () => void
    }
  }
}

const side = (cardId: string, owner: 'player' | 'ai', damage: number) => {
  const card = CARD_BY_ID[cardId]!
  const life = card.health ?? card.resistance ?? 4
  return { id: `${owner}-${cardId}`, cardId, name: card.name, owner, damage, destroyed: false, absorbed: 0, triggered: [], health: { before: life, after: Math.max(1, life - damage) }, attack: card.attack } as const
}

function Look() {
  const camera = useThree((state) => state.camera)
  useLayoutEffect(() => { camera.lookAt(0, 0.2, 0.2); camera.updateMatrixWorld() }, [camera])
  return null
}

function Piece({ cardId, x, y }: { readonly cardId: string; readonly x: number; readonly y: number }) {
  // Sin `useLoader`: al suspender, el lienzo entero desaparecía mientras cargaba la ilustración.
  const texture = useMemo(() => { const made = new TextureLoader().load(withBase(CARD_BY_ID[cardId]!.art.webp)); made.colorSpace = SRGBColorSpace; return made }, [cardId])
  return <mesh position={[boardX(x), 0.62, boardZ(y)]} rotation={[-0.5, 0, 0]}><planeGeometry args={[0.72, 0.98]} /><meshBasicMaterial map={texture} side={DoubleSide} /></mesh>
}

/** La ficha de verdad hace lo mismo en `BoardCard`: aquí va sola, sin partida. */
function Arrival({ id, cardId, x, y, rival = false, durationMs }: Arriving & { readonly id: string; readonly durationMs: number }) {
  const card = CARD_BY_ID[cardId]!
  const body = useRef<Group>(null), face = useRef<Group>(null)
  const cue = useMemo(() => arrivalCue({ x, y }, !rival, false), [x, y, rival])
  const texture = useMemo(() => { const made = new TextureLoader().load(withBase(card.art.webp)); made.colorSpace = SRGBColorSpace; return made }, [card])
  useFrame(({ camera }) => {
    if (!body.current || !face.current) return
    const pose = arrivalMotion(card.faction, Math.min(1, (performance.now() - arrivalStart(id)) / durationMs), false, cue)
    const angle = Math.atan2(camera.position.x - boardX(x), camera.position.z - boardZ(y))
    body.current.visible = pose.visible
    poseBody(body.current, pose, angle)
    face.current.rotation.y = angle
  })
  return <>
    <group position={[boardX(x), 0.15, boardZ(y)]}><group ref={body}><group ref={face}>
      <group position={[0, CARD_STAND_RISE, 0]} scale={CARD_SCALE} rotation={[CARD_STAND_TILT, 0, 0]}><mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[CARD_FACE_WIDTH, CARD_FACE_HEIGHT]} /><meshStandardMaterial map={texture} emissiveMap={texture} emissive="#ffffff" emissiveIntensity={0.72} roughness={0.62} side={DoubleSide} />
      </mesh></group>
    </group></group></group>
    <ArrivalScene id={id} people={card.faction} cell={{ x, y }} mine={!rival} weight={arrivalWeight(card, false)} honour={arrivalHonour(card, false)} haste={card.keywords.includes('impulse')} durationMs={durationMs} />
  </>
}

/** Un programa roto solo avisa al dibujarse, no al prepararse. */
function Everything() {
  const gl = useThree((state) => state.gl)
  const keepers = useMemo(() => {
    const peoples = FACTIONS.map((faction) => faction.id)
    return [...elementWarmup([...ELEMENTS, ...BLOW_MARKS]), ...peopleWarmup(peoples), ...peoples.flatMap(arrivalRehearsal).flatMap((make) => make()), ...matterRehearsal([['duna', ['sand']], ['void', ['fire']]]).flatMap((make) => make()), ...aidRehearsal(peoples, [FIREWORK_SPELL]).flatMap((make) => make()), ...hitRehearsal(['flesh', 'machine', 'crystal', 'stone', 'plant', 'spirit', 'goblin']).flatMap((make) => make()), ...traitRehearsal(Object.keys(CARD_BY_ID)).flatMap((make) => make()), ...(Object.keys(SPECTACLE_SPELLS) as SpectacleId[]).flatMap(spectacleRehearsal).flatMap((make) => make())]
      .map((keeper) => { const copy = keeper.clone(); copy.frustumCulled = false; return copy })
  }, [])
  const frames = useRef(0)
  useFrame(() => {
    frames.current += 1
    if (frames.current === 4) document.body.dataset.programas = String(gl.info.programs?.length ?? 0)
  })
  return <>{keepers.map((keeper, index) => <primitive key={index} object={keeper} />)}</>
}

const NO_PIECES: MatchState['board'] = []
const DECKS = { player: 'fury', ai: 'arcane' } as const
export function EffectsLab() {
  const [scene, setScene] = useState<Scene>({ id: 0 })
  const [sources, setSources] = useState<readonly string[]>()
  useEffect(() => {
    let id = 0
    window.efectos = {
      duelo: (attacker, defender, { strikeMs = 570, counterMs, phase = 'clash', damage = 0 } = {}) => {
        // La presentación y el golpe son el mismo duelo: con otra clave las cartas volverían a entrar.
        if (phase === 'intro') id += 1
        setScene({ id, exchange: { key: `lab-${id}`, phase, attacker: side(attacker, 'player', 0), defender: side(defender, 'ai', damage), timing: { strikeMs, counterMs } } })
      },
      hechizo: (sourceId, objetivo, rival) => {
        id += 1
        const commander = COMMANDER_BY_ID[sourceId]
        const kind = commander ? 'power' : CARD_BY_ID[sourceId]?.type === 'structure' ? 'structure' : 'spell'
        const spotlight = spotlightFor({ id: `lab-${id}`, type: 'spell', durationMs: 600, actorId: rival ? 'ai' : 'player', cardId: commander ? undefined : sourceId, cast: { kind, sourceId },
          ...(objetivo?.endsWith('-nexus') ? { targetId: objetivo } : { targetCardId: objetivo }) } as AnimationEvent, {} as MatchState, 'player', { pace: 'normal' })
        setScene({ id, spotlight })
      },
      mesa: (event, pieces, impact) => { id += 1; setScene({ id, event: event && { ...event, id: `lab-${id}` }, pieces, impact }) },
      llegadas: (list, durationMs = 6000) => { id += 1; setScene({ id, arrivals: { list, durationMs } }) },
      todos: () => { id += 1; setScene({ id, all: true }) },
      ensaya: (sourceIds) => { useThreshold.setState({ ready: true }); setSources(sourceIds) },
      nada: () => { id += 1; setScene({ id }) },
    }
    document.body.dataset.efectos = 'listo'
    return () => { window.efectos = undefined }
  }, [])
  const traits = useTraitFx(scene.exchange, 1)
  const [first, second] = COMMANDERS
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 500, background: '#2c3340' }}>
      {!scene.exchange && !scene.spotlight && <Canvas key={scene.arrivals ? 'partida' : 'banco'} shadows="percentage" camera={scene.arrivals ? { position: [0, 6.7, 8.8], fov: 44 } : { position: [0, 7.4, 7.4], fov: 38 }} gl={{ antialias: true }}>
        <Look />
        <color attach="background" args={['#3a3f4a']} />
        <ambientLight intensity={1.6} /><directionalLight position={[-7, 11, 6]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} />
        {Array.from({ length: 64 }, (_, index) => (
          // Losas con cuerpo y con su casilla apuntada: las entradas las rompen y abren huecos en ellas.
          <mesh key={index} position={[boardX(index % 8), (scene.arrivals ? 0.103 : 0.15) - 0.1, boardZ(Math.floor(index / 8))]} userData={{ cell: { x: index % 8, y: Math.floor(index / 8) } }} receiveShadow>
            <boxGeometry args={[TILE_SIZE, 0.2, TILE_SIZE]} /><meshStandardMaterial color={(index + Math.floor(index / 8)) % 2 ? '#7d776c' : '#918a7d'} roughness={0.9} />
          </mesh>
        ))}
        {scene.pieces?.map((piece) => <Piece key={`${piece.cardId}-${piece.x}-${piece.y}`} {...piece} />)}
        {scene.arrivals?.list.map((arriving, index) => <Arrival key={`${scene.id}-${index}`} id={`lab-${scene.id}-${index}`} {...arriving} durationMs={scene.arrivals!.durationMs} />)}
        {scene.all && <Everything />}
        {scene.event && <EventEffects key={scene.id} event={scene.event} impact={scene.impact} reducedMotion={false} />}
        <HitMoments event={scene.event} reducedMotion={false} />
        <AidMoments event={scene.event} impact={scene.impact} decks={DECKS} localPlayerId="player" reducedMotion={false} />
        <SpellSpectacles event={scene.event} impact={scene.impact} board={NO_PIECES} localPlayerId="player" reducedMotion={false} />
      </Canvas>}
      <div data-strike-frame="duel" style={{ position: 'absolute', inset: '70px 0 120px' }}>
        {scene.exchange && <CombatDuel exchange={scene.exchange} me="player" commanderIds={{ player: first!.id, ai: second!.id }} nexusHealth={{ player: 25, ai: 25 }} holding={false} reducedMotion={false} onSkip={() => undefined} />}
        <StrikeStage exchange={scene.exchange} traits={traits} spotlight={scene.spotlight} lowQuality={false} sources={sources} />
      </div>
      {scene.spotlight && <CastSpotlight key={scene.id} spotlight={scene.spotlight} me="player" reducedMotion={false} onDismiss={() => undefined} />}
    </div>
  )
}
