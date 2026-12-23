/**
 * Láminas alternativas: una segunda ilustración para cartas que ya existen.
 * Son un coleccionable puramente visual: se consiguen con Esquirlas de Nexo y
 * no cambian ni reglas ni cifras. Todas salen de los originales del proyecto
 * (`docs/arte-conceptual`) que se quedaron sin carta.
 */
export interface ArtVariant {
  readonly cardId: string
  /** Nombre de la lámina, para que coleccionarla sea algo más que un interruptor. */
  readonly title: string
}

export const ART_VARIANTS: readonly ArtVariant[] = [
  { cardId: 'centauros-arquero-de-la-luna', title: 'Cacería bajo la luna' },
  { cardId: 'centauros-mensajero-de-la-llanura', title: 'El rollo urgente' },
  { cardId: 'centauros-sanador-del-rebano', title: 'Vendas junto al fuego' },
  { cardId: 'corsarios-artillero-de-la-bruma', title: 'Carga a ciegas' },
  { cardId: 'corsarios-navegante-del-faro-roto', title: 'El mapa del amanecer' },
  { cardId: 'corsarios-guardian-del-botin', title: 'La sala del tesoro' },
  { cardId: 'enanos-escudero-de-la-puerta', title: 'De guardia en el puente' },
  { cardId: 'enanos-explorador-del-umbral', title: 'Por el hueco de la roca' },
  { cardId: 'enanos-heraldo-del-porton', title: 'Aviso en la tormenta' },
  { cardId: 'enanos-maestro-de-llaves', title: 'Cien cerraduras' },
  { cardId: 'enanos-vigia-de-las-murallas', title: 'Estandarte rojo' },
  { cardId: 'hongos-coloso-de-la-caverna', title: 'El que sostiene la ciudad' },
  { cardId: 'hongos-espora-protectora', title: 'Cúpula de luz' },
  { cardId: 'hongos-sanador-de-la-comunidad', title: 'Manos de micelio' },
  { cardId: 'hongos-vigia-del-puente-vivo', title: 'Sobre el abismo' },
  { cardId: 'hongos-guardian-del-micelio', title: 'Centinela de la caverna' },
  { cardId: 'minotauros-arquitecto-del-laberinto', title: 'Planos en el suelo' },
  { cardId: 'minotauros-campeon-de-bronce', title: 'Entrada en la arena' },
  { cardId: 'minotauros-guerrero-del-umbral', title: 'Escudo de bronce' },
  { cardId: 'cachorro-de-la-horda', title: 'Pan duro' },
  { cardId: 'comedor-de-despojos', title: 'Lo que deja la batalla' },
  { cardId: 'reparto-del-botin', title: 'Cuatro manos, un tesoro' },
  { cardId: 'rufian-de-primera-linea', title: 'A la carrera' },
  { cardId: 'concavenator-el-jorobado', title: 'Bajo la tormenta' },
  { cardId: 'el-tirano-de-las-marismas', title: 'Entre los juncos' },
  { cardId: 'hatzegopteryx-de-la-isla', title: 'Dueño del valle' },
  { cardId: 'raptor-emplumado', title: 'La manada acecha' },
]

const TITLES: ReadonlyMap<string, string> = new Map(ART_VARIANTS.map(({ cardId, title }) => [cardId, title]))

export const artVariantTitle = (cardId: string): string | undefined => TITLES.get(cardId)
export const artVariantPath = (cardId: string): string => `/assets/cards/variantes/${cardId}.webp`
