import { BATTLE_CARD_BY_ID as CARD_BY_ID, COMMANDER_BY_ID, type AnimationEvent, type FactionId, type Position } from '../game'
import type { AidKind } from './aidScenes'
import type { CastImpact, ImpactChange } from './castImpact'
import { assignedEffect } from './elements'
import { emblematicSpell, spectacleOf } from './emblematicSpells'
import { gridToWorld, NEXUS_WORLD } from './grid/gridCoordinates'

/**
 * Qué ayuda de un hechizo se enseña y sobre quién. Se lee de lo que la carta
 * cambió de verdad en la mesa (ver castImpact.ts): «+2 Vida» es curar y
 * «Escudo 2», proteger, lo diga la carta que lo diga. Nunca decide reglas.
 */
export interface Aid {
  readonly kind: AidKind
  readonly at: readonly [x: number, z: number]
  /** La casilla, para saber a qué altura está. Un Nexo no la tiene. */
  readonly cell?: Position
}

type Cast = NonNullable<AnimationEvent['cast']>
interface Source { readonly faction: FactionId; readonly words: string; readonly effects: readonly { readonly kind: string; readonly id?: string; readonly amount?: number }[] }
const sourceOf = ({ sourceId, kind }: Cast): Source | undefined => {
  const commander = kind === 'power' ? COMMANDER_BY_ID[sourceId] : undefined, card = CARD_BY_ID[sourceId]
  if (commander) return { faction: commander.faction, words: commander.power.description, effects: commander.power.effects as Source['effects'] }
  return card && { faction: card.faction, words: card.rules, effects: card.effects as Source['effects'] }
}
export const castPeople = (cast: Cast): FactionId | undefined => sourceOf(cast)?.faction

/** Lo que dice el nombre de cada efecto del motor, del más concreto al más vago. */
const READS: readonly (readonly [AidKind, RegExp])[] = [
  ['ward', /shield|guard|oath|repair|formation|restore-structures|seal/], ['stride', /move|march|reposition|swap|shortcut|escape|migration/],
  ['might', /attack|buff|keyword|petardazo|pierce|charge|war-cry|lycan|gesta|rally|trophies/], ['mend', /heal|return|renacer|restore-wish/],
]
/** Para qué sirve la carta en general: lo usa quien no dejó ningún cambio que leer, como «puede moverse de nuevo». */
export const usualAid = (cast: Cast): AidKind => {
  const source = sourceOf(cast)
  if (!source) return 'gift'
  if (source.faction === 'corsarios' && /\bNiebla\b/.test(source.words)) return 'mist'
  const names = source.effects.map(({ kind, id }) => (kind === 'passive' ? id ?? '' : kind)).filter((name) => !/enemy|enemies|slow|infect/.test(name))
  return READS.find(([, says]) => names.some((name) => says.test(name)))?.[0] ?? 'gift'
}

const WARDING = new Set(['escudo', 'guardia', 'formacion', 'juramento']), MOVING = new Set(['movimiento', 'impulso', 'volador'])
const aidOfChange = ({ label, tone, glossaryId = '' }: ImpactChange, structure: boolean): AidKind | undefined => {
  if (tone === 'harm' || tone === 'control' || label === 'Entra en juego') return undefined
  if (label.endsWith('Vida')) return structure ? 'ward' : 'mend'
  if (label === 'Oculta') return 'mist'
  if (label === 'Desplazada' || MOVING.has(glossaryId)) return 'stride'
  return WARDING.has(glossaryId) ? 'ward' : 'might'
}
/** Si a una carta le pasan varias cosas, manda la primera de esta lista. */
const RANK: readonly AidKind[] = ['mist', 'ward', 'mend', 'might', 'stride', 'gift']
const best = (kinds: readonly (AidKind | undefined)[]) => RANK.find((kind) => kinds.includes(kind))

/** Más de ocho a la vez ya no se distinguen y cada una son diez dibujos. */
const MOST = 8
const quiet = (cast: Cast | undefined): cast is Cast => Boolean(cast && cast.kind !== 'structure' && !spectacleOf(cast.sourceId) && !emblematicSpell(cast.sourceId))

export const aidsOf = (event: AnimationEvent, impact?: CastImpact): readonly Aid[] => {
  const { cast, actorId } = event
  if (event.type !== 'spell' || !quiet(cast)) return []
  const usual = usualAid(cast), found: Aid[] = []
  let harmed = false
  for (const { owner, cardId, position, movedFrom, changes } of impact?.pieces ?? []) {
    harmed ||= changes.some(({ tone }) => tone === 'harm' || tone === 'control')
    // A una rival que se la lleva el agua no se la está ayudando.
    if (owner !== actorId) continue
    const kind = best(changes.map((change) => aidOfChange(change, CARD_BY_ID[cardId]?.type === 'structure'))), cell = movedFrom ?? position
    if (kind) found.push({ kind: usual === 'mist' ? 'mist' : kind, at: gridToWorld(cell), cell })
  }
  for (const owner of ['player', 'ai'] as const) {
    const delta = impact?.nexus[owner] ?? 0
    harmed ||= delta < 0
    if (delta > 0) found.push({ kind: usual === 'ward' ? 'ward' : 'mend', at: NEXUS_WORLD[`${owner}-nexus`]! })
  }
  if (found.length || harmed || assignedEffect(cast.sourceId)) return found.slice(0, MOST)
  // Nada que leer: se enseña para qué sirve, sobre quien se eligió o en casa de quien la lanza.
  if (event.to) return [{ kind: usual, at: gridToWorld(event.to), cell: event.to }]
  const home = NEXUS_WORLD[event.targetId ?? ''] ?? NEXUS_WORLD[`${actorId}-nexus`]
  return home && !drawnBy(event) ? [{ kind: usual, at: home }] : []
}

/** Lo que solo roba si sale cara o si se cumple algo: enseñar las cartas antes de saberlo sería mentir. */
const MAYBE = new Set(['otherwise', 'spark', 'has-structure', 'mandate', 'judgement'])
/** Cuántas cartas salen del Nexo; `peek`, solo se miran y vuelven. */
export const drawnBy = ({ type, cast }: AnimationEvent): { readonly count: number; readonly peek: boolean } | undefined => {
  const source = type === 'spell' && quiet(cast) ? sourceOf(cast) : undefined
  if (!source || source.effects.some(({ kind }) => MAYBE.has(kind))) return undefined
  const sum = (name: string) => source.effects.reduce((total, { kind, amount = 1 }) => total + (kind === name ? amount : 0), 0)
  const drawn = sum('draw'), seen = sum('scry')
  return drawn ? { count: Math.min(4, drawn), peek: false } : seen ? { count: Math.min(4, seen), peek: true } : undefined
}

/** El Nexo al que la sombra le cobra el peaje. Lo demás de sombra cae sobre cartas (ver ElementStrike.tsx). */
export const tollOf = (event: AnimationEvent, impact?: CastImpact): 'player-nexus' | 'ai-nexus' | undefined => {
  if (event.type !== 'spell' || !quiet(event.cast) || assignedEffect(event.cast.sourceId) !== 'shadow') return undefined
  const rival = event.actorId === 'player' ? 'ai' : 'player'
  return (impact?.nexus[rival] ?? 0) < 0 ? `${rival}-nexus` : undefined
}
export const FIREWORK_SPELL = 'fuegos-de-artificio'
/** El agua de la Marea es la única que se lleva cartas con su propio suceso (`forced-push`, ver engine.ts). */
export const pulledBy = (event: AnimationEvent, impact?: CastImpact): readonly Position[] =>
  event.type === 'spell' && event.cast && !spectacleOf(event.cast.sourceId) && castPeople(event.cast) === 'marea'
    ? (impact?.pieces ?? []).filter(({ owner, movedFrom }) => owner !== event.actorId && movedFrom).map(({ movedFrom }) => movedFrom!) : []
