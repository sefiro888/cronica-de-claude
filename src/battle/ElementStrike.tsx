import { useFrame } from '@react-three/fiber'
import { createContext, useContext, useEffect, useMemo, useRef } from 'react'
import { BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, Mesh, PlaneGeometry, Points, QuadraticBezierCurve3, ShaderMaterial, Vector2, Vector3, type Camera, type Texture, type OrthographicCamera, type PerspectiveCamera } from 'three'
import { TINTED } from './blowShaders'
import type { FactionId } from '../game'
import { ELEMENTS, type StrikeMatter } from './elements'
import { ownMatter, PEOPLE_STRIKE } from './peopleShaders'
import { dustFragment, dustVertex, ELEMENT_LOOK, groundFragment, groundVertex, HIT, peopleDustFragment, peopleDustVertex, peopleRibbonFragment, ribbonFragment, ribbonVertex, sealFragment, strikeClock, travels } from './elementShaders'
import { factionBattleSignature } from './factionSignatures'

/**
 * - `travel`: sale de quien ataca y viaja hasta quien recibe.
 * - `sky`: cae sobre la casilla.
 * - `breath`: chorro ancho y continuo (dragones).
 * - `burst`: solo el estallido, para lo que ya lleva su propio objeto (una bomba).
 * - `blow`: la marca de un golpe cuerpo a cuerpo, sobre la carta y de frente.
 * - `puff`: solo lo que salta, sin marca (el humo de un arcabuz).
 */
export type StrikeShape = 'travel' | 'sky' | 'breath' | 'burst' | 'blow' | 'puff'

/** En el duelo las cartas están de pie ante la pantalla: las marcas van en la carta y no en el suelo. */
export const StrikePlane = createContext<'floor' | 'wall'>('floor')
/** De qué pueblo es quien golpea: su fuego no es el fuego de los demás. */
export const StrikePeople = createContext<FactionId | undefined>(undefined)

interface ElementStrikeProps {
  readonly element: StrikeMatter
  /** Color de quien pega, para el acero y los picos. */
  readonly tone?: string
  readonly from: readonly [number, number]
  readonly to: readonly [number, number]
  readonly durationMs: number
  /** 0–1: cuánto pesa el golpe. */
  readonly weight: number
  readonly shape?: StrikeShape
  /** Retraso dentro del suceso (0–0,3): los golpes de área caen uno detrás de otro. */
  readonly delay?: number
  /** Cuándo llega el golpe dentro del suceso. Cuerpo a cuerpo es antes: manda la embestida de la carta. */
  readonly hitAt?: number
  /** Descentra la marca sobre la carta, en casillas de pantalla: tres picotazos no caen en el mismo sitio. */
  readonly offset?: readonly [x: number, y: number]
  /** Tamaño de la marca respecto a la normal. */
  readonly spread?: number
  /** Cuánto deslumbra el fogonazo (1, lo normal). Lo que solo acompaña a un mordisco no puede taparlo. */
  readonly flash?: number
  /** Cuánto se marca la huella (1, lo normal): la quemadura que acompaña a una dentellada no puede tapar los dientes. */
  readonly strength?: number
}

const SEGMENTS = 56
const ribbonGeometry = (() => {
  const geometry = new BufferGeometry()
  const band = new Float32Array((SEGMENTS + 1) * 4)
  const index: number[] = []
  for (let i = 0; i <= SEGMENTS; i += 1) {
    band.set([i / SEGMENTS, -1, i / SEGMENTS, 1], i * 4)
    if (i < SEGMENTS) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
  }
  geometry.setAttribute('position', new BufferAttribute(new Float32Array((SEGMENTS + 1) * 6), 3))
  geometry.setAttribute('band', new BufferAttribute(band, 2))
  geometry.setIndex(index)
  return geometry
})()

/** Motas repartidas por índice y no al azar: así dos golpes iguales se ven iguales y nada tiembla al redibujar. */
const dustGeometryOf = (count: number) => {
  const geometry = new BufferGeometry()
  const dust = new Float32Array((count + 2) * 4)
  dust.set([-1, 0, 0.5, 0, -2, 0, 0.5, 0])
  for (let i = 0; i < count; i += 1) dust.set([(i * 0.7548) % 1, (i * 0.6180) % 1, (i * 0.5698 + 0.3) % 1, (i * 0.4142 + 0.1) % 1], (i + 2) * 4)
  geometry.setAttribute('position', new BufferAttribute(new Float32Array((count + 2) * 3), 3))
  geometry.setAttribute('dust', new BufferAttribute(dust, 4))
  return geometry
}
const fullDust = dustGeometryOf(110)
const lightDust = dustGeometryOf(46)
/** Más ancha que la casilla: la carta tapa el centro y la marca tiene que asomar. */
const groundGeometry = new PlaneGeometry(1.95, 1.95)

const tone_ = { h: 0, s: 0, l: 0 }
const aim_ = { h: 0, s: 0, l: 0 }
/** Acerca un color al del pueblo sin que deje de ser lo que es: girando el tono más de unos grados, el agua de Furia parecía zumo. */
const toward = (base: string, target: string, pull: number) => {
  const color = new Color(base)
  color.getHSL(tone_)
  new Color(target).getHSL(aim_)
  let turn = aim_.h - tone_.h
  turn -= Math.round(turn)
  return color.setHSL((tone_.h + Math.max(-0.07, Math.min(0.07, turn * pull)) + 1) % 1, tone_.s + (aim_.s - tone_.s) * pull * 0.35, tone_.l + (aim_.l - tone_.l) * pull * 0.25)
}
const isElementMatter = (matter: string) => (ELEMENTS as readonly string[]).includes(matter)
/** Colores de un elemento en manos de un pueblo: los suyos propios si los tiene, o los de siempre arrastrados hacia su paleta. */
export const matterColors = (element: StrikeMatter, people?: FactionId, tone?: string): readonly [ink: Color, mid: Color, hot: Color] => {
  const look = ELEMENT_LOOK[element]
  const own = ownMatter(people, element)
  if (own) return [new Color(own[0]), new Color(own[1]), new Color(own[2])]
  if (!people || !isElementMatter(element)) return [new Color(look.ink), new Color(tone && TINTED.has(element) ? tone : look.mid), new Color(look.hot)]
  const { pull, ink, own: main, lit } = PEOPLE_STRIKE[people]
  return [toward(look.ink, ink, pull), toward(look.mid, main, pull), new Color(look.hot).lerp(new Color(lit), pull * 0.45)]
}

const makeUniforms = (width: number, [ink, mid, hot]: readonly [Color, Color, Color]) => ({
  ink: { value: ink }, mid: { value: mid }, hot: { value: hot },
  progress: { value: 0 }, time: { value: 0 }, seed: { value: 0 }, heavy: { value: 0 },
  p0: { value: new Vector3() }, p1: { value: new Vector3() }, p2: { value: new Vector3() },
  len: { value: 1 }, halfWidth: { value: width }, flare: { value: 1 }, mode: { value: 0 }, pixels: { value: 900 }, facing: { value: 0 }, span: { value: 1 }, nudge: { value: new Vector2() },
  flash: { value: 1 }, veil: { value: 0.3 }, power: { value: 1 }, strength: { value: 1 }, trail: { value: 1 }, wall: { value: 0 }, mark: { value: null as Texture | null },
})
export type StrikeUniforms = ReturnType<typeof makeUniforms>

/** Sin prueba de profundidad: una carta en pie en la misma columna tapaba el viaje entero. */
const materialOf = (vertexShader: string, fragmentShader: string, uniforms: StrikeUniforms, onFloor = false) => new ShaderMaterial({
  uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, depthTest: onFloor, premultipliedAlpha: true, side: DoubleSide,
})

const sources = (element: StrikeMatter) => ({
  ribbon: travels(element) ? [ribbonVertex, ribbonFragment(element)] as const : undefined,
  ground: [groundVertex, groundFragment(element)] as const,
  dust: [dustVertex(element), dustFragment(element)] as const,
})

const keepers = new Map<StrikeMatter, (Mesh | Points)[]>()
/** El ensayo los dibuja una vez en la mesa (ver strikeWarmup.ts) y no pueden dejar rastro. */
const unseen = (parts: readonly (Mesh | Points)[]) => {
  for (const part of parts) { part.frustumCulled = false; (part.material as ShaderMaterial).colorWrite = false }
}
/** Testigos de los elementos que pueden salir en la partida: mantienen vivo su programa para que el primer golpe no dé un tirón. */
export function elementWarmup(elements: Iterable<StrikeMatter>): (Mesh | Points)[] {
  const found: (Mesh | Points)[] = []
  for (const element of new Set(elements)) {
    let keeper = keepers.get(element)
    if (!keeper) {
      const source = sources(element)
      const plain = makeUniforms(1, matterColors(element))
      keeper = [
        ...(source.ribbon ? [new Mesh(ribbonGeometry, materialOf(...source.ribbon, plain))] : []),
        new Mesh(groundGeometry, materialOf(...source.ground, plain, true)),
        new Points(lightDust, materialOf(...source.dust, plain)),
      ]
      unseen(keeper)
      keepers.set(element, keeper)
    }
    found.push(...keeper)
  }
  return found
}

/** La semilla sale del sitio: dos rayos a la vez no pueden ser el mismo dibujo. */
export const strikeSeed = ([fromX]: readonly [number, number], [toX, toZ]: readonly [number, number]) => Math.abs(Math.sin(toX * 12.9 + toZ * 78.2 + fromX * 3.1))

interface StrikeAim {
  readonly from: readonly [number, number]; readonly to: readonly [number, number]
  readonly weight: number; readonly shape: StrikeShape; readonly wall?: boolean; readonly arc: number
  readonly flash?: number; readonly strength?: number
}
/** Trayectoria y ajustes de un golpe: los comparten el elemento y la firma de su pueblo, que va por el mismo camino. */
const aimUniforms = (uniforms: StrikeUniforms, { from: [fromX, fromZ], to: [toX, toZ], weight, shape, wall = false, arc, flash = 1, strength = 1 }: StrikeAim) => {
  const end = new Vector3(toX, 0.7, toZ)
  const origin = shape === 'sky' ? new Vector3(toX + 0.5, 4.6, toZ - 0.9) : new Vector3(fromX, 0.95, fromZ)
  // En la curva baja un rayo se dobla poco; un goterón describe un arco.
  const middle = shape === 'sky' ? new Vector3(toX + 0.15, 2.6, toZ - 0.35)
    : new Vector3((fromX + toX) / 2, shape === 'breath' ? 1.15 : arc + Math.min(0.9, Math.hypot(toX - fromX, toZ - fromZ) * 0.1), (fromZ + toZ) / 2)
  uniforms.p0.value.copy(origin); uniforms.p1.value.copy(middle); uniforms.p2.value.copy(end)
  uniforms.len.value = new QuadraticBezierCurve3(origin, middle, end).getLength()
  uniforms.heavy.value = weight
  // Sobre una carta grande y clara el mismo fogonazo que luce en la mesa lo deja todo blanco.
  uniforms.flash.value = flash * (wall ? 0.5 : 1)
  uniforms.veil.value = wall ? 0.85 : 0.3
  uniforms.wall.value = wall ? 1 : 0
  uniforms.power.value = wall ? 0.9 : 1
  uniforms.strength.value = strength
  uniforms.seed.value = strikeSeed([fromX, fromZ], [toX, toZ])
  // Solo lo que viaja suelta motas por el camino: una dentellada las sembraba desde la otra carta.
  uniforms.trail.value = shape === 'travel' || shape === 'sky' || shape === 'breath' ? 1 : 0
  uniforms.mode.value = shape === 'breath' ? 2 : shape === 'sky' ? 1 : 0
  if (shape === 'breath') { uniforms.halfWidth.value = 0.2; uniforms.flare.value = 4.2 + weight }
}
const settle = (parts: readonly (Mesh | Points)[], order: (index: number) => number) => parts.forEach((part, index) => {
  part.frustumCulled = false
  part.renderOrder = order(index)
  part.raycast = () => undefined
})

interface StrikeSpot extends Omit<StrikeAim, 'arc'> {
  readonly element: StrikeMatter; readonly tone?: string; readonly people?: FactionId
  readonly offset?: readonly [number, number]; readonly spread?: number
}

/** Dibujo de un golpe; el reloj lo pone quien lo usa. */
export const buildStrike = ({ element, tone, people, offset, spread = 1, ...aim }: StrikeSpot) => {
  const { shape, wall = false, weight, strength = 1, to: [toX, toZ] } = aim
  const look = ELEMENT_LOOK[element]
  const uniforms = makeUniforms(look.width, matterColors(element, people, tone))
  aimUniforms(uniforms, { ...aim, arc: look.arc })
  const source = sources(element)
  // Un tajo tumbado en la casilla no se ve: los golpes miran siempre a la cámara.
  const blow = shape === 'blow' || element === 'spirit'
  const upright = wall || blow
  if (upright) uniforms.facing.value = 1
  uniforms.span.value = (blow ? 1.2 + weight * 0.25 : 1) * spread
  if (offset) uniforms.nudge.value.set(offset[0], offset[1])
  const ground = new Mesh(groundGeometry, materialOf(...source.ground, uniforms, !upright))
  ground.position.set(toX, upright ? 0.72 : 0.2, toZ)
  if (!upright) ground.rotation.x = -Math.PI / 2
  const dust = new Points(shape === 'sky' || strength < 1 ? lightDust : fullDust, materialOf(...source.dust, uniforms))
  const parts: (Mesh | Points)[] = shape === 'puff' ? [dust] : shape === 'burst' || shape === 'blow' || !source.ribbon
    ? [ground, dust] : [ground, new Mesh(ribbonGeometry, materialOf(...source.ribbon, uniforms)), dust]
  settle(parts, (index) => parts[index] === ground ? (upright ? 7 : 3) : 7 + index)
  return { uniforms, parts }
}

const seals = new Map<FactionId, CanvasTexture>()
/** El emblema del pueblo en un lienzo: el trazo en el canal rojo y su resplandor en el verde. */
const sealOf = (people: FactionId) => {
  let texture = seals.get(people)
  if (!texture) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    const pen = canvas.getContext('2d')
    if (pen) {
      pen.fillStyle = '#000'
      pen.fillRect(0, 0, 256, 256)
      pen.globalCompositeOperation = 'lighter'
      pen.lineCap = pen.lineJoin = 'round'
      const path = new Path2D(factionBattleSignature(people).motif)
      pen.setTransform(2.9, 0, 0, 2.9, 26.5, 26.5)
      pen.filter = 'blur(9px)'
      pen.strokeStyle = '#00ff00'
      pen.lineWidth = 7
      pen.stroke(path)
      pen.filter = 'none'
      pen.strokeStyle = '#ff0000'
      pen.lineWidth = 2.6
      pen.stroke(path)
    }
    texture = new CanvasTexture(canvas)
    seals.set(people, texture)
  }
  return texture
}

const peopleDust = dustGeometryOf(34)
const peopleColors = (people: FactionId) => { const { ink, own, lit } = PEOPLE_STRIKE[people]; return [new Color(ink), new Color(own), new Color(lit)] as const }
const sealGeometry = new PlaneGeometry(1, 1)

interface PeopleSpot extends Omit<StrikeAim, 'flash'> { readonly people: FactionId }
/** Lo que añade cada pueblo: su dibujo por el camino, sus motas y su emblema grabado en quien recibe. */
export const buildPeople = ({ people, ...aim }: PeopleSpot) => {
  const { shape, wall = false, to: [toX, toZ] } = aim
  const uniforms = makeUniforms(0.62, peopleColors(people))
  aimUniforms(uniforms, aim)
  uniforms.facing.value = 1
  uniforms.span.value = wall ? 1.02 : 0.9
  uniforms.mark.value = sealOf(people)
  const dust = new Points(peopleDust, materialOf(peopleDustVertex(people), peopleDustFragment(people), uniforms))
  const seal = new Mesh(sealGeometry, materialOf(groundVertex, sealFragment, uniforms))
  seal.position.set(toX, 0.74, toZ)
  const ribbon = shape === 'travel' || shape === 'sky' || shape === 'breath' ? [new Mesh(ribbonGeometry, materialOf(ribbonVertex, peopleRibbonFragment(people), uniforms))] : []
  const parts: (Mesh | Points)[] = [...ribbon, dust, seal]
  settle(parts, (index) => 11 + index)
  return { uniforms, parts }
}

const peopleKeepers = new Map<FactionId, (Mesh | Points)[]>()
/** Testigos de los pueblos de la partida, por lo mismo que `elementWarmup`. */
export function peopleWarmup(peoples: Iterable<FactionId>): (Mesh | Points)[] {
  return [...new Set(peoples)].flatMap((people) => {
    let keeper = peopleKeepers.get(people)
    if (!keeper) {
      keeper = buildPeople({ people, from: [0, 0], to: [1, 0], weight: 0, shape: 'travel', arc: 1 }).parts
      unseen(keeper)
      peopleKeepers.set(people, keeper)
    }
    return keeper
  })
}

export const pixelsPerUnit = (camera: Camera, heightPx: number) => {
  if ((camera as PerspectiveCamera).isPerspectiveCamera) return heightPx / (2 * Math.tan(((camera as PerspectiveCamera).fov * Math.PI) / 360))
  const flat = camera as OrthographicCamera
  return (heightPx * flat.zoom) / (flat.top - flat.bottom)
}

const tick = (uniforms: StrikeUniforms, progress: number, seconds: number, pixels: number) => {
  uniforms.progress.value = progress
  uniforms.time.value = seconds
  uniforms.pixels.value = pixels
}

/** Pone en marcha un dibujo y lo libera al acabar: son objetos hechos a mano y R3F no libera lo que entra por <primitive>. */
function useStrike(strike: { readonly uniforms: StrikeUniforms; readonly parts: readonly (Mesh | Points)[] }, durationMs: number, delay: number, hitAt: number) {
  const start = useRef<number | null>(null)
  useEffect(() => () => { for (const part of strike.parts) (part.material as ShaderMaterial).dispose() }, [strike])
  useFrame(({ camera, gl }) => {
    start.current ??= performance.now()
    const elapsed = (performance.now() - start.current) / Math.max(1, durationMs)
    tick(strike.uniforms, strikeClock(Math.min(1, Math.max(0, (elapsed - delay) / (1 - delay))), hitAt), (elapsed * durationMs) / 1000, pixelsPerUnit(camera, gl.domElement.height))
  })
}

export function ElementStrike({ element, tone, from, to, durationMs, weight, shape = 'travel', delay = 0, hitAt = HIT, offset, spread, flash, strength }: ElementStrikeProps) {
  const wall = useContext(StrikePlane) === 'wall'
  const people = useContext(StrikePeople)
  const [fromX, fromZ] = from
  const [toX, toZ] = to
  const offX = offset?.[0] ?? 0
  const offY = offset?.[1] ?? 0
  const strike = useMemo(() => buildStrike({ element, tone, people, from: [fromX, fromZ], to: [toX, toZ], weight, shape, wall, offset: [offX, offY], spread, flash, strength }),
    [element, tone, people, fromX, fromZ, toX, toZ, weight, shape, wall, offX, offY, spread, flash, strength])
  useStrike(strike, durationMs, delay, hitAt)
  return <group name="golpe-elemental" userData={{ element, shape }}>
    {strike.parts.map((part, index) => <primitive key={index} object={part} />)}
  </group>
}

interface PeopleLayerProps extends Pick<ElementStrikeProps, 'from' | 'to' | 'durationMs' | 'weight' | 'shape' | 'delay' | 'hitAt' | 'strength'> {
  readonly people: FactionId
  /** Altura de la curva del elemento que acompaña, para ir por su mismo camino. */
  readonly arc?: number
}
export function PeopleLayer({ people, from, to, durationMs, weight, shape = 'travel', delay = 0, hitAt = HIT, strength, arc = 1.3 }: PeopleLayerProps) {
  const wall = useContext(StrikePlane) === 'wall'
  const [fromX, fromZ] = from
  const [toX, toZ] = to
  const strike = useMemo(() => buildPeople({ people, from: [fromX, fromZ], to: [toX, toZ], weight, shape, wall, strength, arc }), [people, fromX, fromZ, toX, toZ, weight, shape, wall, strength, arc])
  useStrike(strike, durationMs, delay, hitAt)
  return <group name="firma-de-pueblo" userData={{ people }}>
    {strike.parts.map((part, index) => <primitive key={index} object={part} />)}
  </group>
}
