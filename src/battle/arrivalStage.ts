import { Color, type BufferGeometry } from 'three'
import type { Shard } from './arrivalFloor'
import type { Matter, MatterOptions, PitLook, Puff, VeilLook } from './arrivalMatter'
import * as model from './arrivalModels'
import { ARRIVAL_END, ARRIVAL_LANDING, CARD_TALL, lerp, out, ramp, soft, swell, type ArrivalCue, type ArrivalPose } from './arrivalMotion'
import type { StrikeShape } from './ElementStrike'
import type { StrikeMatter } from './elements'
import * as light from './arrivalVeils'

/**
 * El atrezo de las entradas: dónde está cada pieza en cada momento y las
 * faenas que se repiten (levantar polvo, hacer saltar la losa, echar chispas).
 * Son solo cuentas, ni React ni escena, así que se comprueban sin navegador.
 *
 * El suelo está en Y=0 y tapa lo que hay debajo: casi todo entra subiendo y se
 * va hundiéndose, sin transparencias que delaten el truco.
 */
export const TAU = Math.PI * 2
export const L = ARRIVAL_LANDING
/** La carta descansa un dedo por encima de la losa. */
export const FOOT = 0.045

const tints = new Map<string, readonly [number, number, number]>()
const tintOf = (hex: string) => {
  let found = tints.get(hex)
  if (!found) { const { r, g, b } = new Color(hex); found = [r, g, b]; tints.set(hex, found) }
  return found
}

/** Sitio, giro, tamaño y color de una pieza en un instante. Se reutiliza entre fotogramas para no crear miles de objetos por segundo. */
export class Place {
  shown = false
  facing = false
  x = 0; y = 0; z = 0
  yaw = 0; pitch = 0; roll = 0
  /** Vuelta sobre su propio eje X, antes de todo lo demás. */
  spin = 0
  /** Volcada hacia fuera: hacia dónde y cuánto. */
  tipped = 0; tipAngle = 0
  sx = 1; sy = 1; sz = 1
  red = 1; green = 1; blue = 1; alpha = 1
  clear() {
    this.shown = this.facing = false
    this.x = this.y = this.z = this.yaw = this.pitch = this.roll = this.spin = this.tipped = this.tipAngle = 0
    this.sx = this.sy = this.sz = this.red = this.green = this.blue = this.alpha = 1
    return this
  }
  at(x: number, y: number, z: number) { this.shown = true; this.x = x; this.y = y; this.z = z; return this }
  turn(yaw: number, pitch = 0, roll = 0) { this.yaw = yaw; this.pitch = pitch; this.roll = roll; return this }
  /** Apunta su eje X hacia donde va. */
  aim(dx: number, dy: number, dz: number, spin = 0) { this.yaw = Math.atan2(-dz, dx); this.pitch = 0; this.roll = Math.atan2(dy, Math.hypot(dx, dz)); this.spin = spin; return this }
  /** Vuelca la pieza alejando su borde de dentro del suelo, como un pétalo que se abre. */
  tip(angle: number, by: number) { this.tipAngle = angle; this.tipped = by; return this }
  size(x: number, y = x, z = x) { this.sx = x; this.sy = y; this.sz = z; if (Math.min(Math.abs(x), y, z) < 0.004) this.shown = false; return this }
  /** Lo que se ve de una pieza de luz; por encima de 1 deslumbra. En los cuerpos no cuenta: se van hundiéndose, encogiendo o deshechos. */
  fade(alpha: number) { this.alpha = alpha; if (alpha < 0.004) this.shown = false; return this }
  ink(hex: string) { [this.red, this.green, this.blue] = tintOf(hex); return this }
  /** Mirando siempre a la cámara; `roll` la gira en la pantalla. */
  face(roll = 0) { this.facing = true; this.roll = roll; return this }
  /** Pegada a la carta: se mueve, gira y cae con ella. */
  on(card: ArrivalPose, x: number, y: number, z: number) {
    const cr = Math.cos(card.roll), sr = Math.sin(card.roll), cl = Math.cos(card.lean), sl = Math.sin(card.lean), ct = Math.cos(card.turn), st = Math.sin(card.turn)
    const px = (x * cr - y * sr) * card.scale, py = (x * sr + y * cr) * card.scale, pz = z * card.scale, back = py * sl + pz * cl
    this.at(card.x + px * ct + back * st, card.height + FOOT + py * cl - pz * sl, card.z - px * st + back * ct)
    return this.turn(card.turn, card.lean, card.roll)
  }
}

export interface SetCue extends ArrivalCue {
  readonly card: ArrivalPose
  /** Dónde estaba la carta en otro momento: el humo se queda por donde pasó. */
  readonly path: (t: number) => ArrivalPose
}
export type Choreography = (t: number, index: number, place: Place, cue: SetCue) => void
export type Curve = (t: number) => number

interface PartBase {
  readonly count: number
  /** Cuadrada con la casilla en vez de mirando a la cámara: trampillas, fosas y pirámides. */
  readonly squared?: boolean
}
export interface SolidPart extends PartBase {
  readonly kind: 'solid'; readonly model: () => BufferGeometry; readonly place: Choreography
  readonly matter: Matter; readonly made?: MatterOptions
  /** Cuánto arde y cuánto se ha deshecho en polvo, de 0 a 1. */
  readonly heat?: Curve; readonly worn?: Curve
  /** Lo diminuto no echa sombra: costaba un dibujo más y no se veía. `catch` la recibe sin echarla: lo que cubre la mesa. */
  readonly shade?: boolean | 'catch'
}
export interface VeilPart extends PartBase { readonly kind: 'veil'; readonly model: () => BufferGeometry; readonly place: Choreography; readonly look: VeilLook; readonly order: number; readonly reveal?: Curve }
/** La losa de la casilla, rota en trozos (ver arrivalFloor.ts). */
export interface SlabPart extends PartBase {
  readonly kind: 'slab'; readonly shards: () => readonly Shard[]; readonly heat?: Curve
  readonly place: (t: number, shard: Shard, index: number, place: Place, cue: SetCue) => void
}
/** Un hueco: en el suelo o, de pie, en el aire. */
export interface PitPart extends PartBase { readonly kind: 'pit'; readonly look: PitLook; readonly open: Curve; readonly place: Choreography; readonly order: number }
export type Part = SolidPart | VeilPart | SlabPart | PitPart

/** Lo que la materia de su pueblo hace en la losa (ver ElementStrike.tsx). */
export interface ArrivalBurst {
  readonly element: StrikeMatter
  readonly shape?: StrikeShape
  /** Cuándo pega, desde cuándo se ve venir y cuándo se ha recogido: un rayo suelto duraba lo que toda la entrada. */
  readonly at?: number; readonly from?: number; readonly until?: number
  readonly weight: number
  /** Cuánto se marca y cuánto deslumbra. Por debajo de un golpe: aquí lo que importa es la carta que acaba de llegar. */
  readonly strength?: number; readonly flash?: number
}
export interface ArrivalSet { readonly parts: readonly Part[]; readonly bursts: readonly ArrivalBurst[] }

type Loose<T, K extends keyof T> = Partial<Omit<T, K | 'kind' | 'place'>>
export const solid = (made: () => BufferGeometry, matter: Matter, place: Choreography, options: Loose<SolidPart, 'model' | 'matter'> = {}): SolidPart => ({ kind: 'solid', model: made, matter, place, count: 1, ...options })
export const veil = (made: () => BufferGeometry, look: VeilLook, place: Choreography, options: Loose<VeilPart, 'model' | 'look'> = {}): VeilPart => ({ kind: 'veil', model: made, look, place, count: 1, order: 5, ...options })

/** Azar fijo: la misma entrada sale siempre igual y nada tiembla al redibujar. */
export const chance = (i: number, salt: number) => { const s = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453; return s - Math.floor(s) }
export const spread = (i: number, salt: number) => chance(i, salt) * 2 - 1
export const pairs = (i: number) => (i % 2 ? 1 : -1)
/** Reparto parejo alrededor de un punto sin que se note la cuenta. */
export const around = (i: number, far: number): readonly [number, number] => [Math.cos(i * 2.39996) * far, Math.sin(i * 2.39996) * far]
/** La luz del fuego nunca está quieta. */
export const flicker = (t: number) => 1 + 0.14 * Math.sin(t * 83) + 0.10 * Math.sin(t * 131 + 1)
/** Lo que flota se apaga antes de que acabe la escena: cortado de golpe, el último jirón desaparecía a la vista. */
export const closing = (t: number) => 1 - soft(ramp(t, ARRIVAL_END - 0.26, ARRIVAL_END - 0.04))
/** Sube entre dos instantes y baja entre otros dos. */
export const hold = (t: number, a: number, b: number, c: number, d: number) => soft(ramp(t, a, b)) * (1 - soft(ramp(t, c, d)))

// --- Humo, polvo, chispas y gotas ----------------------------------------

interface Cloud {
  readonly count: number
  /** Nacen repartidas entre estos dos instantes y viven `life`. */
  readonly from: number; readonly until: number; readonly life: number
  /** Cuándo nace cada una, si no van repartidas: las que levanta algo al pasar. */
  readonly born?: (i: number) => number
  readonly size: readonly [born: number, gone: number]
  readonly inks: readonly string[]
  readonly alpha: number
  readonly start: (i: number, cue: SetCue, birth: number) => readonly [number, number, number]
  /** Hacia dónde va en su vida, y cuánto la tira el suelo. */
  readonly go: (i: number, cue: SetCue) => readonly [number, number, number]
  readonly pull?: number
  /** Fuego: nace ardiendo y se queda en humo. */
  readonly burns?: boolean
  readonly order?: number
}
/** Bocanadas con volumen: polvo, humo o salpicaduras, sacadas del atlas. */
export const cloud = (puff: Exclude<Puff, 'flame'>, { count, from, until, life, born: when, size: [born, gone], inks, alpha, start, go, pull = 0, burns, order = 7 }: Cloud): VeilPart => {
  // Muchas, muy transparentes y de tamaños muy distintos: pocas y espesas se contaban una a una, como bolas de algodón.
  const layers = puff === 'splash' ? 1 : count > 24 ? 2 : 3, thick = puff === 'splash' || burns ? alpha : alpha * (layers > 2 ? 0.60 : 0.72)
  return veil(light.puffVeil, { solid: 1, puff, burns, thick }, (t, n, p, cue) => {
    const i = n % count, layer = Math.floor(n / count)
    const birth = when ? when(i) : lerp(from, until, count > 1 ? i / (count - 1) : 0), age = (t - birth) / (life * (0.7 + 0.6 * chance(n, 91)))
    if (age <= 0 || age >= 1) return
    const [x, y, z] = start(i, cue, birth), [dx, dy, dz] = go(i, cue), far = out(age), loose = layer * gone * 0.26, reach = 1 + layer * 0.16
    p.at(x + dx * far * reach + spread(n, 97) * loose, Math.max(0.03, y + dy * far * reach + chance(n, 98) * loose * 0.5 - pull * age * age), z + dz * far * reach + spread(n, 99) * loose * 0.7)
      .face(spread(n, 92) * (puff === 'splash' ? 0.25 : 0.9) + age * spread(n, 93) * 0.6)
      .size(lerp(born, gone, far) * (1.25 - 0.36 * layer) * (0.66 + 0.68 * chance(n, 94))).ink(inks[n % inks.length]!).fade(thick * Math.min(1, age * 9) * Math.pow(1 - age, 0.9) * closing(t))
  }, { count: count * layers, order })
}
/** Llamas: nacen pegadas a lo que arde, se estiran hacia arriba y se rompen en puntas. */
export const flames = ({ count, from, until, life = 0.30, size, start, aim, alpha = 1.1, rise = 0.16, ink = '#ffffff', cold, order = 7 }: {
  readonly count: number; readonly from: number; readonly until: number; readonly life?: number; readonly size: number
  readonly start?: Cloud['start']; readonly alpha?: number; readonly rise?: number; readonly ink?: string; readonly cold?: boolean; readonly order?: number
  /** Las que van lanzadas: por dónde van a cada edad, hacia dónde apunta la lengua y cuánto ha crecido. */
  readonly aim?: (i: number, age: number) => { readonly spot: readonly [number, number, number]; readonly face: number; readonly size: number }
}): VeilPart => veil(light.puffVeil, { solid: cold ? 0.62 : 0.30, puff: 'flame', thick: alpha, cold }, (t, i, p, cue) => {
  const birth = lerp(from, until, count > 1 ? i / (count - 1) : 0), age = (t - birth) / (life * (0.6 + 0.8 * chance(i, 91)))
  if (age <= 0 || age >= 1) return
  const big = size * (0.55 + 0.90 * chance(i, 94)), lit = alpha * Math.min(1, age * 5) * Math.pow(1 - age, 0.75) * closing(t)
  if (aim) {
    const { spot: [x, y, z], face, size: grown } = aim(i, age)
    p.at(x, y, z).face(face + 0.07 * Math.sin(t * 23 + i)).size(big * grown * (0.60 + 0.20 * age) * pairs(i), big * grown * 1.25, 1).ink(ink).fade(lit)
    return
  }
  const [x, y, z] = start?.(i, cue, birth) ?? [0, 0, 0], tall = big * (0.80 + 0.90 * out(age))
  // Mira a la cámara pero arde hacia arriba: el pie se queda donde está y crece la punta.
  p.at(x + 0.03 * Math.sin(t * 31 + i * 2.1), y + tall * 0.40 + rise * age, z).face(spread(i, 92) * 0.16 + 0.07 * Math.sin(t * 23 + i)).size(big * (0.66 + 0.22 * age) * pairs(i), tall, 1).ink(ink).fade(lit)
}, { count, order })

interface Sparks extends Omit<Cloud, 'size' | 'burns'> {
  readonly wide?: number
  /** Cuánto se estira con la velocidad. */
  readonly long?: number
  /** 0 es luz; 1, gotas y arena, que tapan lo de detrás. */
  readonly solid?: number
}
/** Cuánto sube la cámara lo que se aleja: está a unos 37 grados. Las chispas se estiran hacia donde van en la pantalla. */
const UPWARD = 0.81, AWAY = 0.58
/** Chispas, gotas y granos: puntos estirados hacia donde van, que caen por su peso. Redondos y quietos parecían confeti. */
export const sparks = ({ count, from, until, life, born, inks, alpha, start, go, pull = 0, wide = 0.030, long = 0.050, solid: cover = 0, order = 8 }: Sparks): VeilPart => veil(light.puffVeil, { solid: cover, puff: true }, (t, i, p, cue) => {
  const birth = born ? born(i) : lerp(from, until, count > 1 ? i / (count - 1) : 0), age = (t - birth) / (life * (0.6 + 0.8 * chance(i, 95)))
  if (age <= 0 || age >= 1) return
  const [x, y, z] = start(i, cue, birth), [dx, dy, dz] = go(i, cue), far = age * (2 - age), slow = 2 * (1 - age)
  const high = y + dy * far - pull * age * age, down = high < 0.02
  const sx = dx * slow, sy = (dy * slow - 2 * pull * age) * UPWARD - dz * slow * AWAY, speed = down ? 0 : Math.hypot(sx, sy), thin = wide * (0.6 + 0.8 * chance(i, 96))
  p.at(x + dx * far, down ? 0.02 : high, z + dz * far).face(Math.atan2(sy, sx)).size(thin + long * speed, thin, 1).ink(inks[i % inks.length]!).fade(alpha * Math.min(1, age * 14) * Math.pow(1 - age, down ? 2 : 0.8) * closing(t))
}, { count, order })

/** Corona de polvo que se abre al posarse. */
export const dust = (inks: readonly string[], options: { readonly count?: number; readonly at?: number; readonly reach?: number; readonly alpha?: number; readonly size?: number; readonly x?: number; readonly z?: number; readonly puff?: 'dust' | 'smoke' } = {}): VeilPart => {
  const { count = 13, at = L, reach = 0.85, alpha = 0.85, size = 0.95, x = 0, z = 0, puff = 'dust' } = options
  return cloud(puff, { count, from: at, until: at + 0.03, life: 0.62, size: [size * 0.35, size], inks, alpha,
    start: (i) => { const a = (i / count) * TAU; return [x + Math.cos(a) * 0.26, 0.08, z + Math.sin(a) * 0.22] },
    go: (i) => { const a = (i / count) * TAU, far = reach * (0.7 + 0.5 * chance(i, 4)); return [Math.cos(a) * far, 0.08 + 0.20 * chance(i, 5), Math.sin(a) * far * 0.9] } })
}

// --- Lo que cae y lo que salta -------------------------------------------

/** La gravedad, en alturas por duración al cuadrado: la mitad, que es lo que entra en la cuenta. */
const FALL = 5.4
const thrown = { y: 0, run: 0, still: false }
/** Lo lanzado: sube, cae, bota una vez y se queda. `run` es lo que lleva recorrido. */
export const toss = (s: number, from: number, rise: number, rest: number) => {
  const hit = (rise + Math.sqrt(rise * rise + 4 * FALL * Math.max(0, from - rest))) / (2 * FALL)
  if (s < hit) { thrown.y = from + rise * s - FALL * s * s; thrown.run = s; thrown.still = false; return thrown }
  const hop = 0.30 * (2 * FALL * hit - rise), long = hop / FALL, u = Math.min(s - hit, long)
  thrown.y = rest + hop * u - FALL * u * u; thrown.run = hit + u * 0.45; thrown.still = s - hit >= long
  return thrown
}
interface Debris {
  readonly at: number; readonly size: number
  readonly reach?: number; readonly leap?: number; readonly rest?: number
  /** Cuándo empieza a irse y de dónde sale todo. */
  readonly gone?: number; readonly from?: readonly [x: number, y: number, z: number]
  readonly matter?: Matter; readonly made?: MatterOptions; readonly heat?: Curve; readonly shade?: SolidPart['shade']
  /** Hacia qué lado sale más. */
  readonly lean?: readonly [x: number, z: number]
}
/** Cascotes, monedas o tuercas que saltan, caen y se quedan un momento en la losa. Sin decir de qué son, son de esta misma losa. */
export const scatter = (made: () => BufferGeometry, count: number, options: Debris): SolidPart => {
  const { at, size, reach = 1, leap = 1, rest = 0.4, gone = 1.45, from = [0.28, 0.08, 0.24], lean = [0, 0], matter = 'granite', made: look = { floor: 'chip' }, ...others } = options
  return solid(made, matter, (t, i, p) => {
    if (t < at) return
    const a = (i / count) * TAU + chance(i, 22) * 0.8, far = reach * (0.55 + 1.05 * chance(i, 23)), big = size * (0.55 + 0.9 * chance(i, 28))
    const { y, run } = toss(t - at, from[1], leap * (0.9 + 1.5 * chance(i, 24)), big * rest)
    const sunk = soft(ramp(t, gone - 0.22, gone))
    p.at(Math.cos(a) * (from[0] + far * run * 1.5) + lean[0] * run, y - sunk * big * 2.4, Math.sin(a) * (from[2] + far * run * 1.35) + lean[1] * run)
      .turn(a + run * 9 * spread(i, 25), run * 14 * spread(i, 26), run * 12 * spread(i, 27)).size(big * (1 - sunk * sunk))
  }, { count, made: look, ...others })
}
/** Lo que cae meciéndose: hojas, plumas, copos. */
export const drift = (made: () => BufferGeometry, count: number, matter: Matter, options: { readonly from: number; readonly until: number; readonly size: number; readonly high?: number; readonly wide?: number; readonly life?: number; readonly flat?: boolean; readonly made?: MatterOptions }): SolidPart => {
  const { from, until, size, high = 1.6, wide = 0.85, life = 0.85, flat = false, made: look } = options
  return solid(made, matter, (t, i, p) => {
    const birth = lerp(from, until, chance(i, 31)), u = (t - birth) / (life * (0.8 + 0.4 * chance(i, 32)))
    if (u <= 0 || u >= 1) return
    const sway = u * 7 + i * 1.9, a = (i / count) * TAU + 0.4
    p.at(Math.cos(a) * wide * (0.45 + 0.65 * chance(i, 33)) + Math.sin(sway) * 0.16, high * (0.75 + 0.35 * chance(i, 34)) * (1 - u) + 0.03, Math.sin(a) * wide * 0.8 * (0.4 + 0.6 * chance(i, 35)))
      .turn(flat ? 0 : sway * 0.6, flat ? -0.5 : Math.sin(sway) * 0.7 + 0.4, flat ? sway * 0.5 : Math.cos(sway) * 0.6 + i).size(size * (0.8 + 0.4 * chance(i, 36)) * Math.min(1, u * 8) * Math.min(1, (1 - u) * 7) * closing(t))
  }, { count, made: look, shade: false })
}

// --- La losa -------------------------------------------------------------

/** Los trozos quedan un pelo por encima de la losa entera, que sigue debajo: a la misma altura se peleaban por el mismo sitio. */
const FLUSH = 0.003
interface Petals {
  /** Cuándo revienta y cuánto tarda en abrirse; cuándo vuelve a encajar. */
  readonly at: number; readonly open: number; readonly shut: readonly [from: number, to: number]
  /** Cuánto se vuelcan, cuánto se apartan y cuánto suben. */
  readonly tilt: number; readonly push: number; readonly high?: number
  /** Tiemblan mientras algo las empuja. */
  readonly shake?: number
  readonly heat?: Curve
}
/** Algo empuja desde abajo: la losa se abre como una flor, deja pasar y vuelve a encajar. */
export const petals = (shards: () => readonly Shard[], { at, open, shut, tilt, push, high = 0, shake = 0, heat }: Petals): SlabPart => ({ kind: 'slab', shards, heat, count: 1, squared: true, place: (t, shard, i, p) => {
  if (t < at - 0.05 || t > shut[1] + 0.03) return
  const late = 0.025 * chance(i, 41), u = out(ramp(t, at + late, at + open + late)) * (1 - soft(ramp(t, shut[0] + late, shut[1] - 0.02 + late))), tremble = shake * Math.sin(t * 150 + i * 2) * swell(t, at - 0.05, shut[0])
  const by = (tilt * (0.75 + 0.5 * chance(i, 42)) + tremble) * u, inner = shard.far < 0.14
  p.at(shard.x + Math.cos(shard.angle) * push * u * (inner ? 2.6 : 1), FLUSH + Math.sin(Math.min(1.5, by)) * shard.size * 0.55 + (high * (0.5 + chance(i, 43)) + (inner ? 0.10 : 0)) * u + Math.abs(tremble) * 0.1, shard.z + Math.sin(shard.angle) * push * u * (inner ? 2.6 : 1))
    .turn(spread(i, 44) * 0.35 * u).tip(shard.angle, by)
} })
/** Algo cae a plomo: los trozos botan, se quedan descolocados un momento y vuelven a su sitio. */
export const jolt = (shards: () => readonly Shard[], { at = L, high, shut, tilt = 0.20, heat }: { readonly at?: number; readonly high: number; readonly shut: readonly [from: number, to: number]; readonly tilt?: number; readonly heat?: Curve }): SlabPart => ({ kind: 'slab', shards, heat, count: 1, squared: true, place: (t, shard, i, p) => {
  if (t < at || t > shut[1] + 0.03) return
  // Lo de fuera salta un poco después: el golpe corre por la piedra.
  const { y, still } = toss(t - at - shard.far * 0.06, 0, high * (0.7 + 0.8 * chance(i, 45)) * (0.55 + shard.far), 0), left = 1 - soft(ramp(t, shut[0], shut[1]))
  const settled = still ? 1 : Math.min(1, (t - at) * 5), by = -tilt * (0.5 + chance(i, 46)) * settled * left
  p.at(shard.x + Math.cos(shard.angle) * 0.022 * settled * left, FLUSH + Math.max(0, y) + Math.abs(Math.sin(by)) * shard.size * 0.5, shard.z + Math.sin(shard.angle) * 0.022 * settled * left)
    .turn(spread(i, 47) * 0.14 * settled * left).tip(shard.angle, by + (still ? 0 : spread(i, 48) * 0.35 * Math.sin(Math.min(1, (t - at) * 4) * Math.PI)))
} })
/** El hueco que deja. */
export const pit = (look: PitLook, open: Curve, options: { readonly x?: number; readonly z?: number; readonly squared?: boolean } = {}): PitPart => ({ kind: 'pit', look, open, count: 1, order: 1, squared: options.squared ?? true, place: (_t, _i, p) => p.at(options.x ?? 0, 0.002, options.z ?? 0) })

// --- Luz -----------------------------------------------------------------

/** Luz que cae en la mesa: aclara el dibujo de las losas en vez de pintar encima. */
export const lamp = (hex: string, size: number, bright: Curve, options: { readonly x?: number; readonly z?: number; readonly deep?: number } = {}): VeilPart => veil(light.lampVeil, { solid: 0, puff: true, lights: true }, (t, _i, p) => {
  p.at(options.x ?? 0, 0.010, options.z ?? 0.1).size(size, 1, size * (options.deep ?? 0.86)).ink(hex).fade(bright(t))
}, { order: 2 })
/** Sombra blanda en la mesa. */
export const gloom = (hex: string, size: number, dark: Curve): VeilPart => veil(light.lampVeil, { solid: 1, puff: true }, (t, _i, p) => p.at(0, 0.009, 0).size(size, 1, size * 0.86).ink(hex).fade(Math.min(1, dark(t))), { order: 2 })
/** La misma luz, en la carta: desde abajo si sale de un fuego, desde arriba si baja del cielo. */
export const litCard = (hex: string, from: 'below' | 'above', bright: Curve): VeilPart => veil(from === 'below' ? light.underlitVeil : light.overlitVeil, { solid: 0, lights: true }, (t, _i, p, { card }) => {
  if (card.visible) p.on(card, 0, 0, 0).size(card.scale, card.scale * card.stretch, card.scale).ink(hex).fade(bright(t))
}, { order: 4 })
/** Fogonazo redondo en el aire. */
export const flash = (at: number, size: number, hex: string, options: { readonly x?: number; readonly y?: number; readonly z?: number; readonly alpha?: number; readonly long?: number } = {}): VeilPart => veil(light.puffVeil, { solid: 0, puff: true }, (t, _i, p) => {
  const u = ramp(t, at - 0.02, at + (options.long ?? 0.16))
  if (u > 0 && u < 1) p.at(options.x ?? 0, options.y ?? 0.58, options.z ?? 0.24).face().size(size * (0.4 + 0.9 * out(u))).ink(hex).fade((options.alpha ?? 1.3) * Math.min(1, u * 8) * Math.pow(1 - u, 1.6))
}, { order: 9 })
/** Onda que se abre por la losa: luz que corre por la piedra, con el frente vivo y la cola apagándose. Pintada encima parecía un aro de papel. */
export const wave = (hex: string, options: { readonly at?: number; readonly reach?: number; readonly alpha?: number; readonly count?: number; readonly gap?: number } = {}): VeilPart => veil(light.ringVeil, { solid: 0, lights: true, grain: [9, 2], drift: [0.6, 0], bite: 0.35 }, (t, i, p) => {
  const at = (options.at ?? L) + i * (options.gap ?? 0.07), u = ramp(t, at, at + 0.38)
  if (u > 0 && u < 1) p.at(0, 0.02 + i * 0.004, 0).size(0.25 + (options.reach ?? 1.3) * out(u)).ink(hex).fade(3.4 * (options.alpha ?? 0.9) * Math.pow(1 - u, 1.3))
}, { count: options.count ?? 1, order: 3 })
/** Rugido: el aire sale de la boca en aros, hacia quien mira. */
export const roar = (hex: string, from: number, alpha = 0.5): VeilPart => veil(light.ringVeil, { solid: 0, grain: [7, 2], drift: [1.5, 0], bite: 0.5 }, (t, i, p) => {
  const u = ramp(t, from + i * 0.06, from + i * 0.06 + 0.30)
  if (u > 0 && u < 1) p.at(0, 0.72 + 0.12 * u, 0.22 + 0.35 * u).turn(0, Math.PI / 2 - 0.35).size(0.16 + 1.25 * out(u)).ink(hex).fade(alpha * Math.pow(1 - u, 1.3))
}, { count: 4, order: 8 })

/** La carta, con una hoja de luz o de hielo pegada por delante, mide esto. */
export const CARD_MIDDLE = CARD_TALL / 2
export { model }
