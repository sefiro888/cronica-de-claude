import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { BoxGeometry, CanvasTexture, DodecahedronGeometry, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, SRGBColorSpace, TetrahedronGeometry, WebGLRenderTarget } from 'three'
import { BATTLE_CARD_BY_ID as CARD_BY_ID, COMMANDER_BY_ID } from '../game'
import { glowTexture } from './textures'
import { choreographyWarmup } from './SpellChoreography'
import { elementWarmup, peopleWarmup } from './ElementStrike'
import { mattersOf } from './strikeMatters'
import { emblematicWarmup } from './EmblematicSpell'
import { sheenWarmup } from './CardSheen'
import { shatterWarmup } from './CardShatter'
import { livingArtWarmup } from './livingArt'
import { arenaDustWarmup } from './ArenaReaction'

type HitMaterial = 'stone' | 'metal' | 'crystal' | 'organic' | 'spirit'
// Los impactos sucesivos comparten geometría y material. Así se evita crear y
// liberar recursos gráficos cada vez que una unidad recibe daño.
const fragmentGeometries = {
  metal: new BoxGeometry(), crystal: new TetrahedronGeometry(),
  stone: new DodecahedronGeometry(1, 0), organic: new DodecahedronGeometry(1, 0),
} as const

const scarGeometry = new PlaneGeometry(1, 1)
let scarMaterial: MeshBasicMaterial | undefined
/**
 * Testigos de la carta que cae al morir (`FallenPieces`). Su arte y su marco
 * usan materiales transparentes que no comparte ninguna ficha viva; al
 * terminar la caída se liberaban y Three.js destruía el programa, así que
 * CADA baja volvía a compilarlo en mitad del golpe (getProgramInfoLog en el
 * perfil de combate). Mientras estos testigos vivan, el programa se reutiliza.
 */
let fallenKeepers: Mesh[] | undefined
const fallenWitnesses = () => {
  if (fallenKeepers) return fallenKeepers
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 4
  const face = new CanvasTexture(canvas)
  face.colorSpace = SRGBColorSpace
  fallenKeepers = [
    new Mesh(scarGeometry, new MeshStandardMaterial({ map: face, emissiveMap: face, emissive: '#ffffff', transparent: true, opacity: 1 })),
    new Mesh(scarGeometry, new MeshStandardMaterial({ color: '#5a1a1a', transparent: true, opacity: 1, emissive: '#ff6b65', emissiveIntensity: 0.06 })),
  ]
  return fallenKeepers
}
const fragmentMaterials = {
  metal: new MeshStandardMaterial({ color: '#9c8770', roughness: 0.3, metalness: 0.65, transparent: true, opacity: 1, depthWrite: false }),
  crystal: new MeshStandardMaterial({ color: '#bcdde0', roughness: 0.18, metalness: 0.04, transparent: true, opacity: 1, depthWrite: false }),
  stone: new MeshStandardMaterial({ color: '#7a746b', roughness: 0.9, metalness: 0.04, transparent: true, opacity: 1, depthWrite: false }),
  organic: new MeshStandardMaterial({ color: '#4b4c2e', roughness: 0.9, metalness: 0.04, transparent: true, opacity: 1, depthWrite: false }),
} as const

/** Compila las variantes del impacto cuando el escenario ya está visible.
 * El material sigue vivo para que Three.js reutilice el programa al golpear. */
export function PrepareCombatEffects({ cardIds = [] }: { readonly cardIds?: readonly string[] }) {
  const { gl, camera, scene } = useThree()
  const spellKey = [...new Set(cardIds)].sort().join('|')
  useEffect(() => {
    const prepare = () => {
      const fragments = new Group()
      // La primera baja crea una mancha texturada con mezcla normal. Preparar
      // solo los tajos aditivos no evitaba compilar esta variante en combate.
      scarMaterial ??= new MeshBasicMaterial({ map: glowTexture('shadow'), transparent: true, depthWrite: false })
      fragments.add(new Mesh(scarGeometry, scarMaterial))
      for (const keeper of fallenWitnesses()) fragments.add(keeper.clone())
      for (const keeper of choreographyWarmup()) fragments.add(keeper.clone())
      for (const keeper of elementWarmup(mattersOf(spellKey.split('|'), (id) => CARD_BY_ID[id]))) fragments.add(keeper.clone())
      const peoples = spellKey.split('|').map((id) => (CARD_BY_ID[id] ?? COMMANDER_BY_ID[id])?.faction).filter((people) => people !== undefined)
      for (const keeper of peopleWarmup(peoples)) fragments.add(keeper.clone())
      fragments.add(sheenWarmup().clone())
      fragments.add(shatterWarmup().clone())
      fragments.add(livingArtWarmup().clone())
      fragments.add(arenaDustWarmup().clone())
      for (const keeper of emblematicWarmup(spellKey.split('|'))) fragments.add(keeper.clone())
      for (const kind of ['metal', 'crystal', 'stone', 'organic'] as const) {
        const mesh = new InstancedMesh(fragmentGeometries[kind], fragmentMaterials[kind], 1)
        mesh.setMatrixAt(0, new Object3D().matrix)
        fragments.add(mesh)
      }
      // `compile` y no `compileAsync`: el sondeo de este último falla si un
      // material se libera antes de estar listo (ver ScenePrecompile).
      try {
        gl.compile(fragments, camera, scene)
        // El agua que refleja vuelve a dibujar la escena en una textura, con
        // otro espacio de color y sin tono: son programas distintos. Sin esta
        // segunda pasada, el primer efecto reflejado se compilaba al golpear.
        const target = new WebGLRenderTarget(1, 1)
        const previous = gl.getRenderTarget()
        try {
          gl.setRenderTarget(target)
          gl.compile(fragments, camera, scene)
        } finally {
          gl.setRenderTarget(previous)
          target.dispose()
        }
      } catch {
        // El render normal compilará el material si el dispositivo no admite esta preparación.
      }
    }
    if (typeof window.requestIdleCallback === 'function') {
      const handle = window.requestIdleCallback(prepare, { timeout: 1000 })
      return () => window.cancelIdleCallback(handle)
    }
    const handle = window.setTimeout(prepare, 400)
    return () => window.clearTimeout(handle)
  }, [gl, camera, scene, spellKey])
  return null
}
export const materialOf = (cardId?: string): HitMaterial => {
  const card = cardId ? CARD_BY_ID[cardId] : undefined
  if (!card) return 'stone'
  if (/Autómata|Máquina|Armadura/.test(card.subtype ?? '') || card.faction === 'forja') return 'metal'
  if (card.type === 'structure') return /Cristal/.test(card.subtype ?? '') ? 'crystal' : 'stone'
  if (card.faction === 'void' || card.faction === 'shadow') return 'spirit'
  if (/Cristal|Elemental de hielo/.test(card.subtype ?? '') || card.faction === 'arcane' || card.faction === 'fimbul') return 'crystal'
  return /Gólem|Estatua/.test(card.subtype ?? '') ? 'stone' : 'organic'
}

/** Fragmentos físicos sin gore. Un solo dibujo instanciado evita multiplicar
 * llamadas de render cuando un hechizo golpea varias piezas seguidas. */
export function ImpactDebris({ at, cardId, durationMs, destruction = false }: {
  readonly at: readonly [number, number]
  readonly cardId?: string
  readonly durationMs: number
  readonly destruction?: boolean
}) {
  const material = materialOf(cardId)
  const particles = useRef<InstancedMesh>(null)
  const start = useRef<number | null>(null)
  const transform = useMemo(() => new Object3D(), [])
  const seeds = useMemo(() => Array.from({ length: destruction ? 14 : 8 }, (_, index) => {
    const angle = index * 2.39996
    return { x: Math.cos(angle), z: Math.sin(angle), speed: 0.32 + index % 4 * 0.11, size: 0.026 + index % 3 * 0.012 }
  }), [destruction])
  useFrame(() => {
    const mesh = particles.current
    if (!mesh) return
    if (start.current === null) start.current = performance.now()
    const t = Math.min(1, (performance.now() - start.current) / Math.max(1, durationMs))
    const burst = 1 - Math.pow(1 - t, 2)
    seeds.forEach((seed, index) => {
      const reach = burst * seed.speed * (destruction ? 1.4 : 1)
      transform.position.set(seed.x * reach, Math.max(0.11, 0.45 + t * seed.speed * 1.4 - t * t * 0.7), seed.z * reach)
      transform.rotation.set(t * 4 + index, index * 1.7, t * 3 + index)
      const size = seed.size * (1 - Math.max(0, (t - 0.5) / 0.5)) * (destruction ? 1.6 : 1)
      // Las esquirlas metálicas y cristalinas necesitan una silueta legible
      // desde la cámara de juego, sin añadir más llamadas de render.
      const emphasis = destruction ? material === 'metal' ? 2 : material === 'crystal' ? 1.4 : 1 : 1
      transform.scale.set(size * emphasis, size * emphasis * (material === 'metal' ? 0.35 : 0.75), size * emphasis * (material === 'crystal' ? 2.1 : 1))
      transform.updateMatrix()
      mesh.setMatrixAt(index, transform.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  })
  if (material === 'spirit') return null
  return <instancedMesh ref={particles} args={[fragmentGeometries[material], fragmentMaterials[material], seeds.length]}
    position={[at[0], 0, at[1]]} frustumCulled={false} dispose={null} />
}
