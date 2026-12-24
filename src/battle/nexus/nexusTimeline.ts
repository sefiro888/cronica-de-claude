import { MathUtils } from 'three'

/**
 * El derrumbe del Nexo, en segundos desde el golpe que lo mata. Primero traga
 * luz y se encoge; luego revienta, y lo que queda son cascotes y polvo.
 */
export const NEXUS_CHARGE = 0.85
/** Lo que dura la caída en segundos propios: el suceso de victoria la estira o la encoge con la velocidad elegida. */
export const NEXUS_FALL = 2.7
/** Altura del centro de la corona: de ahí sale la fuerza de la explosión (`alto` en el generador). */
export const NEXUS_HEART = 1.36
/** Con esto en el suelo ya no se mueve nada: la escena puede dejar de calcularlo. */
export const NEXUS_SETTLED = 5.2
/** Tiempo «ya caído»: partidas restauradas y movimiento reducido entran directamente aquí. */
export const NEXUS_RUINS = 60

/** Cuánto aprieta un golpe según su daño: un rasguño se nota y uno de siete lo descoloca entero. */
export const strikeForce = (amount: number): number => MathUtils.clamp(0.5 + amount * 0.09, 0.5, 1.35)

/** Empujón corto y vuelta con un pequeño rebote: los trozos salen y la magia los recoge. */
export const strikePulse = (seconds: number): number => {
  if (seconds < 0 || seconds > 1.5) return 0
  const rise = Math.min(1, seconds / 0.055)
  return rise * Math.exp(-seconds * 4.6) * Math.cos(seconds * 7.2)
}

/** Doble latido (lub-dub) del Nexo que agoniza. */
export const heartbeat = (seconds: number, agony: number): number => {
  if (agony <= 0) return 0
  const phase = (seconds * (0.9 + agony * 1.1)) % 1
  return Math.exp(-phase * 14) + (phase > 0.22 ? Math.exp(-(phase - 0.22) * 16) * 0.6 : 0)
}

/** 0 con más de 10 de Vida; 1 con el último punto y en el instante que va del golpe mortal a la caída. */
export const agonyFor = (health: number): number => MathUtils.clamp(1 - (health - 1) / 10, 0, 1)

/** Umbrales que se anuncian al cruzarlos: tres cuartos, la mitad y un cuarto de la Vida. */
export const NEXUS_BREAKS = [0.75, 0.5, 0.25] as const
export const breakCrossed = (before: number, after: number): number | undefined =>
  [...NEXUS_BREAKS].reverse().find((mark) => before > mark && after <= mark && after > 0)

/**
 * Energía visible del cristal mientras cae: se enciende al cargar, estalla y se
 * apaga en brasas. Si cae por agotamiento (`quiet`) no carga nada: se va apagando.
 */
export const fallEnergy = (seconds: number, quiet = false): number => {
  if (seconds < 0) return 1
  if (quiet) return Math.max(0.16, 1 - seconds / NEXUS_CHARGE)
  if (seconds < NEXUS_CHARGE) return 1 + (seconds / NEXUS_CHARGE) ** 2 * 3.2
  return Math.max(0.16, 4.4 * Math.exp(-(seconds - NEXUS_CHARGE) * 1.5))
}
