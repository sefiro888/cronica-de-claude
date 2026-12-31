import type { FactionId } from '../game'

/**
 * Gritos de entrada (punto 50 del checklist): cuando una unidad rara o mítica
 * llega al tablero dice una frase de su facción. El texto de ambientación de
 * cada carta ya lo usa el epitafio al morir; así la entrada y la muerte no
 * repiten la misma línea.
 */
export const ENTRY_CRIES: Readonly<Record<FactionId, readonly string[]>> = {
  fury: ['¡Que arda todo lo que se interponga!', '¡La ceniza recordará mi nombre!'],
  arcane: ['El patrón ya está escrito.', 'Cada runa, una sentencia.'],
  nature: ['El bosque despierta conmigo.', 'Raíz y espina, a mi lado.'],
  order: ['Por la ley y el escudo.', 'Ninguna sombra pasará.'],
  shadow: ['No me verás llegar dos veces.', 'La penumbra es mi estandarte.'],
  void: ['El vacío tiene hambre.', 'Lo que toco deja de ser.'],
  duna: ['La arena guarda a sus muertos.', 'Bajo el sol, todo se seca.'],
  fimbul: ['El invierno no negocia.', 'Hielo en las venas, hielo en la hoja.'],
  samsara: ['Ya he muerto antes. Volveré.', 'La rueda gira a mi favor.'],
  jade: ['El emperador observa.', 'Paciencia de piedra, filo de jade.'],
  olimpo: ['Los dioses miran este campo.', '¡Gloria para quien la tome!'],
  sol: ['El Quinto Sol exige su tributo.', 'Que el cielo arda en oro.'],
  bestiario: ['¡Suelta la jauría!', 'Garra y colmillo, sin piedad.'],
  plaga: ['Respira hondo… es lo último que harás.', 'La podredumbre siempre gana.'],
  marea: ['La marea se lleva lo que quiere.', 'Del fondo vengo, al fondo te llevo.'],
  forja: ['¡Al yunque con ellos!', 'Acero templado, voluntad templada.'],
  goblins: ['¿Quién ha encendido la mecha? ¡Yo!', '¡Más chispa, más chatarra!'],
  tercios: ['¡Cierren filas, picas al frente!', 'El cuadro no se rompe.'],
  kalevala: ['Escucha el canto de Pohjola.', 'Cada verso, una cadena.'],
  orcos: ['¡Trofeos para la horda!', '¡Ceniza y sangre!'],
  corsarios: ['¡Al abordaje!', 'Todo lo que flota es botín.'],
  hongos: ['Las esporas ya están dentro.', 'Crecemos donde caéis.'],
  enanos: ['¡Por la montaña y la barba!', 'Piedra sobre piedra, nadie pasa.'],
  centauros: ['¡A galope, que tiemble el llano!', 'Flecha y casco, viento y furia.'],
  minotauros: ['El laberinto no tiene salida.', '¡Cuernos abajo!'],
  colosos: ['El suelo recuerda mis pasos.', 'Soy más antiguo que tus murallas.'],
  alba: ['Por todos los pueblos bajo el mismo sol.', 'Mi juramento sigue en pie.'],
  grillete: ['Las cadenas ya están rotas.', 'Cada pueblo tiene un precio.'],

  genios: ["Toda promesa tiene un precio.","La lámpara recuerda tu nombre."],
  licantropos: ["El valle conoce mis dos voces.","Sigue el rastro de la manada."],
}

/** Frase estable para un suceso: la misma invocación dice siempre lo mismo. */
export const entryCryFor = (faction: FactionId, seed: string): string | undefined => {
  const lines = ENTRY_CRIES[faction]
  if (!lines?.length) return undefined
  let hash = 0
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) % 100003
  return lines[hash % lines.length]
}
