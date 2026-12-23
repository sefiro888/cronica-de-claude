import type { CommanderDefinition } from '../game'
import { withBase } from './assets'

/** Comandantes cuya única ilustración es la de la carta: no tienen lámina
 * completa aparte. Pedirla daría un 404 en cada visita. */
export const COMMANDERS_WITHOUT_FULL_ART: ReadonlySet<string> = new Set([
  'kaela-corazon-caldera', 'oriel-custodio-septima-runa', 'verdania-guardiana-raices',
  'asterin-protector-luz', 'malachar-reidor-sombra', 'nyxaris-heraldo-vacio',
  'ghorak-el-que-cuenta-cascos', 'marek-el-sin-puerto', 'lumino-voz-de-la-red',
  'brottor-guardian-del-umbral', 'sairon-explorador-del-horizonte', 'dhorak-rey-del-umbral-de-arena',
])

/** Retrato grande y sin recortar: en el de la carta a varios les falta la cabeza. */
export const commanderPortrait = (commander: CommanderDefinition): string =>
  withBase(COMMANDERS_WITHOUT_FULL_ART.has(commander.id)
    ? commander.art.webp
    : commander.art.webp.replace('/cards/art/', '/cards/art-full/'))

/** Cara del comandante, en 256 px, para listas y selectores. */
export const commanderFace = (commander: CommanderDefinition): string =>
  withBase(`/assets/commanders/${commander.id}-cara.webp`)
