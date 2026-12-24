import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { CustomBlending, OneFactor, OneMinusSrcAlphaFactor, Vector2, type Group } from 'three'
import { useScenarioLight } from '../../store/scenarioMood'
import { moonPhase, sceneNow } from '../sceneClock'
import { centerPanoramaAtCamera } from './architecture/panoramaPosition'

const RADIUS = 48
/** Dentro del cielo pintado, que baja con la cámara: alto y a un lado, lejos del Nexo rival. */
const AZIMUTH = 0.36
const HEIGHT = -0.29

const vertexShader = /* glsl */`varying vec2 vUv; void main() { vUv = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`

/** Luna con su fase de hoy: lo que mira al sol brilla, lo demás apenas se adivina, y alrededor un halo. */
const fragmentShader = /* glsl */`
uniform vec2 uSun; varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y); }
void main() {
  vec2 p = vUv * 3.4;
  float d = length(p);
  float halo = exp(-max(0., d - 1.) * 1.55) * .34 * smoothstep(3.4, 2.2, d);
  float lit = uSun.y * .5 + .5;
  vec3 glow = vec3(.5, .66, 1.) * halo * (.35 + .65 * lit);
  float solid = 0.;
  if (d < 1.) {
    vec3 n = vec3(p, sqrt(1. - d * d));
    float day = smoothstep(-.06, .16, dot(n, vec3(uSun.x, 0., uSun.y)));
    float seas = noise(p * 2.1 + 3.7) * .6 + noise(p * 5.3) * .28 + noise(p * 13.) * .12;
    vec3 face = mix(vec3(.36, .4, .5), vec3(.9, .88, .82), smoothstep(.34, .6, seas));
    float edge = smoothstep(1., .955, d);
    glow = mix(glow, face * (day * (.62 + .38 * n.z) + .035), edge);
    solid = edge * mix(.55, 1., day);
  }
  gl_FragColor = vec4(glow, solid);
}`

/** Solo sale con la mesa de noche. No da luz: la luz de luna ya la pone la clave del escenario. */
export function MoonDisc() {
  const { mood } = useScenarioLight()
  const sky = useRef<Group>(null)
  const uniforms = useMemo(() => {
    const angle = moonPhase(sceneNow()) * Math.PI * 2
    // Llena: el sol queda a nuestra espalda. Creciente: ilumina por la derecha.
    return { uSun: { value: new Vector2(Math.sin(angle), -Math.cos(angle)) } }
  }, [])
  useFrame(({ camera }) => { if (sky.current) centerPanoramaAtCamera(sky.current, camera) })
  if (mood !== 'moonlight') return null
  return <group ref={sky} name="luna">
    <mesh renderOrder={-19} raycast={() => null} rotation={[HEIGHT, -AZIMUTH, 0, 'YXZ']}
      position={[Math.sin(AZIMUTH) * Math.cos(HEIGHT) * RADIUS, Math.sin(HEIGHT) * RADIUS, -Math.cos(AZIMUTH) * Math.cos(HEIGHT) * RADIUS]}>
      <planeGeometry args={[9, 9]} />
      <shaderMaterial vertexShader={vertexShader} fragmentShader={fragmentShader} uniforms={uniforms} transparent depthWrite={false}
        blending={CustomBlending} blendSrc={OneFactor} blendDst={OneMinusSrcAlphaFactor} />
    </mesh>
  </group>
}
