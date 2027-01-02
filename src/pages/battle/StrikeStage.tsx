import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { type BufferGeometry, MeshBasicMaterial, type OrthographicCamera } from 'three'
import { underlitVeil } from '../../battle/arrivalVeils'
import { AttackStrike } from '../../battle/AttackStrike'
import { attackKindFor, attackWeight } from '../../battle/attackStyle'
import { EffectStrike } from '../../battle/EffectStrike'
import { isElement } from '../../battle/elements'
import { PeopleLayer, StrikePlane } from '../../battle/ElementStrike'
import { Moment } from '../../battle/Moments'
import type { CombatExchange, CombatSide, Spotlight } from '../../battle/presentation'
import { castStrike, duelStrike, type CastStrike } from '../../battle/strikeMatters'
import { rehearse, SHADER_CHECKS, strikeWarmup } from '../../battle/strikeWarmup'
import type { TraitFx } from '../../battle/traitFx'
import { TRAIT_RIM, traitParts } from '../../battle/traitScenes'
import { once } from '../../battle/weaponModels'
import { BATTLE_CARD_BY_ID as CARD_BY_ID, FACTION_BY_ID, type CardDefinition, type FactionId } from '../../game'
import { useThreshold } from '../../layout/thresholdStore'
import styles from './StrikeStage.module.css'

/** Alto de una carta en unidades de la escena: en la mesa una ficha mide eso y los dibujos están hechos a esa medida. */
const CARD_UNITS = 1.3
/** Altura a la que salen y llegan los golpes (ver buildStrike). */
const STRIKE_HEIGHT = 0.78
/** Ritmo de la respuesta: se reconoce igual y no alarga el duelo. */
const COUNTER_MS = 560

interface Blow {
  readonly key: string
  readonly card: CardDefinition
  readonly strikeMs: number
  readonly finisher?: boolean
  /** Espera antes de salir: la respuesta tiene que caer a la vez que su daño. */
  readonly waitMs: number
  /** La respuesta viaja al revés. */
  readonly back?: boolean
}
/** Dónde están las dos cartas, en píxeles desde la esquina del lienzo. */
interface Aim { readonly x: number; readonly y: number; readonly length: number; readonly roll: number; readonly unit: number; readonly width: number; readonly height: number }

type Anchor = 'attacker' | 'defender' | 'caster' | 'target'
/**
 * Caja de una carta en la pantalla, donde la deja la maquetación y sin contar lo
 * que la mueva una animación: medida a mitad de su entrada, el golpe daba 60 px fuera.
 */
const boxOf = (anchor: Anchor) => {
  const node = document.querySelector<HTMLElement>(`[data-strike-anchor="${anchor}"]`)
  const frame = node?.closest<HTMLElement>('[data-strike-frame]')
  if (!node?.offsetWidth || !frame) return undefined
  const origin = frame.getBoundingClientRect()
  let x = origin.left + node.offsetWidth / 2
  let y = origin.top + node.offsetHeight / 2
  for (let at: HTMLElement | null = node; at && at !== frame; at = at.offsetParent as HTMLElement | null) {
    x += at.offsetLeft
    y += at.offsetTop
  }
  return { x, y, width: node.offsetWidth, height: node.offsetHeight }
}

const aimBetween = (host: HTMLElement, a: { readonly x: number; readonly y: number }, b: { readonly x: number; readonly y: number }, unit: number): Aim => ({
  x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, length: Math.hypot(b.x - a.x, b.y - a.y), roll: Math.atan2(a.y - b.y, b.x - a.x), unit, width: host.offsetWidth, height: host.offsetHeight,
})

const measureDuel = (host: HTMLElement): Aim | undefined => {
  const a = boxOf('attacker')
  const b = boxOf('defender')
  return a && b ? aimBetween(host, a, b, Math.min(a.height, a.width * 1.5) / CARD_UNITS) : undefined
}

/** De la carta lanzada a su objetivo. Sin objetivo, el centro es la propia carta. */
const measureCast = (host: HTMLElement): Aim | undefined => {
  const card = boxOf('caster')
  if (!card) return undefined
  const target = boxOf('target')
  if (!target) return aimBetween(host, card, card, card.height / 1.75)
  // Sale del borde de la carta: desde el centro, medio vuelo tapaba su ilustración. Y se mide por quien lo recibe, que es más pequeño;
  // el rombo del Nexo lo es tanto que el golpe no se veía.
  return aimBetween(host, { x: card.x + card.width * 0.42, y: card.y - card.height * 0.1 }, target, Math.max(target.height, target.width * 1.3, card.height * 0.5) / CARD_UNITS)
}

/** Cámara plana y de frente: un píxel de la escena es un píxel de las cartas. */
const aimCamera = (camera: OrthographicCamera, aim: Aim) => {
  const dx = (aim.x - aim.width / 2) / aim.unit
  const dy = (aim.height / 2 - aim.y) / aim.unit
  const cos = Math.cos(aim.roll)
  const sin = Math.sin(aim.roll)
  camera.zoom = aim.unit
  camera.position.set(-(dx * cos + dy * sin), STRIKE_HEIGHT - (dy * cos - dx * sin), 12)
  camera.rotation.set(0, 0, -aim.roll)
  camera.near = 0.1
  camera.far = 40
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}

function StageCamera({ aim }: { readonly aim: Aim }) {
  const camera = useThree((state) => state.camera) as OrthographicCamera
  useLayoutEffect(() => aimCamera(camera, aim), [aim, camera])
  return null
}

/** Ensaya lo que van a sacar estas cartas: este lienzo tiene sus propios programas y los de la mesa no le valen. */
function StageWarmup({ cardIds }: { readonly cardIds: readonly string[] }) {
  const { gl, camera, scene, invalidate } = useThree()
  const key = [...new Set(cardIds)].sort().join('|')
  useEffect(() => key ? rehearse({ gl, camera, scene, invalidate }, strikeWarmup(key.split('|'))) : undefined, [gl, camera, scene, invalidate, key])
  return null
}

function StageBlow({ blow, aim }: { readonly blow: Blow; readonly aim: Aim }) {
  const [due, setDue] = useState(blow.waitMs <= 0)
  const start = useRef<number | null>(null)
  useFrame(() => {
    if (due) return
    start.current ??= performance.now()
    if (performance.now() - start.current >= blow.waitMs) setDue(true)
  })
  const half = aim.length / aim.unit / 2
  const from = useMemo((): readonly [number, number] => [blow.back ? half : -half, 0], [blow.back, half])
  const to = useMemo((): readonly [number, number] => [blow.back ? -half : half, 0], [blow.back, half])
  if (!due) return null
  const melee = (blow.card.range ?? 1) <= 1
  const clock = duelStrike(attackKindFor(blow.card, melee), blow.strikeMs, { melee, finisher: blow.finisher })
  return <AttackStrike card={blow.card} melee={melee} faction={blow.card.faction} from={from} to={to}
    tone={FACTION_BY_ID[blow.card.faction].accentColor} durationMs={clock.totalMs} hitAt={clock.hitAt} weight={attackWeight(blow.card.attack)} />
}

/** Las habilidades van al fondo del lienzo: la cámara es plana, así que no cambian de tamaño y el golpe siempre queda por delante. */
const TRAIT_DEPTH = -5
/** Menos la lanza de Perforar, que llega cuando el golpe todavía tapa la carta: detrás no se veía salir. */
const PIERCE_DEPTH = 4
/** Un poco desde arriba, como en la mesa: de frente, un muro plantado en el suelo no pisaba nada. */
const TRAIT_TILT = 0.35
/** La ficha de la escena, así inclinada, mide esto de alto; y su mitad queda a esta altura. */
const TRAIT_TALL = 1.09, TRAIT_HALF = 0.495
/** No se ve: solo tapa lo que pasa por detrás, como si la carta de la pantalla tuviera cuerpo. */
const cardShade = once(() => new MeshBasicMaterial({ colorWrite: false }))
const shadeForm = (): BufferGeometry => underlitVeil()

function StageTrait({ fx, aim }: { readonly fx: TraitFx; readonly aim: Aim }) {
  const half = aim.length / aim.unit / 2, size = CARD_UNITS / TRAIT_TALL, here = fx.on === 'attacker' ? -1 : 1
  const parts = useMemo(() => {
    // Guardia y Escudo miran por dónde les viene el golpe; Perforar sigue de largo; las demás van hacia la otra carta.
    const on = fx.kind === 'guard' || fx.kind === 'shield' || fx.kind === 'pierce' ? here : -here
    return traitParts(fx.kind, { dx: on, dz: 0, far: fx.kind === 'pierce' ? 2.4 : (half * 2) / size, duel: true })
    // Se decide al empezar: si cambia el tamaño de la ventana, la escena no vuelve a montarse.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fx.id])
  return <group position={[here * half, STRIKE_HEIGHT, fx.kind === 'pierce' ? PIERCE_DEPTH : TRAIT_DEPTH]} rotation={[0, 0, -aim.roll]}>
    <group position={[0, -TRAIT_HALF * size, 0]} rotation={[TRAIT_TILT, 0, 0]} scale={size}>
      {fx.kind !== 'pierce' && <mesh geometry={shadeForm()} material={cardShade()} renderOrder={-9} position={[0, 0, -0.03]} frustumCulled={false} />}
      <Moment id={fx.id} parts={parts} rim={TRAIT_RIM[fx.kind]} durationMs={fx.durationMs} at={[0, 0, 0]} angle={0} />
    </group>
  </group>
}

/** Lo que hace la carta lanzada, hecho de lo que es y con la firma de su pueblo. */
function StageCast({ cast, people, aim }: { readonly cast: CastStrike; readonly people: FactionId; readonly aim: Aim }) {
  const half = aim.length / aim.unit / 2
  const from = useMemo((): readonly [number, number] => [-half, 0], [half])
  const to = useMemo((): readonly [number, number] => [half, 0], [half])
  const style = { from, to, durationMs: cast.totalMs, weight: cast.aimed ? 0.55 : 0.4 }
  const { effect } = cast
  // Una flecha o una bomba necesitan a quién dar; sin objetivo solo se ve la firma.
  if (effect && (cast.aimed || isElement(effect))) return <EffectStrike effect={effect} people={people} sourceId={cast.sourceId} tone={FACTION_BY_ID[people].accentColor} shape={cast.aimed ? 'travel' : 'burst'} {...style} />
  return <PeopleLayer people={people} shape={cast.aimed ? 'travel' : 'burst'} {...style} />
}

const cardOf = (side: CombatSide | undefined) => (side?.cardId ? CARD_BY_ID[side.cardId] : undefined)
const NOTHING: readonly never[] = []

interface StrikeStageProps {
  readonly exchange?: CombatExchange
  /** Habilidades que están actuando en este duelo (ver traitFx.ts). */
  readonly traits?: readonly TraitFx[]
  /** Carta o poder que se está presentando (ver CastSpotlight). */
  readonly spotlight?: Spotlight
  /** Sacudida del tablero: las cartas grandes tiemblan con él y el golpe tiene que ir pegado a ellas. */
  readonly shake?: 'light' | 'heavy'
  readonly lowQuality: boolean
  /** Todo lo que puede golpear en la partida (ver `matchSources`): se ensaya en cuanto se ve la mesa. */
  readonly sources?: readonly string[]
}

/** Tope de píxeles del lienzo: ocupa toda la pantalla y a 1920 × 1080 con doble densidad el equipo iba a tirones. */
const MAX_PIXELS = 2.6e6

/**
 * El golpe entre las dos cartas grandes, y el de la carta lanzada sobre su
 * objetivo: la flecha sale de una y se clava en la otra, el rayo salta, las
 * fauces se cierran sobre quien las recibe. Antes era una línea fina cruzando
 * la pantalla, la misma para todos, mientras el efecto de verdad pasaba en
 * pequeño en la mesa.
 *
 * Es un lienzo propio porque las cartas son HTML y van por encima del tablero, y
 * ocupa toda la pantalla: con el tamaño del tablero, al lobo le faltaban orejas.
 * Se queda montado toda la partida y solo dibuja mientras hay golpe: crear un
 * contexto gráfico en cada duelo tardaba más que el propio golpe.
 */
export function StrikeStage({ exchange, traits = NOTHING, spotlight, shake, lowQuality, sources = NOTHING }: StrikeStageProps) {
  const tableShown = useThreshold((state) => state.ready)
  const host = useRef<HTMLDivElement>(null)
  const [aim, setAim] = useState<Aim>()
  const [blows, setBlows] = useState<readonly Blow[]>(NOTHING)
  const [cast, setCast] = useState<{ readonly strike: CastStrike; readonly people: FactionId; readonly key: string }>()
  const key = exchange?.key
  const clash = exchange?.phase === 'clash'
  const timing = exchange?.timing
  const attacker = cardOf(exchange?.attacker)
  const defender = cardOf(exchange?.defender)
  const finisher = exchange?.finisher
  // Las cartas que crea un efecto no están en ningún mazo: esas se ensayan mientras se presentan.
  const onStage = [attacker?.id, defender?.id, spotlight?.card.id.replace(/-power$/, '')].filter((id) => id !== undefined)

  useLayoutEffect(() => {
    if (!key || !clash || !timing || !host.current || !attacker) return
    const next = measureDuel(host.current)
    if (!next) return
    const counter: Blow | undefined = timing.counterMs !== undefined && defender
      ? (() => {
          const clock = duelStrike(attackKindFor(defender, true), COUNTER_MS, { melee: true })
          return { key: `${key}-vuelta`, card: defender, strikeMs: COUNTER_MS, waitMs: Math.max(0, timing.counterMs - clock.hitMs), back: true }
        })() : undefined
    setAim(next)
    setBlows([{ key, card: attacker, strikeMs: timing.strikeMs, finisher, waitMs: 0 }, ...(counter ? [counter] : [])])
  }, [key, clash, timing, attacker, defender, finisher])

  useEffect(() => {
    if (!blows.length) return
    const ends = Math.max(...blows.map((blow) => {
      const melee = (blow.card.range ?? 1) <= 1
      return blow.waitMs + duelStrike(attackKindFor(blow.card, melee), blow.strikeMs, { melee, finisher: blow.finisher }).totalMs
    }))
    const timer = window.setTimeout(() => setBlows(NOTHING), ends + 120)
    return () => window.clearTimeout(timer)
  }, [blows])

  useEffect(() => {
    if (!spotlight) return
    const strike = castStrike(spotlight)
    const timers = [
      window.setTimeout(() => {
        const next = host.current && measureCast(host.current)
        if (!next) return
        setAim(next)
        setCast({ strike, people: spotlight.card.faction, key: spotlight.eventId })
      }, strike.startMs),
      window.setTimeout(() => setCast(undefined), strike.startMs + strike.totalMs + 80),
    ]
    return () => { timers.forEach((timer) => window.clearTimeout(timer)); setCast(undefined) }
  }, [spotlight])

  const density = useMemo(() => lowQuality ? 1 : Math.max(1, Math.min(window.devicePixelRatio, 1.5, Math.sqrt(MAX_PIXELS / (window.innerWidth * window.innerHeight)))), [lowQuality])
  // Solo mientras sus dos cartas siguen delante: al cerrarse el duelo, la sangre se quedaba flotando sobre la mesa.
  const acting = traits.filter((fx) => fx.exchange.key === key)
  const drawing = blows.length > 0 || cast !== undefined || acting.length > 0
  return (
    <div ref={host} className={styles.stage} data-scope={spotlight ? 'cast' : undefined} data-on={drawing || undefined} data-people={cast?.people ?? blows[0]?.card.faction} data-shake={shake} data-testid="strike-stage" aria-hidden="true">
      <Canvas orthographic frameloop={drawing ? 'always' : 'demand'} dpr={density} gl={{ alpha: true, antialias: !lowQuality, debug: SHADER_CHECKS }} camera={{ position: [0, STRIKE_HEIGHT, 12], zoom: 200 }}>
        <ambientLight intensity={1.5} color="#dfe6ff" />
        <directionalLight position={[-3, 6, 8]} intensity={2.6} color="#fff2dc" />
        <directionalLight position={[5, -2, 4]} intensity={0.9} color="#9fc0ff" />
        {tableShown && <StageWarmup cardIds={sources} />}
        <StageWarmup cardIds={onStage} />
        {aim && <StageCamera aim={aim} />}
        {aim && <StrikePlane.Provider value="wall">
          {blows.map((blow) => <StageBlow key={blow.key} blow={blow} aim={aim} />)}
          {acting.map((fx) => <StageTrait key={fx.id} fx={fx} aim={aim} />)}
          {cast && <StageCast key={cast.key} cast={cast.strike} people={cast.people} aim={aim} />}
        </StrikePlane.Provider>}
      </Canvas>
    </div>
  )
}
