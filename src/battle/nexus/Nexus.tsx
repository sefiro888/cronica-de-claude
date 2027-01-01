import { Html, useCursor } from '@react-three/drei'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { MathUtils, PerspectiveCamera, Vector3, type Texture } from 'three'
import type { AnimationEvent, FactionId, PlayerId } from '../../game'
import { withBase } from '../../utils/assets'
import { nexusWorldZ } from '../grid/gridCoordinates'
import { forgedMetalMaps } from '../materials/forgedMetal'
import { stoneMaps } from '../materials/stoneMaterial'
import { NexusMend } from '../NexusMend'
import { NEXUS_FORMS, nexusWear } from '../nexusForms'
import { ModelBoundary } from '../terrain/ModelBoundary'
import { masonryTexture, type BoardTileStyle } from '../textures'
import { useVisualTimers } from '../useVisualTimers'
import { useNexusModel } from './nexusModel'
import { NexusRig, type NexusStone } from './nexusRig'
import { agonyFor, NEXUS_FALL, NEXUS_RUINS } from './nexusTimeline'
import styles from './Nexus.module.css'

/** El monumento se talla en el material del lugar en vez de usar siempre la misma piedra. */
const STONE: Readonly<Record<BoardTileStyle, { readonly base: string; readonly crown: string }>> = {
  stone: { base: '#78818a', crown: '#a0a4a3' },
  basalt: { base: '#505563', crown: '#7c808a' },
  // La piedra fría del Santuario conserva tono propio bajo el cristal ámbar.
  moss: { base: '#586c72', crown: '#8b9690' },
  sand: { base: '#9b825b', crown: '#d2b589' },
  ice: { base: '#576a73', crown: '#8c9da1' },
  forest: { base: '#646755', crown: '#aaa28b' },
  tide: { base: '#53666b', crown: '#92a2a0' },
  // El mapa ya aporta el bronce: multiplicarlo por gris oscuro duplicaba el
  // tinte y borraba las caras del pedestal, sobre todo al deteriorarse.
  forge: { base: '#b7b09c', crown: '#d5cbb5' },
  glaze: { base: '#91978a', crown: '#c2c9b6' },
  sandstone: { base: '#8e837e', crown: '#c9b2a0' },
}

const stoneTexture = (style: BoardTileStyle): Texture => {
  switch (style) {
    case 'stone': case 'moss': case 'forest': case 'glaze': return stoneMaps('limestone').map
    case 'basalt': return stoneMaps('basalt').map
    case 'sand': case 'sandstone': return stoneMaps('sandstone').map
    case 'ice': case 'tide': return stoneMaps('granite').map
    case 'forge': return forgedMetalMaps('bronze').map
    default: return masonryTexture()
  }
}

interface Fall { readonly id: string; readonly durationMs: number; readonly startedAt: number; readonly settled?: boolean; readonly quiet?: boolean }

interface MonumentProps {
  readonly faction: FactionId
  readonly terrainStyle: BoardTileStyle
  readonly health: number
  readonly damage: number
  readonly strike?: { readonly id: string; readonly amount: number; readonly from?: readonly [number, number] }
  readonly fall?: Fall
  readonly reducedMotion: boolean
  readonly reduceFlashes: boolean
}

function Monument({ faction, terrainStyle, health, damage, strike, fall, reducedMotion, reduceFlashes }: MonumentProps) {
  const model = useNexusModel(faction)
  const rig = useMemo(() => new NexusRig(model, faction), [model, faction])
  const stone = useMemo<NexusStone>(() => ({ ...STONE[terrainStyle], map: stoneTexture(terrainStyle) }), [terrainStyle])
  useEffect(() => rig.carve(stone), [rig, stone])
  useEffect(() => () => rig.dispose(), [rig])
  useEffect(() => {
    if (strike) rig.strike(performance.now() / 1000, strike.amount, strike.from)
  }, [rig, strike])
  useFrame(({ gl }, delta) => {
    const now = performance.now()
    rig.update({
      seconds: now / 1000, delta: Math.min(delta, 0.1), damage, agony: fall ? 0 : agonyFor(health),
      fall: !fall ? -1 : fall.settled || reducedMotion ? NEXUS_RUINS : (now - fall.startedAt) / fall.durationMs * NEXUS_FALL,
      quiet: fall?.quiet,
      reducedMotion, reduceFlashes, pixels: gl.domElement.height,
    })
  })
  return <primitive object={rig.root} />
}

/** Si el modelo no se puede descargar, sigue habiendo algo que defender. */
const PlainNexus = () => (
  <mesh position={[0, 0.45, 0]} castShadow>
    <cylinderGeometry args={[0.55, 1, 0.9, 8]} />
    <meshStandardMaterial color="#78818a" roughness={0.9} />
  </mesh>
)

export interface NexusProps {
  readonly empty?: boolean
  readonly playerId: PlayerId
  readonly elevation?: number
  /** Si este Nexo es el de quien mira la pantalla (no siempre coincide con el bando 'player' del motor: en multijugador el invitado es 'ai'). */
  readonly mine: boolean
  readonly health: number
  readonly maxHealth: number
  readonly targetable: boolean
  readonly onClick: () => void
  readonly onHover?: (playerId?: PlayerId) => void
  /** Lo que haría el ataque en preparación, ya dibujado. */
  readonly preview?: ReactNode
  readonly commanderArt: string
  readonly faction: FactionId
  readonly activeEvent?: AnimationEvent
  /** Dónde está quien golpea, en coordenadas de mundo. */
  readonly attackerAt?: readonly [number, number]
  /** Piedra del sitio: el pedestal se talla en el material de la escena. */
  readonly terrainStyle: BoardTileStyle
  readonly reducedMotion: boolean
  readonly reduceFlashes: boolean
  readonly terminal: boolean
  readonly alert?: 'lethal' | 'danger'
  /** Unidades vivas de este bando, para el recuento junto al Nexo. */
  readonly units?: number
}

/**
 * La chapa nunca tapa la corona, que es lo que hay que ver. La del rival va
 * por encima, porque al pie están las fichas de su primera fila; la propia,
 * al pie del monumento, porque por encima están las de la mía. Más alta que
 * esto, la del rival se metía a 1366 × 768 debajo de los contadores de mecánicas.
 */
const PLAQUE_ABOVE = new Vector3(0, 2.2, 0)
const PLAQUE_BELOW = new Vector3(0, 0.74, 0.5)
const PLAQUE_FACTOR = 7

export function Nexus({
  empty = false, playerId, elevation = 0, mine, health, maxHealth, targetable, onClick, onHover, preview, commanderArt, faction,
  activeEvent, attackerAt, terrainStyle, reducedMotion, reduceFlashes, terminal, alert, units = 0,
}: NexusProps) {
  const [hovered, setHovered] = useState(false)
  useCursor(hovered && targetable)
  const [justHit, setJustHit] = useState(false)
  const [strike, setStrike] = useState<MonumentProps['strike']>()
  const [fall, setFall] = useState<Fall>()
  const schedule = useVisualTimers()
  const lastEvent = useRef<string | undefined>(undefined)
  const plaque = useRef<HTMLDivElement>(null)
  const plaqueWorld = useMemo(() => new Vector3(), [])
  const z = nexusWorldZ(playerId)
  const plaqueAt = mine ? PLAQUE_BELOW : PLAQUE_ABOVE

  useEffect(() => {
    if (!activeEvent || activeEvent.id === lastEvent.current || activeEvent.targetId !== `${playerId}-nexus`) return
    // Una curación llega como daño negativo: el Nexo se recompone, no encaja nada.
    const hurt = activeEvent.type === 'nexus-damage' && (activeEvent.amount ?? 0) >= 0
    if (!hurt && activeEvent.type !== 'victory') return
    lastEvent.current = activeEvent.id
    const { id, durationMs, amount = 0, type, effectId } = activeEvent
    const from = attackerAt ? [attackerAt[0], attackerAt[1] - z] as const : undefined
    const startedAt = performance.now()
    schedule(() => {
      setJustHit(true)
      if (hurt) setStrike({ id, amount, from })
      if (type === 'victory' && health <= 0) setFall({ id, durationMs: Math.max(1, durationMs), startedAt, quiet: effectId === 'fatigue-victory' })
    }, 0)
    schedule(() => { if (lastEvent.current === id) setJustHit(false) }, Math.min(380, Math.max(40, durationMs)))
  }, [activeEvent, attackerAt, playerId, health, schedule, z])

  useEffect(() => {
    if (health > 0 && fall) {
      schedule(() => { setFall(undefined); setJustHit(false) }, 0)
      lastEvent.current = undefined
    } else if (terminal && health <= 0 && !fall) {
      // Fatiga y partidas restauradas pueden llegar sin un evento de victoria.
      // El resultado ya está resuelto: conservar la ruina, sin inventar daño.
      schedule(() => setFall({ id: `settled-${playerId}`, durationMs: 1, startedAt: 0, settled: true }), 0)
    }
  }, [health, fall, terminal, playerId, schedule])

  // Html reinicia su estilo al conectar el portal y solo recalcula escala
  // cuando cambia la proyección. Con cámara quieta quedaba a tamaño CSS
  // hasta el primer movimiento: restaurar la escala que omite ese reinicio.
  const keepScale = useCallback((camera: unknown) => {
    const wrapper = plaque.current?.parentElement
    if (!wrapper || wrapper.style.transform.includes('scale(') || !(camera instanceof PerspectiveCamera)) return
    plaqueWorld.set(plaqueAt.x, plaqueAt.y + elevation, plaqueAt.z + z)
    wrapper.style.transform += ` scale(${PLAQUE_FACTOR / (2 * Math.tan(camera.fov * Math.PI / 360) * camera.position.distanceTo(plaqueWorld))})`
  }, [elevation, plaqueAt, plaqueWorld, z])
  useFrame(({ camera }) => keepScale(camera))

  const integrity = MathUtils.clamp(health / Math.max(1, maxHealth), 0, 1)
  const damage = 1 - integrity
  const form = NEXUS_FORMS[faction]
  return (
    <group position={[0, elevation, z]}>
      <ModelBoundary fallback={<PlainNexus />}><Suspense fallback={null}>
        <Monument faction={faction} terrainStyle={terrainStyle} health={health} damage={damage} strike={strike} fall={fall}
          reducedMotion={reducedMotion} reduceFlashes={reduceFlashes} />
      </Suspense></ModelBoundary>
      <NexusMend health={health} reducedMotion={reducedMotion} />
      {/* Volumen invisible para el clic. El propio es bajo: detrás tiene casillas que también se pulsan. */}
      <mesh
        position={[0, mine ? 0.5 : 0.9, 0]}
        visible={false}
        onClick={(event: ThreeEvent<MouseEvent>) => { event.stopPropagation(); onClick() }}
        onPointerEnter={() => { setHovered(true); onHover?.(playerId) }}
        onPointerLeave={() => { setHovered(false); onHover?.(undefined) }}
      >
        <boxGeometry args={mine ? [1.7, 0.8, 1.1] : [2.2, 1.7, 1.2]} />
      </mesh>
      <Html ref={plaque} center position={plaqueAt} distanceFactor={PLAQUE_FACTOR} zIndexRange={[14, 0]} className={styles.plaque}
        style={{ '--nexus-tint': form.tint } as CSSProperties}>
        <div className={styles.nexusCard}>
          <div data-nexus-form={faction} title={form.name} data-wear={nexusWear(integrity)} data-targetable={targetable || undefined} data-hit={justHit || undefined}
            data-integrity={damage > 0.65 ? 'critical' : damage > 0.2 ? 'wounded' : undefined}
            data-collapsed={fall ? true : undefined} data-reduced-motion={reducedMotion || fall?.settled || undefined}
            style={fall ? { '--rupture-duration': `${fall.durationMs}ms` } as CSSProperties : undefined}>
            {!empty && <img src={withBase(commanderArt)} alt="" />}
          </div>
        </div>
        <div className={styles.nexusLabel} data-far={!mine || undefined} data-targetable={targetable || undefined} data-hit={justHit || undefined} data-fallen={fall ? true : undefined} data-alert={!fall && alert ? alert : undefined}>
          {/* Texto principal en su propio elemento: el recuento y los avisos van
              aparte y no cambian lo que se lee (ni lo que buscan las pruebas). */}
          <span>{mine ? 'TU NEXO' : 'NEXO RIVAL'} · {fall ? 'CAÍDO' : empty ? 'VACÍO · INMUNE' : health}</span>
          {!fall && <span className={styles.nexusUnits} title={`${units} ${units === 1 ? 'unidad' : 'unidades'} en el tablero`}> · ⚔{units}</span>}
          {!fall && alert === 'lethal' && <span className={styles.nexusAlertTag}>¡Puedes rematarlo!</span>}
          {!fall && alert === 'danger' && <span className={styles.nexusAlertTag}>¡En peligro!</span>}
        </div>
      </Html>
      {preview && <Html center position={[0, 2.05, 0]} distanceFactor={7} zIndexRange={[15, 0]} className={styles.preview}>{preview}</Html>}
    </group>
  )
}
