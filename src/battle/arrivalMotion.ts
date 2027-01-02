import type { FactionId } from '../game'

/**
 * Cómo llega la carta de cada pueblo a la mesa. Antes había cuatro gestos para
 * los treinta y solo cambiaba el color; el propietario eligió (1 ene.) que cada
 * uno tuviera el suyo: la de Furia sube de la lava, la corsaria se descuelga de
 * un cabo. Aquí va solo el movimiento de la carta; lo que la rodea está en
 * `arrivalSets.ts` y comparte este mismo reloj.
 *
 * Las medidas son unidades de mundo vistas desde la cámara: +X a la derecha y
 * +Z hacia quien juega, también para el invitado, que mira la mesa del revés.
 */
export interface ArrivalPose {
  readonly visible: boolean
  readonly x: number
  readonly height: number
  readonly z: number
  readonly scale: number
  /** Alto respecto al ancho: por debajo de 1 se aplasta, por encima se estira. */
  readonly stretch: number
  readonly turn: number
  /** Cabeceo: positivo, la cabeza viene hacia la cámara. */
  readonly lean: number
  /** Ladeo: positivo, la cabeza va a la izquierda. */
  readonly roll: number
  readonly labelOpacity: number
}
export interface ArrivalCue {
  /** De qué lado viene: 1, del de quien mira; -1, del de enfrente. */
  readonly side: 1 | -1
  /** Hacia dónde queda el centro de la mesa: quien llega de lado viene de ahí, que es donde hay sitio. */
  readonly hand: 1 | -1
}

/**
 * Fracción del evento en la que la pieza toca la losa. El sonido, el polvo y la
 * sacudida se sincronizan con este instante; si se mueve aquí, el impacto se
 * desacopla de la caída y parece que el suelo reacciona solo.
 */
export const ARRIVAL_LANDING = 0.58
/** Cuándo se ha recogido toda la escena, en duraciones de la entrada. Pasa de 1 a propósito: la mesa ya deja jugar mientras se apaga. */
export const ARRIVAL_END = 1.7

const L = ARRIVAL_LANDING
const TAU = Math.PI * 2
/** Alto de la carta en pie (ver cardStandee.ts). */
export const CARD_TALL = 1.05

export const ramp = (t: number, from: number, to: number) => Math.max(0, Math.min(1, (t - from) / (to - from)))
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u
export const soft = (u: number) => u * u * (3 - 2 * u)
/** Llega frenando. */
export const out = (u: number) => 1 - Math.pow(1 - u, 3)
/** Arranca despacio y acelera, como lo que cae. */
export const into = (u: number) => u * u
/** Se pasa un poco y vuelve. */
export const spring = (u: number) => 1 + 2.4 * Math.pow(u - 1, 3) + 1.4 * Math.pow(u - 1, 2)
/** Sube y baja una vez entre dos instantes. */
export const swell = (t: number, from: number, to: number) => Math.sin(Math.PI * ramp(t, from, to))

/** Dos botes que se apagan antes del siguiente suceso. */
const bounce = (t: number, high: number) => {
  const u = ramp(t, L, 1)
  return Math.abs(Math.sin(u * TAU)) * Math.pow(1 - u, 2.2) * high
}
/** Se aplasta un instante al tocar suelo: vende el impacto mejor que el polvo. */
const squash = (t: number, deep: number) => 1 - swell(t, L, L + 0.13) * deep

/** Cabo del que se descuelgan los corsarios: el punto fijo, su largo hasta los pies de la carta y cuándo lo sueltan. */
export const ROPE = { x: 0.74, y: 3.7, long: 3, from: 0.06, until: 0.5 } as const
export const ropeSwing = (t: number, hand: number) => hand * 1.15 * Math.cos(ramp(t, ROPE.from, ROPE.until) * Math.PI * 0.56)
/** Rueda que trae a Samsara: la carta va en la llanta, como en una noria. */
export const WHEEL = { radius: 0.8, from: 0.1 } as const
export const wheelTurn = (t: number) => (1 - soft(ramp(t, WHEEL.from, L))) * Math.PI * 1.35

type Gesture = (t: number, cue: ArrivalCue) => Partial<Omit<ArrivalPose, 'visible' | 'labelOpacity'>>
/** Desde cuándo se ve la carta y cómo se mueve. Todos tocan suelo en `ARRIVAL_LANDING` y acaban quietos en su sitio. */
const GESTURES: Readonly<Record<FactionId, readonly [from: number, gesture: Gesture]>> = {
  // La losa se abre y la carta sube de la lava, temblando.
  fury: [0.18, (t) => ({
    x: Math.sin(t * 130) * 0.016 * (1 - ramp(t, 0.18, 0.5)), lean: -0.16 * (1 - out(ramp(t, 0.18, 0.48))),
    height: t < 0.48 ? lerp(-1.2, 0.24, out(ramp(t, 0.18, 0.48))) : 0.24 * (1 - into(ramp(t, 0.48, L))) + bounce(t, 0.05), stretch: squash(t, 0.06),
  })],
  // No llega: los cristales se juntan y aparece girando donde se encuentran.
  arcane: [0.4, (t) => { const u = ramp(t, 0.4, L); return { scale: 0.25 + 0.75 * spring(u), height: 0.44 * (1 - soft(u)), turn: (1 - out(u)) * TAU * 1.25 } }],
  // Las raíces la empujan hacia arriba y la dejan con cuidado.
  nature: [0.14, (t) => ({
    scale: 0.25 + 0.75 * soft(ramp(t, 0.14, 0.36)), height: 0.52 * (t < 0.42 ? spring(ramp(t, 0.14, 0.42)) : 1 - soft(ramp(t, 0.42, L))),
    roll: Math.sin(t * 24) * 0.09 * (1 - ramp(t, 0.14, 0.74)),
  })],
  // Baja despacio, en pie, dentro de la luz; al posarse saluda.
  order: [0.1, (t) => ({ height: 2.5 * Math.pow(1 - ramp(t, 0.1, L), 1.7), lean: 0.2 * swell(t, 0.62, 0.92) })],
  // Es una sombra tumbada que resbala por el suelo y se pone en pie.
  shadow: [0.12, (t, { side }) => {
    const rise = soft(ramp(t, 0.36, L))
    return { z: 1.05 * side * (1 - soft(ramp(t, 0.12, 0.36))), lean: -1.27 * (1 - rise), height: 0.03 * (1 - rise), scale: 0.78 + 0.22 * ramp(t, 0.12, 0.36) }
  }],
  // Atraviesa la grieta: viene estrecha y de canto desde el otro lado.
  void: [0.26, (t) => { const u = ramp(t, 0.26, L); return { z: -0.42 * (1 - out(u)), scale: 0.1 + 0.9 * spring(u), stretch: 1 + 0.7 * (1 - soft(u)), height: 0.45 * (1 - soft(u)), turn: -1.25 * (1 - out(u)) } }],
  // El torbellino la desentierra dando vueltas.
  duna: [0.12, (t) => ({
    turn: -(1 - out(ramp(t, 0.12, L))) * TAU * 2.5, height: t < 0.46 ? lerp(-1.06, 0.14, soft(ramp(t, 0.12, 0.46))) : 0.14 * (1 - soft(ramp(t, 0.46, L))),
  })],
  // Cae dentro de un bloque de hielo; el hielo tiembla y revienta después.
  fimbul: [0.08, (t) => ({ height: 2.9 * (1 - into(ramp(t, 0.08, L))), x: Math.sin(t * 150) * 0.02 * swell(t, L, 0.74) })],
  // La rueda la sube por un lado, la pasa por lo alto y la deja abajo.
  samsara: [0.1, (t, { hand }) => { const a = wheelTurn(t); return { x: hand * WHEEL.radius * Math.sin(a), height: WHEEL.radius * (1 - Math.cos(a)), scale: 0.6 + 0.4 * ramp(t, 0.1, 0.24), stretch: squash(t, 0.04) } }],
  // Un rollo de pintura que se despliega en el aire y se posa.
  jade: [0.14, (t) => { const open = 0.05 + 0.95 * soft(ramp(t, 0.16, 0.42)); return { stretch: open, height: 0.66 * (1 - into(ramp(t, 0.45, L))) + CARD_TALL * (1 - open) } }],
  // Una columna la alza, le cae el rayo y la columna se hunde.
  olimpo: [0.1, (t) => ({ height: 1.22 * out(ramp(t, 0.1, 0.34)) * (1 - into(ramp(t, 0.46, L))) + bounce(t, 0.03) })],
  // Tres escalones de pirámide la suben a tirones.
  sol: [0.1, (t) => ({
    height: [0, 1, 2].reduce((high, step) => high + 0.25 * spring(ramp(t, 0.1 + step * 0.1, 0.19 + step * 0.1)), 0) * (1 - into(ramp(t, 0.47, L))),
    stretch: 1 + 0.05 * swell(t, 0.38, 0.47),
  })],
  // Salta desde su lado: estirada en el aire y encogida al caer.
  bestiario: [0.12, (t, { side }) => {
    const u = ramp(t, 0.12, L)
    return { z: 2.2 * side * (1 - u), height: 5.4 * u * (1 - u) + bounce(t, 0.05), lean: side * 0.46 * Math.cos(Math.PI * u) * (1 - ramp(t, L, 0.66)), stretch: (1 + 0.12 * swell(t, 0.12, L)) * squash(t, 0.2) }
  }],
  // Sale de la tumba a empellones, torcida.
  plaga: [0.12, (t) => {
    const up = [0.12, 0.28, 0.44].reduce((high, at) => high + soft(ramp(t, at, at + 0.14)) / 3, 0)
    const u = ramp(t, 0.12, L)
    return { height: -1.12 * (1 - up), roll: Math.sin(u * Math.PI * 3) * 0.3 * (1 - u * 0.8) * (1 - ramp(t, 0.54, L)) + 0.05 * swell(t, 0.62, 0.86), x: Math.sin(u * Math.PI * 3) * 0.08 * (1 - u) }
  }],
  // La trae la cresta de una ola y la ola rompe delante.
  marea: [0.1, (t, { hand }) => { const u = ramp(t, 0.1, L); return { x: 0.7 * hand * (1 - soft(u)), z: -1.9 * (1 - soft(u)), height: 0.92 * Math.sin(Math.PI * lerp(0.22, 1, u)), roll: -0.2 * hand * (1 - u) + Math.sin(u * 9) * 0.05 * (1 - u), lean: -0.14 * (1 - u) } }],
  // El montacargas la sube a golpes de pistón y encaja en la losa.
  forja: [0.12, (t) => ({
    height: t < 0.5 ? -1.18 + 1.34 * [0, 1, 2, 3].reduce((high, step) => high + spring(ramp(t, 0.12 + step * 0.095, 0.185 + step * 0.095)) / 4, 0) : 0.16 * (1 - into(ramp(t, 0.5, L))),
    x: Math.sin(t * 160) * 0.008 * (1 - ramp(t, 0.5, L)),
  })],
  // Sale disparada dando volteretas, pega en el suelo y rebota.
  goblins: [0.06, (t, { side, hand }) => {
    const u = ramp(t, 0.06, L), after = ramp(t, L, 1)
    return {
      z: 3.1 * side * (1 - u), x: 1.2 * hand * (1 - u), height: 7.2 * u * (1 - u) + 0.5 * (1 - u) + bounce(t, 0.42), scale: 0.8 + 0.2 * u,
      lean: side * TAU * 1.5 * (1 - u), roll: 0.35 * hand * (1 - u) + Math.sin(after * Math.PI * 5) * 0.2 * Math.pow(1 - after, 1.5), stretch: squash(t, 0.18),
    }
  }],
  // Entra marcando el paso entre las picas.
  tercios: [0.1, (t, { side }) => {
    const pace = ramp(t, 0.1, L) * 4, step = Math.min(3, Math.floor(pace)), part = Math.min(1, pace - step)
    return { z: 1.75 * side * (1 - (step + soft(part)) / 4), height: Math.sin(part * Math.PI) * 0.08, roll: (step % 2 ? 1 : -1) * 0.06 * Math.sin(part * Math.PI) }
  }],
  // Se descuelga de un cabo y salta.
  corsarios: [ROPE.from, (t, { hand }) => {
    const swing = ropeSwing(t, hand), drop = ramp(t, ROPE.until, L)
    return {
      x: (hand * ROPE.x + ROPE.long * Math.sin(swing)) * (1 - drop), height: (ROPE.y - ROPE.long * Math.cos(swing)) * (1 - drop * drop) + bounce(t, 0.08),
      roll: swing * (1 - drop), stretch: squash(t, 0.09),
    }
  }],
  // Una seta crece debajo, se hunde y la lanza como una cama elástica.
  hongos: [0.12, (t) => {
    const fling = ramp(t, 0.38, L)
    return {
      height: t < 0.38 ? 0.82 * out(ramp(t, 0.12, 0.33)) - 0.2 * swell(t, 0.32, 0.4) : 0.72 * (1 - fling) + 3.3 * fling * (1 - fling) + bounce(t, 0.07),
      turn: t < 0.38 ? 0 : -TAU * (1 - soft(fling)), scale: 0.5 + 0.5 * out(ramp(t, 0.12, 0.3)), stretch: squash(t, 0.1) * (1 - 0.14 * swell(t, 0.32, 0.4)),
    }
  }],
  // La puerta se abre y sale de dentro a paso pesado.
  enanos: [0.24, (t) => { const u = ramp(t, 0.26, L); return { z: -0.66 * (1 - soft(u)), scale: 0.84 + 0.16 * u, height: Math.abs(Math.sin(u * TAU)) * 0.06, roll: Math.sin(u * TAU) * 0.05 * (1 - ramp(t, 0.54, L)) } }],
  // Tres trancos de galope, se encabrita y baja de golpe.
  centauros: [0.04, (t, { side }) => {
    const run = ramp(t, 0.04, 0.44), rear = soft(ramp(t, 0.42, 0.51)) * (1 - into(ramp(t, 0.51, L)))
    return { z: 2.9 * side * (1 - run), height: Math.abs(Math.sin(run * Math.PI * 3)) * 0.38 + rear * 0.2, lean: side * (0.24 * Math.cos(run * Math.PI * 6) * (1 - ramp(t, 0.38, 0.44)) + 0.5 * rear), stretch: squash(t, 0.09) }
  }],
  // Coge carrerilla, revienta el muro y frena pasada de largo.
  minotauros: [0.2, (t, { side }) => {
    const u = ramp(t, 0.2, L)
    return { z: side * (2.4 * (1 - Math.pow(u, 2.2)) - 0.2 * swell(t, L, 0.8)), lean: side * (-0.36 * Math.min(1, u * 3) * (1 - ramp(t, L, 0.68)) + 0.14 * swell(t, 0.66, 0.86)), height: Math.abs(Math.sin(u * Math.PI * 5)) * 0.07 }
  }],
  // Cae a plomo entre las dos hachas.
  orcos: [0.32, (t, { hand }) => { const u = ramp(t, 0.32, L); return { height: 3.1 * (1 - into(u)) + bounce(t, 0.12), scale: 1.14 - 0.14 * u, roll: 0.32 * hand * (1 - u), stretch: squash(t, 0.18) } }],
  // Baja de la aurora meciéndose como una hoja.
  kalevala: [0.08, (t) => { const u = ramp(t, 0.08, L), sway = u * TAU * 1.25; return { height: 2.6 * Math.pow(1 - u, 1.25), x: 0.58 * Math.sin(sway) * (1 - u), roll: -0.4 * Math.cos(sway) * (1 - u), turn: 0.5 * Math.sin(sway * 0.5) * (1 - u) } }],
  // Rompe el cascarón y sale de un salto.
  colosos: [0.44, (t) => { const u = ramp(t, 0.44, L); return { scale: 0.32 + 0.68 * spring(u), height: 2.1 * u * (1 - u), roll: Math.sin(u * Math.PI * 3) * 0.14 * (1 - u), stretch: squash(t, 0.1) } }],
  // Sube con el sol, sin prisa.
  alba: [0.12, (t) => { const u = soft(ramp(t, 0.12, 0.54)); return { height: -1.1 * (1 - u), z: -0.14 * (1 - u), scale: 0.94 + 0.06 * u + 0.04 * swell(t, L, 0.84) } }],
  // La bajan encadenada, a tirones.
  grillete: [0.08, (t) => {
    const down = soft(ramp(t, 0.1, 0.19)) * 0.3 + soft(ramp(t, 0.27, 0.36)) * 0.32 + into(ramp(t, 0.46, L)) * 0.38
    const jerk = swell(t, 0.19, 0.25) * 0.09 + swell(t, 0.36, 0.42) * 0.09
    return { height: 2.55 * (1 - down) + jerk, roll: Math.sin(t * 27) * 0.17 * (1 - ramp(t, 0.1, L)), x: Math.sin(t * 27) * 0.06 * (1 - ramp(t, 0.1, L)) }
  }],
  // Sale de la lámpara en espiral, hecha un hilo, y se ensancha.
  genios: [0.2, (t, { hand }) => {
    const u = ramp(t, 0.2, L), swirl = u * TAU * 1.25
    return {
      x: hand * 0.55 * (1 - u) * Math.cos(swirl), z: (0.24 + 0.3 * Math.sin(swirl)) * (1 - u), height: 0.36 * (1 - u) + 0.72 * Math.sin(Math.PI * u),
      scale: 0.06 + 0.94 * soft(u), stretch: 1 + 0.9 * (1 - soft(u)), turn: -(1 - out(u)) * TAU * 2,
    }
  }],
  // Rasga el aire bajo la luna, se echa encima y aúlla.
  licantropos: [0.36, (t, { hand }) => { const u = ramp(t, 0.36, 0.5); return { z: -0.8 * (1 - out(u)) + 0.22 * swell(t, 0.46, 0.66), scale: 0.6 + 0.4 * spring(u), height: 0.36 * (1 - into(ramp(t, 0.36, L))), roll: -0.24 * hand * (1 - u), lean: -0.26 * swell(t, 0.64, 0.96) } }],
}

/** Profundidad desde la que emerge una estructura al construirse. */
const BUILD_DEPTH = 1.1
const still = { x: 0, height: 0, z: 0, scale: 1, stretch: 1, turn: 0, lean: 0, roll: 0 } as const
const ahead: ArrivalCue = { side: 1, hand: 1 }

/**
 * Pose de una pieza que llega. Las estructuras no: se construyen (V7), suben
 * del suelo por capas, cuatro empujones con una pausa breve entre ellos, y eso
 * vale para todos los pueblos.
 */
export function arrivalMotion(faction: FactionId, progress: number, structure: boolean, cue: ArrivalCue = ahead): ArrivalPose {
  if (structure) {
    const layers = ramp(progress, 0.1, L) * 4
    const done = Math.floor(Math.min(3.999, layers))
    // Cada capa sube con su propio arranque y frenada, como piedra que se asienta antes de la siguiente hilada.
    const built = (done + soft(Math.min(1, layers - done))) / 4
    return { ...still, visible: progress >= 0.1, height: built < 1 ? -BUILD_DEPTH * (1 - built) : bounce(progress, 0.04), labelOpacity: ramp(progress, 0.6, 0.85) }
  }
  const [from, gesture] = GESTURES[faction]
  // Con la última pose exacta: un resto de giro o de altura se quedaba puesto en la mesa.
  return { ...still, ...(progress < 1 ? gesture(progress, cue) : undefined), visible: progress >= from, labelOpacity: ramp(progress, 0.68, 0.9) }
}

const starts = new Map<string, number>()
/**
 * Cuándo empezó a llegar esta carta. La ficha y su escena van en componentes
 * distintos y cada una arrancaba en su primer fotograma: el cabo iba un paso por
 * detrás de quien colgaba de él.
 */
export const arrivalStart = (eventId: string): number => {
  let at = starts.get(eventId)
  if (at === undefined) {
    at = performance.now()
    starts.set(eventId, at)
    // Solo hacen falta las últimas: una partida larga dejaría cientos. Con 24, un conjuro sobre media mesa echaba a escenas todavía vivas y volvían a empezar.
    if (starts.size > 96) starts.delete(starts.keys().next().value!)
  }
  return at
}
