import type { CommanderDefinition } from '../game'
import { withBase } from './assets'

/** Comandantes cuya única ilustración es la de la carta: no tienen lámina
 * completa aparte. Pedirla daría un 404 en cada visita. */
export const COMMANDERS_WITHOUT_FULL_ART: ReadonlySet<string> = new Set([
  'ghorak-el-que-cuenta-cascos', 'ghorza-memoria-de-la-pila', 'marek-el-sin-puerto', 'maera-la-del-farol', 'saira-flecha-del-ocaso', 'lumino-voz-de-la-red',
  'brottor-guardian-del-umbral', 'sairon-explorador-del-horizonte', 'dhorak-rey-del-umbral-de-arena',
  // Los diecinueve segundos comandantes: su retrato ya es la lámina entera.
  'nebet-cartografa-de-las-dunas', 'eldrik-herrero-de-la-escarcha', 'viren-barquero-de-la-rueda', 'shen-luo-maestro-de-las-esclusas',
  'melanto-alfarero-de-los-juramentos', 'tecuan-guardian-del-eclipse', 'odran-pastor-de-grifos', 'morbel-sepulturero-del-pantano',
  'brum-piloto-de-arrecifes', 'yrsa-sopladora-de-vidrio', 'pizca-jefa-de-evacuacion', 'ines-de-lujan-maestra-de-puentes',
  'ailikki-zurcidora-de-auroras', 'velo-mensajera-de-las-esporas', 'sigrun-escucha-de-las-vetas', 'ardea-trazadora-del-laberinto',
  'kirr-vigia-del-risco', 'beltran-custodio-de-los-nombres', 'nara-cerrajera-del-motin',
])

/** Retrato grande y sin recortar: en el de la carta a varios les falta la cabeza. */
export const commanderPortrait = (commander: CommanderDefinition): string =>
  withBase(COMMANDERS_WITHOUT_FULL_ART.has(commander.id)
    ? commander.art.webp
    : commander.art.webp.replace('/cards/art/', '/cards/art-full/'))

/** Encuadre propio cuando la cara queda más baja que en el resto: si no, la tapa su nombre. */
export const commanderFraming = (commander: CommanderDefinition): string | undefined =>
  commander.id === 'ghorza-memoria-de-la-pila' ? '50% 44%' : undefined

/** Cara del comandante, en 256 px, para listas y selectores. */
export const commanderFace = (commander: CommanderDefinition): string =>
  withBase(`/assets/commanders/${commander.id}-cara.webp`)
