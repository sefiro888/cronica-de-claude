import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef, useState, useEffect } from 'react'
import { AdditiveBlending, CanvasTexture, SRGBColorSpace, Matrix4, Quaternion, Vector3, Euler, type InstancedMesh, type Mesh, type MeshBasicMaterial } from 'three'
import type { AnimationEvent, MatchState, Position } from '../game'
import { isCorsairWater, isMyceliumChasm } from '../game/terrain'
import type { ScenarioId } from '../store/preferences'
import { gridToWorldX, gridToWorldZ } from './grid/gridCoordinates'

/**
 * Mejora 103 · lo que faltaba de Argon: la superficie viva. Nexo ya dejaba
 * huellas de paso y un anillo de polvo al pisar; faltaban los charcos de los
 * escenarios húmedos. Hasta seis por partida, en casillas que fija la
 * semilla (la misma partida tiene siempre los mismos), con una onda cuando
 * una unidad entra en uno.
 *
 * Todos los charcos son una sola malla instanciada: una llamada de dibujo,
 * porque el tablero ya va justo de llamadas (ver la mejora 86).
 */
export const WET_SCENARIOS: ReadonlySet<ScenarioId> = new Set<ScenarioId>([
  'shore', 'puerto-corsarios', 'cripta-plaga', 'lago-kalevala', 'grove', 'wheel-ghat', 'caverna-micelio', 'sanctuary',
])

export const MAX_PUDDLES = 6
const RIPPLE_MS = 900

export interface Puddle { readonly x: number; readonly y: number; readonly rotation: number; readonly scale: number }

/**
 * Casillas con charco: deterministas por semilla, fuera del agua, de los
 * huecos y de las filas de los Nexos. No dependen del terreno actual, para
 * que no cambien de sitio al romperse una ruina; el que quede debajo de un
 * obstáculo simplemente no se dibuja.
 */
export const puddleCells = (seed0: number, boardLayout?: MatchState['boardLayout']): readonly Puddle[] => {
  const open = (position: Position) => !(boardLayout === 'corsair-harbor' && isCorsairWater(position))
    && !(boardLayout === 'mycelium-crossroads' && isMyceliumChasm(position))
  const cells: Puddle[] = []
  let seed = (seed0 ^ 0x9e3779b9) >>> 0
  for (let attempt = 0; attempt < 40 && cells.length < MAX_PUDDLES; attempt += 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const x = seed % 8
    const y = 1 + ((seed >>> 8) % 6)
    if (!open({ x, y }) || cells.some((cell) => cell.x === x && cell.y === y)) continue
    cells.push({ x, y, rotation: ((seed >>> 16) % 628) / 100, scale: .8 + ((seed >>> 4) % 40) / 100 })
  }
  return cells
}

const SURFACE_Y = .062

let texture: CanvasTexture | null = null
/** Degradado radial con un ribete más denso en el borde, como el agua que se acumula al filo. */
const puddleTexture = (): CanvasTexture => {
  if (texture) return texture
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const context = canvas.getContext('2d')
  if (context) {
    const gradient = context.createRadialGradient(32, 32, 2, 32, 32, 32)
    gradient.addColorStop(0, 'rgba(255,255,255,.75)')
    gradient.addColorStop(.72, 'rgba(255,255,255,.55)')
    gradient.addColorStop(.88, 'rgba(255,255,255,.85)')
    gradient.addColorStop(1, 'rgba(255,255,255,0)')
    context.fillStyle = gradient
    context.fillRect(0, 0, 64, 64)
  }
  texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}
const scratch = { matrix: new Matrix4(), position: new Vector3(), quaternion: new Quaternion(), scale: new Vector3(), euler: new Euler() }

export function WetPuddles({ scenario, state, event, reducedMotion }: {
  scenario: ScenarioId
  state: Pick<MatchState, 'seed' | 'terrain' | 'boardLayout'>
  event?: AnimationEvent
  reducedMotion: boolean
}) {
  const wet = WET_SCENARIOS.has(scenario)
  const all = useMemo(() => wet ? puddleCells(state.seed, state.boardLayout) : [], [wet, state.seed, state.boardLayout])
  const cells = useMemo(() => {
    const blocked = new Set(state.terrain.map((terrain) => `${terrain.position.x},${terrain.position.y}`))
    return all.filter((cell) => !blocked.has(`${cell.x},${cell.y}`))
  }, [all, state.terrain])
  const mesh = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const target = mesh.current
    if (!target) return
    cells.forEach((cell, index) => {
      scratch.position.set(gridToWorldX(cell.x), SURFACE_Y, gridToWorldZ(cell.y))
      scratch.quaternion.setFromEuler(scratch.euler.set(-Math.PI / 2, 0, cell.rotation))
      scratch.scale.set(cell.scale, cell.scale * .86, 1)
      target.setMatrixAt(index, scratch.matrix.compose(scratch.position, scratch.quaternion, scratch.scale))
    })
    target.count = cells.length
    target.instanceMatrix.needsUpdate = true
  }, [cells])

  // Onda al entrar en un charco (al mover o al desplegar encima).
  const [ripple, setRipple] = useState<{ readonly key: string; readonly x: number; readonly z: number } | undefined>()
  useEffect(() => {
    if (!wet || reducedMotion || !event?.to || (event.type !== 'move' && event.type !== 'summon')) return
    const to = event.to
    if (!cells.some((cell) => cell.x === to.x && cell.y === to.y)) return
    const timer = window.setTimeout(() => setRipple({ key: event.id, x: gridToWorldX(to.x), z: gridToWorldZ(to.y) }), 0)
    return () => window.clearTimeout(timer)
  }, [event, cells, wet, reducedMotion])
  const ring = useRef<Mesh>(null)
  const born = useRef(0)
  useEffect(() => { born.current = performance.now() }, [ripple])
  useFrame(() => {
    const target = ring.current
    if (!target || !ripple) return
    const t = Math.min(1, (performance.now() - born.current) / RIPPLE_MS)
    target.scale.setScalar(.5 + t * 2.4)
    ;(target.material as MeshBasicMaterial).opacity = .6 * (1 - t)
    target.visible = t < 1
  })

  if (!cells.length) return null
  const murky = scenario === 'cripta-plaga' || scenario === 'caverna-micelio'
  return (
    <group name="charcos" raycast={() => null}>
      <instancedMesh ref={mesh} args={[undefined, undefined, MAX_PUDDLES]} renderOrder={1} raycast={() => null}>
        <circleGeometry args={[.3, 20]} />
        {/* Un charco se reconoce por el reflejo claro del cielo, no por ser oscuro:
            un tono oscuro o un metal espejo se perdían sobre las losas mojadas.
            Brillo del color del cielo con el borde difuminado. */}
        <meshBasicMaterial map={puddleTexture()} color={murky ? '#b9d69c' : '#bfe0f2'} transparent opacity={.5} depthWrite={false} toneMapped={false} polygonOffset polygonOffsetFactor={-2} />
      </instancedMesh>
      {ripple && (
        <mesh key={ripple.key} ref={ring} position={[ripple.x, SURFACE_Y + .006, ripple.z]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2} raycast={() => null}>
          <ringGeometry args={[.12, .155, 28]} />
          <meshBasicMaterial color={murky ? '#b8e39a' : '#bfe8ff'} transparent opacity={.6} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
    </group>
  )
}
