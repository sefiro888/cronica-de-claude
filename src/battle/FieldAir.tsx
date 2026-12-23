import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Color, Vector4, type ShaderMaterial } from 'three'
import type { BoardPiece } from '../game'
import { BOARD_WORLD_HALF, BOARD_WORLD_SIZE, gridToWorldX, gridToWorldZ } from './grid/gridCoordinates'
import type { ScenarioId } from '../store/preferences'
import type { SceneId } from './scenarioEnvironments'

/** Campos al aire libre y de día: les pasan nubes por encima. El valor es lo oscuras que son. */
const CLOUD_SHADOWS: Readonly<Partial<Record<SceneId, number>>> = {
  'aether-citadel': 0.34, duna: 0.24, shore: 0.34, 'llanura-centauros': 0.36, 'jade-court': 0.3, 'wheel-ghat': 0.28,
  'solar-court': 0.26, 'bestiary-ravine': 0.34, 'valle-colosos': 0.36, 'bastion-alba': 0.3, 'acropolis-olimpo': 0.28,
  'baluarte-tercios': 0.32, 'ciudadela-alba': 0.28, 'laberinto-minotauros': 0.26, foundry: 0.3,
}

/** Campos con bruma, esporas o ventisca a ras de suelo. */
const GROUND_MIST: Readonly<Partial<Record<SceneId, { readonly tone: string; readonly amount: number; readonly wind: number }>>> = {
  sanctuary: { tone: '#9fc9c4', amount: 0.3, wind: 0.10 },
  grove: { tone: '#cfe0b4', amount: 0.24, wind: 0.07 },
  fimbul: { tone: '#e6f4ff', amount: 0.42, wind: 0.42 },
  'puerto-corsarios': { tone: '#b9dcd6', amount: 0.36, wind: 0.14 },
  'cripta-plaga': { tone: '#b3c98a', amount: 0.34, wind: 0.08 },
  'lago-kalevala': { tone: '#c0e4ea', amount: 0.32, wind: 0.10 },
  'umbral-vacio': { tone: '#b98be6', amount: 0.3, wind: 0.09 },
  'caverna-micelio': { tone: '#c7a6ea', amount: 0.26, wind: 0.05 },
  'bastion-orcos': { tone: '#c0a08d', amount: 0.24, wind: 0.16 },
  'carcel-grillete': { tone: '#a9b7c6', amount: 0.34, wind: 0.10 },
  'desguace-goblin': { tone: '#c7bd86', amount: 0.24, wind: 0.12 },
}

/** Fichas que abren hueco en la bruma. Un tablero lleno no llega a esto. */
const MAX_WAKES = 24

const vertexShader = /* glsl */`
varying vec2 vPlace;
void main() {
  vPlace = (modelMatrix * vec4(position, 1.)).xz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`

const fragmentShader = /* glsl */`
varying vec2 vPlace;
uniform float uTime, uShade, uMist, uWind, uHalf;
uniform vec3 uTone;
uniform vec4 uWakes[${MAX_WAKES}];
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { return noise(p) * .56 + noise(p * 2.03 + 7.1) * .29 + noise(p * 4.1 + 3.7) * .15; }
void main() {
  float edge = smoothstep(uHalf + .1, uHalf - .7, max(abs(vPlace.x), abs(vPlace.y)));
  vec3 color; float alpha;
  if (uShade > 0.) {
    // Dos capas a distinta velocidad: la nube cambia de forma mientras cruza.
    float cloud = fbm(vPlace * .19 + vec2(uTime * .035, uTime * .016)) * .72 + fbm(vPlace * .42 - vec2(uTime * .02, 0.)) * .28;
    alpha = smoothstep(.47, .66, cloud) * uShade * edge;
    color = vec3(.02, .035, .08);
  } else {
    vec2 drift = vec2(uTime * uWind, uTime * uWind * .3);
    vec2 bend = vec2(noise(vPlace * .7 + drift * .6), noise(vPlace * .7 - drift * .4 + 9.)) - .5;
    float mist = fbm(vPlace * vec2(.62, 1.15) + bend * .9 - drift);
    float open = 1., rim = 0.;
    for (int i = 0; i < ${MAX_WAKES}; i++) {
      vec4 wake = uWakes[i];
      if (wake.w <= 0.) continue;
      float d = distance(vPlace + bend * .25, wake.xy);
      // El hueco crece con la velocidad (z) y empuja la bruma a su orilla.
      float reach = .46 + wake.z * .5;
      open *= mix(1., smoothstep(reach * .55, reach * 1.25, d), wake.w);
      rim += wake.w * wake.z * smoothstep(.34, 0., abs(d - reach * 1.2));
    }
    alpha = (smoothstep(.36, .74, mist) * open + min(rim, 1.) * .5 * mist) * uMist * edge;
    color = uTone;
  }
  gl_FragColor = vec4(color, alpha);
}`

/**
 * F32 y F33 · el aire del campo, en un solo plano y una sola llamada de dibujo:
 * sombras de nubes en los escenarios abiertos y bruma baja en los cerrados o
 * fríos. La bruma se aparta de las unidades y deja una estela al pasar.
 * Se dibuja antes que las señales del tablero para no apagar ninguna.
 */
export function FieldAir({ scenario, board, reducedMotion }: { scenario: ScenarioId; board: readonly BoardPiece[]; reducedMotion?: boolean }) {
  const shade = scenario === 'auto' ? undefined : CLOUD_SHADOWS[scenario]
  const mist = scenario === 'auto' ? undefined : GROUND_MIST[scenario]
  const air = useRef<ShaderMaterial>(null)
  const uniforms = useMemo(() => ({
    uTime: { value: 40 }, uShade: { value: shade ?? 0 }, uMist: { value: mist?.amount ?? 0 }, uWind: { value: mist?.wind ?? 0 },
    uHalf: { value: BOARD_WORLD_HALF }, uTone: { value: new Color(mist?.tone ?? '#ffffff') },
    uWakes: { value: Array.from({ length: MAX_WAKES }, () => new Vector4()) },
  }), [shade, mist])
  useFrame((_, delta) => {
    const material = air.current
    if (!material) return
    const step = Math.min(delta, 0.1)
    if (!reducedMotion) material.uniforms.uTime!.value += step
    if (!mist) return
    const wakes = material.uniforms.uWakes!.value as Vector4[]
    for (let index = 0; index < MAX_WAKES; index += 1) {
      const wake = wakes[index]!
      const unit = board[index]
      if (!unit) { wake.w = Math.max(0, wake.w - step * 1.4); wake.z *= 0.9; continue }
      const x = gridToWorldX(unit.position.x)
      const z = gridToWorldZ(unit.position.y)
      // Recién llegada: el hueco nace en su sitio, sin venir volando desde otro.
      if (wake.w === 0) wake.set(x, z, 0.9, 0.01)
      const follow = reducedMotion ? 1 : 1 - Math.exp(-step * 5)
      const moved = Math.hypot(x - wake.x, z - wake.y) * follow
      wake.x += (x - wake.x) * follow
      wake.y += (z - wake.y) * follow
      wake.z += (Math.min(1, (moved / Math.max(step, 0.001)) * 0.35) - wake.z) * (1 - Math.exp(-step * 3))
      wake.w = Math.min(1, wake.w + step * 2.2)
    }
  })
  if (!shade && !mist) return null
  return (
    <mesh name="aire-del-campo" position={[0, 0.122, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={-2} raycast={() => null}>
      <planeGeometry args={[BOARD_WORLD_SIZE + 0.4, BOARD_WORLD_SIZE + 0.4]} />
      <shaderMaterial ref={air} vertexShader={vertexShader} fragmentShader={fragmentShader} uniforms={uniforms} transparent depthWrite={false} />
    </mesh>
  )
}
