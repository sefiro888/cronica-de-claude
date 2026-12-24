import {
  BufferAttribute, BufferGeometry, Color, ConeGeometry, CustomBlending, CylinderGeometry, DoubleSide, Group, InstancedMesh, MathUtils, Mesh, MeshStandardMaterial, Object3D, OneFactor,
  OneMinusSrcAlphaFactor, Points, ShaderMaterial, SphereGeometry, type Camera,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { FACTION_BY_ID, type FactionId } from '../game'
import type { StructureKind } from './structureKind'

/** Lo que sale en cada tipo: cuántas motas de cada clase. Las clases las conoce el shader. */
const SMOKE = 0, SPARK = 1, FLAME = 2, WANDER = 3, SOUL = 4, ORBIT = 5
const RECIPES: Readonly<Record<StructureKind, readonly (readonly [kind: number, count: number])[]>> = {
  obra: [[SMOKE, 16], [SPARK, 9], [FLAME, 8]],
  guardia: [[FLAME, 16]],
  culto: [[FLAME, 16], [WANDER, 7]],
  vivo: [[WANDER, 16]],
  cripta: [[SOUL, 12], [FLAME, 8]],
  arcano: [[ORBIT, 14]],
}

const particleGeometries = new Map<StructureKind, BufferGeometry>()
const particles = (kind: StructureKind): BufferGeometry => {
  const known = particleGeometries.get(kind)
  if (known) return known
  const seeds: number[] = []
  for (const [type, count] of RECIPES[kind]) for (let index = 0; index < count; index += 1) seeds.push(type, index / count, (index * 0.618) % 1, index % 2 ? 1 : -1)
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(seeds.length / 4 * 3), 3))
  geometry.setAttribute('aSeed', new BufferAttribute(new Float32Array(seeds), 4))
  particleGeometries.set(kind, geometry)
  return geometry
}

const particleVertex = /* glsl */`
attribute vec4 aSeed;
uniform float uTime, uLife, uScale, uPhase;
uniform vec3 uTint;
varying vec3 vTone; varying vec2 vMix;
void main() {
  float kind = aSeed.x; float k = aSeed.y; float r = aSeed.z; float side = aSeed.w;
  float on = step(k, uLife);
  vec3 p; float size; vec3 color; float alpha; float solid = 0.0;
  if (kind < 0.5) {
    // Humo de la chimenea: sale apretado, se abre y se lo lleva el aire. Cuanto más dañada, más negro.
    float t = fract(uTime * 0.17 + k);
    p = vec3(0.2 + sin(uTime * 0.7 + r * 6.0) * 0.09 * t + t * t * 0.3 + (r - 0.5) * 0.14 * t, 1.04 + t * 0.72, -0.16 - t * 0.12);
    size = mix(0.13, 0.52, sqrt(t)); alpha = smoothstep(0.0, 0.16, t) * pow(1.0 - t, 1.3) * 0.62;
    color = mix(vec3(0.02, 0.018, 0.02), vec3(0.36, 0.34, 0.345), uLife) * (0.75 + 0.35 * r); solid = 1.0; on = 1.0;
  } else if (kind < 1.5) {
    // Chispas del yunque: saltan a golpes, no a chorro.
    float beat = uTime * 0.8 + floor(k * 3.0) * 0.33; float t = fract(beat); float shot = fract(sin(floor(beat) * 12.9 + r * 78.2) * 43758.5);
    p = vec3(-0.36 + (shot - 0.5) * 0.5 * t, 0.12 + (0.55 * shot + 0.35) * t - 0.85 * t * t, 0.36 + r * 0.12 * t);
    size = 0.035 * (1.0 - t * 0.6); alpha = (1.0 - t) * step(t, 0.7); color = vec3(1.0, 0.72, 0.3) * 1.5;
  } else if (kind < 2.5) {
    // Antorchas y velas: dos a cada lado del pedestal, con la llama que baila.
    float t = fract(uTime * (1.1 + r * 0.5) + k * 7.0);
    p = vec3(side * 0.45 + sin(uTime * 5.0 + r * 9.0) * 0.016 * t, 0.2 + t * 0.17, 0.2);
    size = mix(0.15, 0.04, t); alpha = (1.0 - t) * smoothstep(0.0, 0.1, t); on = side > 0.0 ? 1.0 : step(0.5, uLife);
    color = mix(vec3(1.0, 0.55, 0.16), vec3(0.95, 0.2, 0.03), t);
  } else if (kind < 3.5) {
    // Luciérnagas, esporas y motas de incienso.
    float a = k * 6.283 + uTime * (0.14 + r * 0.16) * side;
    p = vec3(cos(a) * (0.42 + r * 0.16), 0.22 + fract(r * 3.1 + uTime * 0.045 + k) * 1.05, sin(a * 1.3) * 0.26 + 0.1);
    float blink = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * (1.1 + r) + k * 20.0), 2.0);
    size = 0.055 + r * 0.03; alpha = blink * 0.9; color = mix(uTint, vec3(1.0, 0.97, 0.8), 0.35) * 1.25;
  } else if (kind < 4.5) {
    // Ánimas: suben despacio, culebreando, y se deshacen.
    float t = fract(uTime * 0.11 + k);
    p = vec3((r - 0.5) * 0.8 + sin(uTime * 0.9 + k * 12.0 + t * 5.0) * 0.09, 0.15 + t * 1.35, 0.16 - r * 0.3);
    size = mix(0.16, 0.05, t); alpha = sin(t * 3.1416) * 0.5; color = mix(uTint, vec3(0.8, 0.95, 1.0), 0.55);
  } else {
    // Luces que giran alrededor de lo que nadie sabe quién levantó.
    float a = k * 6.283 + uTime * 0.42; float lane = floor(r * 3.0);
    p = vec3(cos(a) * (0.5 - lane * 0.05), 0.34 + lane * 0.3 + sin(uTime * 0.8 + k * 9.0) * 0.05, sin(a) * 0.3 + 0.02);
    size = 0.06; alpha = 0.55 + 0.35 * sin(uTime * 2.0 + k * 15.0); color = mix(uTint, vec3(1.0), 0.3) * 1.2;
  }
  alpha *= on;
  vTone = color; vMix = vec2(alpha, solid);
  vec4 view = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * view;
  gl_PointSize = on * size * uScale / -view.z;
}`

const particleFragment = /* glsl */`
varying vec3 vTone; varying vec2 vMix;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float soft = smoothstep(1.0, 0.0, d);
  float veil = soft * soft * vMix.x;
  // El color se pasa a la pantalla antes de multiplicarlo: al revés, el humo oscuro salía brillante.
  gl_FragColor = vec4(vTone, 1.0);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * veil, veil * vMix.y);
}`

/** Dos banderines en sus astas, en una sola malla: «suelto» dice cuánto manda el viento en cada vértice. */
let flags: BufferGeometry | undefined
const flagGeometry = (): BufferGeometry => {
  if (flags) return flags
  const position: number[] = [], loose: number[] = [], index: number[] = []
  const add = (points: readonly (readonly [number, number, number, number])[]) => {
    const start = loose.length
    for (const [x, y, z, wind] of points) { position.push(x, y, z); loose.push(wind) }
    return start
  }
  for (const side of [-1, 1]) {
    const x = side * 0.4
    const pole = add([[x - 0.009, 0.1, -0.16, -1], [x + 0.009, 0.1, -0.16, -1], [x + 0.009, 1.3, -0.16, -1], [x - 0.009, 1.3, -0.16, -1]])
    index.push(pole, pole + 1, pole + 2, pole, pole + 2, pole + 3)
    const steps = 6
    const cloth = add(Array.from({ length: steps + 1 }, (_, step) => {
      const along = step / steps
      const half = (1 - along) * 0.085
      return [[x + side * along * 0.27, 1.2 + half, -0.16, along], [x + side * along * 0.27, 1.2 - half, -0.16, along]] as const
    }).flat())
    for (let step = 0; step < steps; step += 1) index.push(cloth + step * 2, cloth + step * 2 + 1, cloth + step * 2 + 2, cloth + step * 2 + 1, cloth + step * 2 + 3, cloth + step * 2 + 2)
  }
  flags = new BufferGeometry()
  flags.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  flags.setAttribute('aLoose', new BufferAttribute(new Float32Array(loose), 1))
  flags.setIndex(index)
  return flags
}

const flagVertex = /* glsl */`
attribute float aLoose; uniform float uTime, uPhase; varying float vLoose; varying float vFold;
void main() {
  vLoose = aLoose; float wind = max(0.0, aLoose);
  float wave = sin(wind * 5.5 - uTime * 4.2 + uPhase + position.x);
  vFold = cos(wind * 5.5 - uTime * 4.2 + uPhase + position.x) * wind;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position + vec3(0.0, wave * 0.022 * wind, wave * 0.05 * wind), 1.0);
}`
const flagFragment = /* glsl */`
uniform vec3 uTint; varying float vLoose; varying float vFold;
void main() {
  vec3 cloth = mix(uTint * 0.75, uTint * 0.4, vLoose) * (1.0 + vFold * 0.35);
  gl_FragColor = vec4(vLoose < 0.0 ? vec3(0.16, 0.105, 0.06) : cloth, 1.0);
  #include <colorspace_fragment>
}`

/** Un vecino de cuatro dedos: falda, cabeza y farol o martillo que no se distinguen de lejos, pero están. */
let person: BufferGeometry | undefined
const personGeometry = (): BufferGeometry => person ??= mergeGeometries([
  new ConeGeometry(0.034, 0.1, 7).translate(0, 0.05, 0),
  new SphereGeometry(0.021, 8, 6).translate(0, 0.108, 0),
  new CylinderGeometry(0.005, 0.005, 0.075, 5).rotateZ(0.5).translate(0.036, 0.075, 0.006),
])!
const PEOPLE = 3
const cloaks = new Map<FactionId, MeshStandardMaterial>()
const cloak = (faction: FactionId): MeshStandardMaterial => {
  const known = cloaks.get(faction)
  if (known) return known
  const color = new Color(FACTION_BY_ID[faction].accentColor).lerp(new Color('#6b5a48'), 0.45)
  const material = new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.28, roughness: 0.85 })
  cloaks.set(faction, material)
  return material
}
const seat = new Object3D()

export interface StructureFrame {
  readonly seconds: number
  /** De 0 a 1: cuánta vida le queda. Ver `liveliness`. */
  readonly lively: number
  readonly camera: Camera
  /** Alto del lienzo en píxeles reales. */
  readonly pixels: number
}

/**
 * G38 · la vida de una estructura en pie: humo, antorchas, banderines y gente en
 * el pedestal. Nada toca la carta ni la rodea con un marco; al perder Vida se
 * apagan luces, se marcha gente y el humo se vuelve negro. Tres dibujos como
 * mucho por estructura, y ninguna luz de verdad.
 */
export class StructureRig {
  readonly root = new Group()
  private readonly shared: { readonly uTime: { value: number }; readonly uPhase: { value: number }; readonly uTint: { value: Color } }
  private readonly life = { value: 1 }
  private readonly scale = { value: 900 }
  private readonly people?: InstancedMesh
  private readonly owned: ShaderMaterial[] = []
  private readonly works: boolean
  private readonly phase: number

  constructor(kind: StructureKind, faction: FactionId, phase: number) {
    this.works = kind === 'obra'
    this.phase = phase
    this.shared = { uTime: { value: 0 }, uPhase: { value: phase }, uTint: { value: new Color(FACTION_BY_ID[faction].accentColor) } }
    const dust = new ShaderMaterial({
      uniforms: { ...this.shared, uLife: this.life, uScale: this.scale }, vertexShader: particleVertex, fragmentShader: particleFragment,
      transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    })
    this.owned.push(dust)
    this.root.add(new Points(particles(kind), dust))
    if (kind === 'guardia' || kind === 'obra') {
      const cloth = new ShaderMaterial({ uniforms: { ...this.shared }, vertexShader: flagVertex, fragmentShader: flagFragment, side: DoubleSide })
      this.owned.push(cloth)
      this.root.add(new Mesh(flagGeometry(), cloth))
    }
    if (kind === 'guardia' || kind === 'obra' || kind === 'culto') {
      this.people = new InstancedMesh(personGeometry(), cloak(faction), PEOPLE)
      this.root.add(this.people)
    }
    for (const child of this.root.children) {
      child.frustumCulled = false
      // Sin raycast: si no, se tragaría los clics de la carta y de las casillas vecinas.
      child.raycast = () => {}
    }
  }

  update({ seconds, lively, camera, pixels }: StructureFrame): void {
    this.shared.uTime.value = seconds
    this.life.value = lively
    const fov = 'fov' in camera && typeof camera.fov === 'number' ? camera.fov : 40
    this.scale.value = pixels / (2 * Math.tan(MathUtils.degToRad(fov) / 2))
    if (!this.people) return
    const present = Math.max(1, Math.round(lively * PEOPLE))
    for (let index = 0; index < PEOPLE; index += 1) {
      // Van y vienen por delante del pedestal, cada uno a su paso, y se paran a mirar o a dar un golpe.
      const pace = seconds * (0.1 + index * 0.027) + index * 0.37 + this.phase
      const walk = MathUtils.smoothstep(Math.abs((pace % 2) - 1), 0.14, 0.86)
      const stopped = walk <= 0.001 || walk >= 0.999
      const swing = stopped && this.works ? Math.max(0, Math.sin(seconds * 7 + index)) * 0.5 : 0
      seat.position.set((walk - 0.5) * 0.92, 0.012 + (stopped ? 0 : Math.abs(Math.sin(seconds * 6 + index)) * 0.012), 0.4 + index * 0.045)
      seat.rotation.set(0, (pace % 2) > 1 ? 0.5 : -0.5, swing)
      seat.scale.setScalar(index < present ? 1.15 : 0)
      seat.updateMatrix()
      this.people.setMatrixAt(index, seat.matrix)
    }
    this.people.instanceMatrix.needsUpdate = true
  }

  dispose(): void {
    for (const material of this.owned) material.dispose()
    this.people?.dispose()
  }
}
