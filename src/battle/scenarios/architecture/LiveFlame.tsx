import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { AdditiveBlending, Color, type PointLight, type ShaderMaterial } from 'three'

const vertexShader = /* glsl */`
varying vec2 vUv;
uniform vec2 uSize;
void main() {
  vUv = uv;
  // Siempre de cara, pero sin tumbarse: una llama vista desde arriba sigue subiendo.
  vec4 root = modelViewMatrix * vec4(0., 0., 0., 1.);
  vec3 up = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);
  root.xyz += vec3(position.x * uSize.x, 0., 0.) + up * (position.y + .5) * uSize.y;
  gl_Position = projectionMatrix * root;
}`

const fragmentShader = /* glsl */`
varying vec2 vUv;
uniform float uTime, uSeed;
uniform vec3 uCore, uTip;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  float t = uTime + uSeed;
  float y = vUv.y;
  // La base está sujeta a la mecha; solo la punta baila.
  float sway = (noise(vec2(uSeed, y * 2.2 - t * 1.9)) - .5) * y * .75;
  float x = (vUv.x - .5) * 2. + sway;
  float width = mix(.62, .02, pow(y, .85)) * (.82 + .3 * noise(vec2(y * 3.4 - t * 3.1, uSeed * 3.)));
  float body = smoothstep(width, width * .25, abs(x)) * smoothstep(0., .1, y) * smoothstep(1., .5, y);
  float heart = smoothstep(width * .62, 0., abs(x)) * smoothstep(.62, .06, y);
  vec3 color = mix(uTip, uCore, clamp(heart * 1.2 + (1. - y) * .25, 0., 1.));
  gl_FragColor = vec4(color * (1. + heart * .7), body);
  #include <colorspace_fragment>
}`

/**
 * F34 · llama viva: el fuego sube y se retuerce, y su luz titila con él. Los
 * faroles y braseros llevaban un cono o una esfera quietos y una luz fija.
 */
export function LiveFlame({ position, size = 0.34, core = '#fff0b4', tip = '#ff7a24', light = '#ffad63', intensity = 0.75, distance = 3.2, reducedMotion = false }: {
  position: readonly [number, number, number]; size?: number; core?: string; tip?: string; light?: string; intensity?: number; distance?: number; reducedMotion?: boolean
}) {
  const lamp = useRef<PointLight>(null)
  const seed = useMemo(() => Math.abs(Math.sin(position[0] * 12.9 + position[2] * 78.2) * 43.7), [position])
  const fire = useRef<ShaderMaterial>(null)
  const uniforms = useMemo(() => ({
    uTime: { value: 0 }, uSeed: { value: seed }, uSize: { value: [size * 0.8, size * 1.7] }, uCore: { value: new Color(core) }, uTip: { value: new Color(tip) },
  }), [seed, size, core, tip])
  useFrame(({ clock }) => {
    if (reducedMotion) return
    const time = clock.elapsedTime
    if (fire.current) fire.current.uniforms.uTime!.value = time
    // Tres ondas sin múltiplo común: parece azar y no cuesta nada.
    if (lamp.current) lamp.current.intensity = intensity * (0.86 + 0.09 * Math.sin(time * 9.1 + seed) + 0.07 * Math.sin(time * 17.3 + seed * 2) + 0.05 * Math.sin(time * 3.7 + seed * 5))
  })
  return (
    <group position={[...position]}>
      <mesh raycast={() => null} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <shaderMaterial ref={fire} vertexShader={vertexShader} fragmentShader={fragmentShader} uniforms={uniforms}
          transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </mesh>
      <pointLight ref={lamp} position={[0, size * 0.5, 0]} color={light} intensity={intensity} distance={distance} decay={2} />
    </group>
  )
}
