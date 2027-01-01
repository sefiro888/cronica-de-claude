import { describe, expect, it } from 'vitest'
import type { ProgressNote } from '../../progress/store'
import type { Achievement } from '../../store/achievements'
import type { PackReward } from '../../store/collection'
import { amountText, resultLedger } from './resultLedger'

const reward = (reason: string, amount = 1): PackReward => ({ faction: 'kalevala', amount, reason })
const achievement = (name: string): Achievement => ({ id: name, name, description: `Qué pedía ${name}.`, icon: '⚔️', unlocked: true, progress: 1 })

// La pantalla que mandó el propietario el 1 de enero: su primera victoria con Kalevala.
const REWARDS = [reward('Victoria', 2), reward('Reto de hoy: Aplastamiento'), reward('Logro: Primera sangre'), reward('Logro: Devastación total'), reward('Logro: Guerra de desgaste')]
const PROGRESS: readonly ProgressNote[] = [
  { kind: 'rango', title: 'Iniciado', detail: 'Tu nuevo rango con Kalevala', faction: 'kalevala' },
  { kind: 'mision', title: 'Terreno despejado', detail: 'Misión cumplida · +10 Esquirlas', shards: 10 },
  { kind: 'mision', title: 'Que se oiga', detail: 'Misión cumplida · +20 Esquirlas', shards: 20 },
  { kind: 'medalla', title: 'Medalla de bronce', detail: 'Lago del Sampo', medal: 'bronce' },
  { kind: 'sello', title: 'Dos sellos nuevos', detail: 'Lago del Sampo y Väinämöinen · en tu Pasaporte del Álbum' },
  { kind: 'conquista', title: 'Primera victoria', detail: 'Con Kalevala' },
  { kind: 'libro', title: 'Página nueva', detail: '«Noches de seis meses», en el libro de Kalevala', faction: 'kalevala' },
  { kind: 'carta', title: 'Tienes carta', detail: 'Kalevala · te espera en Inicio', faction: 'kalevala' },
]
const ACHIEVEMENTS = ['Primera sangre', 'Devastación total', 'Guerra de desgaste'].map(achievement)

describe('cuenta de la partida', () => {
  const ledger = resultLedger(REWARDS, PROGRESS, ACHIEVEMENTS)

  it('suma todo lo cobrado', () => {
    expect(ledger.packs).toBe(6)
    expect(ledger.shards).toBe(30)
    expect(ledger.lines.map((line) => [line.kind, line.name, amountText(line)])).toEqual([
      [undefined, 'Victoria', '2 sobres'],
      ['Reto de hoy', 'Aplastamiento', '1 sobre'],
      [undefined, '3 logros nuevos', '3 sobres'],
      ['Misión', 'Terreno despejado', '10 Esquirlas'],
      ['Misión', 'Que se oiga', '20 Esquirlas'],
    ])
  })

  it('no nombra nada dos veces', () => {
    const named = [...ledger.lines.map(({ name }) => name), ...ledger.news.map(({ title }) => title)]
    expect(new Set(named).size).toBe(named.length)
    for (const { name } of ACHIEVEMENTS) expect(named.filter((entry) => entry.includes(name))).toHaveLength(1)
    expect(named.filter((entry) => entry.includes('Aplastamiento'))).toHaveLength(1)
  })

  it('pone delante lo que se puede abrir y junta el rango con la primera victoria', () => {
    expect(ledger.news.map(({ kind }) => kind)).toEqual(['carta', 'libro', 'rango', 'logro', 'logro', 'logro', 'medalla', 'sello'])
    expect(ledger.news.find(({ kind }) => kind === 'rango')?.detail).toBe('Tu nuevo rango con Kalevala, tras tu primera victoria')
  })

  it('una derrota sin nada nuevo solo tiene su sobre', () => {
    expect(resultLedger([reward('Por luchar hasta el final')], [], [])).toEqual({ lines: [{ name: 'Por luchar hasta el final', packs: 1, shards: 0 }], packs: 1, shards: 0, news: [] })
  })

  it('la rendición con honor cobra sus Esquirlas', () => {
    expect(resultLedger([], [], [], 15)).toMatchObject({ packs: 0, shards: 15, lines: [{ name: 'Rendición con honor' }] })
  })
})
