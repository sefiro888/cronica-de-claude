import { useFrame } from '@react-three/fiber'
import { memo, useMemo, useRef } from 'react'
import { AdditiveBlending, type Group, type ShaderMaterial } from 'three'
import type { Position } from '../../game'
import { TILE_SIZE } from '../grid/gridCoordinates'
import { glowTexture } from '../textures'
import { cellNoise } from './groundModels'

const vertexShader = /* glsl */`
varying vec2 vPlace;
void main() { vPlace = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`

const fragmentShader = /* glsl */`
varying vec2 vPlace;
uniform float uTime, uSeed, uHalf;
vec2 hash2(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
float hash(vec2 p) { return hash2(p).x; }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// Distancia a la grieta más cercana entre placas de costra.
float crust(vec2 p) {
  vec2 cell = floor(p), f = fract(p), near = vec2(0.), away = vec2(0.);
  float best = 8.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y)); vec2 r = g + hash2(cell + g) - f; float d = dot(r, r);
    if (d < best) { best = d; near = r; away = g; }
  }
  best = 8.;
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
    vec2 g = away + vec2(float(x), float(y)); vec2 r = g + hash2(cell + g) - f;
    if (dot(near - r, near - r) > .0001) best = min(best, dot(.5 * (near + r), normalize(r - near)));
  }
  return best;
}
void main() {
  vec2 p = vPlace * 5.4 + uSeed * 37.;
  float d = crust(p + (vec2(noise(p * 1.6), noise(p * 1.6 + 9.)) - .5) * .55);
  vec2 q = abs(vPlace) / uHalf;
  float edge = max(q.x, q.y);
  float burnt = smoothstep(1., .62, edge + (noise(vPlace * 9. + uSeed * 11.) - .5) * .42);
  // El calor recorre las grietas: unas se avivan mientras otras se apagan.
  float heat = .35 + .65 * smoothstep(.25, .8, noise(vPlace * 3.2 + vec2(uTime * .22, -uTime * .17) + uSeed * 5.));
  float vein = smoothstep(.075, .0, d);
  float halo = smoothstep(.20, .0, d) * .26;
  vec3 ember = mix(vec3(.95, .16, .02), vec3(1., .78, .34), vein * heat);
  vec3 color = mix(vec3(.028, .016, .013) + noise(p * 5.) * .03, ember * (1. + vein * .8), clamp(vein * heat + halo * heat, 0., 1.));
  gl_FragColor = vec4(color, burnt * clamp(.80 + vein, 0., 1.));
  #include <colorspace_fragment>
}`

const EMBERS = 7

/**
 * Casilla abrasada: costra negra con grietas incandescentes y brasas que
 * suben. Dura varios turnos y cambia cómo se juega la casilla, así que tiene
 * que leerse como suelo que arde y no como una losa pintada de naranja.
 * Va como hija de la losa y hereda su posición.
 */
export const ScorchedGround = memo(function ScorchedGround({ position, surfaceY, reducedMotion }: { position: Position; surfaceY: number; reducedMotion: boolean }) {
  const crust = useRef<ShaderMaterial>(null)
  const embers = useRef<Group>(null)
  const seed = cellNoise(position, 41)
  const uniforms = useMemo(() => ({ uTime: { value: seed * 30 }, uSeed: { value: seed }, uHalf: { value: TILE_SIZE / 2 } }), [seed])
  const texture = glowTexture('ember')
  useFrame(({ clock }) => {
    if (reducedMotion) return
    const time = clock.elapsedTime
    if (crust.current) crust.current.uniforms.uTime!.value = seed * 30 + time
    embers.current?.children.forEach((child, index) => {
      const own = (index * 0.618 + seed) % 1
      // Ciclo propio por brasa: sube, se apaga y vuelve a nacer abajo.
      const life = (time * (0.28 + own * 0.3) + own) % 1
      const angle = own * Math.PI * 2 + life * 1.1
      const reach = 0.12 + own * 0.24
      child.position.set(Math.cos(angle) * reach, life * 0.6, Math.sin(angle) * reach)
      child.scale.setScalar(Math.max(0.001, Math.sin(life * Math.PI) * (0.06 + own * 0.06)))
    })
  })
  return (
    <group name="suelo-abrasado" position={[0, surfaceY, 0]}>
      <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
        <planeGeometry args={[TILE_SIZE, TILE_SIZE]} />
        <shaderMaterial ref={crust} vertexShader={vertexShader} fragmentShader={fragmentShader} uniforms={uniforms} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.009, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
        <planeGeometry args={[TILE_SIZE * 1.15, TILE_SIZE * 1.15]} />
        <meshBasicMaterial map={texture} color="#ff5a1c" transparent opacity={0.13} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      {!reducedMotion && <group ref={embers}>
        {Array.from({ length: EMBERS }, (_, index) => (
          <sprite key={index} scale={0.001} raycast={() => null}>
            <spriteMaterial map={texture} color="#ffb14d" transparent blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
          </sprite>
        ))}
      </group>}
    </group>
  )
})
