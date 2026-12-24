import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { CanvasTexture, DoubleSide, SRGBColorSpace, type ShaderMaterial } from 'three'
import { FACTION_BY_ID, type FactionId } from '../game'
import { CLOTH_HEIGHT, CLOTH_WIDTH, drawStandard } from '../components/standard/paintStandard'
import { standardKey, tintHex, type Standard } from '../components/standard/standard'

const cloths = new Map<string, CanvasTexture>()
const clothTexture = (faction: FactionId, standard?: Standard): CanvasTexture => {
  const key = standardKey(faction, standard)
  const known = cloths.get(key)
  if (known) return known
  const canvas = document.createElement('canvas')
  canvas.width = CLOTH_WIDTH
  canvas.height = CLOTH_HEIGHT
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  const ctx = canvas.getContext('2d')
  if (ctx) drawStandard(ctx, faction, standard, () => { texture.needsUpdate = true })
  cloths.set(key, texture)
  return texture
}

const vertexShader = /* glsl */`
uniform float uTime, uSeed;
varying vec2 vUv; varying float vFold;
void main() {
  vUv = uv;
  // Cogido por arriba: cuanto más abajo, más manda el viento.
  float loose = pow(1. - uv.y, 1.25);
  float wave = sin(uv.x * 5.2 + uTime * 2.3 + uSeed) * .5 + sin(uv.y * 7. - uTime * 3.1 + uSeed * 1.7) * .5;
  vFold = cos(uv.x * 5.2 + uTime * 2.3 + uSeed) * loose + (uv.x - .5) * .3;
  vec3 place = position + vec3(sin(uTime * 1.1 + uSeed) * .05 * loose, 0., wave * .085 * loose);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(place, 1.);
}`

const fragmentShader = /* glsl */`
uniform sampler2D uCloth;
varying vec2 vUv; varying float vFold;
void main() {
  vec4 cloth = texture2D(uCloth, vUv);
  if (cloth.a < .4) discard;
  gl_FragColor = vec4(cloth.rgb * (.94 + vFold * .34), 1.);
  #include <colorspace_fragment>
}`

/** Estandarte de esquina: asta con punta, travesaño y paño que ondea en la GPU. */
export function FactionBanner({ faction, standard, seed, reducedMotion }: { faction: FactionId; standard?: Standard; seed: number; reducedMotion: boolean }) {
  const cloth = useRef<ShaderMaterial>(null)
  const invalidate = useThree((state) => state.invalidate)
  const texture = clothTexture(faction, standard)
  const uniforms = useMemo(() => ({ uTime: { value: 1.2 }, uSeed: { value: seed * 2.1 }, uCloth: { value: texture } }), [seed, texture])
  const accent = standard ? tintHex(standard.first, faction) : FACTION_BY_ID[faction].accentColor
  useEffect(() => invalidate(), [invalidate, texture])
  useFrame(({ clock }) => { if (cloth.current && !reducedMotion) cloth.current.uniforms.uTime!.value = clock.elapsedTime })
  return <>
    <mesh position={[0, 0.95, 0]}>
      <cylinderGeometry args={[0.024, 0.036, 1.9, 8]} />
      <meshStandardMaterial color="#4a3722" roughness={0.55} metalness={0.35} />
    </mesh>
    <mesh position={[0, 1.98, 0]}>
      <octahedronGeometry args={[0.075]} />
      <meshStandardMaterial color="#e2c078" emissive={accent} emissiveIntensity={0.7} roughness={0.3} metalness={0.8} />
    </mesh>
    <mesh position={[0, 1.8, 0.03]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.02, 0.02, 0.6, 6]} />
      <meshStandardMaterial color="#c9a45c" roughness={0.35} metalness={0.75} />
    </mesh>
    <mesh position={[0, 1.32, 0.06]}>
      <planeGeometry args={[0.52, 0.94, 8, 10]} />
      <shaderMaterial ref={cloth} vertexShader={vertexShader} fragmentShader={fragmentShader} uniforms={uniforms} side={DoubleSide} />
    </mesh>
  </>
}
