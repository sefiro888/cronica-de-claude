import type { FactionId } from '../game/types'
import type { ScenarioId } from '../store/preferences'
import { factionVoices } from './factionTimbres'
import { loadSample, playSampleCue, preloadSamples } from './audioSamples'
import { LOUDNESS } from './nightSound'
import { recordedTheme } from './battleThemes'

export type SoundCue =
  | 'draw'
  | 'resource'
  | 'summon'
  | 'spell'
  | 'move'
  | 'move-heavy'
  | 'move-flyer'
  | 'attack'
  | 'impact'
  | 'thunder'
  | 'destroy'
  | 'freeze'
  | 'shield'
  | 'reveal'
  | 'spotlight'
  | 'land'
  | 'trait'
  | 'turn'
  | 'victory'
  | 'defeat'
  | 'ui'
  // Menús (11 dic.): elegir una opción suena a campanilla y pasar el ratón
  // por encima, a un roce muy suave.
  | 'ui-select'
  | 'ui-hover'
  | 'ui-card-hover'
  | 'ai-turn-end'
  | 'achievement'
  | 'draw-rare'
  | 'draw-mythic'
  // Un sonido por tipo de ataque (ver battle/attackStyle.ts): antes todos
  // los golpes sonaban con el mismo silbido.
  | 'attack-slash'
  | 'attack-claw'
  | 'attack-bite' | 'attack-gore' | 'attack-peck' | 'attack-sting'
  | 'attack-crush'
  | 'attack-spectral'
  | 'attack-arrow'
  | 'attack-shot'
  | 'attack-breath'
  // Y uno por cada cosa que se lanza (ver battle/elements.ts).
  | 'attack-lightning' | 'attack-fire' | 'attack-frost' | 'attack-water' | 'attack-poison' | 'attack-light' | 'attack-shadow'
  | 'attack-arcane' | 'attack-sand' | 'attack-wind' | 'attack-nature' | 'attack-song' | 'attack-spore' | 'attack-smoke'
  | 'attack-spear' | 'attack-net' | 'attack-bomb' | 'attack-rock'
  // Los conjuros que barren la mesa (ver battle/spectacles.ts): suenan lo que dura su escena.
  | 'spectacle-tide' | 'spectacle-river' | 'spectacle-winter'
  // F45: cada palabra clave que actúa suena a lo que hace.
  | 'trait-pierce'
  | 'trait-lifelink'
  | 'trait-stun'
  | 'trait-shield'
  // F46: la voz de cada clase de criatura al entrar (tools/audio/criaturas.py).
  | 'cry-beast'
  | 'cry-giant'
  | 'cry-flyer'
  | 'cry-spirit'
  | 'cry-plant'
  | 'cry-goblin'
  | 'cry-soldier'
  | 'cry-machine'
  | 'finale-heart'
  | 'finale-fade'
  | 'shuffle'
  | 'gate'
  | 'rank-up'
  | 'tower-floor'
  | 'your-call'

/**
 * Una voz es una capa de la señal: un oscilador (o una ráfaga de ruido) con su
 * envolvente propia. Las señales del juego se construyen apilando voces —un
 * golpe es sub-grave + ruido, una fanfarria son tres notas desplazadas en el
 * tiempo— en vez de un único pitido.
 *
 * Es una descripción de datos a propósito: se puede comprobar en tests sin
 * WebAudio y se renderiza en un solo sitio (`renderVoice`).
 */
export interface Voice {
  /** 'noise' usa una ráfaga de ruido blanco filtrado en vez de un oscilador. */
  wave: OscillatorType | 'noise'
  /** Frecuencia inicial en Hz (para 'noise', el corte del filtro). */
  freq: number
  /** Frecuencia final del barrido; si se omite, la voz no barre. */
  toFreq?: number
  /** Retardo desde el inicio de la señal, en segundos. */
  at: number
  /** Duración de la voz en segundos. */
  duration: number
  /** Ganancia relativa de la voz (0-1) antes de aplicar la mezcla del usuario. */
  gain: number
  /** Ataque de la envolvente en segundos: 0 = percusivo, alto = pad suave. */
  attack?: number
  /** Filtro pasa-banda para el ruido; alto = más metálico, bajo = más sordo. */
  q?: number
}

/** Semitono sobre una fundamental, en la escala temperada. */
const step = (root: number, semitones: number): number => root * Math.pow(2, semitones / 12)

/**
 * Timbre de cada señal del juego. Los graves llevan el peso físico (golpes,
 * destrucción) y los agudos la información (robar, revelar, congelar), de modo
 * que se distingan aunque suenen encadenados durante una animación larga.
 */
export const voicesForCue = (cue: SoundCue): readonly Voice[] => {
  switch (cue) {
    case 'draw':
      return [
        { wave: 'noise', freq: 3200, toFreq: 1400, at: 0, duration: 0.14, gain: 0.5, q: 1.4 },
        { wave: 'triangle', freq: 620, toFreq: 900, at: 0.02, duration: 0.1, gain: 0.25 },
      ]
    case 'resource':
      return [
        { wave: 'sine', freq: 660, at: 0, duration: 0.16, gain: 0.35 },
        { wave: 'sine', freq: 990, at: 0.05, duration: 0.16, gain: 0.22 },
      ]
    case 'summon':
      // Acorde grave que "aterriza": la unidad pesa.
      return [
        { wave: 'sawtooth', freq: 110, at: 0, duration: 0.42, gain: 0.35, attack: 0.06 },
        { wave: 'sawtooth', freq: step(110, 7), at: 0.03, duration: 0.4, gain: 0.24, attack: 0.06 },
        { wave: 'sine', freq: 55, at: 0, duration: 0.34, gain: 0.5 },
        { wave: 'noise', freq: 900, toFreq: 300, at: 0.18, duration: 0.22, gain: 0.28, q: 0.8 },
      ]
    case 'spell': {
      // Arpegio ascendente de tres notas: la magia "se eleva".
      const root = 520
      return [0, 4, 9].map((semitones, index) => ({
        wave: 'sine' as const,
        freq: step(root, semitones),
        toFreq: step(root, semitones + 0.2),
        at: index * 0.055,
        duration: 0.26,
        gain: 0.3 - index * 0.04,
        attack: 0.01,
      }))
    }
    case 'thunder':
      return [
        { wave: 'noise', freq: 3600, toFreq: 850, at: 0, duration: 0.12, gain: 0.38, q: 1.1 },
        { wave: 'noise', freq: 430, toFreq: 98, at: 0.04, duration: 0.57, gain: 0.62, q: 0.65 },
        { wave: 'sine', freq: 92, toFreq: 36, at: 0.02, duration: 0.42, gain: 0.55 },
      ]
    // Pasos por tipo de unidad (V93): lo pesado retumba en grave, lo que
    // vuela bate el aire; el resto conserva el roce de siempre.
    case 'move-heavy':
      return [
        { wave: 'sine', freq: 70, toFreq: 46, at: 0, duration: 0.22, gain: 0.5 },
        { wave: 'noise', freq: 380, toFreq: 160, at: 0, duration: 0.2, gain: 0.3, q: 0.8 },
        { wave: 'sine', freq: 64, toFreq: 42, at: 0.2, duration: 0.2, gain: 0.36 },
      ]
    case 'move-flyer':
      return [
        { wave: 'noise', freq: 900, toFreq: 1700, at: 0, duration: 0.12, gain: 0.22, q: 1.4 },
        { wave: 'noise', freq: 950, toFreq: 1800, at: 0.13, duration: 0.12, gain: 0.18, q: 1.4 },
        { wave: 'noise', freq: 1000, toFreq: 1900, at: 0.26, duration: 0.11, gain: 0.13, q: 1.4 },
      ]
    case 'move':
      return [
        { wave: 'noise', freq: 1100, toFreq: 420, at: 0, duration: 0.16, gain: 0.34, q: 0.7 },
        { wave: 'triangle', freq: 200, toFreq: 150, at: 0, duration: 0.12, gain: 0.18 },
      ]
    case 'attack':
      // Filo: silbido corto y brillante antes del impacto.
      return [
        { wave: 'noise', freq: 4200, toFreq: 1200, at: 0, duration: 0.13, gain: 0.42, q: 2.4 },
        { wave: 'square', freq: 300, toFreq: 120, at: 0.01, duration: 0.1, gain: 0.16 },
      ]
    case 'attack-slash':
      // Acero: silbido largo y un tintineo metálico al final.
      return [
        { wave: 'noise', freq: 5200, toFreq: 1600, at: 0, duration: 0.18, gain: 0.4, q: 3.2 },
        { wave: 'triangle', freq: 1900, toFreq: 1700, at: 0.12, duration: 0.22, gain: 0.12 },
        { wave: 'triangle', freq: 2850, at: 0.13, duration: 0.16, gain: 0.07 },
      ]
    case 'attack-claw':
      // Zarpazo: tres desgarros cortos y un gruñido grave.
      return [
        { wave: 'noise', freq: 2400, toFreq: 900, at: 0, duration: 0.07, gain: 0.38, q: 1.4 },
        { wave: 'noise', freq: 2600, toFreq: 900, at: 0.06, duration: 0.07, gain: 0.36, q: 1.4 },
        { wave: 'noise', freq: 2800, toFreq: 900, at: 0.12, duration: 0.08, gain: 0.34, q: 1.4 },
        { wave: 'sawtooth', freq: 110, toFreq: 80, at: 0, duration: 0.3, gain: 0.14 },
      ]
    case 'attack-bite':
      // Dentellada: gruñido que sube y las mandíbulas que se cierran de golpe.
      return [
        { wave: 'sawtooth', freq: 84, toFreq: 150, at: 0, duration: 0.2, gain: 0.2, attack: 0.05 },
        { wave: 'noise', freq: 2900, toFreq: 1100, at: 0.17, duration: 0.05, gain: 0.5, q: 1.8 },
        { wave: 'square', freq: 240, toFreq: 90, at: 0.17, duration: 0.07, gain: 0.24 },
        { wave: 'noise', freq: 700, toFreq: 260, at: 0.2, duration: 0.18, gain: 0.3, q: 0.7 },
      ]
    case 'attack-gore':
      // Cornada: cascos al galope y un topetazo de madera.
      return [
        { wave: 'sine', freq: 120, toFreq: 70, at: 0, duration: 0.07, gain: 0.34 },
        { wave: 'sine', freq: 120, toFreq: 70, at: 0.09, duration: 0.07, gain: 0.4 },
        { wave: 'sine', freq: 105, toFreq: 38, at: 0.19, duration: 0.34, gain: 0.72 },
        { wave: 'noise', freq: 900, toFreq: 240, at: 0.19, duration: 0.2, gain: 0.46, q: 0.7 },
      ]
    case 'attack-sting':
      // Aguijonazo: zumbido que se acerca, pinchazo y bombeo.
      return [
        { wave: 'sawtooth', freq: 190, toFreq: 260, at: 0, duration: 0.2, gain: 0.16, attack: 0.05 },
        { wave: 'sawtooth', freq: 197, toFreq: 268, at: 0, duration: 0.2, gain: 0.14, attack: 0.05 },
        { wave: 'noise', freq: 5600, toFreq: 2600, at: 0.19, duration: 0.05, gain: 0.4, q: 3 },
        { wave: 'sine', freq: 300, toFreq: 130, at: 0.23, duration: 0.16, gain: 0.26 },
      ]
    case 'attack-peck':
      // Picotazo: tres toques secos y agudos, muy seguidos.
      return [0, 0.08, 0.16].flatMap((at, index) => [
        { wave: 'noise' as const, freq: 5200, toFreq: 3000, at, duration: 0.035, gain: 0.4 - index * 0.06, q: 2.6 },
        { wave: 'triangle' as const, freq: 1250 + index * 90, toFreq: 620, at, duration: 0.05, gain: 0.2 },
      ])
    case 'attack-crush':
      // Mazazo: golpe sordo enorme y temblor de piedra.
      return [
        { wave: 'sine', freq: 90, toFreq: 30, at: 0.05, duration: 0.5, gain: 0.85 },
        { wave: 'noise', freq: 400, toFreq: 90, at: 0.05, duration: 0.45, gain: 0.55, q: 0.5 },
        { wave: 'square', freq: 55, toFreq: 40, at: 0.06, duration: 0.25, gain: 0.2 },
      ]
    case 'attack-spectral':
      // Espíritus: lamento que sube y baja con un susurro.
      return [
        { wave: 'sine', freq: 520, toFreq: 880, at: 0, duration: 0.45, gain: 0.18, attack: 0.12 },
        { wave: 'sine', freq: 530, toFreq: 300, at: 0.2, duration: 0.4, gain: 0.14, attack: 0.08 },
        { wave: 'noise', freq: 3000, toFreq: 1400, at: 0, duration: 0.5, gain: 0.16, q: 4, attack: 0.15 },
      ]
    case 'attack-arrow':
      // Flecha: cuerda que se suelta y zumbido que cruza.
      return [
        { wave: 'triangle', freq: 180, toFreq: 120, at: 0, duration: 0.08, gain: 0.3 },
        { wave: 'noise', freq: 6000, toFreq: 2500, at: 0.04, duration: 0.3, gain: 0.22, q: 6 },
      ]
    case 'attack-shot':
      // Pólvora: estampido seco y cola de humo.
      return [
        { wave: 'noise', freq: 1800, toFreq: 300, at: 0, duration: 0.09, gain: 0.8, q: 0.4 },
        { wave: 'sine', freq: 160, toFreq: 50, at: 0, duration: 0.2, gain: 0.6 },
        { wave: 'noise', freq: 500, toFreq: 200, at: 0.06, duration: 0.5, gain: 0.18, q: 0.3, attack: 0.05 },
      ]
    case 'attack-lightning':
      // Rayo: chasquido seco y, detrás, el trueno que rueda.
      return [
        { wave: 'noise', freq: 8200, toFreq: 2600, at: 0, duration: 0.05, gain: 0.62, q: 0.7 },
        { wave: 'square', freq: 1700, toFreq: 240, at: 0.02, duration: 0.16, gain: 0.1 },
        { wave: 'noise', freq: 7000, toFreq: 1800, at: 0.09, duration: 0.06, gain: 0.4, q: 0.8 },
        { wave: 'sine', freq: 78, toFreq: 30, at: 0.06, duration: 0.8, gain: 0.6 },
        { wave: 'noise', freq: 340, toFreq: 90, at: 0.08, duration: 0.8, gain: 0.42, q: 0.4, attack: 0.03 },
      ]
    case 'attack-fire':
      // Bola de fuego: soplido que crece y llamarada al llegar.
      return [
        { wave: 'noise', freq: 420, toFreq: 1900, at: 0, duration: 0.34, gain: 0.42, q: 0.6, attack: 0.12 },
        { wave: 'noise', freq: 1500, toFreq: 240, at: 0.3, duration: 0.42, gain: 0.5, q: 0.4 },
        { wave: 'sine', freq: 110, toFreq: 42, at: 0.3, duration: 0.34, gain: 0.5 },
      ]
    case 'attack-frost':
      // Hielo: silbido fino y cristal que se parte.
      return [
        { wave: 'noise', freq: 7600, toFreq: 4200, at: 0, duration: 0.26, gain: 0.24, q: 4, attack: 0.06 },
        { wave: 'sine', freq: 2480, toFreq: 1900, at: 0.26, duration: 0.24, gain: 0.2 },
        { wave: 'triangle', freq: 3320, toFreq: 2600, at: 0.3, duration: 0.2, gain: 0.14 },
        { wave: 'noise', freq: 5600, toFreq: 2400, at: 0.27, duration: 0.12, gain: 0.34, q: 2 },
      ]
    case 'attack-water':
      // Agua: chorro y salpicadura.
      return [
        { wave: 'noise', freq: 900, toFreq: 1800, at: 0, duration: 0.3, gain: 0.34, q: 1.1, attack: 0.08 },
        { wave: 'sine', freq: 420, toFreq: 140, at: 0.26, duration: 0.16, gain: 0.26 },
        { wave: 'noise', freq: 2600, toFreq: 520, at: 0.27, duration: 0.36, gain: 0.42, q: 0.8 },
      ]
    case 'attack-poison':
      // Veneno: burbujeo espeso.
      return [
        { wave: 'sine', freq: 210, toFreq: 460, at: 0, duration: 0.1, gain: 0.3 },
        { wave: 'sine', freq: 170, toFreq: 390, at: 0.11, duration: 0.11, gain: 0.3 },
        { wave: 'sine', freq: 250, toFreq: 560, at: 0.24, duration: 0.1, gain: 0.26 },
        { wave: 'noise', freq: 700, toFreq: 300, at: 0.28, duration: 0.34, gain: 0.32, q: 1.6 },
      ]
    case 'attack-light':
      // Luz: acorde limpio que se abre.
      return [
        { wave: 'sine', freq: 784, at: 0, duration: 0.5, gain: 0.18, attack: 0.05 },
        { wave: 'sine', freq: 1175, at: 0.04, duration: 0.5, gain: 0.14, attack: 0.05 },
        { wave: 'sine', freq: 1568, at: 0.08, duration: 0.5, gain: 0.1, attack: 0.05 },
        { wave: 'noise', freq: 6400, toFreq: 8800, at: 0.05, duration: 0.36, gain: 0.1, q: 5, attack: 0.1 },
      ]
    case 'attack-shadow':
      // Sombra: respiración al revés y golpe hueco.
      return [
        { wave: 'noise', freq: 260, toFreq: 1300, at: 0, duration: 0.34, gain: 0.3, q: 2.2, attack: 0.28 },
        { wave: 'sine', freq: 98, toFreq: 46, at: 0.32, duration: 0.4, gain: 0.5 },
        { wave: 'sawtooth', freq: 147, toFreq: 70, at: 0.3, duration: 0.34, gain: 0.1 },
      ]
    case 'attack-arcane':
      // Arcano: tres campanillas que suben.
      return [
        { wave: 'triangle', freq: 622, at: 0, duration: 0.16, gain: 0.2 },
        { wave: 'triangle', freq: 932, at: 0.09, duration: 0.16, gain: 0.2 },
        { wave: 'triangle', freq: 1397, at: 0.18, duration: 0.3, gain: 0.2 },
        { wave: 'sine', freq: 210, toFreq: 90, at: 0.26, duration: 0.24, gain: 0.3 },
      ]
    case 'attack-sand':
      // Arena: ráfaga que raspa.
      return [
        { wave: 'noise', freq: 3400, toFreq: 1500, at: 0, duration: 0.46, gain: 0.42, q: 0.9, attack: 0.1 },
        { wave: 'noise', freq: 6200, toFreq: 3800, at: 0.1, duration: 0.34, gain: 0.16, q: 2.4, attack: 0.08 },
      ]
    case 'spectacle-tide':
      // La ola: un rugido que se acerca, el siseo de la cresta y el golpe al romper.
      return [
        { wave: 'sine', freq: 44, toFreq: 31, at: 0, duration: 1.7, gain: 0.7, attack: 0.6 },
        { wave: 'noise', freq: 150, toFreq: 640, at: 0, duration: 1.5, gain: 0.95, q: 0.6, attack: 0.9 },
        { wave: 'noise', freq: 1700, toFreq: 3600, at: 0.3, duration: 1.25, gain: 0.36, q: 0.7, attack: 0.7 },
        { wave: 'noise', freq: 950, toFreq: 190, at: 1.36, duration: 0.95, gain: 1, q: 0.5, attack: 0.02 },
        { wave: 'noise', freq: 4300, toFreq: 900, at: 1.40, duration: 0.9, gain: 0.5, q: 0.6, attack: 0.03 },
        { wave: 'sine', freq: 74, toFreq: 33, at: 1.36, duration: 0.5, gain: 0.85 },
      ]
    case 'spectacle-river':
      // El río que se sale, lo que gruñe dentro y su zambullida.
      return [
        { wave: 'noise', freq: 130, toFreq: 430, at: 0, duration: 1.8, gain: 0.95, q: 0.6, attack: 0.45 },
        { wave: 'noise', freq: 720, toFreq: 1500, at: 0.15, duration: 1.5, gain: 0.34, q: 1.5, attack: 0.5 },
        { wave: 'sawtooth', freq: 58, toFreq: 92, at: 0.25, duration: 0.6, gain: 0.36, attack: 0.16 },
        { wave: 'sawtooth', freq: 88, toFreq: 51, at: 0.72, duration: 0.75, gain: 0.34, attack: 0.10 },
        { wave: 'noise', freq: 360, toFreq: 190, at: 0.3, duration: 1.1, gain: 0.5, q: 2.6, attack: 0.25 },
        { wave: 'noise', freq: 1700, toFreq: 300, at: 1.45, duration: 0.8, gain: 0.8, q: 0.6, attack: 0.02 },
      ]
    case 'spectacle-winter':
      // El viento aúlla subiendo y bajando, y el hielo revienta la piedra a su paso.
      return [
        { wave: 'noise', freq: 95, toFreq: 150, at: 0, duration: 1.8, gain: 0.85, q: 0.7, attack: 0.5 },
        { wave: 'noise', freq: 430, toFreq: 1180, at: 0, duration: 1.05, gain: 0.95, q: 9, attack: 0.5 },
        { wave: 'noise', freq: 1180, toFreq: 500, at: 0.75, duration: 1.25, gain: 0.95, q: 9, attack: 0.4 },
        { wave: 'noise', freq: 3100, toFreq: 5200, at: 0, duration: 1.7, gain: 0.32, q: 0.8, attack: 0.4 },
        ...[0.34, 0.52, 0.68, 0.87, 1.05].flatMap((at, i): readonly Voice[] => [
          { wave: 'noise', freq: 5800 - i * 420, toFreq: 2000, at, duration: 0.1, gain: 0.5, q: 2 },
          { wave: 'sine', freq: 2500 - i * 170, toFreq: 1850 - i * 90, at: at + 0.01, duration: 0.2, gain: 0.13 },
        ]),
      ]
    case 'attack-wind':
      // Viento: silbido que pasa de largo.
      return [
        { wave: 'noise', freq: 700, toFreq: 2200, at: 0, duration: 0.28, gain: 0.38, q: 3.2, attack: 0.1 },
        { wave: 'noise', freq: 2200, toFreq: 600, at: 0.24, duration: 0.34, gain: 0.34, q: 3 },
      ]
    case 'attack-nature':
      // Raíces: crujido de madera y hojas.
      return [
        { wave: 'square', freq: 140, toFreq: 92, at: 0, duration: 0.05, gain: 0.16 },
        { wave: 'square', freq: 165, toFreq: 104, at: 0.08, duration: 0.05, gain: 0.16 },
        { wave: 'square', freq: 128, toFreq: 84, at: 0.17, duration: 0.06, gain: 0.16 },
        { wave: 'noise', freq: 2400, toFreq: 1300, at: 0.05, duration: 0.42, gain: 0.28, q: 1.3, attack: 0.06 },
      ]
    case 'attack-song':
      // Canto: una voz que sube y su eco.
      return [
        { wave: 'sine', freq: 440, toFreq: 660, at: 0, duration: 0.34, gain: 0.24, attack: 0.06 },
        { wave: 'triangle', freq: 554, toFreq: 831, at: 0.06, duration: 0.34, gain: 0.12, attack: 0.06 },
        { wave: 'sine', freq: 660, at: 0.32, duration: 0.34, gain: 0.16, attack: 0.03 },
      ]
    case 'attack-spore':
      // Esporas: soplo blando con motas.
      return [
        { wave: 'noise', freq: 1200, toFreq: 700, at: 0, duration: 0.36, gain: 0.26, q: 0.8, attack: 0.12 },
        { wave: 'sine', freq: 1318, toFreq: 1480, at: 0.16, duration: 0.09, gain: 0.1 },
        { wave: 'sine', freq: 1760, toFreq: 1600, at: 0.27, duration: 0.09, gain: 0.1 },
        { wave: 'sine', freq: 1480, toFreq: 1700, at: 0.36, duration: 0.1, gain: 0.09 },
      ]
    case 'attack-smoke':
      // Humo: vapor que escapa.
      return [
        { wave: 'noise', freq: 4200, toFreq: 1400, at: 0, duration: 0.5, gain: 0.34, q: 0.6, attack: 0.09 },
        { wave: 'noise', freq: 300, toFreq: 140, at: 0.06, duration: 0.44, gain: 0.24, q: 0.5, attack: 0.1 },
      ]
    case 'attack-spear':
      // Lanza: impulso, zumbido y madera clavada.
      return [
        { wave: 'noise', freq: 2600, toFreq: 1100, at: 0, duration: 0.26, gain: 0.3, q: 3 },
        { wave: 'triangle', freq: 240, toFreq: 110, at: 0.27, duration: 0.1, gain: 0.42 },
        { wave: 'square', freq: 92, toFreq: 70, at: 0.28, duration: 0.14, gain: 0.14 },
      ]
    case 'attack-net':
      // Red: vuelo de cuerda y golpe blando.
      return [
        { wave: 'noise', freq: 1800, toFreq: 900, at: 0, duration: 0.3, gain: 0.28, q: 1.4, attack: 0.08 },
        { wave: 'sine', freq: 130, toFreq: 70, at: 0.28, duration: 0.16, gain: 0.34 },
      ]
    case 'attack-bomb':
      // Bomba: mecha que sisea y explosión.
      return [
        { wave: 'noise', freq: 6800, toFreq: 5200, at: 0, duration: 0.3, gain: 0.16, q: 3 },
        { wave: 'sine', freq: 120, toFreq: 28, at: 0.3, duration: 0.6, gain: 0.85 },
        { wave: 'noise', freq: 1700, toFreq: 120, at: 0.3, duration: 0.55, gain: 0.7, q: 0.4 },
      ]
    case 'attack-rock':
      // Roca: aire y golpe de piedra.
      return [
        { wave: 'noise', freq: 420, toFreq: 260, at: 0, duration: 0.28, gain: 0.2, q: 0.9, attack: 0.1 },
        { wave: 'sine', freq: 96, toFreq: 34, at: 0.29, duration: 0.36, gain: 0.75 },
        { wave: 'noise', freq: 900, toFreq: 160, at: 0.29, duration: 0.3, gain: 0.5, q: 0.6 },
      ]
    case 'attack-breath':
      // Aliento de dragón: rugido grave y llamarada que crece.
      return [
        { wave: 'sawtooth', freq: 85, toFreq: 60, at: 0, duration: 0.6, gain: 0.3, attack: 0.05 },
        { wave: 'noise', freq: 900, toFreq: 2600, at: 0.05, duration: 0.7, gain: 0.5, q: 0.5, attack: 0.15 },
      ]
    case 'impact':
      // Golpe: sub-grave con caída + capa de ruido sordo.
      return [
        { wave: 'sine', freq: 140, toFreq: 44, at: 0, duration: 0.26, gain: 0.75 },
        { wave: 'noise', freq: 700, toFreq: 180, at: 0, duration: 0.18, gain: 0.45, q: 0.6 },
        { wave: 'square', freq: 90, toFreq: 60, at: 0.01, duration: 0.12, gain: 0.2 },
      ]
    case 'destroy':
      // Derrumbe: barrido largo hacia abajo con crujido. Desde que la carta
      // se hace añicos (CardShatter) lleva además un golpe seco muy grave al
      // principio y un estallido de cristal: tres ráfagas agudas y breves que
      // coinciden con las esquirlas saliendo despedidas.
      return [
        { wave: 'sine', freq: 62, toFreq: 26, at: 0, duration: 0.55, gain: 0.8 },
        { wave: 'sawtooth', freq: 180, toFreq: 40, at: 0, duration: 0.5, gain: 0.42 },
        { wave: 'noise', freq: 1600, toFreq: 200, at: 0, duration: 0.45, gain: 0.4, q: 0.5 },
        { wave: 'sine', freq: 70, toFreq: 35, at: 0.06, duration: 0.4, gain: 0.5 },
        { wave: 'noise', freq: 7800, toFreq: 4200, at: 0.09, duration: 0.07, gain: 0.3, q: 2.6 },
        { wave: 'noise', freq: 6400, toFreq: 3600, at: 0.14, duration: 0.09, gain: 0.24, q: 2.2 },
        { wave: 'noise', freq: 9200, toFreq: 5200, at: 0.21, duration: 0.12, gain: 0.18, q: 3 },
      ]
    case 'freeze':
      // Cristal: campanilla muy aguda + siseo helado.
      return [
        { wave: 'sine', freq: 1980, toFreq: 2400, at: 0, duration: 0.32, gain: 0.24 },
        { wave: 'sine', freq: 2970, at: 0.04, duration: 0.26, gain: 0.14 },
        { wave: 'noise', freq: 6000, toFreq: 3000, at: 0, duration: 0.34, gain: 0.2, q: 3 },
      ]
    case 'shield':
      return [
        { wave: 'sine', freq: 300, toFreq: 450, at: 0, duration: 0.3, gain: 0.34, attack: 0.05 },
        { wave: 'triangle', freq: 600, toFreq: 900, at: 0.04, duration: 0.26, gain: 0.18, attack: 0.05 },
      ]
    case 'reveal':
      return [
        { wave: 'sine', freq: 780, toFreq: 1170, at: 0, duration: 0.24, gain: 0.26, attack: 0.02 },
        { wave: 'noise', freq: 5200, toFreq: 2600, at: 0, duration: 0.2, gain: 0.16, q: 2.2 },
      ]
    case 'spotlight':
      // Carta en grande: golpe grave que abre espacio y un brillo que sube,
      // como un telón. Más largo que 'reveal' porque la presentación dura 5 s
      // y un pitido corto sonaba a error de interfaz.
      return [
        { wave: 'sine', freq: 70, toFreq: 48, at: 0, duration: 0.6, gain: 0.55 },
        { wave: 'noise', freq: 600, toFreq: 2400, at: 0, duration: 0.5, gain: 0.22, q: 0.9, attack: 0.08 },
        { wave: 'sine', freq: step(440, 7), toFreq: step(440, 12), at: 0.12, duration: 0.7, gain: 0.18, attack: 0.12 },
        { wave: 'triangle', freq: step(880, 7), at: 0.3, duration: 0.6, gain: 0.1, attack: 0.05 },
      ]
    case 'land':
      // Aterrizaje: el sub-grave es el peso; el ruido corto, la losa.
      return [
        { wave: 'sine', freq: 95, toFreq: 38, at: 0, duration: 0.32, gain: 0.7 },
        { wave: 'noise', freq: 500, toFreq: 140, at: 0, duration: 0.26, gain: 0.4, q: 0.6 },
      ]
    case 'trait':
      // Habilidad que actúa: dos notas brillantes en quinta, cortas, para que
      // se distingan del golpe que las acompaña.
      return [
        { wave: 'triangle', freq: step(660, 0), at: 0, duration: 0.18, gain: 0.24, attack: 0.005 },
        { wave: 'triangle', freq: step(660, 7), at: 0.07, duration: 0.24, gain: 0.22, attack: 0.005 },
        { wave: 'noise', freq: 7000, toFreq: 4000, at: 0, duration: 0.14, gain: 0.1, q: 3 },
      ]
    case 'turn':
      // Dos notas de aviso, como una campana de sala.
      return [
        { wave: 'triangle', freq: 494, at: 0, duration: 0.3, gain: 0.3, attack: 0.01 },
        { wave: 'triangle', freq: 659, at: 0.13, duration: 0.34, gain: 0.28, attack: 0.01 },
      ]
    case 'your-call':
      // «Te toca» con el juego en segundo plano: tres notas de campana, sin
      // sustos. Se oye a lo lejos y se distingue del cambio de turno normal.
      return [0, 7, 12].map((semitones, index) => ({
        wave: 'sine' as const, freq: step(523, semitones), at: index * 0.19, duration: 0.5, gain: 0.26 - index * 0.04, attack: 0.02,
      }))
    case 'victory': {
      // Sintonía de victoria: arpegio mayor que sube y se abre en un acorde
      // con bajo y un destello agudo. Cabe en un segundo y medio.
      const root = 392
      const melody = [0, 5, 9, 12].map((semitones, index) => ({
        wave: 'triangle' as const, freq: step(root, semitones), at: index * 0.1, duration: 0.24, gain: 0.28, attack: 0.012,
      }))
      const chord = [5, 9, 12].map((semitones) => ({
        wave: 'triangle' as const, freq: step(root, semitones), at: 0.42, duration: 1.05, gain: 0.14, attack: 0.03,
      }))
      return [
        ...melody,
        ...chord,
        { wave: 'sine', freq: step(root, -19), at: 0.42, duration: 1, gain: 0.22, attack: 0.02 },
        { wave: 'sine', freq: step(root, 24), toFreq: step(root, 29), at: 0.42, duration: 0.35, gain: 0.08, attack: 0.01 },
      ]
    }
    case 'defeat': {
      // Sintonía de derrota: caída menor que se posa en un acorde grave con
      // un zumbido de fondo. Misma duración que la victoria, color opuesto.
      const root = 262
      const melody = [3, 0, -4].map((semitones, index) => ({
        wave: 'sawtooth' as const, freq: step(root, semitones), at: index * 0.2, duration: 0.32, gain: 0.2, attack: 0.03,
      }))
      const chord = [-12, -9, -5].map((semitones) => ({
        wave: 'triangle' as const, freq: step(root, semitones), at: 0.62, duration: 0.85, gain: 0.13, attack: 0.05,
      }))
      return [
        ...melody,
        ...chord,
        { wave: 'sawtooth', freq: step(root, -24), at: 0.62, duration: 0.85, gain: 0.12, attack: 0.08 },
      ]
    }
    case 'ui-select':
      // Dos notas de campanilla en quinta (La y Mi, del tono del menú) con un
      // brillo encima: confirma sin sonar a pitido de máquina.
      return [
        { wave: 'triangle', freq: 880, at: 0, duration: 0.32, gain: 0.2, attack: 0.004 },
        { wave: 'sine', freq: 1318.5, at: 0.07, duration: 0.42, gain: 0.17, attack: 0.004 },
        { wave: 'sine', freq: 2637, at: 0.07, duration: 0.22, gain: 0.05, attack: 0.002 },
        { wave: 'noise', freq: 5200, toFreq: 2600, at: 0, duration: 0.05, gain: 0.07, q: 0.8 },
      ]
    case 'ui-hover':
      return [{ wave: 'sine', freq: 1760, toFreq: 1975, at: 0, duration: 0.05, gain: 0.045, attack: 0.003 }]
    case 'ui-card-hover':
      return [{ wave: 'noise', freq: 4200, toFreq: 2600, at: 0, duration: 0.045, gain: 0.06, q: 1.8 }]
    case 'ai-turn-end':
      return [
        { wave: 'triangle', freq: 587.33, at: 0, duration: 0.18, gain: 0.18, attack: 0.006 },
        { wave: 'sine', freq: 880, at: 0.09, duration: 0.28, gain: 0.2, attack: 0.006 },
      ]
    case 'achievement':
      return [
        { wave: 'triangle', freq: 523.25, at: 0, duration: 0.22, gain: 0.22, attack: 0.008 },
        { wave: 'triangle', freq: 659.25, at: 0.08, duration: 0.24, gain: 0.22, attack: 0.008 },
        { wave: 'sine', freq: 783.99, at: 0.16, duration: 0.35, gain: 0.24, attack: 0.01 },
        { wave: 'sine', freq: 1046.5, at: 0.24, duration: 0.45, gain: 0.2, attack: 0.01 },
      ]
    case 'draw-rare':
      return [
        { wave: 'noise', freq: 3400, toFreq: 1600, at: 0, duration: 0.14, gain: 0.4, q: 1.4 },
        { wave: 'sine', freq: 740, toFreq: 1110, at: 0.03, duration: 0.2, gain: 0.22 },
      ]
    case 'draw-mythic':
      return [
        { wave: 'noise', freq: 3800, toFreq: 1900, at: 0, duration: 0.16, gain: 0.45, q: 1.5 },
        { wave: 'sine', freq: 880, at: 0.02, duration: 0.24, gain: 0.22 },
        { wave: 'sine', freq: 1318.5, at: 0.09, duration: 0.34, gain: 0.24 },
      ]
    case 'trait-pierce':
      return [
        { wave: 'noise', freq: 1200, toFreq: 5200, at: 0, duration: 0.2, gain: 0.3, q: 2.2 },
        { wave: 'triangle', freq: 440, toFreq: 1320, at: 0.02, duration: 0.2, gain: 0.2, attack: 0.004 },
      ]
    case 'trait-lifelink':
      // Dos latidos y un suspiro que sube: la vida vuelve a casa.
      return [
        { wave: 'sine', freq: 74, toFreq: 46, at: 0, duration: 0.18, gain: 0.7, attack: 0.008 },
        { wave: 'sine', freq: 68, toFreq: 42, at: 0.2, duration: 0.22, gain: 0.55, attack: 0.008 },
        { wave: 'sine', freq: 523.25, toFreq: 659.25, at: 0.24, duration: 0.5, gain: 0.16, attack: 0.09 },
        { wave: 'sine', freq: 783.99, at: 0.36, duration: 0.5, gain: 0.11, attack: 0.09 },
      ]
    case 'trait-stun':
      // Campanillas que no se ponen de acuerdo en el tono: la cabeza da vueltas.
      return [0, 1, 2, 3].map((index) => ({
        wave: 'triangle' as const, freq: index % 2 === 0 ? 1318.5 : 1244.5, at: index * 0.09, duration: 0.3, gain: 0.17 - index * 0.03, attack: 0.003,
      }))
    case 'trait-shield':
      return [
        { wave: 'sine', freq: 392, toFreq: 370, at: 0, duration: 0.42, gain: 0.24, attack: 0.003 },
        { wave: 'sine', freq: 1046.5, at: 0.01, duration: 0.3, gain: 0.12, attack: 0.003 },
      ]
    case 'finale-heart':
      // Un latido oído desde dentro: dos golpes sordos, sin nada agudo.
      return [
        { wave: 'sine', freq: 62, toFreq: 41, at: 0, duration: 0.24, gain: 0.62, attack: 0.012 },
        { wave: 'sine', freq: 52, toFreq: 36, at: 0.2, duration: 0.3, gain: 0.46, attack: 0.014 },
      ]
    case 'finale-fade':
      // Una luz que se va: la misma nota en tres alturas, cada vez más lejos.
      return [
        { wave: 'sine', freq: 392, toFreq: 330, at: 0, duration: 1.5, gain: 0.15, attack: 0.2 },
        { wave: 'sine', freq: 262, toFreq: 220, at: 0.35, duration: 1.7, gain: 0.15, attack: 0.28 },
        { wave: 'sine', freq: 131, toFreq: 98, at: 0.7, duration: 2, gain: 0.2, attack: 0.35 },
      ]
    // Sin su grabación una criatura calla: un oscilador no sabe rugir.
    case 'cry-beast':
    case 'cry-giant':
    case 'cry-flyer':
    case 'cry-spirit':
    case 'cry-plant':
    case 'cry-goblin':
    case 'cry-soldier':
    case 'cry-machine':
      return []
    case 'shuffle':
      return [0, 1, 2, 3, 4].map((index) => ({ wave: 'noise' as const, freq: 3600 - index * 240, toFreq: 1700, at: index * 0.09, duration: 0.09, gain: 0.3, q: 1.4 }))
    case 'gate':
      // La losa cede y entra el aire del campo.
      return [
        { wave: 'sine', freq: 82, toFreq: 41, at: 0, duration: 0.6, gain: 0.6, attack: 0.02 },
        { wave: 'noise', freq: 260, toFreq: 2600, at: 0.05, duration: 0.8, gain: 0.26, attack: 0.18, q: 0.7 },
        { wave: 'sine', freq: 587.33, toFreq: 880, at: 0.12, duration: 0.7, gain: 0.1, attack: 0.16 },
      ]
    case 'rank-up':
      return [
        ...[0, 4, 7, 12, 16].map((semitones, index) => ({
          wave: 'triangle' as const, freq: step(349.23, semitones), at: index * 0.085, duration: 0.3, gain: 0.22, attack: 0.008,
        })),
        ...[0, 7, 12, 16].map((semitones) => ({ wave: 'sine' as const, freq: step(349.23, semitones), at: 0.46, duration: 1, gain: 0.14, attack: 0.04 })),
        { wave: 'sine', freq: step(349.23, -12), at: 0.46, duration: 1, gain: 0.24, attack: 0.02 },
      ]
    case 'tower-floor':
      // Una campana de torre: los parciales de una campana no son armónicos.
      return [
        { wave: 'sine', freq: 146.83, at: 0, duration: 1.45, gain: 0.4, attack: 0.004 },
        { wave: 'sine', freq: 293.66, at: 0, duration: 1.3, gain: 0.26, attack: 0.004 },
        { wave: 'sine', freq: 352.4, at: 0, duration: 1.05, gain: 0.2, attack: 0.004 },
        { wave: 'sine', freq: 440, at: 0, duration: 0.8, gain: 0.13, attack: 0.004 },
        { wave: 'sine', freq: 587.33, at: 0, duration: 0.6, gain: 0.13, attack: 0.004 },
      ]
    case 'ui':
    default:
      return [{ wave: 'sine', freq: 640, toFreq: 820, at: 0, duration: 0.07, gain: 0.22 }]
  }
}

/** Duración total de una señal, para saber cuánto tarda en apagarse. */
export const cueDuration = (cue: SoundCue): number =>
  voicesForCue(cue).reduce((longest, voice) => Math.max(longest, voice.at + voice.duration), 0)

// ── Motor ────────────────────────────────────────────────────────────────────

interface Engine {
  context: AudioContext
  /** Bus de efectos: señales cortas de acción. */
  sfx: GainNode
  /** Bus de música: la capa ambiental de fondo. */
  music: GainNode
  /** Todo lo que sale por los altavoces, ya mezclado: de aquí se graba. */
  out: AudioNode
  /** Atenuador de la música tras el volumen del usuario, para silencios dramáticos. */
  duck: GainNode
  /** Envío compartido a la reverberación. */
  reverb: GainNode
  /** Lo que cambia con el sonido de noche (G42). */
  bass: BiquadFilterNode
  limiter: DynamicsCompressorNode
  output: GainNode
}

let engine: Engine | null = null
let mix = { master: 0.75, effects: 0.7, music: 0.35, muted: false, night: false }

/**
 * Genera una respuesta de impulso (sala mediana) por ruido decaído: da cuerpo a
 * las señales sin cargar ningún archivo de audio externo.
 */
const buildImpulse = (context: AudioContext, seconds = 1.6, decay = 3): AudioBuffer => {
  const length = Math.max(1, Math.floor(context.sampleRate * seconds))
  const impulse = context.createBuffer(2, length, context.sampleRate)
  for (let channel = 0; channel < 2; channel += 1) {
    const data = impulse.getChannelData(channel)
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay)
    }
  }
  return impulse
}

/** En cuanto el navegador tenga un hueco; donde no sepa avisar, en el siguiente turno. */
const whenIdle = (work: () => void): void => {
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(work, { timeout: 1200 })
  else window.setTimeout(work, 0)
}

/**
 * Un ÚNICO AudioContext para toda la sesión. La versión anterior creaba uno por
 * sonido: los navegadores limitan cuántos contextos simultáneos admiten (Chrome
 * corta sobre los 6) y abrirlos cuesta milisegundos de hilo principal, así que
 * en una animación con varios eventos seguidos empezaban a fallar sonidos.
 */
const getEngine = (): Engine | null => {
  if (engine) return engine
  if (typeof window === 'undefined') return null
  const AudioContextClass = window.AudioContext
  if (!AudioContextClass) return null
  try {
    const context = new AudioContextClass()
    const master = context.createGain()
    master.gain.value = 1
    // El compresor evita que un golpe y una fanfarria simultáneos saturen.
    const limiter = context.createDynamicsCompressor()
    limiter.attack.value = 0.003
    const bass = context.createBiquadFilter()
    bass.type = 'lowshelf'
    bass.frequency.value = 170
    const output = context.createGain()
    master.connect(bass).connect(limiter).connect(output).connect(context.destination)

    const sfx = context.createGain()
    const music = context.createGain()
    sfx.connect(master)
    // La música pasa por un atenuador propio: applyMix fija el volumen del
    // usuario en `music` y los silencios dramáticos se programan aquí sin pisarlo.
    const duck = context.createGain()
    music.connect(duck)
    duck.connect(master)

    const reverb = context.createGain()
    reverb.gain.value = 0.22
    const convolver = context.createConvolver()
    reverb.connect(convolver).connect(master)
    // El eco son 150.000 cuentas: en un rato libre, que lo primero que suene no lo echa de menos.
    whenIdle(() => { convolver.buffer = buildImpulse(context) })

    engine = { context, sfx, music, out: output, duck, reverb, bass, limiter, output }
    applyMix()
    void preloadSamples(context)
    return engine
  } catch {
    return null
  }
}

/** Un archivo de sonido vacío: cabecera WAV y una sola muestra a cero. */
const SILENCE = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA=='

/**
 * Que el navegador encienda los altavoces por su cuenta. El primer
 * `new AudioContext()` de la sesión espera parado a que el sistema le conteste:
 * 400–490 ms con la pantalla congelada, justo en el primer clic. Una etiqueta de
 * audio pide lo mismo sin esperar a nadie, y detrás de ella el contexto sale en
 * unos 50 ms (medido el 2 ene. 2027; elegir la frecuencia, `sinkId: none` o un
 * contexto fuera de línea no ahorraban nada).
 */
const warmSpeakers = async (): Promise<void> => {
  if (typeof Audio !== 'function') return
  const silence = new Audio(SILENCE)
  silence.muted = true
  // Hay navegadores que no contestan nunca si no dejan sonar: no se les espera más de la cuenta.
  await Promise.race([Promise.resolve(silence.play()).catch(() => undefined), new Promise<void>((resolve) => { window.setTimeout(resolve, 1500) })])
}

let preparing: Promise<void> | null = null

/** Deja el motor montado sin parar la pantalla. Se puede llamar las veces que haga falta. */
export const prepareAudio = (): Promise<void> => {
  if (engine || typeof window === 'undefined' || !window.AudioContext) return Promise.resolve()
  preparing ??= warmSpeakers().catch(() => undefined)
    .then(() => new Promise<void>((resolve) => { whenIdle(() => { getEngine(); resolve() }) }))
    .finally(() => { preparing = null })
  return preparing
}

/** Hace `work` cuando el motor esté montado: ya mismo si lo está. Devuelve cómo arrepentirse. */
export const whenAudioReady = (work: () => void): (() => void) => {
  let wanted = true
  if (engine) work()
  else void prepareAudio().then(() => { if (wanted) work() })
  return () => { wanted = false }
}

const applyMix = (): void => {
  if (!engine) return
  const master = mix.muted ? 0 : Math.max(0, Math.min(1, mix.master))
  engine.sfx.gain.value = master * Math.max(0, Math.min(1, mix.effects))
  engine.music.gain.value = master * Math.max(0, Math.min(1, mix.music))
  const loudness = LOUDNESS[mix.night ? 'night' : 'day']
  engine.limiter.threshold.value = loudness.threshold
  engine.limiter.ratio.value = loudness.ratio
  engine.limiter.release.value = loudness.release
  engine.bass.gain.value = loudness.bass
  engine.output.gain.value = loudness.output
}

/**
 * Fija la mezcla desde las preferencias del usuario. Se aplica en caliente: al
 * mover un deslizador durante la partida, la música de fondo cambia de volumen
 * sin cortarse.
 */
export const setAudioMix = (next: Partial<typeof mix>): void => {
  mix = { ...mix, ...next }
  applyMix()
}

/**
 * Silencio dramático (V92): antes del golpe decisivo la música cae casi a cero
 * y vuelve poco a poco tras `holdSeconds`. Los efectos no se tocan: el impacto
 * suena en el silencio.
 */
export const duckMusic = (holdSeconds: number): void => {
  // Mejora 95: mirar el silencio ANTES de pedir el motor. Crear el
  // AudioContext y su reverb es síncrono y costaba ~400 ms justo en el golpe
  // final de una partida silenciada (medido en e2e/medir-efectos.spec.ts).
  if (mix.muted) return
  const active = getEngine()
  if (!active) return
  const { gain } = active.duck
  const now = active.context.currentTime
  gain.cancelScheduledValues(now)
  gain.setTargetAtTime(0.06, now, 0.08)
  gain.setTargetAtTime(1, now + Math.max(0.2, holdSeconds), 0.45)
}

/**
 * El sonido del juego como pista grabable (G39). Se graba la mezcla ya hecha:
 * lo que se oye es lo que queda en el vídeo, también si está todo en silencio.
 */
export const tapAudio = (): { readonly stream: MediaStream; readonly close: () => void } | undefined => {
  const active = getEngine()
  if (!active) return undefined
  const tap = active.context.createMediaStreamDestination()
  active.out.connect(tap)
  return { stream: tap.stream, close: () => active.out.disconnect(tap) }
}

/**
 * Los navegadores arrancan el AudioContext suspendido hasta que hay un gesto
 * real del usuario. Llamar a esto desde cualquier clic lo despierta.
 */
export const resumeAudio = (): void => {
  // En silencio no hay nada que despertar, y montar el motor cuesta: se hará si algún día se quita.
  if (mix.muted) return
  // Si todavía se está montando, se espera: pedirlo aquí volvería a parar la pantalla en el primer clic.
  whenAudioReady(() => { if (engine?.context.state === 'suspended') void engine.context.resume() })
}

const renderVoice = (active: Engine, voice: Voice, startAt: number, level: number, output: AudioNode = active.sfx): void => {
  const { context } = active
  const begin = startAt + voice.at
  const end = begin + voice.duration
  const gain = context.createGain()
  const peak = Math.max(0.0001, voice.gain * level * 0.5)
  const attack = voice.attack ?? 0.004
  gain.gain.setValueAtTime(0.0001, begin)
  gain.gain.exponentialRampToValueAtTime(peak, begin + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, end)
  gain.connect(output)
  gain.connect(active.reverb)

  if (voice.wave === 'noise') {
    const length = Math.max(1, Math.floor(context.sampleRate * voice.duration))
    const buffer = context.createBuffer(1, length, context.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1
    const source = context.createBufferSource()
    source.buffer = buffer
    const filter = context.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = voice.q ?? 1
    filter.frequency.setValueAtTime(voice.freq, begin)
    if (voice.toFreq) filter.frequency.exponentialRampToValueAtTime(Math.max(40, voice.toFreq), end)
    source.connect(filter).connect(gain)
    source.start(begin)
    source.stop(end)
    return
  }

  const oscillator = context.createOscillator()
  oscillator.type = voice.wave
  oscillator.frequency.setValueAtTime(voice.freq, begin)
  if (voice.toFreq) oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, voice.toFreq), end)
  oscillator.connect(gain)
  oscillator.start(begin)
  oscillator.stop(end)
}

/**
 * Reproduce una señal del juego. Ya no recibe volumen: la mezcla del usuario
 * (general / efectos / silencio) vive en los buses del motor y se aplica en
 * caliente, así que cada punto de llamada solo dice QUÉ suena, no cuánto.
 */
const HIT_CUES: ReadonlySet<SoundCue> = new Set(['impact', 'destroy', 'attack', 'attack-slash', 'attack-claw', 'attack-bite', 'attack-gore', 'attack-peck', 'attack-sting', 'attack-crush', 'attack-shot', 'land'])

/**
 * `pan` (−1 izquierda … +1 derecha) sitúa el sonido en el lado del tablero
 * donde ocurre (V91). Se aplica solo a la señal directa: la reverberación
 * sigue centrada para que la sala no salte de un lado a otro.
 */
/** F64: rótulos breves para señales tácticas relevantes en subtítulos opcionales. */
export const SOUND_CAPTION_LABELS: Partial<Record<SoundCue, string>> = {
  summon: 'Unidad invocada',
  spell: 'Hechizo lanzado',
  impact: 'Impacto en combate',
  thunder: 'Golpe contundente',
  destroy: 'Unidad caída',
  freeze: 'Escarcha aplicada',
  shield: 'Escudo activado',
  turn: 'Cambio de turno',
  'ai-turn-end': 'Tu turno comienza',
  'your-call': 'Te toca jugar',
  victory: 'Victoria',
  defeat: 'Derrota',
  achievement: 'Logro desbloqueado',
  'trait-pierce': 'Perforar atraviesa',
  'trait-lifelink': 'Vínculo vital cura',
  'trait-stun': 'Unidad aturdida',
  'trait-shield': 'El escudo aguanta',
  shuffle: 'Se baraja el mazo',
  'rank-up': 'Nuevo rango',
  'tower-floor': 'Piso superado',
}

type CaptionListener = (label: string) => void
const captionListeners = new Set<CaptionListener>()

export const subscribeSoundCaptions = (listener: CaptionListener): (() => void) => {
  captionListeners.add(listener)
  return () => captionListeners.delete(listener)
}

/** `stretch` alarga la señal entera: lo que suena mientras dura una escena va con el ritmo que tenga elegido quien juega. */
export function playSynthCue(cue: SoundCue, faction?: FactionId, pan = 0, stretch = 1): void {
  const caption = SOUND_CAPTION_LABELS[cue]
  if (caption) {
    for (const listener of captionListeners) listener(caption)
  }
  if (mix.muted) return
  const active = getEngine()
  if (!active) return
  if (active.context.state === 'suspended') void active.context.resume()
  const startAt = active.context.currentTime + 0.005
  // Los golpes llevan una variación de tono de ±5 %: diez impactos seguidos
  // con exactamente la misma onda suenan a máquina; con la variación, a pelea.
  const detune = HIT_CUES.has(cue) ? 0.95 + Math.random() * 0.1 : 1
  let output: AudioNode = active.sfx
  if (pan !== 0 && typeof active.context.createStereoPanner === 'function') {
    const panner = active.context.createStereoPanner()
    panner.pan.value = Math.max(-1, Math.min(1, pan))
    panner.connect(active.sfx)
    output = panner
  }
  // Golpes, pasos y estados suenan con grabaciones (audioSamples.ts); el
  // sintetizador queda debajo, muy bajo, solo para dar el timbre de la facción.
  const sampled = playSampleCue(active.context, cue, output, active.reverb, startAt)
  // Las fanfarrias grabadas ya son una melodía: la sintetizada debajo
  // chocaría con ella, así que solo suena si la grabación no está.
  if (sampled && (cue === 'victory' || cue === 'defeat')) return
  const level = sampled ? 0.22 : 1
  for (const voice of factionVoices(voicesForCue(cue), faction)) {
    const timed = stretch === 1 ? voice : { ...voice, at: voice.at * stretch, duration: voice.duration * stretch, attack: voice.attack && voice.attack * stretch }
    renderVoice(active, detune === 1 ? timed : { ...timed, freq: voice.freq * detune, toFreq: voice.toFreq && voice.toFreq * detune }, startAt, level, output)
  }
}

/**
 * Toca un sonido suelto que se carga al pedirlo (las llamadas de los
 * comandantes). Devuelve cómo callarlo: al saltarse la presentación no debe
 * quedar sonando encima de la mano inicial.
 */
export const playSample = (file: string, gain: number, delay = 0, pan = 0): (() => void) => {
  if (mix.muted) return () => undefined
  const active = getEngine()
  if (!active) return () => undefined
  if (active.context.state === 'suspended') void active.context.resume()
  const due = active.context.currentTime + delay
  let silence: () => void = () => undefined
  let cancelled = false
  void loadSample(active.context, file).then((buffer) => {
    if (!buffer || cancelled) return
    const { context } = active
    const source = context.createBufferSource()
    source.buffer = buffer
    const level = context.createGain()
    level.gain.value = gain
    let out: AudioNode = level
    if (pan && typeof context.createStereoPanner === 'function') {
      const panner = context.createStereoPanner()
      panner.pan.value = pan
      out = level.connect(panner)
    }
    source.connect(level)
    out.connect(active.sfx)
    source.start(Math.max(due, context.currentTime))
    silence = () => {
      level.gain.cancelScheduledValues(context.currentTime)
      level.gain.setTargetAtTime(0, context.currentTime, 0.12)
      try { source.stop(context.currentTime + 0.8) } catch { /* Ya había terminado. */ }
    }
  })
  return () => { cancelled = true; silence() }
}

// ── Ambiente ─────────────────────────────────────────────────────────────────

export type MusicTheme = 'aether-citadel' | 'sanctuary' | 'caldera' | 'duna' | 'fimbul' | 'grove' | 'shore' | 'foundry' | 'jade-court' | 'wheel-ghat' | 'menu'

/**
 * Perfil sonoro de cada sitio. No es música: es el AMBIENTE del lugar, tres
 * capas que suenan a la vez.
 *
 * - `air`: lecho de ruido en bucle, filtrado y con el corte respirando muy
 *   despacio — el viento de la ciudadela, el aire quieto del santuario, el
 *   rugido sordo de la caldera.
 * - `drone`: dos o tres notas larguísimas, muy graves y ligeramente
 *   desafinadas entre sí, que dan tono y profundidad sin melodía que se pegue.
 * - `detail`: sucesos sueltos y espaciados (una gota, una chispa, una
 *   campanilla) que llegan a intervalos irregulares para que el sitio parezca
 *   vivo y no un bucle.
 *
 * La versión anterior encadenaba acordes de pad y sonaba a órgano de juguete:
 * en un juego de tablero la capa de fondo tiene que poder ignorarse mientras
 * se piensa la jugada.
 */
export interface AmbienceDetail {
  kind: 'chime' | 'drip' | 'ember' | 'sandgust' | 'icecrack' | 'bird' | 'hoof' | 'stomp' | 'bell' | 'bubble' | 'anvil' | 'creak' | 'whisper' | 'howl'
  /** Separación mínima y máxima entre sucesos, en segundos. */
  everyMin: number
  everyMax: number
  gain: number
}

interface AmbienceProfile {
  air: {
    /** Espectro del lecho: 'brown' pesa hacia los graves, 'pink' es más neutro. */
    color: 'brown' | 'pink'
    /** Corte del pasa-bajos, en Hz, y cuánto respira arriba y abajo. */
    cutoff: number
    sweep: number
    /** Ciclos por segundo de esa respiración: siempre muy por debajo de 1. */
    breath: number
    gain: number
  }
  drone: {
    /** Fundamental en Hz y los intervalos (en semitonos) que se apilan encima. */
    root: number
    intervals: readonly number[]
    wave: OscillatorType
    gain: number
    /** Desafinado entre las voces, en cents: da el batido lento característico. */
    detune: number
  }
  detail: AmbienceDetail
  /**
   * Mejora 244: segunda fuente de sucesos, propia del escenario (pájaros,
   * cascos, campanas, el crujir de un barco...). Corre con su propio reloj,
   * así que se cruza con la primera sin seguir ningún patrón.
   */
  extra?: AmbienceDetail
  /**
   * `motif`: la MÚSICA propiamente dicha, que antes no existía. Las tres capas
   * anteriores dan ambiente pero ningún sitio tenía tema propio.
   *
   * No es una melodía compuesta ni un bucle: es un paseo aleatorio por los
   * grados de una escala, en frases cortas separadas por silencios largos. Esa
   * decisión es deliberada — esto suena debajo de una partida que dura media
   * hora, y cualquier melodía cerrada se aprende de memoria a la tercera vuelta
   * y acaba molestando. Al no repetirse nunca igual, se puede ignorar mientras
   * se piensa la jugada, que es lo que tiene que hacer la música de un juego de
   * tablero.
   *
   * Lo que de verdad distingue un sitio de otro no son las notas sino el MODO
   * (`scale`), el registro (`root`) y el timbre: la Caldera va en frigio
   * dominante con sierra filtrada y la Ciudadela en pentatónica mayor con
   * triangular abierta, y se reconocen aunque el paseo sea el mismo algoritmo.
   */
  motif: {
    /** Fundamental, en Hz: fija el registro del sitio. */
    root: number
    /** Grados disponibles en semitonos. Es el modo, y es lo que da el carácter. */
    scale: readonly number[]
    wave: OscillatorType
    /** Corte del pasa-bajos de cada nota: cierra o abre el timbre. */
    tone: number
    /** Duración de la nota y separación entre notas de una misma frase. */
    note: number
    step: number
    /** Notas por frase: mínimo y máximo. */
    phrase: readonly [number, number]
    /** Silencio entre frases, en segundos. Es lo que la hace ignorable. */
    rest: readonly [number, number]
    gain: number
    /** Segunda voz en semitonos sobre la nota (0 = a una sola voz). */
    harmony: number
  }
  /**
   * Acordes lentos de fondo. Solo para el menú: en la batalla se descartaron
   * porque sonaban a órgano de juguete bajo una partida de media hora. En la
   * portada, en cambio, el tema de quintas sueltas callaba hasta medio minuto
   * y la pantalla parecía muda. Cada acorde entra y sale con fundidos largos
   * y se solapa con el siguiente, así que no se oyen cortes.
   */
  pad?: {
    /** Nota de referencia en Hz; los acordes van en semitonos sobre ella. */
    root: number
    chords: readonly (readonly number[])[]
    /** Lo que dura cada acorde antes de dar paso al siguiente. */
    seconds: number
    gain: number
    /** Pasa-bajos del acorde: por debajo de ~1 kHz suena a cuerda lejana. */
    cutoff: number
  }
  /**
   * El eco del sitio. Una cueva cerrada devuelve el sonido, un desierto
   * abierto no devuelve nada y un bosque lo absorbe entre las hojas: es la
   * pista más fuerte de dónde está uno, y hasta ahora las seis escenas
   * compartían exactamente la misma sala.
   */
  echo: { time: number; feedback: number; mix: number }
}

type MotifVoice = Pick<AmbienceProfile['motif'], 'root' | 'scale' | 'wave' | 'tone' | 'harmony'>

const MODES = {
  ionian: [0, 2, 4, 5, 7, 9, 11, 12],
  dorian: [0, 2, 3, 5, 7, 9, 10, 12],
  lydian: [0, 2, 4, 6, 7, 9, 11, 12],
  mixolydian: [0, 2, 4, 5, 7, 9, 10, 12],
  aeolian: [0, 2, 3, 5, 7, 8, 10, 12],
  harmonicMinor: [0, 2, 3, 5, 7, 8, 11, 12],
  phrygianDominant: [0, 1, 4, 5, 7, 8, 10, 12],
  doubleHarmonic: [0, 1, 4, 5, 7, 8, 11, 12],
  hungarianMinor: [0, 2, 3, 6, 7, 8, 11, 12],
  wholeTone: [0, 2, 4, 6, 8, 10, 12],
  octatonic: [0, 1, 3, 4, 6, 7, 9, 10, 12],
  pentatonicMajor: [0, 2, 4, 7, 9, 12],
  pentatonicMinor: [0, 3, 5, 7, 10, 12],
  inSen: [0, 1, 5, 7, 10, 12],
} as const

const voice = (scale: keyof typeof MODES, root: number, wave: OscillatorType, tone: number, harmony: number): MotifVoice =>
  ({ scale: MODES[scale], root, wave, tone, harmony })

/**
 * Mejora 108 · tema propio de cada facción. El motivo (la parte musical)
 * pasa a depender de la facción con la que juegas: su modo, su registro, su
 * timbre y su segunda voz. El escenario conserva su ambiente (aire, bordón,
 * detalles y eco) y el ritmo de las frases. Así Furia suena en frigio
 * dominante con sierra grave, Arcano en lidio con seno agudo y los Orcos en
 * pentatónica menor muy grave, aunque jueguen en el mismo sitio.
 */
export const FACTION_MOTIF: Readonly<Record<FactionId, MotifVoice>> = {
  fury: voice('phrygianDominant', 196, 'sawtooth', 1400, 0),
  arcane: voice('lydian', 392, 'sine', 2600, 12),
  nature: voice('pentatonicMajor', 330, 'triangle', 1800, 7),
  order: voice('ionian', 294, 'triangle', 2200, 12),
  shadow: voice('harmonicMinor', 220, 'sine', 1200, 0),
  void: voice('wholeTone', 247, 'sine', 1600, 6),
  duna: voice('doubleHarmonic', 262, 'sawtooth', 1500, 0),
  fimbul: voice('aeolian', 349, 'sine', 2400, 12),
  samsara: voice('mixolydian', 277, 'triangle', 1700, 7),
  jade: voice('pentatonicMajor', 440, 'sine', 2600, 12),
  olimpo: voice('dorian', 330, 'triangle', 2000, 7),
  sol: voice('lydian', 294, 'triangle', 2400, 7),
  bestiario: voice('pentatonicMinor', 165, 'sawtooth', 1100, 0),
  plaga: voice('hungarianMinor', 208, 'square', 900, 0),
  marea: voice('dorian', 262, 'sine', 1800, 12),
  forja: voice('mixolydian', 196, 'square', 1200, 0),
  goblins: voice('octatonic', 370, 'square', 1600, 0),
  tercios: voice('phrygianDominant', 247, 'triangle', 1800, 7),
  kalevala: voice('aeolian', 294, 'triangle', 2000, 7),
  orcos: voice('pentatonicMinor', 147, 'sawtooth', 900, 0),
  corsarios: voice('dorian', 220, 'sawtooth', 1500, 0),
  hongos: voice('wholeTone', 311, 'triangle', 1900, 12),
  enanos: voice('aeolian', 175, 'square', 1000, 7),
  centauros: voice('mixolydian', 330, 'triangle', 2200, 7),
  minotauros: voice('harmonicMinor', 185, 'sawtooth', 1200, 0),
  colosos: voice('inSen', 131, 'sine', 900, 7),
  alba: voice('ionian', 330, 'triangle', 2300, 12),
  grillete: voice('hungarianMinor', 196, 'sawtooth', 1100, 0),

  genios: voice('lydian', 349, 'sine', 2400, 10),
  licantropos: voice('harmonicMinor', 196, 'triangle', 1500, 8),
}

type ScenarioAmbience = {
  readonly air?: Partial<AmbienceProfile['air']>
  readonly echo?: Partial<AmbienceProfile['echo']>
  readonly detail?: AmbienceDetail
  readonly extra: AmbienceDetail
}

/**
 * Mejora 244: retoque sonoro de cada uno de los 26 escenarios. Antes solo
 * había diez ambientes y dieciséis escenarios sonaban igual que otro (el
 * Laberinto, la Llanura, el Valle y la Caverna compartían el bosque). Cada
 * escenario lleva ahora su segunda capa de sucesos y, donde comparte ambiente,
 * su propio aire, eco o suceso principal.
 */
export const SCENARIO_AMBIENCE: Readonly<Record<Exclude<ScenarioId, 'auto'>, ScenarioAmbience>> = {
  // Ambientes propios: solo ganan la segunda capa.
  'aether-citadel': { extra: { kind: 'howl', everyMin: 18, everyMax: 34, gain: 0.07 } },
  sanctuary: { extra: { kind: 'bell', everyMin: 22, everyMax: 40, gain: 0.07 } },
  caldera: { extra: { kind: 'bubble', everyMin: 6, everyMax: 14, gain: 0.08 } },
  duna: { extra: { kind: 'howl', everyMin: 16, everyMax: 30, gain: 0.06 } },
  fimbul: { extra: { kind: 'howl', everyMin: 12, everyMax: 24, gain: 0.08 } },
  grove: { extra: { kind: 'bird', everyMin: 6, everyMax: 15, gain: 0.07 } },
  shore: { extra: { kind: 'creak', everyMin: 14, everyMax: 28, gain: 0.06 } },
  foundry: { extra: { kind: 'anvil', everyMin: 4, everyMax: 10, gain: 0.07 } },
  'jade-court': { extra: { kind: 'bell', everyMin: 20, everyMax: 38, gain: 0.06 } },
  'wheel-ghat': { extra: { kind: 'bell', everyMin: 16, everyMax: 30, gain: 0.06 } },
  // Escenarios que comparten ambiente: aire, eco y sucesos propios.
  // Bastión del Alba: murallas altas, viento y campana de la torre.
  'bastion-alba': { air: { cutoff: 700, gain: 0.15 }, echo: { time: 0.55, feedback: 0.3 }, extra: { kind: 'bell', everyMin: 14, everyMax: 26, gain: 0.08 } },
  // Acrópolis: cumbre abierta, aire claro y aves altas.
  'acropolis-olimpo': { air: { cutoff: 1000, sweep: 520 }, echo: { time: 0.6, feedback: 0.2, mix: 0.18 }, extra: { kind: 'bird', everyMin: 9, everyMax: 20, gain: 0.06 } },
  // Baluarte de los Tercios: campamento en la meseta, cascos de caballería.
  'baluarte-tercios': { detail: { kind: 'sandgust', everyMin: 8, everyMax: 18, gain: 0.1 }, extra: { kind: 'hoof', everyMin: 10, everyMax: 22, gain: 0.08 } },
  // Corte Solar: patio de piedra caliente, campanillas y eco corto.
  'solar-court': { air: { cutoff: 950, sweep: 400 }, echo: { time: 0.38, feedback: 0.28, mix: 0.2 }, detail: { kind: 'chime', everyMin: 8, everyMax: 18, gain: 0.12 }, extra: { kind: 'howl', everyMin: 20, everyMax: 36, gain: 0.05 } },
  // Umbral del Vacío: aire casi quieto y susurros que no vienen de ningún sitio.
  'umbral-vacio': { air: { cutoff: 260, sweep: 90, gain: 0.13 }, echo: { time: 0.9, feedback: 0.4, mix: 0.32 }, detail: { kind: 'whisper', everyMin: 7, everyMax: 15, gain: 0.08 }, extra: { kind: 'icecrack', everyMin: 18, everyMax: 32, gain: 0.06 } },
  // Cripta de la Plaga: humedad, burbujeo de los pozos y alguna campana rota.
  'cripta-plaga': { air: { cutoff: 300, gain: 0.17 }, detail: { kind: 'bubble', everyMin: 4, everyMax: 10, gain: 0.09 }, extra: { kind: 'whisper', everyMin: 14, everyMax: 26, gain: 0.06 } },
  // Bastión Orco: hoguera de campamento y tambores de guerra a lo lejos.
  'bastion-orcos': { air: { cutoff: 260, gain: 0.2 }, echo: { time: 0.45, feedback: 0.25, mix: 0.18 }, extra: { kind: 'stomp', everyMin: 9, everyMax: 18, gain: 0.09 } },
  // Desguace Goblin: chatarra que cruje y golpes de martillo sin ritmo.
  'desguace-goblin': { detail: { kind: 'creak', everyMin: 5, everyMax: 12, gain: 0.07 }, extra: { kind: 'anvil', everyMin: 3, everyMax: 8, gain: 0.06 } },
  // Puerta Profunda: forja enana bajo la montaña, eco de galería.
  'puerta-profunda': { echo: { time: 0.7, feedback: 0.42, mix: 0.34 }, detail: { kind: 'drip', everyMin: 3, everyMax: 8, gain: 0.1 }, extra: { kind: 'anvil', everyMin: 5, everyMax: 12, gain: 0.08 } },
  // Puerto Corsario: maderas del muelle, cabos y gaviotas.
  'puerto-corsarios': { extra: { kind: 'creak', everyMin: 7, everyMax: 15, gain: 0.07 }, detail: { kind: 'bird', everyMin: 10, everyMax: 22, gain: 0.06 } },
  // Lago Kalevala: agua quieta, aire frío y algún crujido del hielo de la orilla.
  'lago-kalevala': { air: { cutoff: 900, breath: 0.035 }, echo: { time: 0.8, feedback: 0.3, mix: 0.24 }, extra: { kind: 'icecrack', everyMin: 16, everyMax: 30, gain: 0.07 } },
  // Caverna del Micelio: cueva húmeda, goteo constante y burbujas de esporas.
  'caverna-micelio': { air: { color: 'brown', cutoff: 320, sweep: 120, gain: 0.17 }, echo: { time: 0.62, feedback: 0.4, mix: 0.32 }, detail: { kind: 'drip', everyMin: 2.5, everyMax: 7, gain: 0.11 }, extra: { kind: 'bubble', everyMin: 7, everyMax: 15, gain: 0.07 } },
  // Llanura de los Centauros: estepa abierta, viento y galope lejano.
  'llanura-centauros': { air: { cutoff: 1250, sweep: 600, gain: 0.18 }, echo: { time: 0.28, feedback: 0.08, mix: 0.06 }, detail: { kind: 'howl', everyMin: 10, everyMax: 20, gain: 0.07 }, extra: { kind: 'hoof', everyMin: 8, everyMax: 18, gain: 0.08 } },
  // Valle de los Colosos: selva prehistórica, aves y pisadas enormes.
  'valle-colosos': { air: { cutoff: 640, gain: 0.2 }, detail: { kind: 'bird', everyMin: 4, everyMax: 10, gain: 0.07 }, extra: { kind: 'stomp', everyMin: 14, everyMax: 28, gain: 0.1 } },
  // Laberinto: pasillos de piedra, eco largo, pasos pesados.
  'laberinto-minotauros': { air: { color: 'brown', cutoff: 360, gain: 0.16 }, echo: { time: 0.58, feedback: 0.4, mix: 0.3 }, detail: { kind: 'drip', everyMin: 5, everyMax: 12, gain: 0.1 }, extra: { kind: 'stomp', everyMin: 12, everyMax: 24, gain: 0.08 } },
  // Barranco de las Bestias: hojas, aves y aullidos lejanos.
  'bestiary-ravine': { echo: { time: 0.48, feedback: 0.28, mix: 0.2 }, detail: { kind: 'bird', everyMin: 5, everyMax: 12, gain: 0.07 }, extra: { kind: 'howl', everyMin: 14, everyMax: 28, gain: 0.06 } },
  // Ciudadela del Alba: viento limpio en la colina y campanillas doradas.
  'ciudadela-alba': { air: { cutoff: 1100, breath: 0.04 }, echo: { time: 0.44, feedback: 0.22, mix: 0.16 }, detail: { kind: 'chime', everyMin: 9, everyMax: 20, gain: 0.08 }, extra: { kind: 'chime', everyMin: 18, everyMax: 34, gain: 0.05 } },
  // Cárcel del Grillete: viento frío entre rejas y crujidos de hierro.
  'corte-de-las-lamparas': {air: {cutoff:650,gain:.13},echo:{time:.7,feedback:.3,mix:.22},detail:{kind:'chime',everyMin:8,everyMax:18,gain:.08},extra:{kind:'whisper',everyMin:18,everyMax:30,gain:.05}},
  'claro-de-la-luna': {air:{cutoff:400,gain:.16},echo:{time:.6,feedback:.25,mix:.18},detail:{kind:'howl',everyMin:14,everyMax:28,gain:.07},extra:{kind:'creak',everyMin:9,everyMax:20,gain:.06}},
  'carcel-grillete': { air: { color: 'brown', cutoff: 340, gain: 0.15 }, echo: { time: 0.72, feedback: 0.36, mix: 0.28 }, detail: { kind: 'creak', everyMin: 6, everyMax: 14, gain: 0.08 }, extra: { kind: 'drip', everyMin: 8, everyMax: 18, gain: 0.06 } },
}

/**
 * Perfil con el que suena una partida: el ambiente del sitio, el retoque del
 * escenario (mejora 244) y, si se sabe, el motivo de la facción.
 */
export const ambienceFor = (theme: MusicTheme, faction?: FactionId, scenario?: ScenarioId): AmbienceProfile => {
  const base = AMBIENCE[theme]
  const local = scenario && scenario !== 'auto' ? SCENARIO_AMBIENCE[scenario] : undefined
  return {
    ...base,
    air: local?.air ? { ...base.air, ...local.air } : base.air,
    echo: local?.echo ? { ...base.echo, ...local.echo } : base.echo,
    detail: local?.detail ?? base.detail,
    ...(local ? { extra: local.extra } : {}),
    motif: faction ? { ...base.motif, ...FACTION_MOTIF[faction] } : base.motif,
  }
}

export const AMBIENCE: Record<MusicTheme, AmbienceProfile> = {
  // Altura y aire libre: viento fino, tono luminoso, campanillas de cristal.
  'aether-citadel': {
    air: { color: 'pink', cutoff: 820, sweep: 420, breath: 0.055, gain: 0.14 },
    drone: { root: 98, intervals: [0, 7, 19], wave: 'triangle', gain: 0.05, detune: 6 },
    detail: { kind: 'chime', everyMin: 7, everyMax: 16, gain: 0.16 },
    // Pentatónica mayor y triangular abierta: aire, altura y nada que estorbe.
    motif: { root: 392, scale: [0, 2, 4, 7, 9, 12], wave: 'triangle', tone: 2200, note: 1.2, step: 0.55, phrase: [3, 5], rest: [7, 14], gain: 0.05, harmony: 12 },
    // Plaza de piedra al aire libre: el eco vuelve pronto y limpio.
    echo: { time: 0.42, feedback: 0.26, mix: 0.22 },
  },
  // Piedra, noche y agua: casi sin viento, tono menor, goteo en la lejanía.
  sanctuary: {
    air: { color: 'brown', cutoff: 340, sweep: 140, breath: 0.03, gain: 0.16 },
    drone: { root: 87.3, intervals: [0, 3, 12], wave: 'sine', gain: 0.06, detune: 4 },
    detail: { kind: 'drip', everyMin: 4, everyMax: 11, gain: 0.13 },
    // Pentatónica menor, senoidal y notas largas: solemne, no triste.
    motif: { root: 261.63, scale: [0, 3, 5, 7, 10, 12], wave: 'sine', tone: 1200, note: 2, step: 0.9, phrase: [2, 4], rest: [9, 18], gain: 0.055, harmony: 7 },
    // Piedra y agua quieta en una isla: la cola es larga y oscura.
    echo: { time: 0.66, feedback: 0.38, mix: 0.3 },
  },
  // Interior volcánico: rumor grave constante y brasas que estallan a menudo.
  caldera: {
    air: { color: 'brown', cutoff: 190, sweep: 110, breath: 0.09, gain: 0.22 },
    drone: { root: 65.4, intervals: [0, 1, 12], wave: 'sawtooth', gain: 0.045, detune: 9 },
    detail: { kind: 'ember', everyMin: 1.6, everyMax: 5, gain: 0.1 },
    // Frigio dominante (la segunda menor con la tercera mayor) sobre sierra
    // filtrada: es el modo que suena a amenaza sin necesidad de disonancia.
    motif: { root: 196, scale: [0, 1, 5, 6, 8, 12], wave: 'sawtooth', tone: 700, note: 1.1, step: 0.5, phrase: [3, 6], rest: [5, 11], gain: 0.04, harmony: 0 },
    // Cueva cerrada: es el sitio que más devuelve de los seis.
    echo: { time: 0.5, feedback: 0.42, mix: 0.34 },
  },
  // Desierto a mediodía: viento seco y ancho, tono cálido de quinta abierta y
  // rachas de arena de vez en cuando. Nada de agua ni de cristal: la Necrópolis
  // tiene que sonar a sitio sin sombra.
  duna: {
    air: { color: 'pink', cutoff: 1150, sweep: 620, breath: 0.042, gain: 0.17 },
    drone: { root: 73.4, intervals: [0, 7, 14], wave: 'triangle', gain: 0.05, detune: 7 },
    detail: { kind: 'sandgust', everyMin: 5, everyMax: 13, gain: 0.13 },
    // Doble armónica (hiyaz): dos segundas aumentadas, el color del desierto.
    motif: { root: 293.66, scale: [0, 1, 4, 5, 7, 8, 11], wave: 'triangle', tone: 1700, note: 1, step: 0.42, phrase: [4, 7], rest: [6, 13], gain: 0.045, harmony: 0 },
    // A campo abierto no vuelve nada: la arena se lo traga.
    echo: { time: 0.3, feedback: 0.1, mix: 0.08 },
  },
  // Noche polar sobre un lago helado: viento alto y delgado (nada que lo
  // frene en kilómetros), tono menor muy grave y el crujido del hielo a lo
  // lejos. Es el ambiente más vacío de los cinco a propósito — el frío se
  // transmite por lo que NO suena.
  fimbul: {
    air: { color: 'pink', cutoff: 1450, sweep: 380, breath: 0.05, gain: 0.15 },
    drone: { root: 61.7, intervals: [0, 3, 19], wave: 'sine', gain: 0.055, detune: 5 },
    detail: { kind: 'icecrack', everyMin: 6, everyMax: 17, gain: 0.12 },
    // Notas larguísimas, muy separadas, con la quinta dos octavas por encima:
    // el frío se transmite por lo que NO suena, igual que en la capa de aire.
    motif: { root: 329.63, scale: [0, 2, 3, 7, 10, 12], wave: 'sine', tone: 1500, note: 2.6, step: 1.3, phrase: [2, 3], rest: [12, 24], gain: 0.05, harmony: 19 },
    // Kilómetros de hielo liso: el eco tarda en volver y vuelve entero.
    echo: { time: 0.9, feedback: 0.3, mix: 0.26 },
  },
  // Claro del bosque: hojas moviéndose todo el rato (el aire es lo que más
  // suena, y a media altura: ni el silbido del hielo ni el rumor grave de la
  // cueva), tono cálido de tercera mayor y goteo del agua que cae de las
  // ramas. Es el único ambiente del juego en modo mayor — el bosque es el
  // sitio amable de los seis.
  grove: {
    air: { color: 'pink', cutoff: 720, sweep: 340, breath: 0.075, gain: 0.19 },
    drone: { root: 82.4, intervals: [0, 4, 11], wave: 'triangle', gain: 0.05, detune: 6 },
    detail: { kind: 'drip', everyMin: 3.5, everyMax: 10, gain: 0.12 },
    // Pentatónica mayor con la tercera doblada: el único tema amable del juego.
    motif: { root: 349.23, scale: [0, 2, 4, 7, 9, 12], wave: 'triangle', tone: 1900, note: 1.3, step: 0.6, phrase: [3, 6], rest: [6, 12], gain: 0.048, harmony: 4 },
    // La hojarasca absorbe: casi no hay cola, y la poca que hay es corta.
    echo: { time: 0.34, feedback: 0.18, mix: 0.14 },
  },
  // Rompiente: el oleaje es lo que más suena y va MUY despacio (la
  // respiración más lenta de las siete), porque una ola tarda en romper. El
  // tono es menor con la sexta, que es el color melancólico del atardecer
  // sobre el agua, y el detalle son gotas: lo que escurre de la roca cuando el
  // agua se retira.
  shore: {
    air: { color: 'brown', cutoff: 620, sweep: 460, breath: 0.022, gain: 0.24 },
    drone: { root: 73.4, intervals: [0, 3, 8], wave: 'sine', gain: 0.055, detune: 5 },
    detail: { kind: 'drip', everyMin: 3, everyMax: 9, gain: 0.12 },
    motif: { root: 293.66, scale: [0, 2, 3, 5, 7, 8, 12], wave: 'sine', tone: 1500, note: 1.9, step: 0.85, phrase: [3, 5], rest: [8, 16], gain: 0.05, harmony: 7 },
    // Costa abierta con acantilados: vuelve algo, pero tarda y llega deshecho.
    echo: { time: 0.74, feedback: 0.24, mix: 0.2 },
  },
  // Patio del Gremio: una fábrica no susurra, MACHACA. El lecho es grave y
  // constante (el tiro del horno), el tono lleva la segunda menor que da la
  // sensación de máquina desafinada, y el detalle son chispas frecuentes: es
  // el ambiente con los sucesos más seguidos de los ocho, porque en un taller
  // siempre está sonando algo. La melodía va en menor natural y con notas
  // cortas y regulares, casi a compás: aquí el ritmo es el que marca la
  // máquina, no el que marca la naturaleza.
  foundry: {
    air: { color: 'brown', cutoff: 230, sweep: 130, breath: 0.11, gain: 0.23 },
    drone: { root: 61.7, intervals: [0, 1, 12], wave: 'sawtooth', gain: 0.05, detune: 8 },
    detail: { kind: 'ember', everyMin: 1.4, everyMax: 4.2, gain: 0.11 },
    motif: { root: 220, scale: [0, 2, 3, 5, 7, 8, 10], wave: 'triangle', tone: 900, note: 0.85, step: 0.4, phrase: [4, 7], rest: [5, 11], gain: 0.042, harmony: 12 },
    // Nave cerrada con paredes de chapa: devuelve mucho y devuelve pronto.
    echo: { time: 0.36, feedback: 0.4, mix: 0.3 },
  },
  // Corte de Jade: el único ambiente en escala PENTATÓNICA del juego (los
  // cinco grados sin semitonos), que es lo que suena a música china de
  // inmediato, y con las notas muy separadas porque una corte ceremoniosa no
  // atropella. El detalle son campanillas: las de los aleros, que suenan
  // cuando corre el aire. El aire va alto y suave — un patio cerrado al
  // amanecer, sin el vendaval del Fiordo ni el tiro del horno.
  'jade-court': {
    air: { color: 'pink', cutoff: 880, sweep: 300, breath: 0.03, gain: 0.13 },
    drone: { root: 98, intervals: [0, 7, 12], wave: 'triangle', gain: 0.05, detune: 4 },
    detail: { kind: 'chime', everyMin: 5, everyMax: 13, gain: 0.15 },
    motif: { root: 261.63, scale: [0, 2, 4, 7, 9, 12], wave: 'triangle', tone: 2000, note: 1.6, step: 0.72, phrase: [3, 5], rest: [7, 15], gain: 0.05, harmony: 12 },
    // Patio con muros y galerías: devuelve claro y con cola corta.
    echo: { time: 0.4, feedback: 0.3, mix: 0.24 },
  },
  // Escalinata de la Rueda: el único ambiente con el tono grave SIN MOVERSE
  // nunca (una sola fundamental con su quinta y su octava, como el bordón de
  // una tambura), que es lo que sostiene esta música. Encima, una escala con
  // la segunda menor y la séptima mayor —el color del raga Bhairav, el del
  // amanecer— y notas largas y muy espaciadas. El detalle es goteo: el agua
  // del ghat.
  'wheel-ghat': {
    air: { color: 'brown', cutoff: 400, sweep: 180, breath: 0.026, gain: 0.18 },
    drone: { root: 73.4, intervals: [0, 7, 12], wave: 'sawtooth', gain: 0.05, detune: 3 },
    detail: { kind: 'drip', everyMin: 3.5, everyMax: 10, gain: 0.12 },
    motif: { root: 293.66, scale: [0, 1, 4, 5, 7, 8, 11], wave: 'triangle', tone: 1600, note: 2.1, step: 0.95, phrase: [3, 5], rest: [8, 17], gain: 0.05, harmony: 7 },
    // Escalinata de piedra abierta al río: devuelve poco y se va enseguida.
    echo: { time: 0.52, feedback: 0.22, mix: 0.18 },
  },
  // Portada y menús: lo más discreto posible, solo tono y alguna campanilla.
  menu: {
    air: { color: 'pink', cutoff: 520, sweep: 220, breath: 0.04, gain: 0.07 },
    drone: { root: 55, intervals: [0, 7, 12], wave: 'sine', gain: 0.05, detune: 5 },
    detail: { kind: 'chime', everyMin: 7, everyMax: 16, gain: 0.1 },
    // Portada (revisada el 11 dic. a petición del propietario): antes eran
    // quintas sueltas con hasta 26 s de silencio y el menú parecía mudo.
    // Ahora un paseo por la pentatónica menor de La, que encaja sobre los
    // cuatro acordes del fondo, con frases más largas y seguidas.
    motif: { root: 440, scale: [0, 3, 5, 7, 10, 12, 15], wave: 'triangle', tone: 1900, note: 1.5, step: 0.62, phrase: [3, 6], rest: [4, 9], gain: 0.034, harmony: 0 },
    // La menor, Fa, Do y Sol: la progresión épica clásica, sin estridencias.
    pad: { root: 220, chords: [[0, 3, 7, 12], [-4, 0, 3, 8], [-9, -5, -2, 3], [-2, 2, 5, 10]], seconds: 8, gain: 0.016, cutoff: 950 },
    echo: { time: 0.5, feedback: 0.26, mix: 0.22 },
  },
}

/**
 * Ruido en bucle de varios segundos. 'brown' se integra (cada muestra parte de
 * la anterior), lo que carga el espectro en los graves y da un rumor de fondo;
 * 'pink' aproxima el rosa sumando dos polos, más parecido al siseo del aire.
 */
const buildNoiseLoop = (context: AudioContext, color: 'brown' | 'pink', seconds = 6): AudioBuffer => {
  const length = Math.max(1, Math.floor(context.sampleRate * seconds))
  const buffer = context.createBuffer(1, length, context.sampleRate)
  const data = buffer.getChannelData(0)
  let brown = 0
  let slow = 0
  let mid = 0
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1
    if (color === 'brown') {
      brown = (brown + white * 0.02) / 1.02
      data[i] = brown * 3.2
    } else {
      slow = 0.99 * slow + white * 0.05
      mid = 0.86 * mid + white * 0.25
      data[i] = (slow + mid + white * 0.12) * 0.6
    }
  }
  // Fundido cruzado en los extremos: sin esto el punto de bucle chasquea.
  const fade = Math.min(2000, Math.floor(length / 8))
  for (let i = 0; i < fade; i += 1) {
    const k = i / fade
    data[i] = (data[i] ?? 0) * k + (data[length - fade + i] ?? 0) * (1 - k)
  }
  return buffer
}

interface AmbienceHandle {
  theme: MusicTheme
  faction?: FactionId
  scenario?: ScenarioId
  timer: number
  /** Reloj de la segunda capa de sucesos (mejora 244). */
  extraTimer: number
  /** Temporizador propio de la capa melódica, aparte del de los sucesos. */
  phraseTimer: number
  /** Reloj de los acordes de fondo (solo el menú los tiene). */
  padTimer?: number
  /**
   * Grado de la escala en el que se quedó la frase anterior. Guardarlo es lo
   * que hace que la melodía sea un PASEO y no una sucesión de notas sueltas:
   * cada frase arranca donde acabó la última.
   */
  degree: number
  /** Envío al eco del sitio, o null si la escena no devuelve sonido. */
  echo: GainNode | null
  /** Todo lo que hay que parar al cambiar de sitio. */
  sources: Set<AudioScheduledSourceNode>
  /** Ganancia común de la capa: permite fundirla en vez de cortarla en seco. */
  bus: GainNode
}

let ambience: AmbienceHandle | null = null

/** Registra una fuente para pararla al cambiar de sitio. */
const track = (handle: AmbienceHandle, source: AudioScheduledSourceNode) => {
  handle.sources.add(source)
  source.addEventListener('ended', () => handle.sources.delete(source))
}

/** Nota corta con envolvente de ataque y caída, opcionalmente deslizando de altura. */
const blip = (context: AudioContext, handle: AmbienceHandle, out: AudioNode, options: {
  freq: number; to?: number; wave?: OscillatorType; at: number; duration: number; peak: number; attack?: number
}) => {
  const osc = context.createOscillator()
  const env = context.createGain()
  osc.type = options.wave ?? 'sine'
  osc.frequency.setValueAtTime(options.freq, options.at)
  if (options.to) osc.frequency.exponentialRampToValueAtTime(options.to, options.at + options.duration)
  env.gain.setValueAtTime(0.0001, options.at)
  env.gain.exponentialRampToValueAtTime(Math.max(0.0002, options.peak), options.at + (options.attack ?? 0.01))
  env.gain.exponentialRampToValueAtTime(0.0001, options.at + options.duration)
  osc.connect(env).connect(out)
  osc.start(options.at)
  osc.stop(options.at + options.duration + 0.05)
  track(handle, osc)
}

/** Ráfaga de ruido filtrado con su propio filtro y envolvente. */
const noiseBurst = (context: AudioContext, handle: AmbienceHandle, out: AudioNode, options: {
  at: number; duration: number; peak: number; type: BiquadFilterType; freq: number; to?: number; q: number; attackShare?: number
}) => {
  const buffer = context.createBuffer(1, Math.max(1, Math.floor(context.sampleRate * options.duration)), context.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1
  const source = context.createBufferSource()
  source.buffer = buffer
  const filter = context.createBiquadFilter()
  filter.type = options.type
  filter.Q.value = options.q
  filter.frequency.setValueAtTime(options.freq, options.at)
  if (options.to) filter.frequency.exponentialRampToValueAtTime(options.to, options.at + options.duration)
  const env = context.createGain()
  env.gain.setValueAtTime(0.0001, options.at)
  env.gain.exponentialRampToValueAtTime(Math.max(0.0002, options.peak), options.at + options.duration * (options.attackShare ?? 0.05))
  env.gain.exponentialRampToValueAtTime(0.0001, options.at + options.duration)
  source.connect(filter).connect(env).connect(out)
  source.start(options.at)
  source.stop(options.at + options.duration)
  track(handle, source)
}

/**
 * Mejora 244: los sucesos nuevos de los escenarios. Devuelve false si el tipo
 * es de los cinco originales, que siguen en `playDetail`.
 */
const playRichDetail = (context: AudioContext, handle: AmbienceHandle, detail: AmbienceDetail, out: AudioNode, at: number): boolean => {
  const level = detail.gain * (0.6 + Math.random() * 0.4)
  switch (detail.kind) {
    case 'bird': {
      // Dos a cuatro piadas cortas que suben de tono, con un silbido final.
      const notes = 2 + Math.floor(Math.random() * 3)
      const base = 2300 + Math.random() * 1300
      for (let i = 0; i < notes; i += 1) {
        blip(context, handle, out, { freq: base * (1 + i * 0.04), to: base * 1.35, at: at + i * (0.11 + Math.random() * 0.05), duration: 0.08, peak: level, attack: 0.006 })
      }
      return true
    }
    case 'hoof': {
      // Galope lejano: golpes graves en grupos de tres, a ritmo de carrera.
      const strides = 3 + Math.floor(Math.random() * 3)
      for (let i = 0; i < strides * 3; i += 1) {
        const t = at + Math.floor(i / 3) * 0.42 + (i % 3) * 0.09
        blip(context, handle, out, { freq: 95 + Math.random() * 25, to: 50, at: t, duration: 0.12, peak: level * (0.5 + (i / (strides * 3)) * 0.5), attack: 0.004 })
      }
      return true
    }
    case 'stomp': {
      // Pisadas enormes y espaciadas: tono muy grave con un golpe de ruido.
      const steps = 2 + Math.floor(Math.random() * 3)
      for (let i = 0; i < steps; i += 1) {
        const t = at + i * (0.85 + Math.random() * 0.2)
        blip(context, handle, out, { freq: 58, to: 32, at: t, duration: 0.55, peak: level, attack: 0.008 })
        noiseBurst(context, handle, out, { at: t, duration: 0.25, peak: level * 0.5, type: 'lowpass', freq: 320, q: 0.7 })
      }
      return true
    }
    case 'bell': {
      // Campana lejana: parciales inarmónicos (1, 2,76 y 5,4) y cola larga.
      const base = 170 + Math.random() * 110
      for (const [ratio, share] of [[1, 1], [2.76, 0.4], [5.4, 0.18]] as const) {
        blip(context, handle, out, { freq: base * ratio, at, duration: 4.2 / Math.sqrt(ratio), peak: level * share, attack: 0.02 })
      }
      return true
    }
    case 'bubble': {
      // Burbujas: tono que sube deprisa, de una a tres seguidas.
      const count = 1 + Math.floor(Math.random() * 3)
      for (let i = 0; i < count; i += 1) {
        const f = 260 + Math.random() * 260
        blip(context, handle, out, { freq: f, to: f * 2.6, at: at + i * (0.14 + Math.random() * 0.12), duration: 0.13, peak: level, attack: 0.01 })
      }
      return true
    }
    case 'anvil': {
      // Martillo sobre yunque: parciales metálicos y un chasquido de ruido.
      const base = 880 + Math.random() * 420
      for (const [ratio, share] of [[1, 1], [2.71, 0.5], [5.17, 0.25]] as const) {
        blip(context, handle, out, { freq: base * ratio, at, duration: 0.9 / ratio + 0.15, peak: level * share, attack: 0.002 })
      }
      noiseBurst(context, handle, out, { at, duration: 0.05, peak: level * 0.7, type: 'highpass', freq: 2500, q: 0.7 })
      return true
    }
    case 'creak': {
      // Madera o chatarra que cruje: sierra grave con la altura temblando.
      const duration = 0.6 + Math.random() * 0.5
      const osc = context.createOscillator()
      const wobble = context.createOscillator()
      const wobbleDepth = context.createGain()
      const filter = context.createBiquadFilter()
      const env = context.createGain()
      osc.type = 'sawtooth'
      osc.frequency.value = 110 + Math.random() * 60
      wobble.frequency.value = 18 + Math.random() * 14
      wobbleDepth.gain.value = 22
      wobble.connect(wobbleDepth).connect(osc.frequency)
      filter.type = 'bandpass'
      filter.frequency.value = 700 + Math.random() * 400
      filter.Q.value = 3
      env.gain.setValueAtTime(0.0001, at)
      env.gain.exponentialRampToValueAtTime(level, at + duration * 0.3)
      env.gain.exponentialRampToValueAtTime(0.0001, at + duration)
      osc.connect(filter).connect(env).connect(out)
      osc.start(at); wobble.start(at)
      osc.stop(at + duration + 0.05); wobble.stop(at + duration + 0.05)
      track(handle, osc); track(handle, wobble)
      return true
    }
    case 'whisper': {
      // Susurro: ruido muy estrecho que cambia de vocal sin llegar a decir nada.
      const duration = 1.2 + Math.random() * 1.2
      const from = 600 + Math.random() * 900
      noiseBurst(context, handle, out, { at, duration, peak: level, type: 'bandpass', freq: from, to: from * (Math.random() < 0.5 ? 0.6 : 1.7), q: 9, attackShare: 0.4 })
      return true
    }
    case 'howl': {
      // Aullido del viento: banda estrecha que sube y vuelve a caer.
      const duration = 2.4 + Math.random() * 1.8
      const from = 380 + Math.random() * 200
      noiseBurst(context, handle, out, { at, duration: duration / 2, peak: level, type: 'bandpass', freq: from, to: from * 2.1, q: 12, attackShare: 0.6 })
      noiseBurst(context, handle, out, { at: at + duration / 2, duration: duration / 2, peak: level * 0.8, type: 'bandpass', freq: from * 2.1, to: from * 1.1, q: 12, attackShare: 0.1 })
      return true
    }
    default:
      return false
  }
}

/** Un suceso suelto del ambiente: gota, chispa o campanilla. */
const playDetail = (active: Engine, handle: AmbienceHandle, detail: AmbienceDetail): void => {
  const { context } = active
  const at = context.currentTime + 0.02
  const gain = context.createGain()
  gain.connect(handle.bus)
  gain.connect(active.reverb)
  if (handle.echo) gain.connect(handle.echo)
  if (playRichDetail(context, handle, detail, gain, at)) return

  if (detail.kind === 'ember') {
    // Brasa: chasquido corto de ruido, con la altura variando en cada disparo.
    const duration = 0.09 + Math.random() * 0.1
    const buffer = context.createBuffer(1, Math.max(1, Math.floor(context.sampleRate * duration)), context.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length)
    const source = context.createBufferSource()
    source.buffer = buffer
    const filter = context.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 1.2
    filter.frequency.value = 900 + Math.random() * 2200
    gain.gain.setValueAtTime(detail.gain * (0.5 + Math.random() * 0.5), at)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration)
    source.connect(filter).connect(gain)
    source.start(at)
    source.stop(at + duration)
    handle.sources.add(source)
    source.addEventListener('ended', () => handle.sources.delete(source))
    return
  }

  if (detail.kind === 'sandgust') {
    // Racha de arena: ruido filtrado que entra y sale despacio, con el corte
    // barriendo hacia arriba — el siseo del grano al levantarse y posarse.
    const duration = 1.6 + Math.random() * 1.8
    const buffer = context.createBuffer(1, Math.max(1, Math.floor(context.sampleRate * duration)), context.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1
    const source = context.createBufferSource()
    source.buffer = buffer
    const filter = context.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 0.7
    filter.frequency.setValueAtTime(700 + Math.random() * 400, at)
    filter.frequency.linearRampToValueAtTime(2200 + Math.random() * 900, at + duration)
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(detail.gain * (0.6 + Math.random() * 0.5), at + duration * 0.35)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration)
    source.connect(filter).connect(gain)
    source.start(at)
    source.stop(at + duration)
    handle.sources.add(source)
    source.addEventListener('ended', () => handle.sources.delete(source))
    return
  }

  if (detail.kind === 'icecrack') {
    // Crujido del lago helado: un golpe seco de ruido grave y, pegado detrás,
    // un tono descendente muy filtrado — es la grieta propagándose bajo la
    // superficie, que es lo que le da el punto inquietante y lo separa de un
    // simple chasquido.
    const duration = 0.5 + Math.random() * 0.5
    const buffer = context.createBuffer(1, Math.max(1, Math.floor(context.sampleRate * duration)), context.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i += 1) {
      // Ataque instantáneo y cola larga: la energía se va muy rápido al principio.
      const t = i / data.length
      data[i] = (Math.random() * 2 - 1) * Math.exp(-t * 9)
    }
    const source = context.createBufferSource()
    source.buffer = buffer
    const filter = context.createBiquadFilter()
    filter.type = 'lowpass'
    filter.Q.value = 6
    filter.frequency.setValueAtTime(1400 + Math.random() * 900, at)
    filter.frequency.exponentialRampToValueAtTime(180 + Math.random() * 120, at + duration)
    gain.gain.setValueAtTime(detail.gain * (0.6 + Math.random() * 0.5), at)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration)
    source.connect(filter).connect(gain)
    source.start(at)
    source.stop(at + duration)
    handle.sources.add(source)
    source.addEventListener('ended', () => handle.sources.delete(source))
    return
  }

  const drip = detail.kind === 'drip'
  const duration = drip ? 0.3 : 2.6
  const base = drip ? 640 + Math.random() * 520 : 880 * Math.pow(2, Math.floor(Math.random() * 3) / 3)
  const oscillator = context.createOscillator()
  oscillator.type = 'sine'
  oscillator.frequency.setValueAtTime(base, at)
  // La gota baja de tono al caer; la campanilla se queda quieta y se apaga.
  if (drip) oscillator.frequency.exponentialRampToValueAtTime(base * 0.45, at + duration)
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(detail.gain, at + (drip ? 0.008 : 0.06))
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration)
  oscillator.connect(gain)
  oscillator.start(at)
  oscillator.stop(at + duration + 0.05)
  handle.sources.add(oscillator)
  oscillator.addEventListener('ended', () => handle.sources.delete(oscillator))

  if (!drip) {
    // La campanilla lleva su quinta encima, muy floja: suena a cristal golpeado
    // y no a un pitido de test.
    const partial = context.createOscillator()
    const partialGain = context.createGain()
    partial.type = 'sine'
    partial.frequency.value = base * 1.5
    partialGain.gain.setValueAtTime(0.0001, at)
    partialGain.gain.exponentialRampToValueAtTime(detail.gain * 0.35, at + 0.08)
    partialGain.gain.exponentialRampToValueAtTime(0.0001, at + duration * 0.7)
    partial.connect(partialGain)
    partialGain.connect(handle.bus)
    partialGain.connect(active.reverb)
    partial.start(at)
    partial.stop(at + duration)
    handle.sources.add(partial)
    partial.addEventListener('ended', () => handle.sources.delete(partial))
  }
}

/** Programa el siguiente suceso a un intervalo irregular (nunca en rejilla). */
/**
 * Una nota de la capa melódica: oscilador, pasa-bajos y envolvente suave.
 *
 * El ataque ocupa la cuarta parte de la nota. Es mucho, y es a propósito: un
 * ataque rápido suena a instrumento tocado y llama la atención, mientras que
 * uno lento hace que la nota APAREZCA. Es la diferencia entre una melodía que
 * se sigue y una que se queda de fondo.
 */
const renderNote = (
  active: Engine,
  handle: AmbienceHandle,
  profile: AmbienceProfile,
  freq: number,
  at: number,
  level: number,
): void => {
  const { context } = active
  const duration = profile.motif.note
  const osc = context.createOscillator()
  const filter = context.createBiquadFilter()
  const gain = context.createGain()
  osc.type = profile.motif.wave
  osc.frequency.value = freq
  filter.type = 'lowpass'
  filter.frequency.value = profile.motif.tone
  filter.Q.value = 0.7
  // Las rampas exponenciales no admiten el cero, de ahí el 0.0001 en los extremos.
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), at + duration * 0.25)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration)
  osc.connect(filter).connect(gain)
  gain.connect(handle.bus)
  gain.connect(active.reverb)
  if (handle.echo) gain.connect(handle.echo)
  osc.start(at)
  osc.stop(at + duration + 0.05)
  handle.sources.add(osc)
  osc.addEventListener('ended', () => handle.sources.delete(osc))
}

/**
 * Una frase: unas pocas notas paseando por la escala. El paso es de un grado
 * arriba o abajo casi siempre, y de dos de vez en cuando; al llegar a un
 * extremo rebota hacia dentro. Así la línea se mueve poco y no salta, que es
 * lo que la mantiene por debajo del umbral de atención.
 */
const playPhrase = (active: Engine, handle: AmbienceHandle, profile: AmbienceProfile): number => {
  const { motif } = profile
  const [minNotes, maxNotes] = motif.phrase
  const count = minNotes + Math.floor(Math.random() * (maxNotes - minNotes + 1))
  let at = active.context.currentTime + 0.05
  for (let i = 0; i < count; i += 1) {
    const salto = Math.random() < 0.75 ? 1 : 2
    const sentido = Math.random() < 0.5 ? -1 : 1
    let next = handle.degree + salto * sentido
    if (next < 0 || next >= motif.scale.length) next = handle.degree - salto * sentido
    handle.degree = Math.max(0, Math.min(motif.scale.length - 1, next))
    const freq = step(motif.root, motif.scale[handle.degree] ?? 0)
    // Las notas de dentro de la frase bajan de volumen hacia el final: la
    // frase se apaga sola en vez de cortarse.
    const level = motif.gain * (1 - (i / count) * 0.35)
    renderNote(active, handle, profile, freq, at, level)
    if (motif.harmony > 0) {
      renderNote(active, handle, profile, step(freq, motif.harmony), at, level * 0.4)
    }
    at += motif.step
  }
  return at - active.context.currentTime
}

/** Encadena frases con un silencio largo entre ellas. */
const schedulePhrase = (active: Engine, handle: AmbienceHandle, profile: AmbienceProfile): void => {
  const [minRest, maxRest] = profile.motif.rest
  const rest = minRest + Math.random() * (maxRest - minRest)
  handle.phraseTimer = window.setTimeout(() => {
    if (ambience !== handle) return
    const spent = playPhrase(active, handle, profile)
    handle.phraseTimer = window.setTimeout(() => {
      if (ambience !== handle) return
      schedulePhrase(active, handle, profile)
    }, spent * 1000)
  }, rest * 1000)
}

/** Un acorde del fondo: dos osciladores por nota, ligeramente desafinados. */
const playPadChord = (active: Engine, handle: AmbienceHandle, pad: NonNullable<AmbienceProfile['pad']>, index: number): void => {
  const { context } = active
  const at = context.currentTime + 0.05
  const fade = Math.min(3, pad.seconds * 0.4)
  const end = at + pad.seconds + fade
  const filter = context.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = pad.cutoff
  filter.Q.value = 0.3
  const env = context.createGain()
  env.gain.setValueAtTime(0.0001, at)
  env.gain.exponentialRampToValueAtTime(pad.gain, at + fade)
  env.gain.setValueAtTime(pad.gain, at + pad.seconds)
  env.gain.exponentialRampToValueAtTime(0.0001, end)
  filter.connect(env)
  env.connect(handle.bus)
  env.connect(active.reverb)
  for (const semitones of pad.chords[index % pad.chords.length]!) {
    for (const [wave, cents] of [['triangle', -7], ['sine', 7]] as const) {
      const osc = context.createOscillator()
      osc.type = wave
      osc.frequency.value = step(pad.root, semitones)
      osc.detune.value = cents
      osc.connect(filter)
      osc.start(at)
      osc.stop(end + 0.05)
      track(handle, osc)
    }
  }
}

const schedulePad = (active: Engine, handle: AmbienceHandle, pad: NonNullable<AmbienceProfile['pad']>, index = 0): void => {
  if (ambience !== handle) return
  playPadChord(active, handle, pad, index)
  handle.padTimer = window.setTimeout(() => schedulePad(active, handle, pad, index + 1), pad.seconds * 1000)
}

const scheduleDetail = (active: Engine, handle: AmbienceHandle, detail: AmbienceDetail, slot: 'timer' | 'extraTimer' = 'timer'): void => {
  const { everyMin, everyMax } = detail
  const wait = (everyMin + Math.random() * (everyMax - everyMin)) * 1000
  handle[slot] = window.setTimeout(() => {
    if (ambience !== handle) return
    playDetail(active, handle, detail)
    scheduleDetail(active, handle, detail, slot)
  }, wait)
}

/**
 * Arranca (o cambia) el ambiente del sitio. Entra con un fundido de dos
 * segundos para que no aparezca de golpe al abrir la partida. Pedir el mismo
 * ambiente que ya suena no hace nada, así se puede llamar en cada render.
 */
export const startAmbientMusic = (theme: MusicTheme, faction?: FactionId, scenario?: ScenarioId): void => {
  if (ambience?.theme === theme && ambience.faction === faction && ambience.scenario === scenario) return
  stopAmbientMusic()
  const active = getEngine()
  if (!active) return
  if (active.context.state === 'suspended') void active.context.resume()
  const { context } = active
  const profile = ambienceFor(theme, faction, scenario)
  const bus = context.createGain()
  bus.connect(active.music)
  const now = context.currentTime
  bus.gain.setValueAtTime(0.0001, now)
  // F48: al entrar crece despacio y al salir se aleja; dos músicas se cruzan sin corte.
  bus.gain.exponentialRampToValueAtTime(1, now + 2.6)

  const handle: AmbienceHandle = {
    theme,
    faction,
    scenario,
    timer: 0,
    extraTimer: 0,
    phraseTimer: 0,
    // Arranca a media escala para que el primer paseo pueda ir en las dos
    // direcciones sin rebotar contra un extremo.
    degree: Math.floor(profile.motif.scale.length / 2),
    echo: null,
    sources: new Set(),
    bus,
  }
  ambience = handle

  // Capa 0: el eco del sitio. Se monta antes que nada porque las otras capas
  // se enganchan a el. La realimentacion se queda muy por debajo de 1: a
  // partir de ahi el eco se retroalimenta y crece hasta saturar.
  if (profile.echo.mix > 0) {
    const send = context.createGain()
    send.gain.value = profile.echo.mix
    const delay = context.createDelay(2)
    delay.delayTime.value = profile.echo.time
    const feedback = context.createGain()
    feedback.gain.value = Math.min(0.45, profile.echo.feedback)
    send.connect(delay)
    delay.connect(feedback).connect(delay)
    delay.connect(bus)
    handle.echo = send
  }

  // Capa 1: el aire del sitio.
  const air = context.createBufferSource()
  air.buffer = buildNoiseLoop(context, profile.air.color)
  air.loop = true
  const airFilter = context.createBiquadFilter()
  airFilter.type = 'lowpass'
  airFilter.frequency.value = profile.air.cutoff
  airFilter.Q.value = 0.4
  const airGain = context.createGain()
  airGain.gain.value = profile.air.gain
  air.connect(airFilter).connect(airGain).connect(bus)
  // Respiración del corte: un oscilador lentísimo modula el filtro, así el
  // lecho sube y baja de brillo en vez de quedarse plano y delatar el bucle.
  const breath = context.createOscillator()
  const breathDepth = context.createGain()
  breath.type = 'sine'
  breath.frequency.value = profile.air.breath
  breathDepth.gain.value = profile.air.sweep
  breath.connect(breathDepth).connect(airFilter.frequency)
  air.start(now)
  breath.start(now)
  handle.sources.add(air)
  handle.sources.add(breath)

  // Capas 2 y 4: el tema grabado del pueblo si lo hay; si no, o si no se puede
  // cargar, el tono grave y la melodía sintetizados de siempre.
  const song = recordedTheme(faction, scenario)
  if (song) {
    // Sin guardarlo: descomprimido ocupa 26 MB y solo suena uno a la vez.
    void loadSample(context, song, false).then((buffer) => {
      if (ambience !== handle) return
      if (buffer) playSong(active, handle, buffer)
      else playSynthMusic(active, handle, profile)
    })
  } else playSynthMusic(active, handle, profile)

  // Capa 3: los sucesos sueltos, y los propios del escenario (mejora 244).
  scheduleDetail(active, handle, profile.detail)
  if (profile.extra) scheduleDetail(active, handle, profile.extra, 'extraTimer')
  if (profile.pad) schedulePad(active, handle, profile.pad)
}

/**
 * Un tema grabado va por la misma vía que el ambiente, así que obedece al
 * volumen de la música, al silencio y al fundido de entrada y de salida.
 */
const SONG_GAIN = 0.55
const playSong = (active: Engine, handle: AmbienceHandle, buffer: AudioBuffer): void => {
  const { context } = active
  const now = context.currentTime
  const source = context.createBufferSource()
  source.buffer = buffer
  source.loop = true
  const level = context.createGain()
  level.gain.setValueAtTime(0.0001, now)
  level.gain.exponentialRampToValueAtTime(SONG_GAIN, now + 4)
  source.connect(level).connect(handle.bus)
  source.start(now)
  handle.sources.add(source)
}

const playSynthMusic = (active: Engine, handle: AmbienceHandle, profile: AmbienceProfile): void => {
  const { context } = active
  const now = context.currentTime
  // Capa 2: el tono grave del lugar.
  for (const [index, semitones] of profile.drone.intervals.entries()) {
    const voice = context.createOscillator()
    const voiceGain = context.createGain()
    const filter = context.createBiquadFilter()
    voice.type = profile.drone.wave
    voice.frequency.value = step(profile.drone.root, semitones)
    voice.detune.value = (index - 1) * profile.drone.detune
    filter.type = 'lowpass'
    filter.frequency.value = 420 + index * 180
    voiceGain.gain.value = profile.drone.gain / (index + 1)
    voice.connect(filter).connect(voiceGain).connect(handle.bus)
    voiceGain.connect(active.reverb)
    voice.start(now)
    handle.sources.add(voice)
  }

  // Capa 4: la musica. Entra con el primer silencio ya cumplido, no de golpe
  // al abrir la partida: lo primero que se oye es el sitio, y el tema llega
  // despues, cuando el jugador ya esta mirando el tablero.
  schedulePhrase(active, handle, profile)
}

/** Apaga el ambiente con un fundido y libera sus nodos. */
export const stopAmbientMusic = (): void => {
  const handle = ambience
  if (!handle) return
  ambience = null
  window.clearTimeout(handle.timer)
  window.clearTimeout(handle.extraTimer)
  window.clearTimeout(handle.phraseTimer)
  window.clearTimeout(handle.padTimer)
  const stopAll = () => {
    for (const source of handle.sources) {
      try {
        source.stop()
      } catch {
        // Una fuente ya terminada lanza al pararla otra vez: es inocuo.
      }
    }
    handle.sources.clear()
    // Soltar el bus desconecta con el toda la cadena de eco que colgaba de el.
    try {
      handle.bus.disconnect()
    } catch {
      // Un bus ya desconectado no vuelve a serlo: es inocuo.
    }
  }
  try {
    const context = handle.bus.context
    const now = context.currentTime
    handle.bus.gain.cancelScheduledValues(now)
    handle.bus.gain.setValueAtTime(Math.max(0.0001, handle.bus.gain.value), now)
    handle.bus.gain.exponentialRampToValueAtTime(0.0001, now + 1.5)
    window.setTimeout(stopAll, 1550)
  } catch {
    stopAll()
  }
}

/** ¿Qué ambiente suena ahora mismo? (para la interfaz y para los tests). */
export const currentMusicTheme = (): MusicTheme | null => ambience?.theme ?? null

/** Solo para tests: descarta el motor para poder construir otro limpio. */
export const __resetAudioForTests = (): void => {
  if (ambience) {
    window.clearTimeout(ambience.timer)
    window.clearTimeout(ambience.extraTimer)
    window.clearTimeout(ambience.phraseTimer)
    ambience = null
  }
  engine = null
  preparing = null
  mix = { master: 0.75, effects: 0.7, music: 0.35, muted: false, night: false }
}


// ── Tensión de la batalla ────────────────────────────────────────────────

/**
 * Capa de tensión sobre el ambiente: un zumbido grave con pulso que crece con
 * la tensión de la partida (turnos y Vida del Nexo más tocado). El ambiente
 * del sitio sigue igual; esta capa entra por encima y se retira sola cuando
 * la partida se calma. Así la música se intensifica sin cambiar de tema.
 */
interface TensionHandle {
  oscillators: OscillatorNode[]
  lfo: OscillatorNode
  filter: BiquadFilterNode
  gain: GainNode
  pulse: GainNode
}

let tension: TensionHandle | null = null

export const setBattleTension = (level: number): void => {
  const active = getEngine()
  if (!active) return
  const { context } = active
  const clamped = Math.max(0, Math.min(1, level))
  if (!tension) {
    const gain = context.createGain()
    gain.gain.value = 0
    const pulse = context.createGain()
    pulse.gain.value = 0.6
    const filter = context.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 180
    const lfo = context.createOscillator()
    lfo.frequency.value = 1
    const lfoDepth = context.createGain()
    lfoDepth.gain.value = 0.4
    lfo.connect(lfoDepth).connect(pulse.gain)
    const oscillators = [55, 55.6, 82.4].map((freq, index) => {
      const oscillator = context.createOscillator()
      oscillator.type = index === 2 ? 'triangle' : 'sawtooth'
      oscillator.frequency.value = freq
      oscillator.connect(filter)
      oscillator.start()
      return oscillator
    })
    filter.connect(pulse).connect(gain).connect(active.music)
    lfo.start()
    tension = { oscillators, lfo, filter, gain, pulse }
  }
  const now = context.currentTime
  // Por debajo de un tercio no se oye: una partida tranquila no debe zumbar.
  const audible = Math.max(0, (clamped - 0.33) / 0.67)
  tension.gain.gain.setTargetAtTime(audible * audible * 0.22, now, 1.5)
  tension.filter.frequency.setTargetAtTime(160 + audible * 900, now, 1.5)
  tension.lfo.frequency.setTargetAtTime(0.8 + audible * 3.2, now, 1.5)
}

export const stopBattleTension = (): void => {
  const handle = tension
  if (!handle) return
  tension = null
  const active = getEngine()
  const now = active?.context.currentTime ?? 0
  handle.gain.gain.setTargetAtTime(0, now, 0.4)
  window.setTimeout(() => {
    for (const oscillator of [...handle.oscillators, handle.lfo]) {
      try { oscillator.stop() } catch { /* ya parado: inocuo */ }
    }
    try { handle.gain.disconnect() } catch { /* ya desconectado: inocuo */ }
  }, 2000)
}
