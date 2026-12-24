import { beforeEach, describe, expect, it } from 'vitest'
import type { Backup } from './backup'
import type { PlayerVault } from './playerVault'
import { addPlayer, MAX_PLAYERS, readRoster, removePlayer, renamePlayer, ROSTER_KEY, switchPlayer } from './players'

const memoryVault = (): PlayerVault & { readonly shelf: Map<string, Backup> } => {
  const shelf = new Map<string, Backup>()
  return { shelf, get: async (id) => shelf.get(id), put: async (id, backup) => { shelf.set(id, backup) }, remove: async (id) => { shelf.delete(id) } }
}
const keys = () => Object.keys(localStorage).filter((key) => key.startsWith('cronicas-nexo')).sort()

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { selectedDeckId: 'furia-caldera', musicVolume: 0.1, favoriteCards: ['x'] }, version: 9 }))
  localStorage.setItem('cronicas-nexo-coleccion', JSON.stringify({ state: { owned: { a: {}, b: {} } }, version: 1 }))
})

describe('G48 · varios jugadores en el mismo ordenador', () => {
  it('sin lista, juega quien ha jugado siempre', () => {
    const { active, players } = readRoster()
    expect(players).toHaveLength(1)
    expect(players[0]).toMatchObject({ id: active, faction: 'fury', summary: { cards: 2 } })
  })

  it('quien llega nuevo empieza de cero con su pueblo, y conserva los ajustes del ordenador', async () => {
    const vault = memoryVault()
    const id = (await addPlayer('  Marta  ', 'nature', vault))!
    expect(await switchPlayer(id, vault)).toBe('listo')
    expect(keys()).toEqual(['cronicas-nexo-preferences'])
    const { state } = JSON.parse(localStorage.getItem('cronicas-nexo-preferences')!)
    expect(state.musicVolume).toBe(0.1)
    expect(state.favoriteCards).toBeUndefined()
    expect(readRoster().players.find((player) => player.id === id)).toMatchObject({ name: 'Marta', faction: 'nature' })
  })

  it('al volver, cada uno encuentra lo suyo tal como lo dejó', async () => {
    const vault = memoryVault()
    const before = Object.fromEntries(keys().map((key) => [key, localStorage.getItem(key)]))
    const first = readRoster().active
    const second = (await addPlayer('Leo', 'jade', vault))!
    await switchPlayer(second, vault)
    localStorage.setItem('cronicas-nexo-mazos', '{"state":{"lists":[1]}}')
    expect(await switchPlayer(first, vault)).toBe('listo')
    expect(Object.fromEntries(keys().map((key) => [key, localStorage.getItem(key)]))).toEqual(before)
    await switchPlayer(second, vault)
    expect(localStorage.getItem('cronicas-nexo-mazos')).toBe('{"state":{"lists":[1]}}')
  })

  it('si no se puede guardar a quien sale, o no aparece quien entra, no se toca nada', async () => {
    const vault = memoryVault()
    const id = (await addPlayer('Leo', 'jade', vault))!
    const roster = localStorage.getItem(ROSTER_KEY)
    const saved = localStorage.getItem('cronicas-nexo-coleccion')
    expect(await switchPlayer(id, { ...vault, put: async () => { throw new Error('lleno') } })).toBe('sin-sitio')
    expect(await switchPlayer(id, { ...vault, put: async () => undefined })).toBe('sin-sitio')
    expect(await switchPlayer(id, { ...vault, get: async () => undefined })).toBe('perdido')
    expect(localStorage.getItem(ROSTER_KEY)).toBe(roster)
    expect(localStorage.getItem('cronicas-nexo-coleccion')).toBe(saved)
  })

  it('la sala abierta no la hereda el siguiente', async () => {
    const vault = memoryVault()
    localStorage.setItem('cronicas-nexo-sala', '{}')
    await switchPlayer((await addPlayer('Leo', 'jade', vault))!, vault)
    expect(localStorage.getItem('cronicas-nexo-sala')).toBeNull()
  })

  it('se cambia el nombre, se borra a otro pero no a quien juega, y hay un tope', async () => {
    const vault = memoryVault()
    const me = readRoster().active
    renamePlayer(me, 'Un nombre larguísimo que no cabe')
    expect(readRoster().players[0]!.name).toHaveLength(20)
    const id = (await addPlayer('Leo', 'jade', vault))!
    await removePlayer(me, vault)
    expect(readRoster().players).toHaveLength(2)
    await removePlayer(id, vault)
    expect(readRoster().players).toHaveLength(1)
    expect(vault.shelf.size).toBe(0)
    for (let index = 1; index < MAX_PLAYERS; index += 1) expect(await addPlayer(`J${index}`, 'jade', vault)).toBeDefined()
    expect(await addPlayer('Otro', 'jade', vault)).toBeUndefined()
  })
})
