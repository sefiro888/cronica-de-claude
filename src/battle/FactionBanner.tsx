import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { CanvasTexture, Color, DoubleSide, SRGBColorSpace, type ShaderMaterial } from 'three'
import { FACTION_BY_ID, type FactionId } from '../game'
import { withBase } from '../utils/assets'
import { essenceArtLarge } from '../utils/essences'

const WIDTH = 224
const HEIGHT = 400

/** Paño de la facción: su color oscurecido, orla cosida y su Esencia en el centro. */
const paintCloth = (ctx: CanvasRenderingContext2D, accent: string, emblem?: HTMLImageElement) => {
  const dark = new Color(accent).multiplyScalar(0.2).lerp(new Color('#07080c'), 0.25)
  const field = new Color(accent).multiplyScalar(0.46)
  ctx.clearRect(0, 0, WIDTH, HEIGHT)
  // Dos colas: la silueta de un gonfalón, no la de un cartel.
  const cloth = new Path2D(`M0 0H${WIDTH}V${HEIGHT - 6}L${WIDTH * 0.75} ${HEIGHT - 58}L${WIDTH / 2} ${HEIGHT - 4}L${WIDTH * 0.25} ${HEIGHT - 58}L0 ${HEIGHT - 6}Z`)
  const fill = ctx.createLinearGradient(0, 0, 0, HEIGHT)
  fill.addColorStop(0, `#${field.getHexString()}`)
  fill.addColorStop(1, `#${dark.getHexString()}`)
  ctx.save()
  ctx.clip(cloth)
  ctx.fillStyle = fill
  ctx.fillRect(0, 0, WIDTH, HEIGHT)
  ctx.globalAlpha = 0.16
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 1
  for (let y = 0; y < HEIGHT; y += 5) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WIDTH, y); ctx.stroke() }
  ctx.globalAlpha = 1
  if (emblem) {
    const size = 178
    const glow = ctx.createRadialGradient(WIDTH / 2, 160, 10, WIDTH / 2, 160, size * 0.62)
    glow.addColorStop(0, `${accent}aa`)
    glow.addColorStop(1, `${accent}00`)
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, WIDTH, HEIGHT)
    ctx.globalCompositeOperation = 'screen'
    ctx.drawImage(emblem, (WIDTH - size) / 2, 160 - size / 2, size, size)
    ctx.globalCompositeOperation = 'source-over'
  }
  ctx.restore()
  for (const [width, color] of [[17, `#${dark.getHexString()}`], [9, accent], [2.5, '#fff2cf']] as const) {
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.stroke(cloth)
  }
}

const cloths = new Map<FactionId, CanvasTexture>()
const clothTexture = (faction: FactionId): CanvasTexture => {
  const known = cloths.get(faction)
  if (known) return known
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const { accentColor } = FACTION_BY_ID[faction]
    paintCloth(ctx, accentColor)
    const emblem = new Image()
    emblem.onload = () => { paintCloth(ctx, accentColor, emblem); texture.needsUpdate = true }
    emblem.src = withBase(essenceArtLarge(faction))
  }
  cloths.set(faction, texture)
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
export function FactionBanner({ faction, seed, reducedMotion }: { faction: FactionId; seed: number; reducedMotion: boolean }) {
  const cloth = useRef<ShaderMaterial>(null)
  const invalidate = useThree((state) => state.invalidate)
  const texture = clothTexture(faction)
  const uniforms = useMemo(() => ({ uTime: { value: 1.2 }, uSeed: { value: seed * 2.1 }, uCloth: { value: texture } }), [seed, texture])
  const accent = FACTION_BY_ID[faction].accentColor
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
