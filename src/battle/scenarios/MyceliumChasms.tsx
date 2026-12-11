import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, CanvasTexture, Color, Euler, SRGBColorSpace, Matrix4, Quaternion, Vector3, type InstancedMesh, type MeshBasicMaterial, type MeshStandardMaterial } from 'three'
import { MYCELIUM_CROSSROADS_ROWS } from '../../game/terrain'
import { CELL_SIZE, gridToWorldX, gridToWorldZ } from '../grid/gridCoordinates'

/**
 * Abismos de la Caverna del Micelio (checklist 97): los huecos del tablero
 * dejaban ver un plano morado liso. Ahora cada uno tiene fondo que respira,
 * hebras de micelio luminosas que lo cruzan y esporas que flotan despacio.
 * Todo en mallas instanciadas: tres dibujos para los diez huecos.
 */
export const MYCELIUM_CHASMS = MYCELIUM_CROSSROADS_ROWS.flatMap((row, y) =>
  [...row].flatMap((char, x) => (char === '.' ? [{ x: gridToWorldX(x), z: gridToWorldZ(y), seed: y * 8 + x }] : [])))

export const SPORES_PER_CHASM = 7
export const THREADS_PER_CHASM = 2

/** Pseudoaleatorio estable por hueco y pieza: el abismo no cambia entre partidas. */
export const chasmNoise = (seed: number, index: number): number => {
  const value = Math.sin(seed * 127.1 + index * 311.7) * 43758.5453
  return value - Math.floor(value)
}

/** Brillo del fondo: nace en el centro del hueco y se apaga hacia los bordes. */
const glowTexture = (): CanvasTexture | undefined => {
  if (typeof document === 'undefined') return undefined
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const context = canvas.getContext('2d')
  if (!context) return undefined
  const gradient = context.createRadialGradient(32, 32, 2, 32, 32, 34)
  gradient.addColorStop(0, '#ffffff')
  gradient.addColorStop(.35, '#8c8c8c')
  gradient.addColorStop(1, '#000000')
  context.fillStyle = gradient
  context.fillRect(0, 0, 64, 64)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

const SPORE_COLORS = ['#e2a6ff', '#8ff0dc', '#ffd59a'] as const

export function MyceliumChasms({ reducedMotion }: { reducedMotion: boolean }) {
  const spores = useRef<InstancedMesh>(null)
  const threads = useRef<InstancedMesh>(null)
  // Los diez fondos son una malla instanciada: respiran a la vez y es un solo dibujo.
  const floors = useRef<InstancedMesh>(null)
  const floor = useRef<MeshStandardMaterial>(null)
  const glow = useMemo(() => glowTexture(), [])
  const threadMaterial = useRef<MeshBasicMaterial>(null)
  const sporeData = useMemo(() => MYCELIUM_CHASMS.flatMap((chasm) => Array.from({ length: SPORES_PER_CHASM }, (_, index) => ({
    x: chasm.x + (chasmNoise(chasm.seed, index) - .5) * CELL_SIZE * .8,
    z: chasm.z + (chasmNoise(chasm.seed, index + 20) - .5) * CELL_SIZE * .8,
    y: -.62 + chasmNoise(chasm.seed, index + 40) * .5,
    phase: chasmNoise(chasm.seed, index + 60) * Math.PI * 2,
    size: .025 + chasmNoise(chasm.seed, index + 80) * .03,
    color: SPORE_COLORS[index % SPORE_COLORS.length]!,
  }))), [])

  useLayoutEffect(() => {
    const matrix = new Matrix4()
    const rotation = new Quaternion()
    const euler = new Euler()
    const scale = new Vector3()
    const position = new Vector3()
    const color = new Color()
    MYCELIUM_CHASMS.forEach((chasm, cell) => {
      euler.set(-Math.PI / 2, 0, 0)
      floors.current?.setMatrixAt(cell, matrix.compose(position.set(chasm.x, -.72, chasm.z), rotation.setFromEuler(euler), scale.setScalar(1)))
      for (let index = 0; index < THREADS_PER_CHASM; index += 1) {
        const angle = chasmNoise(chasm.seed, index + 100) * Math.PI
        euler.set(0, angle, (chasmNoise(chasm.seed, index + 120) - .5) * .25)
        rotation.setFromEuler(euler)
        position.set(chasm.x, -.3 - index * .14, chasm.z)
        scale.set(CELL_SIZE * (1.05 + chasmNoise(chasm.seed, index + 140) * .25), 1, 1)
        threads.current?.setMatrixAt(cell * THREADS_PER_CHASM + index, matrix.compose(position, rotation, scale))
      }
    })
    if (threads.current) threads.current.instanceMatrix.needsUpdate = true
    if (floors.current) floors.current.instanceMatrix.needsUpdate = true
    const mesh = spores.current
    if (!mesh) return
    sporeData.forEach((spore, index) => {
      mesh.setMatrixAt(index, matrix.compose(position.set(spore.x, spore.y, spore.z), rotation.identity(), scale.setScalar(spore.size / .04)))
      mesh.setColorAt(index, color.set(spore.color))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [sporeData])

  useFrame(({ clock }) => {
    if (reducedMotion) return
    const time = clock.elapsedTime
    if (floor.current) floor.current.emissiveIntensity = .7 + Math.sin(time * .9) * .25
    if (threadMaterial.current) threadMaterial.current.opacity = .3 + Math.sin(time * 1.3) * .12
    const mesh = spores.current
    if (!mesh) return
    const matrix = new Matrix4()
    const position = new Vector3()
    const rotation = new Quaternion()
    const scale = new Vector3()
    sporeData.forEach((spore, index) => {
      const rise = (time * .08 + spore.phase / (Math.PI * 2)) % 1
      position.set(spore.x + Math.sin(time * .7 + spore.phase) * .05, spore.y + rise * .35, spore.z + Math.cos(time * .6 + spore.phase) * .05)
      const fade = Math.sin(rise * Math.PI)
      mesh.setMatrixAt(index, matrix.compose(position, rotation, scale.setScalar((spore.size / .04) * (.4 + fade * .6))))
    })
    mesh.instanceMatrix.needsUpdate = true
  })

  return <group name="abismos-micelio" raycast={() => null}>
    <instancedMesh ref={floors} name="fondos-micelio" args={[undefined, undefined, MYCELIUM_CHASMS.length]} frustumCulled={false}>
      <planeGeometry args={[CELL_SIZE * .96, CELL_SIZE * .96]} />
      <meshStandardMaterial ref={floor} color="#07040b" emissive="#9a5ad8" emissiveMap={glow} emissiveIntensity={.7} roughness={1} />
    </instancedMesh>
    <instancedMesh ref={threads} name="hebras-micelio" args={[undefined, undefined, MYCELIUM_CHASMS.length * THREADS_PER_CHASM]} frustumCulled={false}>
      <boxGeometry args={[1, .008, .008]} />
      <meshBasicMaterial ref={threadMaterial} color="#b58ae6" transparent opacity={.35} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
    </instancedMesh>
    <instancedMesh ref={spores} name="esporas-micelio" args={[undefined, undefined, sporeData.length]} frustumCulled={false}>
      <sphereGeometry args={[.04, 8, 6]} />
      <meshBasicMaterial color="#e8c4ff" transparent opacity={.9} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
    </instancedMesh>
  </group>
}
