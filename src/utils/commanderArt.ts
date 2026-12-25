import type { CommanderDefinition } from '../game'
import { withBase } from './assets'

/** Retrato grande y sin recortar: en el de la carta a varios les falta la cabeza. */
export const commanderPortrait = (commander: CommanderDefinition): string =>
  withBase(commander.art.webp.replace('/cards/art/', '/cards/art-full/'))

/** Encuadre propio cuando la cara queda más baja que en el resto: si no, la tapa su nombre. */
export const commanderFraming = (commander: CommanderDefinition): string | undefined =>
  commander.id === 'ghorza-memoria-de-la-pila' ? '50% 44%' : undefined

/** Cara del comandante, en 256 px, para listas y selectores. */
export const commanderFace = (commander: CommanderDefinition): string =>
  withBase(`/assets/commanders/${commander.id}-cara.webp`)
