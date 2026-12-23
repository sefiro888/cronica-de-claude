import { useFrame } from '@react-three/fiber'
import { memo, useMemo, useRef } from 'react'
import { MathUtils, type Group, type Mesh, type ShaderMaterial, type Sprite } from 'three'
import type { Position } from '../../game'
import { gridToWorldX, gridToWorldZ, TILE_SIZE } from '../grid/gridCoordinates'
import { smokeTexture } from '../materials/smokeTexture'
import { cellNoise } from './groundModels'

const vertexShader = /* glsl */`
varying vec2 vPlace;
void main() { vPlace = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`

const fragmentShader = /* glsl */`
varying vec2 vPlace;
uniform float uTime, uSeed, uShown;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { return noise(p) * .55 + noise(p * 2.1 + 5.) * .3 + noise(p * 4.3 + 11.) * .15; }
void main() {
  float r = length(vPlace) / .5;
  float a = atan(vPlace.y, vPlace.x);
  // La bruma gira en remolino: más deprisa cuanto más adentro.
  float turn = uTime * .22 + (1. - r) * 1.5;
  vec2 q = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * vPlace * 4.4 + uSeed * 20.;
  float body = fbm(q + fbm(q * .7 - uTime * .12) * 1.4);
  float veil = (.34 + .66 * smoothstep(.3, .7, body)) * smoothstep(1., .5, r);
  // Orilla: el límite de la casilla cubierta tiene que leerse de un vistazo.
  float shore = r + (noise(vec2(a * 2.2 + uSeed * 9., uTime * .35)) - .5) * .16;
  float rim = smoothstep(.10, .0, abs(shore - .82)) * (.55 + .45 * noise(vec2(a * 4., -uTime * .6)));
  vec3 color = mix(vec3(.30, .66, .64), vec3(.86, 1., .97), body);
  color = mix(color, vec3(.52, 1., .92), rim);
  gl_FragColor = vec4(color, (veil * .8 + rim * .8) * uShown);
  #include <colorspace_fragment>
}`

const PUFFS = 7

/** Niebla de los corsarios sobre una casilla: remolino a ras y jirones que la rodean. */
export const CorsairMist = memo(function CorsairMist({ position, leaving = false, reducedMotion }: { position: Position; leaving?: boolean; reducedMotion: boolean }) {
  const swirl = useRef<ShaderMaterial>(null)
  const sheet = useRef<Mesh>(null)
  const puffs = useRef<Group>(null)
  const born = useRef<number | undefined>(undefined)
  const seed = cellNoise(position, 31)
  const uniforms = useMemo(() => ({ uTime: { value: seed * 40 }, uSeed: { value: seed }, uShown: { value: 0 } }), [seed])
  useFrame(({ clock }) => {
    const time = clock.elapsedTime
    born.current ??= time
    const age = time - born.current
    const shown = reducedMotion ? (leaving ? 0 : 1) : leaving ? 1 - MathUtils.clamp(age / 0.9, 0, 1) : MathUtils.clamp(age / 0.9, 0, 1)
    if (swirl.current) {
      if (!reducedMotion) swirl.current.uniforms.uTime!.value = seed * 40 + time
      swirl.current.uniforms.uShown!.value = shown
    }
    // Al disiparse se abre; al formarse, se cierra sobre la casilla.
    sheet.current?.scale.setScalar(leaving ? 1.35 - shown * 0.35 : 0.6 + shown * 0.4)
    puffs.current?.children.forEach((child, index) => {
      const own = index / PUFFS + seed
      const angle = own * Math.PI * 2 + (reducedMotion ? 0 : time * 0.16)
      const reach = 0.33 + Math.sin(time * 0.5 + own * 9) * 0.04 + (leaving ? (1 - shown) * 0.3 : 0)
      child.position.set(Math.cos(angle) * reach, 0.13 + 0.04 * Math.sin(time * 0.7 + own * 11), Math.sin(angle) * reach)
      const puff = child as Sprite
      puff.material.rotation = own * 6 + time * 0.09 * (index % 2 ? 1 : -1)
      puff.material.opacity = shown * 0.62
    })
  })
  return (
    <group name="niebla-corsaria" position={[gridToWorldX(position.x), 0.088, gridToWorldZ(position.y)]}>
      <mesh ref={sheet} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
        <planeGeometry args={[TILE_SIZE * 1.18, TILE_SIZE * 1.18]} />
        <shaderMaterial ref={swirl} vertexShader={vertexShader} fragmentShader={fragmentShader} uniforms={uniforms} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <group ref={puffs}>
        {Array.from({ length: PUFFS }, (_, index) => (
          <sprite key={index} scale={[0.58, 0.4, 1]} raycast={() => null}>
            <spriteMaterial map={smokeTexture((index % 3) as 0 | 1 | 2)} color="#b9efe6" transparent opacity={0} depthWrite={false} />
          </sprite>
        ))}
      </group>
    </group>
  )
})

