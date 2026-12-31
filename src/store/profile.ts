import { FACTION_IDS, type FactionId } from '../game'
import { FACTION_LABELS } from '../utils/cardLabels'
import type { Achievement } from './achievements'
import { SEASONS, seasonRewardId, type SeasonKind } from '../progress/seasons'

/**
 * Títulos y marcos de perfil. Cada uno se desbloquea con uno de los logros
 * que ya existían (ver achievements.ts); el jugador elige cuál lucir y se ve
 * junto a su comandante en la partida, en la presentación cara a cara y en
 * el álbum. «Aspirante» y el marco de bronce están siempre disponibles.
 *
 * Los de coleccionista se ganan de otra forma: descubriendo todas las cartas
 * de una facción. Solo visten el retrato y el perfil, nunca una carta.
 */
export interface ProfileTitle {
  readonly id: string
  readonly label: string
  /** Logro que lo desbloquea; sin él, siempre disponible. */
  readonly achievementId?: string
  /** Facción que hay que completar para tenerlo. */
  readonly factionId?: FactionId
  /** Marca de la colección que lo desbloquea: los premios de temporada. */
  readonly mark?: string
}

export interface ProfileFrame {
  readonly id: string
  readonly label: string
  readonly achievementId?: string
  readonly factionId?: FactionId
  readonly mark?: string
}

const COLLECTOR_TITLE_LABELS: Readonly<Record<FactionId, string>> = {
  fury: 'Voz de la Caldera', arcane: 'Memoria del Cristal', nature: 'Raíz del Bosque', order: 'Guarda del Alba Blanca',
  shadow: 'Confidente de la Sombra', void: 'Quien Miró al Vacío', duna: 'Balanza de Arena', fimbul: 'Aliento del Invierno',
  samsara: 'Rueda sin Fin', jade: 'Sello de Jade', olimpo: 'Mirada del Olimpo', sol: 'Hora del Quinto Sol',
  bestiario: 'Alma de la Manada', plaga: 'Paciente Cero', marea: 'Dueña Calma de la Marea', forja: 'Chispa de la Forja',
  goblins: 'Mecha Corta', tercios: 'Última Pica en Pie', kalevala: 'Verso del Kalevala', orcos: 'Tambor de la Horda',
  corsarios: 'Farol en la Niebla', hongos: 'Hilo del Micelio', enanos: 'Llave de las Puertas', centauros: 'Viento de la Llanura',
  minotauros: 'Quien Conoce el Laberinto', colosos: 'Paso de Coloso', alba: 'Promesa del Alba', grillete: 'Cadena Rota',

  genios: "Custodio de los Deseos",
  licantropos: "Memoria de la Manada",
}

/** Id común del título y el marco de coleccionista de una facción. */
export const collectorId = (faction: FactionId): string => `coleccion-${faction}`

export const PROFILE_TITLES: readonly ProfileTitle[] = [
  { id: 'aspirante', label: 'Aspirante' },
  { id: 'sangre-nueva', label: 'Sangre Nueva', achievementId: 'primera-sangre' },
  { id: 'veterano', label: 'Veterano del Nexo', achievementId: 'veterano' },
  { id: 'imparable', label: 'Imparable', achievementId: 'racha' },
  { id: 'relampago', label: 'El Relámpago', achievementId: 'relampago' },
  { id: 'trotamundos', label: 'Trotamundos', achievementId: 'explorador' },
  { id: 'devastador', label: 'Devastador', achievementId: 'devastacion' },
  { id: 'incansable', label: 'Incansable', achievementId: 'guerra-desgaste' },
  { id: 'curtido', label: 'Curtido en Mil Batallas', achievementId: 'curtido' },
  { id: 'duelista', label: 'Duelista', achievementId: 'duelista' },
  { id: 'cronista', label: 'Cronista del Nexo', achievementId: 'cronista' },
  { id: 'leyenda', label: 'Leyenda Viva', achievementId: 'racha-legendaria' },
  { id: 'maestro', label: 'Maestro del Nexo', achievementId: 'maestro' },
  { id: 'erudito', label: 'Erudito del Nexo', achievementId: 'erudito' },
]

export const COLLECTOR_TITLES: readonly ProfileTitle[] = FACTION_IDS.map((factionId) => ({ id: collectorId(factionId), label: COLLECTOR_TITLE_LABELS[factionId], factionId }))
export const COLLECTOR_FRAMES: readonly ProfileFrame[] = FACTION_IDS.map((factionId) => ({ id: collectorId(factionId), label: `Colección de ${FACTION_LABELS[factionId]}`, factionId }))

export const PROFILE_FRAMES: readonly ProfileFrame[] = [
  { id: 'bronce', label: 'Bronce' },
  { id: 'plata', label: 'Plata', achievementId: 'veterano' },
  { id: 'llamas', label: 'Llamas', achievementId: 'racha' },
  { id: 'tormenta', label: 'Tormenta', achievementId: 'relampago' },
  { id: 'runas', label: 'Runas', achievementId: 'explorador' },
  { id: 'acero', label: 'Acero', achievementId: 'curtido' },
  { id: 'oro', label: 'Oro', achievementId: 'cronista' },
  { id: 'prisma', label: 'Prisma', achievementId: 'racha-legendaria' },
  { id: 'real', label: 'Real', achievementId: 'maestro' },
  { id: 'pergamino', label: 'Pergamino', achievementId: 'erudito' },
]

const SEASON_KINDS = Object.keys(SEASONS) as readonly SeasonKind[]
export const SEASON_TITLES: readonly ProfileTitle[] = SEASON_KINDS.map((season) => ({ id: `temporada-${season}`, label: SEASONS[season].title, mark: seasonRewardId(season, 'titulo') }))
export const SEASON_FRAMES: readonly ProfileFrame[] = SEASON_KINDS.map((season) => ({ id: `temporada-${season}`, label: SEASONS[season].name, mark: seasonRewardId(season, 'marco') }))

const NO_FACTIONS: ReadonlySet<FactionId> = new Set()
const NO_MARKS: readonly string[] = []

const isUnlocked = (entry: ProfileTitle | ProfileFrame, achievements: readonly Achievement[], completed: ReadonlySet<FactionId>, claimed: readonly string[]) =>
  entry.mark ? claimed.includes(entry.mark)
    : entry.factionId ? completed.has(entry.factionId)
      : !entry.achievementId || achievements.some((achievement) => achievement.id === entry.achievementId && achievement.unlocked)

export const unlockedTitles = (achievements: readonly Achievement[], completed = NO_FACTIONS, claimed = NO_MARKS) =>
  [...PROFILE_TITLES, ...SEASON_TITLES, ...COLLECTOR_TITLES].filter((title) => isUnlocked(title, achievements, completed, claimed))
export const unlockedFrames = (achievements: readonly Achievement[], completed = NO_FACTIONS, claimed = NO_MARKS) =>
  [...PROFILE_FRAMES, ...SEASON_FRAMES, ...COLLECTOR_FRAMES].filter((frame) => isUnlocked(frame, achievements, completed, claimed))

/** El título elegido si sigue desbloqueado; si no, el primero disponible. */
export const activeTitle = (titleId: string | undefined, achievements: readonly Achievement[], completed = NO_FACTIONS, claimed = NO_MARKS): ProfileTitle =>
  unlockedTitles(achievements, completed, claimed).find((title) => title.id === titleId) ?? PROFILE_TITLES[0]!

export const activeFrame = (frameId: string | undefined, achievements: readonly Achievement[], completed = NO_FACTIONS, claimed = NO_MARKS): ProfileFrame =>
  unlockedFrames(achievements, completed, claimed).find((frame) => frame.id === frameId) ?? PROFILE_FRAMES[0]!

export const achievementName = (achievementId: string | undefined, achievements: readonly Achievement[]) =>
  achievements.find((achievement) => achievement.id === achievementId)?.name

/** Nivel del emblema de racha: crece a las 1, 3, 5 y 10 victorias seguidas. */
export const streakLevel = (streak: number): 0 | 1 | 2 | 3 | 4 =>
  streak >= 10 ? 4 : streak >= 5 ? 3 : streak >= 3 ? 2 : streak >= 1 ? 1 : 0
