import { EffectGlow } from './EffectGlow'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, useState, type ReactNode } from 'react'
import { AdditiveBlending, DoubleSide, MathUtils } from 'three'
import type { Group, Mesh, MeshBasicMaterial, PointLight, Sprite } from 'three'
import type { AnimationEvent, FactionId, Position } from '../game'
import { BATTLE_CARD_BY_ID as CARD_BY_ID, COMMANDER_BY_ID } from '../game'
import {
  gridToWorldX as boardX,
  gridToWorldZ as boardZ,
  NEXUS_WORLD as NEXUS_POSITION,
} from './grid/gridCoordinates'
import { glowTexture, type GlowTint } from './textures'
import { RitualSeal } from './RitualSeal'
import { AttackTrail } from './AttackTrail'
import { AttackStrike } from './AttackStrike'
import { attackWeight } from './attackStyle'
import { EffectStrike } from './EffectStrike'
import { ELEMENT_LOOK } from './elementShaders'
import { assignedEffect, fallsFromSky, isElement } from './elements'
import { STRUCTURE_STRIKE_LEAD } from './eventTiming'
import { DeathFlourish, HitSpill } from './CreatureReactions'
import { StepRipple } from './BattleSkies'
import { RarityArrival } from './RarityArrival'
import { Blessing, DrawCards, HealingLight, PushWave } from './SpellStyles'
import { spellKindFor } from './spellStyle'
import { FactionSignature } from './FactionSignature'
import { PowerEmblem } from './PowerEmblem'
import { emblematicSpell, spectacleOf } from './emblematicSpells'
import { SpellChoreography } from './SpellChoreography'
import { spellChoreography } from './spellScene'
import type { CastImpact } from './castImpact'
import { ARRIVAL_LANDING } from './arrivalMotion'
import { arrivalPeople } from './ArrivalScene'
import { ImpactDebris, materialOf } from './ImpactDebris'
import { CommanderPulse, EssenceStream, ForcedPushWake, GuardDeflection, UniqueArrival } from './BattleAccents'
import {
  AreaWaveRing,
  ArmorDome,
  BarrierShatter,
  ChallengeFrostSpark,
  ContagionSpores,
  CounterWarnFlash,
  DeflectSpark,
  DuelLink,
  GraveSmoke,
  HasteRing,
  LethalSigilMark,
  PierceBeam,
  RareDrawSparkle,
  SilenceCloseRings,
  SpellFlashLight,
} from './CombatVisualEffects'

/** Color y textura de brillo por facción — a juego con `accentColor` en `factions.ts`. */
const FACTION_TONE: Readonly<Record<FactionId, { readonly color: string; readonly glow: GlowTint }>> = {
  fury: { color: '#ff8a3d', glow: 'ember' },
  arcane: { color: '#79c8ff', glow: 'arcane' },
  nature: { color: '#a7db67', glow: 'nature' },
  order: { color: '#f2cf68', glow: 'gold' },
  shadow: { color: '#b98ee0', glow: 'shadow' },
  void: { color: '#c775ff', glow: 'void' },
  duna: { color: '#ffd76a', glow: 'gold' },
  fimbul: { color: '#d8a944', glow: 'ember' },
  samsara: { color: '#ffd27a', glow: 'ember' },
  jade: { color: '#f2c14e', glow: 'ember' },
  olimpo: { color: '#cf9b3f', glow: 'ember' },
  sol: { color: '#f5c33b', glow: 'ember' },
  bestiario: { color: '#c9932e', glow: 'ember' },
  plaga: { color: '#b8481f', glow: 'ember' },
  marea: { color: '#2f8f9d', glow: 'arcane' },
  forja: { color: '#ffb347', glow: 'ember' },
  goblins: { color: '#ffd34d', glow: 'ember' },
  tercios: { color: '#d9b775', glow: 'gold' },
  corsarios: { color: '#85e6bd', glow: 'arcane' },
  hongos: { color: '#a7e9e1', glow: 'nature' },
  enanos: { color: '#efb46d', glow: 'gold' },
  centauros: { color: '#e7c885', glow: 'gold' },
  minotauros: { color: '#e5ad69', glow: 'ember' },
  orcos: { color: '#e2703a', glow: 'ember' },
  kalevala: { color: '#dfa448', glow: 'arcane' },
  colosos: { color: '#f0b45a', glow: 'nature' },
  alba: { color: '#f4c96b', glow: 'gold' },
  grillete: { color: '#c9414a', glow: 'shadow' },

  genios: { color: '#55d5d0', glow: 'arcane' },
  licantropos: { color: '#b98ee0', glow: 'shadow' },
}

/**
 * Deduce el tono cromático del efecto. Con la facción real del evento (solo
 * disponible al invocar, ver `AnimationEvent.faction`) el color es exacto;
 * para el resto de eventos (ataques, impactos...) se mantiene el heurístico
 * por palabras clave del `effectId` de antes — un cubo de 4 tonos que, para
 * lo que hace (aproximar sin datos mejores), sigue sirviendo.
 */
const toneOf = (effectId?: string, faction?: FactionId): string => {
  if (faction) return FACTION_TONE[faction].color
  const id = effectId ?? ''
  if (/(frost|ice|glacial|freeze|escarcha)/.test(id)) return '#a8ecff'
  if (/(fire|ember|fury|magma|caldera|ash|forge|rage|cinder|slag|basalt|siege|eruption|volcanic|heat)/.test(id)) return '#ff8a3d'
  if (/(arcane|rune|crystal|comet|glyph|time|mirror|astral|water|azur|library|portal|horizon|prism)/.test(id)) return '#79c8ff'
  return '#e9c474'
}

const glowFor = (tone: string): ReturnType<typeof glowTexture> => {
  const byFaction = Object.values(FACTION_TONE).find((entry) => entry.color === tone)
  if (byFaction) return glowTexture(byFaction.glow)
  return tone === '#ff8a3d' ? glowTexture('ember') : tone === '#e9c474' ? glowTexture('gold') : glowTexture('arcane')
}

interface TimedProps {
  readonly durationMs: number
  readonly reducedMotion: boolean
}

const useProgress = ({ durationMs, reducedMotion }: TimedProps) => {
  const start = useRef<number | null>(null)
  const progress = useRef(reducedMotion ? 1 : 0)
  useFrame(() => {
    if (reducedMotion) return
    if (start.current === null) start.current = performance.now()
    progress.current = MathUtils.clamp((performance.now() - start.current) / Math.max(1, durationMs), 0, 1)
  })
  return progress
}

/** El trazado aparece en el suelo y levanta motas: el arte queda despejado. */
function SummonRitual({ cell, tone, timing, faction }: { cell: Position; tone: string; timing: TimedProps; faction?: FactionId }) {
  const progress = useProgress(timing)
  const particles = useRef<Group>(null)
  const light = useRef<PointLight>(null)
  const texture = useMemo(() => glowFor(tone), [tone])
  useFrame(() => {
    const value = progress.current
    const fade = Math.sin(value * Math.PI)
    if (light.current) light.current.intensity = fade * 2.5
    particles.current?.children.forEach((particle, index) => {
      const angle = index * 2.39996 + value * 0.28
      const radius = 0.32 + (index % 3) * 0.12
      particle.position.set(Math.cos(angle) * radius, value * (0.7 + (index % 4) * 0.16), Math.sin(angle) * radius)
      particle.scale.setScalar((0.045 + (index % 3) * 0.012) * fade)
      ;(particle as Sprite).material.opacity = fade * 0.8
    })
  })
  if (timing.reducedMotion) return null
  return (
    <>
    <RitualSeal cell={cell} tone={tone} faction={faction} durationMs={timing.durationMs} reducedMotion={timing.reducedMotion} />
    <group position={[boardX(cell.x), 0, boardZ(cell.y)]}>
      <group ref={particles}>{Array.from({ length: 12 }, (_, index) => <sprite key={index}>
        <spriteMaterial map={texture} color={tone} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} />
      </sprite>)}</group>
      <EffectGlow ref={light} position={[0, 0.6, 0]} color={tone} intensity={0} distance={2.5} decay={2} />
    </group>
    </>
  )
}

/** Direcciones fijas del polvo: aleatorias cambiarían en cada render y temblarían. */
const DUST = Array.from({ length: 16 }, (_, index) => {
  const angle = (index / 16) * Math.PI * 2 + (index % 2) * 0.2
  return { x: Math.cos(angle), z: Math.sin(angle), reach: 0.75 + (index % 3) * 0.22, rise: 0.18 + (index % 4) * 0.07 }
})

/**
 * Aterrizaje de una unidad: onda en el suelo, polvo que se abre en corona,
 * columna de luz de su facción y un destello corto. Todo arranca en
 * `ARRIVAL_LANDING`, el instante en que la pieza toca la losa; antes de eso
 * solo se ve la caída, para que el golpe se sienta como consecuencia de ella.
 */
function LandingShock({ cell, tone, timing, heavy }: { cell: Position; tone: string; timing: TimedProps; heavy: boolean }) {
  const progress = useProgress(timing)
  const ring = useRef<Mesh>(null)
  const ring2 = useRef<Mesh>(null)
  const pillar = useRef<Mesh>(null)
  const dust = useRef<Group>(null)
  const light = useRef<PointLight>(null)
  const glow = useMemo(() => glowFor(tone), [tone])
  const dustTexture = useMemo(() => glowTexture('gold'), [])
  const size = heavy ? 1.35 : 1
  useFrame(() => {
    const local = (progress.current - ARRIVAL_LANDING) / (1 - ARRIVAL_LANDING)
    const on = local >= 0 && local <= 1
    const value = MathUtils.clamp(local, 0, 1)
    const fade = 1 - value
    if (ring.current) {
      ring.current.visible = on
      ring.current.scale.setScalar((0.3 + Math.pow(value, 0.6) * 2.1) * size)
      ;(ring.current.material as MeshBasicMaterial).opacity = fade * fade * 0.95
    }
    if (ring2.current) {
      ring2.current.visible = on && value > 0.08
      ring2.current.scale.setScalar((0.2 + Math.pow(Math.max(0, value - 0.08), 0.7) * 1.4) * size)
      ;(ring2.current.material as MeshBasicMaterial).opacity = fade * 0.6
    }
    if (pillar.current) {
      pillar.current.visible = on
      pillar.current.scale.set(1 - value * 0.6, 0.4 + value * 1.6, 1 - value * 0.6)
      ;(pillar.current.material as MeshBasicMaterial).opacity = Math.pow(fade, 2.5) * 0.55
    }
    if (light.current) light.current.intensity = on ? Math.pow(fade, 3) * (heavy ? 7 : 5) : 0
    dust.current?.children.forEach((puff, index) => {
      const spec = DUST[index]!
      const reach = Math.pow(value, 0.45) * spec.reach * size
      puff.visible = on
      puff.position.set(spec.x * reach, 0.05 + spec.rise * Math.sin(value * Math.PI * 0.8), spec.z * reach)
      puff.scale.setScalar((0.16 + value * 0.32) * size)
      ;(puff as Sprite).material.opacity = fade * 0.55
    })
  })
  if (timing.reducedMotion) return null
  return (
    <group position={[boardX(cell.x), 0.14, boardZ(cell.y)]}>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.36, 0.46, 48]} />
        <meshBasicMaterial color={tone} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
      </mesh>
      <mesh ref={ring2} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.4, 0.44, 48]} />
        <meshBasicMaterial color="#fff4d8" transparent opacity={0} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
      </mesh>
      <mesh ref={pillar} position={[0, 0.7, 0]} visible={false}>
        <cylinderGeometry args={[0.32, 0.42, 1.4, 24, 1, true]} />
        <meshBasicMaterial color={tone} map={glow} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
      </mesh>
      <group ref={dust}>
        {DUST.map((_, index) => (
          <sprite key={index} visible={false}>
            <spriteMaterial map={dustTexture} color="#b7a588" transparent opacity={0} depthWrite={false} />
          </sprite>
        ))}
      </group>
      <EffectGlow ref={light} position={[0, 0.45, 0]} color={tone} intensity={0} distance={3.4} decay={2} />
    </group>
  )
}

/**
 * Estallido de impacto: anillo expansivo, chispas y golpe de luz.
 *
 * `power` (0-1) escala la intensidad de forma continua según la cantidad de
 * daño (ver `powerFor` en el switch de abajo) — antes era un booleano `big`
 * que solo distinguía "4 de daño o más" del resto, así que la inmensa
 * mayoría de los golpes (la mayoría de las unidades pegan 1-3) se veían
 * SIEMPRE con la versión mínima, indistinguible entre un rasguño y un golpe
 * decente. Ahora todo golpe se nota un poco más, y uno grande de verdad
 * sigue destacando por encima.
 */
function ImpactBurst({ cell, tone, timing, power = 0 }: { cell: readonly [number, number]; tone: string; timing: TimedProps; power?: number }) {
  const progress = useProgress(timing)
  const ring = useRef<Mesh>(null)
  const sparks = useRef<Group>(null)
  const light = useRef<PointLight>(null)
  const texture = useMemo(() => glowFor(tone), [tone])
  const sparkCount = 7 + Math.round(power * 3)
  const directions = useMemo(
    () =>
      Array.from({ length: sparkCount }, (_, index) => {
        const angle = (index / sparkCount) * Math.PI * 2 + 0.4
        return [Math.cos(angle), 0.5 + (index % 3) * 0.28, Math.sin(angle)] as const
      }),
    [sparkCount],
  )
  useFrame(() => {
    const value = progress.current
    const fade = 1 - value
    if (ring.current) {
      ring.current.scale.setScalar(0.25 + value * (1.6 + power * 0.8))
      ;(ring.current.material as MeshBasicMaterial).opacity = fade * 0.9
    }
    // Un destello largo blanqueaba la ilustración: la energía queda en el
    // primer instante y después se leen los fragmentos y la recuperación.
    if (light.current) light.current.intensity = Math.pow(fade, 4) * (3.5 + power * 4)
    sparks.current?.children.forEach((spark, index) => {
      const direction = directions[index]!
      const reach = value * (1 + power * 0.6)
      spark.position.set(direction[0] * reach, direction[1] * reach * 0.8, direction[2] * reach)
      spark.scale.setScalar(Math.max(0.001, (1 - value) * (0.1 + power * 0.06)))
      ;(spark as Sprite).material.opacity = fade * fade * 0.8
    })
  })
  if (timing.reducedMotion) return null
  return (
    <group position={[cell[0], 0.16, cell[1]]}>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.3, 0.42, 36]} />
        <meshBasicMaterial color={tone} transparent opacity={0.9} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
      </mesh>
      <group ref={sparks}>
        {directions.map((_, index) => (
          <sprite key={index}>
            <spriteMaterial map={texture} transparent blending={AdditiveBlending} depthWrite={false} />
          </sprite>
        ))}
      </group>
      <EffectGlow ref={light} position={[0, 0.5, 0]} color={tone} intensity={0} distance={3.2} decay={2} />
    </group>
  )
}

/** Floración de hielo al congelar una unidad. */
function FreezeBloom({ cell, timing }: { cell: Position; timing: TimedProps }) {
  const progress = useProgress(timing)
  const group = useRef<Group>(null)
  useFrame(() => {
    const value = progress.current
    const grow = Math.min(1, value * 1.6)
    const fade = value > 0.7 ? (1 - value) / 0.3 : 1
    group.current?.children.forEach((child, index) => {
      child.scale.setScalar(Math.max(0.001, grow * (0.7 + (index % 3) * 0.2)))
      const material = (child as Mesh).material as MeshBasicMaterial
      material.opacity = 0.75 * fade
    })
  })
  if (timing.reducedMotion) return null
  const spikes = [0, 1, 2, 3, 4]
  return (
    <group ref={group} position={[boardX(cell.x), 0.1, boardZ(cell.y)]}>
      {spikes.map((index) => {
        const angle = (index / spikes.length) * Math.PI * 2
        return (
          <mesh key={index} position={[Math.cos(angle) * 0.32, 0.16, Math.sin(angle) * 0.32]} rotation={[Math.PI * 0.06 * Math.cos(angle), 0, Math.PI * 0.06 * Math.sin(angle)]}>
            <coneGeometry args={[0.09, 0.5, 5]} />
            <meshBasicMaterial color="#bdf1ff" transparent opacity={0.75} blending={AdditiveBlending} depthWrite={false} />
          </mesh>
        )
      })}
    </group>
  )
}

/** Ascuas que ascienden cuando una carta es destruida. */
function DestroyEmbers({ cell, tone, timing, cardId }: { cell: Position; tone: string; timing: TimedProps; cardId?: string }) {
  const progress = useProgress(timing)
  const group = useRef<Group>(null)
  const ring = useRef<Mesh>(null)
  const flash = useRef<PointLight>(null)
  const texture = useMemo(() => glowFor(tone), [tone])
  const material = materialOf(cardId)
  const physical = material === 'metal' || material === 'crystal'
  // Más pavesas y con reparto irregular: nueve en ángulos regulares se leían
  // como una fuente ordenada, no como algo que revienta.
  const seeds = useMemo(
    () => Array.from({ length: physical ? 7 : 16 }, (_, index) => {
      const angle = index * 2.399 + (index % 3) * 0.4
      const reach = 0.26 + (index % 5) * 0.12
      return {
        x: Math.cos(angle) * reach,
        z: Math.sin(angle) * reach,
        speed: 0.6 + (index % 4) * 0.34,
        size: 0.2 + (index % 3) * 0.09,
      }
    }),
    [physical],
  )
  useFrame(() => {
    const value = progress.current
    // Reparto hacia fuera muy rápido al principio y luego casi parado: es lo
    // que separa una explosión de un chorro constante.
    const burst = 1 - Math.pow(1 - value, 3)
    group.current?.children.forEach((child, index) => {
      const seed = seeds[index]!
      child.position.set(
        seed.x * (0.4 + burst * 2.1),
        0.18 + value * seed.speed * 1.5,
        seed.z * (0.4 + burst * 2.1),
      )
      child.scale.setScalar(Math.max(0.001, (1 - value) * seed.size))
    })
    if (ring.current) {
      // Onda de choque a ras de suelo: se abre y se apaga antes que las pavesas.
      const anillo = Math.min(1, value * 2.2)
      ring.current.scale.setScalar(0.3 + anillo * 2.6)
      ;(ring.current.material as MeshBasicMaterial).opacity = Math.max(0, 1 - anillo) * 0.7
    }
    // Destello: solo en el primer tercio, si no parece una hoguera encendida.
    // Un fogonazo de 22 blanqueaba la ilustración incluso con la cámara normal.
    if (flash.current) flash.current.intensity = Math.max(0, 1 - value * 3) * 8
  })
  if (timing.reducedMotion) return null
  return (
    <group position={[boardX(cell.x), 0, boardZ(cell.y)]}>
      <mesh ref={ring} position={[0, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.28, 0.42, 32]} />
        <meshBasicMaterial color={tone} transparent opacity={0.7} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
      </mesh>
      <EffectGlow ref={flash} position={[0, 0.5, 0]} color={tone} intensity={8} distance={4.2} decay={2} />
      <group ref={group}>
        {seeds.map((_, index) => (
          <sprite key={index}>
            <spriteMaterial map={texture} transparent opacity={physical ? 0.55 : 1} blending={AdditiveBlending} depthWrite={false} />
          </sprite>
        ))}
      </group>
    </group>
  )
}

interface EventEffectsProps {
  readonly event: AnimationEvent
  readonly reducedMotion: boolean
  /** A quién afectó la carta lanzada (ver castImpact): da los objetivos de los hechizos de área. */
  readonly impact?: CastImpact
}

/**
 * Traduce un AnimationEvent ya resuelto por el motor en su efecto visual.
 * Nunca decide reglas: solo representa lo que el motor ya decidió.
 */
/** Intensidad continua (0-1) del destello de impacto según el daño real repartido. */
const powerFor = (amount?: number): number => Math.max(0, Math.min(1, ((amount ?? 0) - 1) / 5))

/**
 * Plus de espectáculo por rareza de quien golpea. El propietario pidió que
 * cada rareza se sintiera distinta en cualquier acción: un golpe de una
 * mítica tiene que estallar más que el de una común aunque haga el mismo
 * daño. Se suma a la potencia por cantidad, que sigue mandando.
 */
const RARITY_POWER: Readonly<Record<string, number>> = { common: 0, uncommon: 0.15, rare: 0.4, mythic: 0.75 }
const rarityPower = (cardId?: string): number => RARITY_POWER[cardId ? CARD_BY_ID[cardId]?.rarity ?? 'common' : 'common'] ?? 0

/** Monta su contenido pasado un rato, con el reloj de la escena para que una pausa no lo adelante. */
function After({ ms, children }: { readonly ms: number; readonly children: ReactNode }) {
  const start = useRef<number | null>(null)
  const [due, setDue] = useState(false)
  useFrame(() => {
    if (due) return
    start.current ??= performance.now()
    if (performance.now() - start.current >= ms) setDue(true)
  })
  return due ? <>{children}</> : null
}

function EventBody({ event, reducedMotion, impact }: EventEffectsProps) {
  const timing: TimedProps = { durationMs: event.durationMs, reducedMotion }
  const factionTone = toneOf(event.effectId, event.faction ?? (event.cast?.kind === 'power' ? COMMANDER_BY_ID[event.cast.sourceId]?.faction : undefined))
  const tone = factionTone
  const card = event.cardId ? CARD_BY_ID[event.cardId] : undefined
  switch (event.type) {
    case 'summon':
      return event.to ? (
        <>
          {/* Las unidades llegan con la escena de su pueblo (ver ArrivalScene.tsx),
              que necesita el suelo despejado. Este círculo de siempre queda para lo
              que se construye y para el aura que avisa de quien viene detrás. */}
          {(reducedMotion || !arrivalPeople(event, event.cardId)) && <>
            <SummonRitual cell={event.to} tone={tone} timing={timing} faction={event.faction} />
            {/* Estela de la mano al tablero (V4): un rastro del color de la
                facción sale del lado de quien invoca y llega a la casilla. */}
            {!reducedMotion && event.actorId && NEXUS_POSITION[`${event.actorId}-nexus`] && (
              <AttackTrail from={NEXUS_POSITION[`${event.actorId}-nexus`]!} to={[boardX(event.to.x), boardZ(event.to.y)]}
                tone={tone} faction={event.faction} durationMs={event.durationMs * 0.5} melee={false} spell />
            )}
            <LandingShock cell={event.to} tone={tone} timing={timing} heavy={Boolean(event.cast) || card?.rarity === 'mythic'} />
            {!reducedMotion && <FactionSignature at={[boardX(event.to.x), boardZ(event.to.y)]} faction={event.faction} mode="summon" durationMs={event.durationMs} />}
          </>}
          {/* La rareza y el Impulso de una unidad van dentro de su escena. */}
          {card && !reducedMotion && !arrivalPeople(event, event.cardId) && <>
            <RarityArrival at={[boardX(event.to.x), boardZ(event.to.y)]} rarity={card.rarity} tone={tone} durationMs={event.durationMs} landing={ARRIVAL_LANDING} />
            {card.unique && <UniqueArrival at={[boardX(event.to.x), boardZ(event.to.y)]} tone={tone} durationMs={event.durationMs} />}
            {card.keywords.includes('impulse') && <HasteRing at={[boardX(event.to.x), boardZ(event.to.y)]} durationMs={event.durationMs * 0.7} />}
          </>}
        </>
      ) : null
    case 'attack': {
      if (reducedMotion) return null
      const target = event.targetId ? NEXUS_POSITION[event.targetId] : undefined
      const from: readonly [number, number] | undefined = event.from ? [boardX(event.from.x), boardZ(event.from.y)] : undefined
      const to: readonly [number, number] | undefined = event.to ? [boardX(event.to.x), boardZ(event.to.y)] : target
      const melee = card ? (card.range ?? 1) <= 1 : Boolean(from && to && Math.hypot(to[0] - from[0], to[1] - from[1]) < 1.9)
      if (!from || !to) return null
      const enemyNexusPos = event.actorId ? NEXUS_POSITION[`${event.actorId === 'player' ? 'ai' : 'player'}-nexus`] : undefined
      const pierceActive = Boolean(card?.keywords.includes('pierce') && enemyNexusPos && !event.targetId?.endsWith('-nexus'))
      return <>
        <DuelLink from={from} to={to} tone={tone} durationMs={event.durationMs} />
        {/* Cada carta golpea con lo suyo (ver attackStyle.ts y elements.ts). */}
        <AttackStrike card={card} melee={melee} faction={event.faction} from={from} to={to} tone={tone} durationMs={event.durationMs} weight={attackWeight(card?.attack)} />
        {event.faction === 'fimbul' && <ChallengeFrostSpark at={to} durationMs={event.durationMs} />}
        {pierceActive && enemyNexusPos && <PierceBeam from={to} nexus={enemyNexusPos} tone={tone} durationMs={event.durationMs} />}
      </>
    }
    case 'spell': {
      if (reducedMotion) return null
      const from: readonly [number, number] | undefined = event.from
        ? [boardX(event.from.x), boardZ(event.from.y)]
        : event.actorId ? NEXUS_POSITION[`${event.actorId}-nexus`] : undefined
      const to: readonly [number, number] | undefined = event.to
        ? [boardX(event.to.x), boardZ(event.to.y)]
        : event.targetId ? NEXUS_POSITION[event.targetId] : undefined
      if (to && (event.effectId === 'nexo-curacion' || event.effectId === 'vinculo-vital')) {
        return <>
          <HealingLight from={from ?? to} targets={[to]} tone="#a6ffbe" durationMs={event.durationMs} />
          {event.effectId === 'vinculo-vital' && from && <EssenceStream from={from} to={to} durationMs={event.durationMs} />}
        </>
      }
      // Los que barren la mesa traen su propia escena (ver SpellSpectacle.tsx): un golpe suelto encima sobraba.
      if (spectacleOf(event.cast?.sourceId)) return null
      // Cada hechizo con su propia animación (ver spellStyle.ts). Los
      // objetivos salen de lo que la carta cambió de verdad en el tablero.
      if (event.cast && from) {
        const scene = spellChoreography(event, impact)
        const aimed = scene?.sites.map(({ at }) => at) ?? []
        const castMs = event.durationMs
        const kind = spellKindFor(event.cast.sourceId, event.cast.kind)
        // Lo que hace daño o frena cae sobre cada pieza que de verdad lo sufrió,
        // hecho de lo que es la carta. Uno tras otro: a la vez, un barrido de
        // ocho objetivos era un fogonazo único y no se distinguía nada.
        const effect = assignedEffect(event.cast.sourceId)
        const people = event.faction ?? CARD_BY_ID[event.cast.sourceId]?.faction ?? COMMANDER_BY_ID[event.cast.sourceId]?.faction
        const struck = scene?.sites.filter((site) => site.tone === 'harm' || site.tone === 'control') ?? []
        const strikes = effect && event.cast.sourceId !== 'fuegos-de-artificio' && !(scene?.routes.length && kind === 'push')
          ? struck.map(({ at }, index) => <EffectStrike key={at.join(',')} effect={effect} people={people} sourceId={event.cast!.sourceId} from={from} to={at} tone={tone} durationMs={castMs}
              weight={struck.length > 1 ? 0.35 : 0.75} shape={fallsFromSky(effect, struck.length) ? 'sky' : 'travel'} delay={Math.min(0.3, index * 0.06)} />)
          : []
        if (emblematicSpell(event.cast.sourceId) || event.cast.sourceId === 'fuegos-de-artificio' || scene?.routes.length && kind === 'push') return <>{strikes}</>
        const props = { from, targets: aimed, tone, durationMs: castMs }
        // Curar, robar o mejorar se ve además del golpe; los otros ya son el golpe.
        const support = kind === 'heal' || kind === 'draw' || kind === 'blessing' || kind === 'push'
        if (strikes.length && !support) return <>{strikes}</>
        const helped = strikes.length ? { ...props, targets: scene!.sites.filter((site) => !struck.includes(site)).map(({ at }) => at) } : props
        if (strikes.length && helped.targets.length === 0) return <>{strikes}</>
        switch (kind) {
          // Curación con hilos de luz (V42): además de la columna, un hilo une
          // a quien cura con cada aliado sanado (como mucho cuatro).
          case 'heal': return <>
            {strikes}
            <HealingLight {...helped} />
            {helped.targets.slice(0, 4).map((target) => <EssenceStream key={target.join(',')} from={from} to={target} durationMs={castMs} />)}
          </>
          case 'draw': return <>{strikes}<DrawCards {...helped} /></>
          case 'blessing': return <>{strikes}<Blessing {...helped} /></>
          case 'push': return <>{strikes}<PushWave {...helped} /></>
          default: break
        }
      }
      // El viaje anuncia el lanzamiento; el impacto pertenece al evento de
      // daño ya resuelto, evitando que la víctima estalle antes del proyectil.
      return <>
        {to && <SpellFlashLight at={to} tone={tone} durationMs={event.durationMs} />}
        {to && (impact?.pieces.length ?? 0) >= 2 && <AreaWaveRing at={to} tone={tone} durationMs={event.durationMs} />}
        {to && event.effectId?.includes('silence') && <SilenceCloseRings at={to} durationMs={event.durationMs} />}
        {from && to ? <AttackTrail from={from} to={to} tone={tone} faction={event.faction} durationMs={event.durationMs} melee={false} spell /> : null}
      </>
    }
    case 'damage': {
      if (!event.to) return null
      // El golpe lleva el color de lo que lo da: la escarcha salpica azul aunque su pueblo sea dorado.
      const effect = assignedEffect(event.cardId)
      const tone = effect && isElement(effect) && !event.retaliation ? ELEMENT_LOOK[effect].mid : factionTone
      // Una torre dispara al empezar el turno sin suceso de ataque propio: su
      // disparo se ve aquí y el estallido espera a que llegue.
      const shot = !reducedMotion && effect && card?.type === 'structure' && event.from && !event.retaliation
        && (event.from.x !== event.to.x || event.from.y !== event.to.y) ? effect : undefined
      const burst = (
        <>
        <ImpactBurst cell={[boardX(event.to.x), boardZ(event.to.y)]} tone={tone} timing={timing} power={Math.min(1.6, powerFor(event.amount) + rarityPower(event.cardId))} />
        {!reducedMotion && <ImpactDebris at={[boardX(event.to.x), boardZ(event.to.y)]} cardId={event.targetCardId} durationMs={event.durationMs} />}
        {!reducedMotion && <FactionSignature at={[boardX(event.to.x), boardZ(event.to.y)]} faction={event.faction} mode="hit" durationMs={event.durationMs} />}
        {!reducedMotion && <HitSpill at={[boardX(event.to.x), boardZ(event.to.y)]} cardId={event.targetCardId} durationMs={event.durationMs} amount={event.amount ?? 1} />}
        {!reducedMotion && CARD_BY_ID[event.targetCardId ?? '']?.keywords.includes('guard') && <GuardDeflection at={[boardX(event.to.x), boardZ(event.to.y)]} durationMs={event.durationMs} />}
        {!reducedMotion && CARD_BY_ID[event.targetCardId ?? '']?.keywords.includes('guard') && <ArmorDome at={[boardX(event.to.x), boardZ(event.to.y)]} durationMs={event.durationMs} />}
        {!reducedMotion && (event.amount ?? 0) === 0 && <DeflectSpark at={[boardX(event.to.x), boardZ(event.to.y)]} durationMs={event.durationMs} />}
        {!reducedMotion && event.retaliation && <CounterWarnFlash at={[boardX(event.to.x), boardZ(event.to.y)]} durationMs={event.durationMs} />}
        {!reducedMotion && (event.effectId?.includes('plaga') || event.effectId?.includes('infect')) && <ContagionSpores at={[boardX(event.to.x), boardZ(event.to.y)]} durationMs={event.durationMs} />}
        {/* Contraataque visible (V26): quien defiende responde con lo suyo, el mismo
            mordisco o tajo con que atacaría. Toca casi al empezar porque el daño ya está puesto. */}
        {!reducedMotion && event.retaliation && event.from && <AttackStrike card={card?.attack === undefined ? undefined : card} melee faction={event.faction ?? card?.faction} hitAt={0.24}
          from={[boardX(event.from.x), boardZ(event.from.y)]} to={[boardX(event.to.x), boardZ(event.to.y)]}
          tone={tone} durationMs={event.durationMs} weight={attackWeight(card?.attack)}
        />}
        {!reducedMotion && event.effectId === 'goblin-petardazo' && event.from && <EffectStrike effect="bomb" people="goblins"
          from={[boardX(event.from.x), boardZ(event.from.y)]} to={[boardX(event.to.x), boardZ(event.to.y)]}
          tone="#ffb347" durationMs={event.durationMs} weight={0}
        />}
        </>
      )
      if (!shot || !event.from) return burst
      const style = { from: [boardX(event.from.x), boardZ(event.from.y)] as const, to: [boardX(event.to.x), boardZ(event.to.y)] as const, tone, durationMs: event.durationMs, weight: 0.3 }
      return <>
        <EffectStrike effect={shot} people={event.faction ?? card?.faction} shape={fallsFromSky(shot, 1) ? 'sky' : 'travel'} {...style} />
        <After ms={event.durationMs * STRUCTURE_STRIKE_LEAD}>{burst}</After>
      </>
    }
    case 'move':
      // Casillas vivas: al pisar la losa se levanta un anillo de polvo.
      return event.to && !reducedMotion
        ? <>
          <StepRipple at={[boardX(event.to.x), boardZ(event.to.y)]} tone={tone} durationMs={event.durationMs} />
          {event.effectId === 'forced-push' && (event.pushedRoutes ?? (event.from ? [{ from: event.from, to: event.to }] : [])).map((route) =>
            <ForcedPushWake key={`${route.from.x},${route.from.y}`} from={[boardX(route.from.x), boardZ(route.from.y)]}
              to={[boardX(route.to.x), boardZ(route.to.y)]} durationMs={event.durationMs} />)}
          {/* Retroceso (V17): al frenar, la ficha derrapa (polvo alargado a
              medio tramo final) y salta un chispazo donde se detiene. */}
          {event.effectId === 'forced-push' && (event.pushedRoutes ?? (event.from ? [{ from: event.from, to: event.to }] : [])).map((route) => <group key={`freno-${route.to.x},${route.to.y}`}>
            <StepRipple at={[boardX(route.to.x) * 0.75 + boardX(route.from.x) * 0.25, boardZ(route.to.y) * 0.75 + boardZ(route.from.y) * 0.25]} tone="#bfa57a" durationMs={event.durationMs * 0.9} />
            <ImpactBurst cell={[boardX(route.to.x), boardZ(route.to.y)]} tone="#ffb35c" timing={timing} />
          </group>)}
        </>
        : null
    case 'shield':
      return event.to ? <>
        <ImpactBurst cell={[boardX(event.to.x), boardZ(event.to.y)]} tone="#a8ecff" timing={timing} />
        {!reducedMotion && <GuardDeflection at={[boardX(event.to.x), boardZ(event.to.y)]} durationMs={event.durationMs} shielded />}
        {!reducedMotion && (event.amount ?? 0) < 0 && <BarrierShatter at={[boardX(event.to.x), boardZ(event.to.y)]} durationMs={event.durationMs} />}
      </> : null
    case 'freeze':
      return event.to ? <FreezeBloom cell={event.to} timing={timing} /> : null
    case 'destroy':
      return event.to ? <>
        <DestroyEmbers cell={event.to} tone={tone} timing={timing} cardId={event.cardId} />
        {!reducedMotion && <ImpactDebris at={[boardX(event.to.x), boardZ(event.to.y)]} cardId={event.cardId} durationMs={event.durationMs} destruction />}
        {!reducedMotion && <FactionSignature at={[boardX(event.to.x), boardZ(event.to.y)]} faction={card?.faction ?? event.faction} mode="death" durationMs={event.durationMs} />}
        {!reducedMotion && <DeathFlourish at={[boardX(event.to.x), boardZ(event.to.y)]} cardId={event.cardId} durationMs={event.durationMs} />}
        {!reducedMotion && <GraveSmoke at={[boardX(event.to.x), boardZ(event.to.y)]} tone={tone} durationMs={event.durationMs} />}
        {!reducedMotion && (card?.rarity === 'mythic' || card?.unique) && <LethalSigilMark at={[boardX(event.to.x), boardZ(event.to.y)]} tone={tone} durationMs={event.durationMs} />}
      </> : null
    case 'draw': {
      const deckPos = event.actorId ? NEXUS_POSITION[`${event.actorId}-nexus`] : undefined
      if (reducedMotion || !deckPos || (card?.rarity !== 'rare' && card?.rarity !== 'mythic')) return null
      return <RareDrawSparkle at={deckPos} rarity={card.rarity} durationMs={event.durationMs} />
    }
    case 'nexus-damage': {
      const at = event.targetId ? NEXUS_POSITION[event.targetId] : undefined
      const source = event.from ? [boardX(event.from.x), boardZ(event.from.y)] as const : undefined
      return at ? <>
        {/* El golpe lo cuenta el propio Nexo (`battle/nexus`): escudo, grietas y chispas salen de donde entra. */}
        {!reducedMotion && (event.amount ?? 0) < 0 && source && <EssenceStream from={source} to={at} durationMs={event.durationMs} />}
      </> : null
    }
    default:
      return null
  }
}

export function EventEffects(props: EventEffectsProps) {
  const { event, impact, reducedMotion } = props
  const faction = event.faction ?? (event.cast?.kind === 'power' ? COMMANDER_BY_ID[event.cast.sourceId]?.faction : CARD_BY_ID[event.cardId ?? '']?.faction)
  const commanderAt = event.actorId ? NEXUS_POSITION[`${event.actorId}-nexus`] : undefined
  return <>
    <EventBody {...props} />
    {/* Embestida con polvo (V14): la unidad con Impulso levanta polvo al
        arrancar y a medio camino de la carga. */}
    {!reducedMotion && event.type === 'attack' && event.from && event.to && CARD_BY_ID[event.cardId ?? '']?.keywords.includes('impulse') && <>
      <StepRipple at={[boardX(event.from.x), boardZ(event.from.y)]} tone="#c9b48a" durationMs={event.durationMs} />
      <StepRipple at={[(boardX(event.from.x) + boardX(event.to.x)) / 2, (boardZ(event.from.y) + boardZ(event.to.y)) / 2]} tone="#c9b48a" durationMs={event.durationMs * 0.8} />
    </>}
    {!reducedMotion && event.type === 'spell' && event.cast?.kind === 'power' && commanderAt && (
      <CommanderPulse at={commanderAt} tone={toneOf(event.effectId, faction)} durationMs={event.durationMs} faction={faction} />
    )}
    {!reducedMotion && event.type === 'spell' && event.cast?.kind === 'power' && commanderAt && faction && (
      <PowerEmblem at={commanderAt} faction={faction} durationMs={Math.max(event.durationMs, 1400)} />
    )}
    {event.type === 'spell' && event.cast && faction && (reducedMotion || !spectacleOf(event.cast.sourceId)) && (
      <SpellChoreography event={event} impact={impact} faction={faction} reducedMotion={reducedMotion} />
    )}
  </>
}
