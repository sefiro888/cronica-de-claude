import { BATTLE_CARD_BY_ID as CARD_BY_ID } from './battleCards';
import { FACTION_IDS } from './types'
import type { CardDefinition, FactionId } from './types'

export interface Legend {
  readonly cardId: string
  /** Cómo la nombran los suyos. Es lo que se lee en la Sala de las Leyendas. */
  readonly epithet: string
}

/**
 * La Leyenda de cada pueblo (punto 49): una mítica de las que ya existían,
 * escogida por ser la figura que mejor cuenta a los suyos. Es solo un honor:
 * ni cambia sus reglas ni la hace más fácil o más difícil de encontrar.
 */
export const LEGENDS: Readonly<Record<FactionId, Legend>> = {
  fury: { cardId: 'dragon-caldera', epithet: 'La montaña que abrió los ojos' },
  arcane: { cardId: 'archivo-viviente', epithet: 'Quien guarda el último estante' },
  nature: { cardId: 'ancestro-del-bosque', epithet: 'El primer árbol que quiso andar' },
  order: { cardId: 'arcangel-del-veredicto', epithet: 'La memoria de todos los juicios' },
  shadow: { cardId: 'senora-de-la-mortaja', epithet: 'La tela que nunca se termina' },
  void: { cardId: 'ballena-cosmica-del-horizonte-invertido', epithet: 'La que nada bajo el firmamento' },
  duna: { cardId: 'coloso-de-la-necropolis', epithet: 'El silencio que se levanta' },
  fimbul: { cardId: 'serpiente-del-mundo', epithet: 'El anillo que aprieta la tierra' },
  samsara: { cardId: 'danzante-de-la-destruccion', epithet: 'El baile antes del principio' },
  jade: { cardId: 'dragon-del-rio-amarillo', epithet: 'El que dibujó la orilla' },
  olimpo: { cardId: 'titan-encadenado', epithet: 'El ladrón de la primera hoguera' },
  sol: { cardId: 'serpiente-emplumada', epithet: 'La promesa del mar del este' },
  bestiario: { cardId: 'behemot', epithet: 'El pasto de mil colinas' },
  plaga: { cardId: 'titan-de-la-plaga', epithet: 'La enfermedad que aprendió a caminar' },
  marea: { cardId: 'leviatan-de-las-simas', epithet: 'El día en que calló el mar' },
  forja: { cardId: 'coloso-de-la-fundicion', epithet: 'La última página del manual' },
  goblins: { cardId: 'el-gran-petardo', epithet: 'Tres generaciones sin un plano' },
  tercios: { cardId: 'el-gran-capitan', epithet: 'El cuadro que nadie supo romper' },
  kalevala: { cardId: 'aguila-de-pohjola', epithet: 'La tormenta con plumas' },
  orcos: { cardId: 'el-que-vuelve-de-la-pila', epithet: 'Tres veces muerto, tres veces en pie' },
  corsarios: { cardId: 'corsarios-corsario-de-las-mil-tormentas', epithet: 'Una linterna verde en la noche' },
  hongos: { cardId: 'titan-de-los-tres-caminos', epithet: 'La frontera que da tres pasos' },
  enanos: { cardId: 'la-maestra-del-cerrojo-ancestral', epithet: 'La que escucha al metal' },
  centauros: { cardId: 'centauros-senor-de-las-grandes-llanuras', epithet: 'El primero en cada horizonte' },
  minotauros: { cardId: 'minotauros-titan-de-los-pasajes', epithet: 'El que rehace los mapas' },
  colosos: { cardId: 'tiranosaurio-rex-el-ultimo-rey', epithet: 'La calma antes de la estrella' },
  alba: { cardId: 'la-ciudad-que-vuelve-a-encenderse', epithet: 'Una lámpara en cada ventana' },
  grillete: { cardId: 'el-desterrado-del-monte', epithet: 'El nombre borrado del mármol' },

  genios: {"cardId":"genios-genio-de-las-nueve-puertas","epithet":"Quien abre el último umbral"},
  licantropos: {"cardId":"licantropos-lobo-blanco-ancestral","epithet":"La primera sombra del valle"},
}

export const LEGEND_CARDS: readonly CardDefinition[] = FACTION_IDS.map((faction) => CARD_BY_ID[LEGENDS[faction].cardId]!)

/** El sobrenombre si la carta es la Leyenda de su pueblo. */
export const legendEpithet = (card: Pick<CardDefinition, 'id' | 'faction'>): string | undefined =>
  LEGENDS[card.faction]?.cardId === card.id ? LEGENDS[card.faction].epithet : undefined
