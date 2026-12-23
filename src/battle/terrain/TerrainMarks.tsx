import { Component, memo, Suspense, useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { Mesh, type Group, type MeshStandardMaterial } from 'three'
import type { ScenarioId } from '../../store/preferences'
import { withBase } from '../../utils/assets'

import {
  barkTexture,
  basaltTexture,
  forgeIronTexture,
  glowTexture,
  marbleTexture,
  mossStoneTexture,
  packedSnowTexture,
  sandstoneTexture,
  type BoardTileStyle,
} from '../textures'
import { TILE_SIZE } from '../grid/gridCoordinates'
import { OBSTACLE_LIFT, obstacleModelPath, type ObstacleKind } from './obstacleModels'
import { withKtx2 } from '../ktx2'
import type { Position } from '../../game/types'

/**
 * Obstáculos del tablero: una ruina que bloquea el paso y un parapeto que
 * cubre, distintos en cada uno de los 28 escenarios.
 *
 * Los modelos se hacen en `tools/obstaculos` (Blender, por código): cada uno
 * se modela con detalle, se hornea sobre una malla de unos 9.000 triángulos y
 * se entrega **en trozos sueltos**. Eso último importa: al romper una ruina,
 * `ObstacleRupture` mueve cada trozo por separado, así que el arco pierde sus
 * dovelas y la calavera rueda, en vez de encogerse todo a la vez.
 *
 * Mientras un modelo se descarga (o si la red falla) se ve una silueta
 * sencilla del mismo material: la casilla nunca parece libre sin estarlo.
 */

/** Aspecto del terreno por escena: color, rugosidad y relleno de sombra. */
export const TERRAIN_LOOK: Readonly<
  Record<
    BoardTileStyle,
    {
      readonly rubble: string
      readonly cover: string
      readonly coverTop: string
      readonly emissive: string
      readonly rough: number
      readonly metal: number
    }
  >
> = {
  // Mármol de la propia plaza, con la veta cálida del amanecer.
  stone: { rubble: '#cfc3ad', cover: '#ddd0b6', coverTop: '#ece0c6', emissive: '#3a332a', rough: 0.82, metal: 0.04 },
  // Roca volcánica partida, con el rescoldo aún dentro.
  basalt: { rubble: '#57433f', cover: '#6b4f42', coverTop: '#7d5e4c', emissive: '#4a1c08', rough: 0.92, metal: 0.06 },
  // Piedra del santuario tomada por el musgo.
  moss: { rubble: '#7d8478', cover: '#6f7a63', coverTop: '#899471', emissive: '#26301f', rough: 0.96, metal: 0.03 },
  // Adobe y sillar de arenisca, del mismo color que el patio.
  sand: { rubble: '#c8ad7c', cover: '#c0a473', coverTop: '#d8bd88', emissive: '#4a3a1e', rough: 0.94, metal: 0.03 },
  // Bloques de hielo partido: claros, muy poco rugosos y sin emisivo cálido.
  ice: { rubble: '#a6c2d6', cover: '#9ab6cc', coverTop: '#c2d8e8', emissive: '#1e3242', rough: 0.28, metal: 0.02 },
  // Arenisca rosada y bronce de templo, con el azafrán de relleno.
  sandstone: { rubble: '#c99a76', cover: '#b98a68', coverTop: '#e2be82', emissive: '#4a2c14', rough: 0.9, metal: 0.03 },
  // Laca roja, oro y teja vidriada: los materiales de la corte.
  glaze: { rubble: '#8fb8a4', cover: '#b8322c', coverTop: '#e2be60', emissive: '#3a2418', rough: 0.35, metal: 0.04 },
  // Acero y bronce viejo, con el rescoldo del horno de relleno.
  forge: { rubble: '#8a8272', cover: '#7d7566', coverTop: '#a89c86', emissive: '#5a2a0c', rough: 0.45, metal: 0.05 },
  // Roca de costa: empapada, con percebes claros y alga parda encima.
  tide: { rubble: '#7f9199', cover: '#6d818b', coverTop: '#9fb2b8', emissive: '#1c2c33', rough: 0.4, metal: 0.03 },
  // Piedra del claro comida por el musgo, y madera de rama para el tronco.
  forest: { rubble: '#8a8a66', cover: '#6f5a3c', coverTop: '#87704b', emissive: '#22301c', rough: 0.97, metal: 0.02 },
}

/** Ruido entero estable a partir de la casilla: mismo obstáculo, mismo dibujo. */
const seedOf = (position: Position, salt: number): number =>
  Math.abs(position.x * 73856093 + position.y * 19349663 + salt * 83492791) % 1000

/** Valor en [0,1) derivado de la semilla, para variar medidas sin azar real. */
const vary = (position: Position, salt: number): number => seedOf(position, salt) / 1000

// El parapeto se planta en el borde de la casilla que mira al rival, no en el
// centro: así deja sitio a la ficha y se lee como algo que la protege.
const COVER_Z = -TILE_SIZE * 0.3

const barrierProfiles = {
  stone:     { mesh: 'column', texture: marbleTexture, color: '#baad9c', edge: '#ddbb78', height: .72 },
  basalt:    { mesh: 'spire', texture: basaltTexture, color: '#605054', edge: '#ff6636', height: .84 },
  moss:      { mesh: 'stele', texture: mossStoneTexture, color: '#727d69', edge: '#b4ce81', height: .72 },
  sand:      { mesh: 'brick', texture: sandstoneTexture, color: '#b99668', edge: '#ffcd81', height: .64 },
  ice:       { mesh: 'spire', texture: packedSnowTexture, color: '#82bad9', edge: '#9fedff', height: .86 },
  sandstone: { mesh: 'stele', texture: sandstoneTexture, color: '#b5825c', edge: '#fbd26b', height: .72 },
  glaze:     { mesh: 'column', texture: marbleTexture, color: '#528575', edge: '#f8d379', height: .70 },
  forge:     { mesh: 'brick', texture: forgeIronTexture, color: '#777c81', edge: '#ffb34e', height: .70 },
  tide:      { mesh: 'stele', texture: basaltTexture, color: '#5e8590', edge: '#7ad8dd', height: .76 },
  forest:    { mesh: 'timber', texture: barkTexture, color: '#846c48', edge: '#bbcc78', height: .73 },
} as const

function RuinCrest({ style, position, accent }: { style: BoardTileStyle; position: Position; accent?: string }) {
  const profile = barrierProfiles[style]
  const map = profile.texture()
  return <group rotation={[0, (vary(position, 213) - .5) * .65, 0]}>
    {/* La base une las piezas al pavimento y da una silueta reconocible desde
        arriba, donde se toma la mayoría de decisiones de movimiento. */}
    <mesh position={[0, .055, 0]} rotation={[0, Math.PI / 4, 0]} receiveShadow castShadow>
      <cylinderGeometry args={[.29, .34, .11, 6]} />
      <meshStandardMaterial map={map} color={profile.color} roughness={TERRAIN_LOOK[style].rough} metalness={style === 'forge' ? .4 : .04} flatShading />
    </mesh>
    {[-1, 0, 1].map((side) => {
      const height = profile.height * (side ? .67 + vary(position, side + 228) * .16 : 1)
      return <group key={side} position={[side * .218, .08, side ? .08 : -.10]}>
        <mesh position={[0, height / 2, 0]} rotation={[side * .16, side * .35, side * -.22]} castShadow receiveShadow>
          {profile.mesh === 'spire' ? <coneGeometry args={[.18, height, 5]} />
            : profile.mesh === 'column' || profile.mesh === 'timber'
              ? <cylinderGeometry args={[.12, .16, height, profile.mesh === 'column' ? 10 : 6]} />
              : <boxGeometry args={[.22, height, .19]} />}
          <meshStandardMaterial map={map} bumpMap={map} bumpScale={.055} color={profile.color}
            roughness={TERRAIN_LOOK[style].rough} metalness={style === 'forge' ? .55 : .09} flatShading />
        </mesh>
        {side === 0 && <>
          <mesh position={[0, height * .60, .135]} rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[.17, .17, .032]} />
            <meshStandardMaterial color={profile.edge} metalness={.5} roughness={.36} />
          </mesh>
          <mesh position={[0, height * .60, .16]} rotation={[0, 0, Math.PI / 4]}>
            <ringGeometry args={[.051, .067, 4]} />
            <meshBasicMaterial color={accent ?? profile.edge} toneMapped={false} />
          </mesh>
        </>}
      </group>
    })}
    {/* Una rotura lateral impide que la ruina parezca una barrera fabricada en
        serie; su posición depende de la casilla y es estable entre clientes. */}
    <mesh position={[(vary(position, 241) - .5) * .24, .15, .27]} rotation={[.28, vary(position, 242) * 2, .52]} castShadow>
      <dodecahedronGeometry args={[.19, 0]} />
      <meshStandardMaterial map={map} color={profile.color} roughness={TERRAIN_LOOK[style].rough} flatShading />
    </mesh>
  </group>
}

/** Parapeto provisional: tres sillares del material del escenario. */
function PlainCover({ style }: { style: BoardTileStyle }) {
  const look = TERRAIN_LOOK[style]
  return <>{[-1, 0, 1].map((side) => (
    <mesh key={side} position={[side * .27, .13, 0]} castShadow receiveShadow>
      <boxGeometry args={[.25, .26, .13]} />
      <meshStandardMaterial map={barrierProfiles[style].texture()} color={look.cover} roughness={look.rough} metalness={look.metal} />
    </mesh>
  ))}</>
}

/** Si un modelo no se puede descargar, se queda la silueta y la partida sigue. */
class ModelBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  override render() { return this.state.failed ? this.props.fallback : this.props.children }
}

/** La jerarquía se clona porque el derrumbe mueve cada trozo; geometría y
 * material se comparten entre todas las casillas con el mismo modelo. */
function ObstacleModel({ scenario, kind, position }: { scenario: Exclude<ScenarioId, 'auto'>; kind: ObstacleKind; position: Position }) {
  const { scene } = useGLTF(withBase(obstacleModelPath(scenario, kind)), false, false, withKtx2)
  const root = useRef<Group>(null)
  const glowing = useRef<MeshStandardMaterial | null | undefined>(undefined)
  const model = useMemo(() => {
    const copy = scene.clone(true)
    copy.traverse((child) => {
      if (!(child instanceof Mesh)) return
      child.castShadow = true
      child.receiveShadow = true
      ;(child.material as MeshStandardMaterial).color.setScalar(OBSTACLE_LIFT[scenario] ?? 1)
    })
    return copy
  }, [scene, scenario])
  // La lava, las runas y las setas respiran. El material es común, de modo que
  // todas las ruinas laten a la vez; con movimiento reducido el lienzo solo se
  // redibuja a demanda y esto se queda quieto.
  useFrame(({ clock }) => {
    if (glowing.current === undefined && root.current) {
      root.current.traverse((child) => {
        if (child instanceof Mesh) glowing.current = (child.material as MeshStandardMaterial).emissiveMap ? child.material as MeshStandardMaterial : null
      })
    }
    if (glowing.current) glowing.current.emissiveIntensity = .95 + Math.sin(clock.elapsedTime * 1.5) * .3
  })
  // Dos ruinas iguales en el mismo tablero no salen calcadas: una de cada dos
  // va reflejada y todas giran un poco.
  const mirrored = (position.x + position.y) % 2 === 0 ? 1 : -1
  return <group ref={root} name={`obstaculo-${scenario}-${kind}`} rotation={[0, kind === 'ruina' ? (vary(position, 213) - .5) * .4 : 0, 0]} scale={[mirrored, 1, 1]}>
    <primitive object={model} />
  </group>
}

/**
 * Marca del terreno de una casilla. El `memo` importa: hay varias de estas en
 * pantalla toda la partida y ninguna cambia salvo que cambie la escena.
 */
export const TerrainMarks = memo(function TerrainMarks({ rubble, cover, position, terrainStyle, accent, scenario }: {
  rubble: boolean
  cover: boolean
  position: Position
  terrainStyle: BoardTileStyle
  accent?: string
  scenario: ScenarioId
}) {
  if (!rubble && !cover) return null
  const place = scenario === 'auto' ? 'aether-citadel' : scenario
  const kind: ObstacleKind = rubble ? 'ruina' : 'cobertura'
  const plain = rubble ? <RuinCrest style={terrainStyle} position={position} accent={accent} /> : <PlainCover style={terrainStyle} />
  return <>
    {/* Halo al pie, del color de la facción: separa la pieza de la losa. */}
    {accent && <mesh position={[0, .022, rubble ? 0 : COVER_Z * .8]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
      <planeGeometry args={rubble ? [1.15, 1.15] : [1.1, .62]} />
      <meshBasicMaterial map={glowTexture('arcane')} color={accent} transparent opacity={rubble ? .34 : .26} depthWrite={false} toneMapped={false} />
    </mesh>}
    <group name={rubble ? 'ruina-bloqueante' : 'parapeto'} position={[0, 0.03, rubble ? 0 : COVER_Z]} scale={rubble ? 1.15 : 1.04}>
    <ModelBoundary fallback={plain}>
      <Suspense fallback={plain}>
        <ObstacleModel scenario={place} kind={kind} position={position} />
      </Suspense>
    </ModelBoundary>
    </group>
  </>
})
