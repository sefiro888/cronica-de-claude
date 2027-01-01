import { BATTLE_CARD_BY_ID as CARD_BY_ID, type AnimationEvent, type PlayerId } from '../game'
import { playSynthCue, type SoundCue } from '../services/audio'
import { attackKindFor } from './attackStyle'
import { assignedEffect, type StrikeEffect } from './elements'
import { spectacleOf, type SpectacleId } from './emblematicSpells'
import { idleKindOf } from './idlePose'

type Seat = { readonly instanceId: string; readonly cardId: string }

/** A qué suena lo que lanza una carta. */
export const effectCue = (effect: StrikeEffect): SoundCue => (effect === 'barbs' ? 'attack-arrow' : `attack-${effect}`)

/** Los que barren la mesa suenan lo que dura su escena. Las señales están medidas para una de segundo y medio. */
const SPECTACLE_CUE: Readonly<Record<SpectacleId, SoundCue>> = { 'marea-viva': 'spectacle-tide', 'inundacion-del-rio': 'spectacle-river', 'invierno-de-fimbul': 'spectacle-winter' }
const SPECTACLE_MS = 1500

/** Traduce un evento del motor a su señal sonora. `me` es el bando que controla este navegador. */
const cueForEvent = (event: AnimationEvent, me: PlayerId, board?: readonly Seat[]): SoundCue | undefined => {
  switch (event.type) {
    case 'draw': return 'draw'
    case 'resource': return 'resource'
    case 'mana-flow': return undefined
    case 'summon': return 'summon'
    case 'spell': return 'spell'
    case 'move': {
      const cardId = event.cardId ?? board?.find((piece) => piece.instanceId === event.actorId)?.cardId
      const card = cardId ? CARD_BY_ID[cardId] : undefined
      if (card?.keywords.includes('flying')) return 'move-flyer'
      return card && ((card.health ?? 0) >= 6 || (card.attack ?? 0) >= 6) ? 'move-heavy' : 'move'
    }
    case 'attack': {
      // Cada tipo de criatura suena a su manera (acero, zarpa, pólvora...).
      const card = event.cardId ? CARD_BY_ID[event.cardId] : undefined
      const kind = attackKindFor(card, (card?.range ?? 1) <= 1)
      return kind === 'orb' ? 'attack' : kind === 'barbs' ? 'attack-claw' : `attack-${kind}`
    }
    case 'damage': return event.effectId === 'olympus-thunderbolt' ? 'thunder' : 'impact'
    case 'nexus-damage': return 'impact'
    case 'shield':
    case 'nexus-immune': return 'shield'
    case 'destroy': return 'destroy'
    case 'freeze': return 'freeze'
    case 'reveal': return 'reveal'
    case 'turn': return 'turn'
    case 'victory': return event.actorId === me ? 'victory' : 'defeat'
    default: return undefined
  }
}

/** Hace sonar un evento: su señal, con el timbre de su pueblo y en su lado de la mesa, y la voz de la criatura. */
export const playEventSound = (event: AnimationEvent, me: PlayerId, board?: readonly Seat[]): void => {
  const cue = cueForEvent(event, me, board)
  if (!cue) return
  const card = event.cardId ? CARD_BY_ID[event.cardId] : undefined
  // Sonido espacial (V91): la columna del suceso, vista desde el bando de
  // quien juega (el invitado mira el tablero girado), lo sitúa a izquierda
  // o derecha. Con un 60 % de amplitud para no vaciar un oído.
  const column = event.to?.x ?? event.from?.x
  const pan = column === undefined ? 0 : ((column - 3.5) / 3.5) * 0.6 * (me === 'ai' ? -1 : 1)
  // El hechizo suena a lo que es, además de a conjuro: un rayo truena.
  const effect = event.type === 'spell' && event.cast ? assignedEffect(event.cast.sourceId) : undefined
  const spectacle = event.type === 'spell' ? spectacleOf(event.cast?.sourceId) : undefined
  if (spectacle) playSynthCue(SPECTACLE_CUE[spectacle], undefined, 0, event.durationMs / SPECTACLE_MS)
  else if (effect) playSynthCue(effectCue(effect), undefined, pan)
  playSynthCue(cue, event.type === 'turn' || event.type === 'victory' ? undefined : event.faction ?? card?.faction, pan)
  // Al entrar habla cualquiera; al atacar solo ruge quien tiene garganta para ello.
  if ((event.type !== 'summon' && event.type !== 'attack') || !card) return
  const kind = idleKindOf(card.id, card.keywords.includes('flying'))
  const roars = kind === 'beast' || kind === 'giant' || kind === 'flyer'
  if (kind !== 'still' && (event.type === 'summon' || roars)) playSynthCue(`cry-${kind}`, undefined, pan)
}
