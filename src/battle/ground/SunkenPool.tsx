import { useFrame } from '@react-three/fiber'
import { memo, useMemo, useRef } from 'react'
import { Color, MathUtils, type Group, type ShaderMaterial } from 'three'
import type { Position } from '../../game'
import { gridToWorldX, gridToWorldZ, TILE_SIZE } from '../grid/gridCoordinates'
import { cellNoise } from './groundModels'

const vertexShader = /* glsl */`
varying vec2 vPlace;
void main() { vPlace = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`

const fragmentShader = /* glsl */`
varying vec2 vPlace;
uniform float uTime, uSeed, uShown;
uniform vec3 uTone;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  float a = atan(vPlace.y, vPlace.x);
  float r = length(vPlace) / .5 + (noise(vec2(cos(a), sin(a)) * 2.2 + uSeed * 9.) - .5) * .16;
  float pool = smoothstep(.86, .76, r / max(uShown, .001));
  // Ondas que nacen en el centro: algo respira ahí abajo.
  float wave = sin(r * 26. - uTime * 3.1) * .5 + .5;
  wave = pow(wave, 5.) * smoothstep(.0, .25, r) * smoothstep(.85, .45, r);
  float glint = pow(noise(vPlace * 15. + vec2(uTime * .5, -uTime * .3)), 5.);
  vec3 color = mix(vec3(.012, .035, .06), vec3(.05, .19, .25), smoothstep(.1, .85, r));
  // La sombra de quien duerme en el fondo, meciéndose.
  float shade = smoothstep(.34, .12, length((vPlace + vec2(sin(uTime * .7), cos(uTime * .5)) * .03) * vec2(1.5, 1.)));
  color = mix(color, vec3(.0, .006, .014), shade * .8);
  color += uTone * wave * .55 + vec3(.7, .95, 1.) * glint * .7;
  float rim = smoothstep(.09, .0, abs(r / max(uShown, .001) - .80));
  color += uTone * rim * .9;
  gl_FragColor = vec4(color, max(pool * .93, rim * .8) * step(.01, uShown));
  #include <colorspace_fragment>
}`

const BUBBLES = 5

/** Poza donde duerme una unidad hundida por el canto: ahí mismo volverá a salir. */
export const SunkenPool = memo(function SunkenPool({ position, own, reducedMotion }: { position: Position; own: boolean; reducedMotion: boolean }) {
  const water = useRef<ShaderMaterial>(null)
  const bubbles = useRef<Group>(null)
  const born = useRef<number | undefined>(undefined)
  const seed = cellNoise(position, 43)
  const uniforms = useMemo(() => ({ uTime: { value: seed * 20 }, uSeed: { value: seed }, uShown: { value: 0 }, uTone: { value: new Color(own ? '#6fe3ff' : '#ff8f7a') } }), [seed, own])
  useFrame(({ clock }) => {
    const time = clock.elapsedTime
    born.current ??= time
    const shown = reducedMotion ? 1 : MathUtils.smoothstep(time - born.current, 0.5, 1.4)
    if (water.current) {
      water.current.uniforms.uShown!.value = shown
      if (!reducedMotion) water.current.uniforms.uTime!.value = seed * 20 + time
    }
    bubbles.current?.children.forEach((child, index) => {
      const own = (index * 0.618 + seed) % 1
      const life = (time * (0.3 + own * 0.25) + own) % 1
      child.position.set(Math.cos(own * 17) * 0.2, life * 0.07, Math.sin(own * 17) * 0.2)
      // Crecen al subir y revientan en la superficie.
      child.scale.setScalar(Math.max(0.001, (life < 0.92 ? life : 0) * 0.022 * shown))
    })
  })
  return (
    <group name="poza-hundida" position={[gridToWorldX(position.x), 0.086, gridToWorldZ(position.y)]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
        <planeGeometry args={[TILE_SIZE * 1.12, TILE_SIZE * 1.12]} />
        <shaderMaterial ref={water} vertexShader={vertexShader} fragmentShader={fragmentShader} uniforms={uniforms} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      {!reducedMotion && <group ref={bubbles}>
        {Array.from({ length: BUBBLES }, (_, index) => (
          <mesh key={index} scale={0.001} raycast={() => null}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshBasicMaterial color="#d9fbff" transparent opacity={0.75} />
          </mesh>
        ))}
      </group>}
    </group>
  )
})
