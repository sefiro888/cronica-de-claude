import { useFrame } from '@react-three/fiber'
import { memo, useEffect, useMemo, useRef } from 'react'
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, InstancedMesh, MeshBasicMaterial, Object3D, SphereGeometry, TubeGeometry, Vector3,
  type Group, type Points,
} from 'three'
import type { GraphicsQuality } from '../store/preferences'
import { useFestival } from '../progress/useFestival'
import { BoardDrift, type DriftLook } from './BoardDrift'
import { BOARD_WORLD_HALF } from './grid/gridCoordinates'
import { glowTexture, type BoardTileStyle } from './textures'
import { usePageVisibility } from './usePageVisibility'

const SNOW: DriftLook = { count: 110, color: '#f6fbff', size: 0.075, vx: 0.1, vy: -0.36, vz: 0.05, height: 3.4, y: 0.12, opacity: 0.8, glowing: false, tint: 'arcane', wobble: 1.1 }
const SPARKS: DriftLook = { count: 40, color: '#ffae5c', size: 0.045, vx: 0.08, vy: 0.55, vz: 0.04, height: 2.8, y: 0.1, opacity: 0.8, glowing: true, tint: 'ember', wobble: 0.7 }
const LIGHTS = ['#ffd98a', '#ff7a5c', '#7fcaff', '#9ce07e', '#ffb0dc'].map((tone) => new Color(tone))

const POSTS = 4
const PER_SPAN = 7
const SIDE = BOARD_WORLD_HALF + 0.34
const POST_HEIGHT = 0.6

/** Luces de fiesta a los dos lados del tablero, fuera de las casillas: visten sin tapar una sola ficha. */
function StringLights({ reducedMotion }: { reducedMotion: boolean }) {
  const glow = useRef<Points>(null)
  const parts = useMemo(() => {
    const post = (side: number, index: number) => new Vector3(side * SIDE, POST_HEIGHT, -BOARD_WORLD_HALF + (index / (POSTS - 1)) * BOARD_WORLD_HALF * 2)
    const bulbs: Vector3[] = []
    const ropes = [-1, 1].map((side) => {
      const along: Vector3[] = []
      for (let span = 0; span < POSTS - 1; span += 1) for (let step = 0; step <= PER_SPAN; step += 1) {
        const part = step / PER_SPAN
        const point = post(side, span).lerp(post(side, span + 1), part)
        point.y -= 4 * part * (1 - part) * 0.26
        if (step < PER_SPAN || span === POSTS - 2) along.push(point)
        if (step && step < PER_SPAN) bulbs.push(point.clone().setY(point.y - 0.045))
      }
      return new TubeGeometry(new CatmullRomCurve3(along), 64, 0.014, 4)
    })
    const spot = new Object3D()
    const globes = new InstancedMesh(new SphereGeometry(0.048, 8, 6), new MeshBasicMaterial({ toneMapped: false }), bulbs.length)
    const halo = new BufferGeometry().setFromPoints(bulbs)
    const tones = new Float32Array(bulbs.length * 3)
    bulbs.forEach((bulb, index) => {
      spot.position.copy(bulb)
      spot.updateMatrix()
      globes.setMatrixAt(index, spot.matrix)
      const tone = LIGHTS[index % LIGHTS.length]!
      globes.setColorAt(index, tone)
      tone.toArray(tones, index * 3)
    })
    halo.setAttribute('color', new BufferAttribute(tones, 3))
    return { ropes, globes, halo, count: bulbs.length, posts: [-1, 1].flatMap((side) => Array.from({ length: POSTS }, (_, index) => post(side, index))) }
  }, [])
  useEffect(() => () => {
    parts.ropes.forEach((rope) => rope.dispose())
    parts.globes.geometry.dispose()
    ;(parts.globes.material as MeshBasicMaterial).dispose()
    parts.globes.dispose()
    parts.halo.dispose()
  }, [parts])

  const last = useRef(0)
  const visible = usePageVisibility()
  useFrame(({ clock }) => {
    const now = clock.elapsedTime
    // Diez pasos por segundo bastan para un parpadeo tranquilo.
    if (!glow.current || reducedMotion || !visible.current || now - last.current < 0.1) return
    last.current = now
    const tones = glow.current.geometry.getAttribute('color') as BufferAttribute
    for (let index = 0; index < parts.count; index += 1) {
      const strength = 0.55 + 0.45 * Math.sin(now * 1.7 + index * 1.9)
      const { r, g, b } = LIGHTS[index % LIGHTS.length]!
      tones.setXYZ(index, r * strength, g * strength, b * strength)
    }
    tones.needsUpdate = true
  })

  return (
    <group>
      {parts.ropes.map((rope, index) => <mesh key={index} geometry={rope}><meshStandardMaterial color="#1d3a2b" roughness={0.9} /></mesh>)}
      {parts.posts.map((post) => (
        <mesh key={`${post.x}${post.z}`} position={[post.x, POST_HEIGHT / 2, post.z]}><cylinderGeometry args={[0.018, 0.026, POST_HEIGHT, 6]} /><meshStandardMaterial color="#4a3424" roughness={0.85} /></mesh>
      ))}
      <primitive object={parts.globes} />
      <points ref={glow} geometry={parts.halo}>
        <pointsMaterial size={0.62} map={glowTexture('gold')} vertexColors transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </points>
    </group>
  )
}

/** Faroles de papel que suben alrededor de la mesa y se pierden en lo alto. */
function RisingLanterns({ reducedMotion }: { reducedMotion: boolean }) {
  const group = useRef<Group>(null)
  const lanterns = useMemo(() => Array.from({ length: 14 }, (_, index) => {
    const side = index % 2 ? 1 : -1
    return {
      x: side * (BOARD_WORLD_HALF + 0.5 + ((index * 13) % 10) * 0.2), z: ((index * 37) % 100) / 100 * BOARD_WORLD_HALF * 2 - BOARD_WORLD_HALF,
      start: ((index * 29) % 100) / 100, speed: 0.11 + (index % 4) * 0.025, scale: 0.8 + (index % 3) * 0.22,
    }
  }), [])
  const visible = usePageVisibility()
  useFrame(({ clock }) => {
    if (!group.current || reducedMotion || !visible.current) return
    const now = clock.elapsedTime
    group.current.children.forEach((lantern, index) => {
      const { x, z, start, speed } = lanterns[index]!
      lantern.position.set(x + Math.sin(now * 0.5 + index) * 0.1, 0.1 + ((start * 4 + now * speed) % 4), z + Math.cos(now * 0.4 + index * 2) * 0.08)
    })
  })
  return (
    <group ref={group}>
      {lanterns.map(({ x, z, start, scale }) => (
        <group key={`${x}${z}`} position={[x, 0.1 + start * 4, z]} scale={scale}>
          <mesh><cylinderGeometry args={[0.13, 0.095, 0.25, 10]} /><meshBasicMaterial color="#ffb25e" toneMapped={false} /></mesh>
          <sprite scale={[0.85, 0.85, 1]}><spriteMaterial map={glowTexture('ember')} transparent opacity={0.6} depthWrite={false} blending={AdditiveBlending} /></sprite>
        </group>
      ))}
    </group>
  )
}

/** Dos hogueras en las esquinas de tu lado. */
function Bonfires({ reducedMotion }: { reducedMotion: boolean }) {
  const group = useRef<Group>(null)
  const visible = usePageVisibility()
  useFrame(({ clock }) => {
    if (!group.current || reducedMotion || !visible.current) return
    const now = clock.elapsedTime
    group.current.children.forEach((fire, side) => fire.children.forEach((flame, index) => {
      if (!flame.userData.flame) return
      const lick = Math.sin(now * (7 + index) + index * 2 + side * 3)
      flame.scale.set(0.42 + lick * 0.05, 0.86 - index * 0.09 + lick * 0.12, 1)
    }))
  })
  return (
    <group ref={group}>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * (BOARD_WORLD_HALF + 0.62), 0, BOARD_WORLD_HALF - 0.4]}>
          {[0, 1, 2].map((log) => (
            <mesh key={`tronco-${log}`} position={[0, 0.07, 0]} rotation={[Math.PI / 2 - 0.25, 0, (log * Math.PI * 2) / 3]}><cylinderGeometry args={[0.045, 0.05, 0.56, 7]} /><meshStandardMaterial color="#3b2416" roughness={0.95} /></mesh>
          ))}
          {[0, 1, 2, 3].map((index) => (
            <sprite key={index} userData={{ flame: true }} center={[0.5, 0.2]} position={[(index - 1.5) * 0.09, 0.1, (index % 2) * 0.06]} scale={[0.42, 0.86 - index * 0.09, 1]}>
              <spriteMaterial map={glowTexture('ember')} color={index % 2 ? '#ffd27a' : '#ff7a35'} transparent opacity={0.9} depthWrite={false} blending={AdditiveBlending} />
            </sprite>
          ))}
          <sprite position={[0, 0.3, 0]} scale={[2.2, 1.8, 1]}><spriteMaterial map={glowTexture('ember')} transparent opacity={0.28} depthWrite={false} blending={AdditiveBlending} /></sprite>
        </group>
      ))}
    </group>
  )
}

const BURSTS = 6
const RAYS = 44
const CYCLE = 7

/** Fuegos artificiales al fondo, detrás del Nexo rival. */
function Fireworks({ reducedMotion }: { reducedMotion: boolean }) {
  const points = useRef<Points>(null)
  const { geometry, rays } = useMemo(() => {
    const total = BURSTS * RAYS
    // Esfera de Fibonacci: los rayos salen parejos en todas direcciones.
    const directions = Array.from({ length: total }, (_, index) => {
      const ray = index % RAYS
      const y = 1 - (2 * (ray + 0.5)) / RAYS
      const flat = Math.sqrt(1 - y * y)
      return new Vector3(Math.cos(ray * 2.4) * flat, y, Math.sin(ray * 2.4) * flat).multiplyScalar(ray % 3 ? 1 : 0.6)
    })
    const shape = new BufferGeometry()
    shape.setAttribute('position', new BufferAttribute(new Float32Array(total * 3), 3))
    shape.setAttribute('color', new BufferAttribute(new Float32Array(total * 3), 3))
    return { geometry: shape, rays: directions }
  }, [])
  useEffect(() => () => geometry.dispose(), [geometry])
  const visible = usePageVisibility()
  useFrame(({ clock }) => {
    if (!points.current || reducedMotion || !visible.current) return
    const place = geometry.getAttribute('position') as BufferAttribute
    const tone = geometry.getAttribute('color') as BufferAttribute
    for (let burst = 0; burst < BURSTS; burst += 1) {
      const time = clock.elapsedTime + burst * (CYCLE / BURSTS)
      const round = Math.floor(time / CYCLE)
      const age = (time % CYCLE) / 1.9
      const seed = burst * 7 + round * 3
      const center = [((seed * 37) % 100) / 100 * 11 - 5.5, 2.9 + ((seed * 53) % 100) / 100 * 2, -BOARD_WORLD_HALF - 3.5 - (seed % 3)] as const
      const spread = 1.5 * (1 - Math.exp(-3 * age))
      const light = age < 1 ? (1 - age) ** 1.3 : 0
      const color = LIGHTS[(burst + round) % LIGHTS.length]!
      for (let ray = 0; ray < RAYS; ray += 1) {
        const index = burst * RAYS + ray
        const aim = rays[index]!
        place.setXYZ(index, center[0] + aim.x * spread, center[1] + aim.y * spread - age * age * 0.55, center[2] + aim.z * spread)
        tone.setXYZ(index, color.r * light, color.g * light, color.b * light)
      }
    }
    place.needsUpdate = true
    tone.needsUpdate = true
  })
  return (
    <points ref={points} geometry={geometry} frustumCulled={false}>
      <pointsMaterial size={0.26} map={glowTexture('gold')} vertexColors transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
    </points>
  )
}

/** Las fiestas del calendario en la mesa (G34). Todo queda fuera de las casillas o por encima de ellas, y nada recibe el ratón. */
export const FestiveBoard = memo(function FestiveBoard({ terrainStyle, quality, reducedMotion }: { terrainStyle: BoardTileStyle; quality: GraphicsQuality; reducedMotion: boolean }) {
  const festival = useFestival()?.id
  if (!festival || quality === 'low') return null
  const winter = festival === 'noche-blanca' || festival === 'fuegos'
  return (
    <group raycast={() => null}>
      {winter && <StringLights reducedMotion={reducedMotion} />}
      {festival === 'noche-blanca' && <BoardDrift terrainStyle={terrainStyle} look={SNOW} quality={quality} reducedMotion={reducedMotion} />}
      {festival === 'fuegos' && <Fireworks reducedMotion={reducedMotion} />}
      {festival === 'faroles' && <RisingLanterns reducedMotion={reducedMotion} />}
      {festival === 'hogueras' && <><Bonfires reducedMotion={reducedMotion} /><BoardDrift terrainStyle={terrainStyle} look={SPARKS} quality={quality} reducedMotion={reducedMotion} /></>}
    </group>
  )
})
