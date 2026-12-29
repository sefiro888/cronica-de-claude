import { BATTLE_CARD_BY_ID as CARD_BY_ID } from '../game'
import { creatureKind } from './creatureFx'

/**
 * F35 · cómo espera cada criatura. Antes todas respiraban igual; ahora una
 * bestia hincha el lomo y resopla, una máquina da pequeños tirones de engranaje,
 * un espíritu ondula, una planta se mece, un gigante carga el peso de lado y un
 * goblin no sabe estarse quieto. Gestos de milímetros: se notan, no distraen.
 */
export type IdleKind = 'flyer' | 'beast' | 'machine' | 'spirit' | 'plant' | 'giant' | 'goblin' | 'soldier' | 'still'

export interface IdlePose {
  readonly rise: number
  readonly stretch: number
  readonly lean: number
  readonly turn: number
  readonly roll: number
}

export const STILL: IdlePose = { rise: 0, stretch: 1, lean: 0, turn: 0, roll: 0 }

export const idleKindOf = (cardId: string, flying: boolean): IdleKind => {
  const card = CARD_BY_ID[cardId]
  if (!card || card.type !== 'unit') return 'still'
  if (flying) return 'flyer'
  const subtype = (card.subtype ?? '').toLocaleLowerCase('es-ES')
  if (/gigante|gólem|coloso|herbívoro|árbol/.test(subtype)) return 'giant'
  if (/bestia|dragón|serpiente|insecto|cazador|reptil|cefalópodo|mamífero/.test(subtype)) return 'beast'
  const matter = creatureKind(cardId)
  if (matter === 'machine' || matter === 'spirit' || matter === 'plant' || matter === 'goblin') return matter
  if (matter === 'stone') return 'giant'
  return 'soldier'
}

const wave = (time: number, speed: number, phase: number) => Math.sin(time * speed + phase)

export const idlePose = (kind: IdleKind, time: number, phase: number): IdlePose => {
  switch (kind) {
    case 'flyer':
      // Ladea al compás del aleteo: sube recta y baja inclinada.
      return { rise: 0, stretch: 1, lean: wave(time, 1.7, phase + 1.2) * 0.035, turn: 0, roll: wave(time, 0.85, phase) * 0.05 }
    case 'beast': {
      // Dos respiraciones cortas y una larga, como un animal al acecho.
      const breath = Math.max(0, wave(time, 2.3, phase)) * (0.6 + 0.4 * wave(time, 0.57, phase))
      return { rise: 0, stretch: 1 + breath * 0.022, lean: breath * 0.014, turn: wave(time, 0.4, phase) * 0.03, roll: 0 }
    }
    case 'machine': {
      // Cada segundo y medio avanza un diente: tirón seco y quietud.
      const step = (time / 1.5 + phase) % 1
      const tick = step < 0.12 ? Math.sin((step / 0.12) * Math.PI) : 0
      return { rise: tick * 0.012, stretch: 1, lean: 0, turn: (Math.floor(time / 1.5 + phase) % 2 ? 1 : -1) * 0.02 * Math.min(1, step / 0.12), roll: tick * 0.014 }
    }
    case 'spirit':
      return { rise: (1 + wave(time, 0.9, phase)) * 0.022, stretch: 1 + wave(time, 1.3, phase) * 0.012, lean: 0, turn: wave(time, 0.6, phase) * 0.07, roll: wave(time, 0.75, phase + 2) * 0.022 }
    case 'plant':
      return { rise: 0, stretch: 1 + wave(time, 0.5, phase) * 0.008, lean: 0, turn: 0, roll: (wave(time, 0.8, phase) + wave(time, 1.9, phase) * 0.35) * 0.024 }
    case 'giant':
      return { rise: 0, stretch: 1 + wave(time, 0.55, phase) * 0.012, lean: 0, turn: 0, roll: wave(time, 0.32, phase) * 0.018 }
    case 'goblin': {
      const hop = Math.max(0, wave(time, 0.9, phase) - 0.86) / 0.14
      return { rise: Math.abs(Math.sin(hop * Math.PI)) * 0.03, stretch: 1, lean: 0, turn: wave(time, 3.1, phase) * 0.02, roll: wave(time, 4.7, phase) * 0.012 }
    }
    case 'soldier':
      return { rise: 0, stretch: 1 + wave(time, 1.2, phase) * 0.007, lean: 0, turn: wave(time, 0.35, phase) * 0.018, roll: 0 }
    default:
      return STILL
  }
}
