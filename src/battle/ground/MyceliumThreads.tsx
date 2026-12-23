import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { memo, Suspense, useMemo, useRef } from 'react'
import { AdditiveBlending, CanvasTexture, CatmullRomCurve3, MathUtils, Mesh, RepeatWrapping, SRGBColorSpace, TubeGeometry, Vector3, type Group, type MeshBasicMaterial, type MeshStandardMaterial } from 'three'
import type { BoardPiece, Position } from '../../game'
import { withBase } from '../../utils/assets'
import { CELL_SIZE, gridToWorldX, gridToWorldZ } from '../grid/gridCoordinates'
import { withKtx2 } from '../ktx2'
import { ModelBoundary } from '../terrain/ModelBoundary'
import { glowTexture } from '../textures'
import { cellNoise, GROUND_MODELS } from './groundModels'

/** Savia que corre por el hilo: un latido claro sobre ámbar apagado. */
let sap: CanvasTexture | undefined
const sapTexture = () => {
  if (sap) return sap
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 1
  const context = canvas.getContext('2d')
  if (context) {
    const flow = context.createLinearGradient(0, 0, 128, 0)
    flow.addColorStop(0, '#8a5a1e')
    flow.addColorStop(0.35, '#a06a24')
    flow.addColorStop(0.5, '#fff0b8')
    flow.addColorStop(0.65, '#a06a24')
    flow.addColorStop(1, '#8a5a1e')
    context.fillStyle = flow
    context.fillRect(0, 0, 128, 1)
  }
  sap = new CanvasTexture(canvas)
  sap.colorSpace = SRGBColorSpace
  sap.wrapS = RepeatWrapping
  return sap
}

let mat: CanvasTexture | undefined
/** Raíces que se abren desde la seta hasta pasar el borde de la losa. */
const matTexture = () => {
  if (mat) return mat
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const context = canvas.getContext('2d')
  if (context) {
    let seed = 7
    const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
    context.lineCap = 'round'
    const root = (x: number, y: number, angle: number, width: number, left: number) => {
      let heading = angle
      let px = x
      let py = y
      for (let step = 0; step < left; step += 1) {
        heading += (random() - 0.5) * 0.7
        const nx = px + Math.cos(heading) * 9
        const ny = py + Math.sin(heading) * 9
        const fade = Math.max(0, 1 - Math.hypot(nx - size / 2, ny - size / 2) / (size * 0.5))
        const thick = Math.max(0.7, width * (1 - step / left * 0.75))
        // Sombra, resplandor, cuerpo y nervio claro: se lee en mármol y en basalto.
        for (const [grow, color, alpha] of [[3.2, '#2a1405', 0.34], [5, '#ff9a2e', 0.13], [1.4, '#c98a35', 0.95], [0.45, '#fff0bd', 0.9]] as const) {
          context.globalAlpha = alpha * Math.min(1, fade * 3)
          context.strokeStyle = color
          context.lineWidth = thick * grow
          context.beginPath()
          context.moveTo(px, py)
          context.lineTo(nx, ny)
          context.stroke()
        }
        if (step > 1 && random() < 0.24 && width > 1.4) root(nx, ny, heading + (random() < 0.5 ? -1 : 1) * (0.5 + random() * 0.5), width * 0.62, Math.round((left - step) * 0.8))
        px = nx
        py = ny
      }
    }
    for (let index = 0; index < 9; index += 1) root(size / 2, size / 2, (index / 9) * Math.PI * 2 + random() * 0.4, 4.6, 14)
  }
  mat = new CanvasTexture(canvas)
  mat.colorSpace = SRGBColorSpace
  mat.anisotropy = 4
  return mat
}

const SPAN = CELL_SIZE * 0.96
const threads = new Map<number, TubeGeometry[]>()
/** Manojo de hilos entre dos casillas, tumbado sobre el eje X. Hay cuatro trazados y se reutilizan. */
const bundle = (variant: number): TubeGeometry[] => {
  const known = threads.get(variant)
  if (known) return known
  const noise = (salt: number) => cellNoise({ x: variant + 1, y: salt }, 11) - 0.5
  const made = [0.019, 0.013, 0.011, 0.009, 0.007, 0.006].map((radius, strand) => {
    const points = Array.from({ length: 15 }, (_, index) => {
      const t = index / 14
      // Nacen juntos bajo cada seta y se separan a mitad de camino.
      const spread = Math.sin(t * Math.PI)
      return new Vector3((t - 0.5) * SPAN, 0.012 + spread * 0.02 * Math.abs(noise(strand * 9 + index)), (strand - 2.5) * 0.045 * spread + noise(strand * 13 + index * 3) * 0.13 * Math.sqrt(spread) + Math.sin(t * 9 + strand * 2.1) * 0.035 * spread)
    })
    return new TubeGeometry(new CatmullRomCurve3(points), 56, radius, 5)
  })
  threads.set(variant, made)
  return made
}

function Sprout({ position, scale, turn }: { position: readonly [number, number, number]; scale: number; turn: number }) {
  const { scene } = useGLTF(withBase(GROUND_MODELS.sprout[0]), false, false, withKtx2)
  const model = useMemo(() => {
    const copy = scene.clone(true)
    copy.traverse((child) => {
      if (!(child instanceof Mesh)) return
      child.castShadow = true
      child.raycast = () => {}
      const material = child.material as MeshStandardMaterial
      material.color.setScalar(1.5)
      material.emissiveIntensity = 1.8
    })
    return copy
  }, [scene])
  return <primitive object={model} position={position} rotation={[0, turn, 0]} scale={scale} />
}

const Link = memo(function Link({ from, to, elevation, reducedMotion }: { from: Position; to: Position; elevation: number; reducedMotion: boolean }) {
  const root = useRef<Group>(null)
  const born = useRef<number | undefined>(undefined)
  const variant = Math.floor(cellNoise(from, 17) * 4)
  const across = from.x !== to.x
  useFrame(({ clock }) => {
    born.current ??= clock.elapsedTime
    // El hilo crece de una seta a la otra.
    const t = reducedMotion ? 1 : MathUtils.clamp((clock.elapsedTime - born.current) / 0.8, 0, 1)
    root.current?.scale.set(Math.max(0.001, 1 - (1 - t) ** 3), 1, 1)
  })
  const side = cellNoise(to, 23) < 0.5 ? 1 : -1
  return (
    <group name="hilo-micelio" position={[(gridToWorldX(from.x) + gridToWorldX(to.x)) / 2, 0.084 + elevation, (gridToWorldZ(from.y) + gridToWorldZ(to.y)) / 2]} rotation={[0, across ? 0 : Math.PI / 2, 0]}>
      <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
        <planeGeometry args={[SPAN * 1.05, 0.42]} />
        <meshBasicMaterial map={glowTexture('gold')} color="#ffb648" transparent opacity={0.3} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </mesh>
      <group ref={root}>
        {bundle(variant).map((geometry, index) => (
          <mesh key={index} geometry={geometry} raycast={() => null}>
            <meshBasicMaterial map={sapTexture()} toneMapped={false} />
          </mesh>
        ))}
      </group>
      <ModelBoundary fallback={null}>
        <Suspense fallback={null}><Sprout position={[0, 0, side * 0.2]} scale={0.72} turn={cellNoise(from, 29) * 6} /></Suspense>
      </ModelBoundary>
    </group>
  )
})

/** Lo que se ve de la red con la ficha en pie: raíces que salen por debajo y setas a los lados. */
const RootMat = memo(function RootMat({ position, elevation, reducedMotion }: { position: Position; elevation: number; reducedMotion: boolean }) {
  const plate = useRef<Mesh>(null)
  const born = useRef<number | undefined>(undefined)
  const phase = cellNoise(position, 37)
  useFrame(({ clock }) => {
    if (!plate.current) return
    born.current ??= clock.elapsedTime
    const t = reducedMotion ? 1 : MathUtils.clamp((clock.elapsedTime - born.current) / 0.9, 0, 1)
    plate.current.scale.setScalar(0.25 + 0.75 * (1 - (1 - t) ** 3))
    ;(plate.current.material as MeshBasicMaterial).opacity = t * (reducedMotion ? 0.95 : 0.88 + Math.sin(clock.elapsedTime * 1.4 + phase * 6) * 0.12)
  })
  return (
    <group name="raices-micelio" position={[gridToWorldX(position.x), 0.086 + elevation, gridToWorldZ(position.y)]}>
      <mesh ref={plate} rotation={[-Math.PI / 2, 0, Math.floor(phase * 4) * Math.PI / 2]} raycast={() => null}>
        <planeGeometry args={[CELL_SIZE * 1.42, CELL_SIZE * 1.42]} />
        <meshBasicMaterial map={matTexture()} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
      <ModelBoundary fallback={null}>
        <Suspense fallback={null}>
          <Sprout position={[-0.41, -0.03, 0.24]} scale={0.95} turn={phase * 6} />
          <Sprout position={[0.42, -0.03, 0.1]} scale={0.72} turn={phase * 6 + 2} />
        </Suspense>
      </ModelBoundary>
    </group>
  )
})

/** Red de los hongos: hilos vivos entre setas vecinas, con la savia corriendo. */
export function MyceliumThreads({ links, elevationOf, reducedMotion }: { links: readonly { readonly from: BoardPiece; readonly to: BoardPiece }[]; elevationOf: (position: Position) => number; reducedMotion: boolean }) {
  useFrame(({ clock }) => {
    if (sap && !reducedMotion) sap.offset.x = -(clock.elapsedTime * 0.32) % 1
  })
  const nodes = useMemo(() => [...new Map(links.flatMap(({ from, to }) => [[from.instanceId, from], [to.instanceId, to]] as const)).values()], [links])
  return <>
    {nodes.map(({ instanceId, position }) => <RootMat key={`${instanceId}-${position.x}-${position.y}`} position={position} elevation={elevationOf(position)} reducedMotion={reducedMotion} />)}
    {links.map(({ from, to }) => <Link key={`${from.instanceId}-${to.instanceId}`} from={from.position} to={to.position} elevation={Math.max(elevationOf(from.position), elevationOf(to.position))} reducedMotion={reducedMotion} />)}
  </>
}
