import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, Color, Mesh, PlaneGeometry, ShaderMaterial, type Texture } from 'three'

/**
 * Brillo de rareza sobre la carta impresa: una franja de luz que cruza la
 * carta en diagonal y se desplaza al girar la cámara, como el foil de una
 * carta física. La rara lleva un reflejo frío y discreto; la mítica, uno
 * iridiscente más ancho.
 *
 * No añade marco ni borde (el propietario quiere la carta tal cual): es luz
 * aditiva recortada con el alfa de la propia cara, así que nunca sale de la
 * silueta impresa.
 */
const vertexShader = /* glsl */ `
  varying vec2 vUv;
  varying float vFacing;
  void main() {
    vUv = uv;
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    vec3 normal = normalize(normalMatrix * vec3(0.0, 0.0, 1.0));
    // Cuánto se ladea la carta respecto a la mirada: mueve el reflejo al orbitar.
    vFacing = dot(normal, normalize(-view.xyz)) + normal.x * 1.6;
    gl_Position = projectionMatrix * view;
  }
`

const fragmentShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uTime;
  uniform float uStrength;
  uniform float uIridescent;
  uniform vec3 uTint;
  varying vec2 vUv;
  varying float vFacing;
  vec3 hue(float h) {
    return clamp(abs(fract(h + vec3(0.0, 0.666, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
  }
  void main() {
    float mask = texture2D(uMap, vUv).a;
    if (mask < 0.5) discard;
    float diagonal = vUv.x * 0.62 + vUv.y;
    // Pasada lenta cada ~9 s más el desplazamiento al mover la cámara.
    float sweep = fract(uTime * 0.11) * 2.6 - 0.5 + vFacing * 0.35;
    float band = exp(-pow((diagonal - sweep) * 11.0, 2.0));
    float halo = exp(-pow((diagonal - sweep) * 2.2, 2.0)) * 0.22;
    vec3 colour = mix(uTint, mix(vec3(1.0), hue(diagonal * 1.4 + uTime * 0.05), 0.55), uIridescent);
    gl_FragColor = vec4(colour * (band + halo * uIridescent) * uStrength, 1.0);
  }
`

const SHEEN_GEOMETRY = new PlaneGeometry(1, 1)

const sheenMaterial = (map: Texture | null, iridescent: boolean) => new ShaderMaterial({
  uniforms: {
    uMap: { value: map },
    uTime: { value: 0 },
    // Primer intento (0,55 / 0,32): la franja de la mítica tapaba la ilustración
    // con un arcoíris. Debe insinuarse, no competir con el arte.
    uStrength: { value: iridescent ? 0.2 : 0.16 },
    uIridescent: { value: iridescent ? 1 : 0 },
    uTint: { value: new Color(iridescent ? '#ffe3a0' : '#bfe2ff') },
  },
  vertexShader,
  fragmentShader,
  transparent: true,
  depthWrite: false,
  blending: AdditiveBlending,
  toneMapped: false,
})

let keeper: Mesh | undefined
/**
 * Copia permanente del material para compilarlo al cargar la batalla. Sin
 * ella, al morir la última rara del tablero three suelta el programa y la
 * siguiente rara que entra lo recompila en mitad del turno (un tirón).
 */
export function sheenWarmup(): Mesh {
  keeper ??= new Mesh(SHEEN_GEOMETRY, sheenMaterial(null, true))
  return keeper
}

export function CardSheen({ texture, rarity, width, height, phase, reducedMotion }: {
  texture: Texture
  /** Desfase por ficha: sin él, todas las raras destellarían a la vez. */
  phase: number
  rarity: 'rare' | 'mythic'
  width: number
  height: number
  reducedMotion: boolean
}) {
  const material = useMemo(() => sheenMaterial(texture, rarity === 'mythic'), [texture, rarity])
  useEffect(() => () => material.dispose(), [material])
  const mesh = useRef<Mesh>(null)
  useFrame(({ clock }) => {
    const sheen = mesh.current?.material as ShaderMaterial | undefined
    if (!sheen) return
    // Con movimiento reducido el reflejo queda quieto en mitad de la carta.
    sheen.uniforms.uTime!.value = reducedMotion ? 3.4 : clock.elapsedTime + phase * 1.4
  })
  return (
    <mesh ref={mesh} geometry={SHEEN_GEOMETRY} material={material} scale={[width, height, 1]}
      rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]} raycast={() => null} renderOrder={2} />
  )
}
