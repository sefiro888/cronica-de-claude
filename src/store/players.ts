import { z } from 'zod'
import { create } from 'zustand'
import { readStandard, type Standard } from '../components/standard/standard'
import { FACTION_BY_ID, STARTER_DECKS, type FactionId } from '../game'
import { createBackup, restoreBackup, summarizeBackup, type Backup, type BackupSummary } from './backup'
import { browserVault, type PlayerVault } from './playerVault'

/**
 * G48 · varios jugadores en el mismo ordenador. El que juega vive donde
 * siempre, en las claves `cronicas-nexo-*`; los demás esperan en el almacén.
 * Cambiar es guardar uno, poner el otro y recargar.
 *
 * La lista no empieza por `cronicas-nexo` a propósito: es del ordenador, no de
 * un jugador, y no debe viajar en su copia de seguridad.
 */
export const ROSTER_KEY = 'nexo-jugadores'
export const MAX_PLAYERS = 6
export const MAX_PLAYER_NAME = 20
const FIRST = 'uno'
const ROOM_KEY = 'cronicas-nexo-sala'

export interface Player {
  readonly id: string
  readonly name: string
  /** El pueblo de su último mazo y su estandarte: con ellos se le reconoce en la lista. */
  readonly faction: FactionId
  readonly standard?: Standard
  readonly lastAt: number
  readonly summary: BackupSummary
}
export interface Roster { readonly active: string; readonly players: readonly Player[] }

const count = z.number().int().min(0).catch(0)
const playerSchema = z.object({
  id: z.string().min(1).max(40),
  name: z.string().max(MAX_PLAYER_NAME).catch(''),
  faction: z.custom<FactionId>((value) => typeof value === 'string' && Object.hasOwn(FACTION_BY_ID, value)).catch('fury'),
  standard: z.unknown().transform(readStandard).optional(),
  lastAt: z.number().catch(0),
  summary: z.object({ cards: count, decks: count, matches: count }).catch({ cards: 0, decks: 0, matches: 0 }),
})
const rosterSchema = z.object({ active: z.string(), players: z.array(playerSchema).min(1).max(MAX_PLAYERS) })
  .refine(({ active, players }) => players.some(({ id }) => id === active))

const savedState = (backup: Backup, key: string): Record<string, unknown> => {
  try {
    const { state } = JSON.parse(backup.entries[key] ?? 'null') as { state?: Record<string, unknown> }
    return state ?? {}
  } catch {
    return {}
  }
}

/** Cómo se ve un jugador en la lista, leído de lo que tiene guardado. */
export const portraitOf = (backup: Backup): Pick<Player, 'faction' | 'standard' | 'summary'> => {
  const deckId = savedState(backup, 'cronicas-nexo-preferences').selectedDeckId
  return {
    faction: STARTER_DECKS.find(({ id }) => id === deckId)?.faction ?? 'fury',
    standard: readStandard(savedState(backup, 'cronicas-nexo-recuerdos').standard),
    summary: summarizeBackup(backup),
  }
}

/** Sin lista, juega quien ha jugado siempre. El que está jugando se lee al día, no de la última vez. */
export const readRoster = (storage: Storage = localStorage, now = Date.now()): Roster => {
  const parsed = (() => { try { return rosterSchema.safeParse(JSON.parse(storage.getItem(ROSTER_KEY) ?? 'null')).data } catch { return undefined } })()
  const roster: Roster = parsed ?? { active: FIRST, players: [{ id: FIRST, name: '', faction: 'fury', lastAt: now, summary: { cards: 0, decks: 0, matches: 0 } }] }
  const live = portraitOf(createBackup(storage))
  return { ...roster, players: roster.players.map((player) => (player.id === roster.active ? { ...player, ...live, lastAt: now } : player)) }
}
const writeRoster = (roster: Roster, storage: Storage): void => storage.setItem(ROSTER_KEY, JSON.stringify(roster))

/** Lo que es del ordenador y no de quien juega: quien llega nuevo no tiene que volver a bajar el volumen. */
const MACHINE_SETTINGS = ['masterVolume', 'musicVolume', 'effectsVolume', 'muted', 'nightSound', 'graphicsQuality', 'batterySaver', 'uiTextScale'] as const

const newcomer = (from: Backup, faction: FactionId): Backup => {
  const before = savedState(from, 'cronicas-nexo-preferences')
  const version = (() => { try { return (JSON.parse(from.entries['cronicas-nexo-preferences'] ?? '{}') as { version?: number }).version } catch { return undefined } })()
  const state = {
    ...Object.fromEntries(MACHINE_SETTINGS.flatMap((key) => (before[key] === undefined ? [] : [[key, before[key]]]))),
    selectedDeckId: STARTER_DECKS.find((deck) => deck.faction === faction)?.id,
  }
  return { ...from, entries: { 'cronicas-nexo-preferences': JSON.stringify({ state, version: version ?? 9 }) } }
}

export type SwitchResult = 'listo' | 'sin-sitio' | 'perdido'

/**
 * Guarda a quien juega y pone a otro. Si algo falla no se cambia nada: primero
 * se comprueba que el que entra está y que el que sale ha quedado guardado.
 * Después de un «listo» hay que recargar en el acto.
 */
export const switchPlayer = async (id: string, vault: PlayerVault = browserVault, storage: Storage = localStorage): Promise<SwitchResult> => {
  const roster = readRoster(storage)
  if (id === roster.active) return 'listo'
  const arriving = await vault.get(id).catch(() => undefined)
  if (!arriving) return 'perdido'
  const leaving = createBackup(storage)
  try {
    await vault.put(roster.active, leaving)
    const kept = await vault.get(roster.active)
    if (!kept || Object.keys(kept.entries).length !== Object.keys(leaving.entries).length) return 'sin-sitio'
  } catch {
    return 'sin-sitio'
  }
  if (!restoreBackup(arriving, storage)) return 'sin-sitio'
  // La sala abierta era de quien se va.
  storage.removeItem(ROOM_KEY)
  writeRoster({ ...roster, active: id }, storage)
  return 'listo'
}

const cleanName = (name: string): string => name.trim().slice(0, MAX_PLAYER_NAME)

/** Prepara a un jugador nuevo en el almacén, con el mazo inicial del pueblo que elija. Devuelve su identificador. */
export const addPlayer = async (name: string, faction: FactionId, vault: PlayerVault = browserVault, storage: Storage = localStorage): Promise<string | undefined> => {
  const roster = readRoster(storage)
  if (roster.players.length >= MAX_PLAYERS) return undefined
  const id = `j${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`
  const fresh = newcomer(createBackup(storage), faction)
  try {
    await vault.put(id, fresh)
    writeRoster({ ...roster, players: [...roster.players, { id, name: cleanName(name), ...portraitOf(fresh), lastAt: 0 }] }, storage)
    return id
  } catch {
    return undefined
  }
}

export const renamePlayer = (id: string, name: string, storage: Storage = localStorage): void => {
  const roster = readRoster(storage)
  writeRoster({ ...roster, players: roster.players.map((player) => (player.id === id ? { ...player, name: cleanName(name) } : player)) }, storage)
}

/** Borra a alguien que no está jugando. No tiene vuelta atrás. */
export const removePlayer = async (id: string, vault: PlayerVault = browserVault, storage: Storage = localStorage): Promise<void> => {
  const roster = readRoster(storage)
  if (id === roster.active) return
  writeRoster({ ...roster, players: roster.players.filter((player) => player.id !== id) }, storage)
  await vault.remove(id).catch(() => undefined)
}

export const playerName = (player: Player, index: number): string => player.name || `Jugador ${index + 1}`

interface PlayersState {
  readonly roster: Roster
  refresh: () => void
}
/** La lista tal como está en el disco. Se relee al abrirla y tras cada cambio. */
export const usePlayers = create<PlayersState>()((set) => ({
  roster: readRoster(),
  refresh: () => set({ roster: readRoster() }),
}))

const CHOSEN_KEY = 'nexo-jugador-elegido'
/** Una vez por visita: recargar no vuelve a preguntar quién juega. */
export const alreadyChosen = (): boolean => { try { return sessionStorage.getItem(CHOSEN_KEY) === '1' } catch { return true } }
export const rememberChoice = (): void => { try { sessionStorage.setItem(CHOSEN_KEY, '1') } catch { /* sin almacenamiento de sesión no se pregunta */ } }

/** Si en otra pestaña cambia quien juega, esta tiene que recargar: si no, escribiría lo suyo encima. */
export const watchPlayers = (onChange: () => void): (() => void) => {
  const active = readRoster().active
  const listen = (event: StorageEvent) => { if (event.key === ROSTER_KEY && readRoster().active !== active) onChange() }
  window.addEventListener('storage', listen)
  return () => window.removeEventListener('storage', listen)
}
