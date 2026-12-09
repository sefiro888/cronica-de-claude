import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, ShaderMaterial, type Texture } from 'three'

/**
 * La carta se hace añicos al morir.
 *
 * Antes la ficha muerta caía de espaldas y se apagaba: correcto, pero poco
 * terrible. Ahora, tras un instante de grietas, la carta revienta en unas
 * setenta esquirlas triangulares que conservan cada una su trozo de
 * ilustración, salen despedidas, giran, caen y se consumen con el color de
 * la facción (brasas en Furia, escarcha en Glaciar...).
 *
 * Todo es UNA malla y UN material: las esquirlas se mueven en el shader de
 * vértices a partir de su centro y una semilla por esquirla, así que una baja
 * cuesta una sola llamada de dibujo y ningún cálculo por fotograma en CPU.
 */

const COLUMNS = 5
const ROWS = 7

/** Pseudoaleatorio estable: la misma carta se rompe siempre igual de bonita. */
const random = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

const geometryCache = new Map<string, BufferGeometry>()

/**
 * Rejilla con los puntos interiores desplazados al azar y cada celda partida
 * en dos triángulos: da esquirlas irregulares, como cristal roto, sin huecos.
 * Las coordenadas están en el plano de la carta (X ancho, Y alto), centrado.
 */
export const shatterGeometry = (width: number, height: number): BufferGeometry => {
  const key = `${width.toFixed(4)}x${height.toFixed(4)}`
  const cached = geometryCache.get(key)
  if (cached) return cached
  const points: [number, number][][] = []
  for (let row = 0; row <= ROWS; row += 1) {
    const line: [number, number][] = []
    for (let column = 0; column <= COLUMNS; column += 1) {
      const interiorX = column > 0 && column < COLUMNS
      const interiorY = row > 0 && row < ROWS
      const jitterX = interiorX ? (random(row * 31 + column * 7) - 0.5) * 0.7 : 0
      const jitterY = interiorY ? (random(row * 13 + column * 29 + 5) - 0.5) * 0.7 : 0
      line.push([(column + jitterX) / COLUMNS, (row + jitterY) / ROWS])
    }
    points.push(line)
  }
  const triangles: [number, number][][] = []
  for (let row = 0; row < ROWS; row += 1) {
    for (let column = 0; column < COLUMNS; column += 1) {
      const a = points[row]![column]!
      const b = points[row]![column + 1]!
      const c = points[row + 1]![column + 1]!
      const d = points[row + 1]![column]!
      // Alterna la diagonal para que las esquirlas no salgan todas paralelas.
      if ((row + column) % 2 === 0) triangles.push([a, b, c], [a, c, d])
      else triangles.push([a, b, d], [b, c, d])
    }
  }
  const count = triangles.length * 3
  const position = new Float32Array(count * 3)
  const uv = new Float32Array(count * 2)
  const center = new Float32Array(count * 3)
  const seed = new Float32Array(count * 3)
  triangles.forEach((triangle, index) => {
    const cx = (triangle[0]![0] + triangle[1]![0] + triangle[2]![0]) / 3
    const cy = (triangle[0]![1] + triangle[1]![1] + triangle[2]![1]) / 3
    const s = [random(index * 3.1 + 1), random(index * 5.7 + 2), random(index * 9.3 + 3)]
    triangle.forEach(([u, v], corner) => {
      const vertex = index * 3 + corner
      position.set([(u - 0.5) * width, (v - 0.5) * height, 0], vertex * 3)
      uv.set([u, v], vertex * 2)
      center.set([(cx - 0.5) * width, (cy - 0.5) * height, 0], vertex * 3)
      seed.set(s, vertex * 3)
    })
  })
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(position, 3))
  geometry.setAttribute('uv', new BufferAttribute(uv, 2))
  geometry.setAttribute('aCenter', new BufferAttribute(center, 3))
  geometry.setAttribute('aSeed', new BufferAttribute(seed, 3))
  geometryCache.set(key, geometry)
  return geometry
}

const vertexShader = /* glsl */ `
  attribute vec3 aCenter;
  attribute vec3 aSeed;
  uniform float uProgress;
  uniform float uRise;
  varying vec2 vUv;
  varying float vHeat;
  vec3 rotate(vec3 v, vec3 axis, float angle) {
    float c = cos(angle), s = sin(angle);
    return v * c + cross(axis, v) * s + axis * dot(axis, v) * (1.0 - c);
  }
  void main() {
    vUv = uv;
    // Las grietas aparecen durante el primer 18 %; después, el estallido.
    float burst = clamp((uProgress - 0.18) / 0.82, 0.0, 1.0);
    float eased = 1.0 - pow(1.0 - burst, 2.2);
    vec3 offset = position - aCenter;
    vec3 axis = normalize(aSeed * 2.0 - 1.0 + vec3(0.001));
    // Cada esquirla encoge un poco al consumirse y gira sobre su eje.
    offset = rotate(offset * (1.0 - burst * 0.45), axis, burst * (4.0 + aSeed.x * 9.0));
    vec2 outward = normalize(aCenter.xy + (aSeed.xy - 0.5) * 0.08 + vec2(0.0001));
    float spread = 0.35 + aSeed.y * 0.65;
    vec3 travel = vec3(outward * spread * eased * 0.9, (0.35 + aSeed.z * 0.9) * eased);
    // Temblor de las grietas antes de reventar.
    float tremor = (1.0 - step(0.18, uProgress)) * sin(uProgress * 180.0 + aSeed.x * 40.0) * 0.006;
    vec3 local = aCenter + offset + travel + vec3(tremor, tremor * 0.6, 0.0);
    vec4 world = modelMatrix * vec4(local, 1.0);
    // La gravedad va en el mundo, no en el plano inclinado de la carta. Las
    // facciones etéreas (uRise > 0) se elevan en vez de caer.
    world.y += (uRise * 0.9 - (1.0 - uRise) * 2.4) * burst * burst;
    vHeat = burst;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

const fragmentShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uProgress;
  uniform vec3 uEmber;
  varying vec2 vUv;
  varying float vHeat;
  void main() {
    vec4 tex = texture2D(uMap, vUv);
    if (tex.a < 0.5) discard;
    // Destello blanco al quebrarse y luego el color de la facción consumiendo
    // la esquirla desde los bordes hacia dentro.
    float crack = smoothstep(0.0, 0.18, uProgress) * (1.0 - smoothstep(0.18, 0.32, uProgress));
    vec3 colour = tex.rgb * (0.85 + crack * 1.4);
    colour = mix(colour, uEmber * 1.6, smoothstep(0.25, 0.85, vHeat));
    float alpha = 1.0 - smoothstep(0.62, 1.0, vHeat);
    gl_FragColor = vec4(colour, alpha);
  }
`

const shatterMaterial = (map: Texture | null, ember = '#ff8a3d', rise = false) => new ShaderMaterial({
  uniforms: {
    uMap: { value: map },
    uProgress: { value: 0 },
    uRise: { value: rise ? 1 : 0 },
    uEmber: { value: new Color(ember) },
  },
  vertexShader,
  fragmentShader,
  transparent: true,
  side: DoubleSide,
  depthWrite: false,
  toneMapped: false,
})

let keeper: Mesh | undefined
/** Copia permanente para compilar el programa al empezar la batalla, no en la primera baja. */
export function shatterWarmup(): Mesh {
  keeper ??= new Mesh(shatterGeometry(0.68, 1.02), shatterMaterial(null))
  return keeper
}

/**
 * Esquirlas de una carta. Va dentro del mismo grupo inclinado que la carta en
 * pie, así que arranca exactamente donde estaba la ilustración.
 */
export function CardShatter({ texture, width, height, startedAt, durationMs, ember, rise }: {
  texture: Texture
  width: number
  height: number
  /** `performance.now()` del golpe mortal. */
  startedAt: number
  durationMs: number
  /** Color de la facción en que se consumen las esquirlas. */
  ember: string
  /** Facciones etéreas: las esquirlas suben en vez de caer. */
  rise: boolean
}) {
  const geometry = useMemo(() => shatterGeometry(width, height), [width, height])
  const material = useMemo(() => shatterMaterial(texture, ember, rise), [texture, ember, rise])
  useEffect(() => () => material.dispose(), [material])
  const mesh = useRef<Mesh>(null)
  useFrame(() => {
    const current = mesh.current?.material as ShaderMaterial | undefined
    if (!current) return
    current.uniforms.uProgress!.value = Math.min(1, (performance.now() - startedAt) / Math.max(1, durationMs))
  })
  // Plano de la carta: la geometría vive en XY; se tumba igual que la cara.
  return <mesh ref={mesh} geometry={geometry} material={material} rotation={[-Math.PI / 2, 0, 0]}
    frustumCulled={false} raycast={() => null} renderOrder={3} />
}
