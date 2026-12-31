import type { FactionId } from '../game'
import { LEADER_QUOTES } from './leaderQuotes'

/**
 * Lo que te dice cada comandante cuando ya os conocéis (idea G24). Textos
 * originales, con la voz de su pueblo:
 * - `back`: vuelve después de perder contigo.
 * - `proud`: vuelve después de ganarte.
 * - `yields`: acaba de caer ante ti.
 */
export type RivalMoment = 'back' | 'proud' | 'yields'

export const RIVAL_VOICES: Readonly<Record<FactionId, Readonly<Record<RivalMoment, string>>>> = {
  fury: { back: 'Hoy traigo más leña.', proud: 'Aún se te ve el humo en la ropa.', yields: 'Bah. Las brasas prenden solas.' },
  arcane: { back: 'He corregido el cálculo.', proud: 'El resultado, me temo, se repite.', yields: 'Un error de mi parte. Lo anoto.' },
  nature: { back: 'Lo que cortaste ha vuelto a crecer.', proud: 'Aquel suelo todavía te recuerda.', yields: 'Llegará otra primavera.' },
  order: { back: 'Esta vez no habrá grieta en el escudo.', proud: 'Ríndete con honor; no sería una vergüenza.', yields: 'Has luchado con luz. Lo reconozco.' },
  shadow: { back: 'Me debes una noche entera.', proud: 'Tu nombre sigue en mi lista, abajo del todo.', yields: 'Disfrútalo. La sombra cobra despacio.' },
  void: { back: 'El vacío no olvida. Espera.', proud: 'Ya sabes qué hay al fondo.', yields: 'Curioso. Algo ha quedado en pie.' },
  duna: { back: 'La balanza pide otra medida.', proud: 'Tu corazón pesaba. ¿Lo has aligerado?', yields: 'Tu pluma pesa menos. Pasa.' },
  fimbul: { back: '¡Bien! Odio deber una revancha.', proud: 'En el salón aún cantan aquella noche.', yields: 'Buen combate. Te guardaré sitio en la mesa.' },
  samsara: { back: 'He vuelto. Siempre vuelvo.', proud: 'Otra vuelta de la rueda. ¿Has aprendido algo?', yields: 'Hoy me toca abajo. Ya girará.' },
  jade: { back: 'La corte espera una reparación.', proud: 'El Mandato sigue donde lo dejaste: aquí.', yields: 'El Cielo ha mirado hacia otro lado.' },
  olimpo: { back: 'Tu victoria fue un exceso. Vengo a cobrarlo.', proud: 'Te avisé de lo que cuesta el orgullo.', yields: 'Medida justa. No te acostumbres.' },
  sol: { back: 'El sol ha vuelto a salir, y tiene hambre.', proud: 'Tu última ofrenda fue generosa.', yields: 'Mi eclipse. Tu mañana.' },
  bestiario: { back: 'La manada tiene buena memoria.', proud: 'Conozco tu rastro. Hueles a miedo.', yields: 'Buena caza. Hoy la presa era yo.' },
  plaga: { back: 'He mutado un poco desde entonces.', proud: '¿Sigues tosiendo?', yields: 'Has encontrado la cura. Por ahora.' },
  marea: { back: 'Bajé. Ahora subo.', proud: 'Aún llevas mi sal en los zapatos.', yields: 'Me retiro, como toda ola.' },
  forja: { back: 'He reforzado las juntas.', proud: 'Aquella abolladura tuya no tenía arreglo.', yields: 'Metal mal templado. Culpa mía.' },
  goblins: { back: '¡Esta vez he leído las instrucciones! Algunas.', proud: '¿Te acuerdas? ¡Yo tampoco sé cómo gané!', yields: '¡Explosión preciosa! Lástima que fuera la mía.' },
  tercios: { back: 'He vuelto a formar el cuadro. Más prieto.', proud: 'Mis veteranos hablan bien de vuestra retirada.', yields: 'Batalla perdida con orden. Mis respetos.' },
  kalevala: { back: 'Le faltaba una estrofa a aquel canto.', proud: 'Tu derrota rima muy bien.', yields: 'Tu canto era más largo que el mío.' },
  orcos: { back: '¡He contado los cascos! ¡Me faltan los tuyos!', proud: '¡Tu casco quedó muy bien en la pared!', yields: '¡Ja! ¡Pegas como un orco!' },
  corsarios: { back: 'La niebla me ha traído de vuelta.', proud: 'De tu último barco aún uso las velas.', yields: 'Quédate el puerto. Yo me quedo el mar.' },
  hongos: { back: 'La red aprendió de cada hilo roto.', proud: 'Pasamos por donde estuviste. Todo está cubierto.', yields: 'Nos dormimos bajo tierra. No es un final.' },
  enanos: { back: 'He puesto una puerta más gruesa.', proud: 'La última vez ni rascaste el quicio.', yields: 'Buena mano. Hay puertas que se ganan.' },
  centauros: { back: 'Di un rodeo. Era para coger carrerilla.', proud: '¿Todavía buscas nuestras huellas?', yields: 'Hoy has corrido más. Mañana, veremos.' },
  minotauros: { back: 'La arena está rastrillada. Entra.', proud: 'Tu marca sigue en la barrera.', yields: 'La arena ha hablado, y ha dicho tu nombre.' },
  colosos: { back: 'La manada ha dado la vuelta entera al valle.', proud: 'Mis crías juegan donde caíste.', yields: 'También las montañas se cansan.' },
  alba: { back: 'Perdimos juntos y juntos hemos vuelto.', proud: 'No lo celebramos: brindamos por los dos bandos.', yields: 'Tu gesta también merece escribirse.' },
  grillete: { back: 'Tengo tu deuda anotada en la piel.', proud: 'Dos de los tuyos ahora beben conmigo.', yields: 'Trato cerrado. Pagas tú la próxima.' },

  genios: {"back":"Queda una cláusula por leer.","proud":"El contrato vuelve a cumplirse.","yields":"Hoy pago yo el precio."},
  licantropos: {"back":"He reconocido tu rastro.","proud":"La manada aprende tu paso.","yields":"Hoy guardaré silencio."},
}

/** La voz de quien tienes delante: la del pueblo si manda su primer comandante; si no, la suya. */
export const rivalVoice = (faction: FactionId, commanderId = ''): Readonly<Record<RivalMoment, string>> => LEADER_QUOTES[commanderId] ?? RIVAL_VOICES[faction]
