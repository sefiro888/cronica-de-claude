import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { chooseAt, choosePiece, choiceForecast, decisionView, resolveChoice } from '../../battle/decisionPicker'
import { applyAction } from '../../game'
import { cast, deploy, field, unit } from '../../game/cardTestKit'
import type { MatchState } from '../../game'
import { DecisionBar } from './DecisionBar'

afterEach(cleanup)

const show = (match: MatchState, picked?: string) => {
  const view = decisionView(match, 'player', picked)!
  const calls = { onPiece: vi.fn(), onCell: vi.fn(), onAxis: vi.fn(), onAim: vi.fn(), onSkip: vi.fn(), onBack: vi.fn(), onScry: vi.fn() }
  render(<DecisionBar view={view} {...calls} />)
  return { view, calls }
}
const withDecision = (match: MatchState, decision: Partial<NonNullable<MatchState['pendingDecisions']>[number]>): MatchState => ({
  ...match, pendingDecisions: [{ id: 'd', owner: 'player', sourceCardId: 'sin-carta-real', kind: 'gate', remaining: 1, chosenIds: [], optional: false, ...decision }],
})

describe('elegir en el tablero lo que pide una carta', () => {
  it('una puerta se coloca pulsando una casilla iluminada; una que no lo está no hace nada', () => {
    const match = withDecision(field({ faction: 'enanos' }), { adjacent: true, anchor: { x: 3, y: 3 } })
    const { view, calls } = show(match)
    expect(view.step).toBe('cell')
    expect(chooseAt(view, { x: 6, y: 6 })).toEqual({})
    expect(resolveChoice(view, chooseAt(view, { x: 3, y: 2 }).choice!)).toEqual({ type: 'resolve-choice', playerId: 'player', decisionId: 'd', to: { x: 3, y: 2 } })
    fireEvent.click(screen.getByRole('button', { name: 'D3' }))
    expect(calls.onCell).toHaveBeenCalledWith({ x: 3, y: 2 })
  })

  it('el Juramento se responde pulsando a la aliada, o se rechaza', () => {
    const match = deploy(field({ faction: 'alba', hand: ['nefru-la-escriba-justa'], board: [unit('oso', 'oso-forestal', 'player', 2, 7), unit('lejos', 'oso-forestal', 'player', 6, 7)] }), 'nefru-la-escriba-justa', 3)
    const { view, calls } = show(match)
    expect(view.targets).toEqual(['oso'])
    expect(chooseAt(view, { x: 2, y: 7 }).choice).toEqual({ pieceId: 'oso' })
    expect(choiceForecast(match, view, { pieceId: 'oso' })).toBe('Nefru: Juramento')
    fireEvent.click(screen.getByRole('button', { name: /Oso Forestal/ }))
    expect(calls.onPiece).toHaveBeenCalledWith('oso')
    fireEvent.click(screen.getByRole('button', { name: 'No, gracias' }))
    expect(calls.onSkip).toHaveBeenCalled()
  })

  it('una carta que sale de la mano pide primero quién y después dónde', () => {
    const match = cast(field({ faction: 'grillete', hand: ['emboscada', 'ratero-del-muelle', 'mercenario-sin-bandera', 'carcelero-comprado'], board: [unit('e', 'oso-forestal', 'ai', 3, 3)] }), 'emboscada')
    const first = decisionView(match, 'player')!
    if (first.candidates.length > 1) {
      expect(first.step).toBe('piece')
      expect(first.targets).toEqual([])
    }
    const second = decisionView(match, 'player', choosePiece(first, first.candidates[0]!.id).pick)!
    expect(second.step).toBe('cell')
    const done = applyAction(match, resolveChoice(second, chooseAt(second, { x: 3, y: 4 }).choice!))
    expect(done.ok).toBe(true)
    expect(done.state.board.some(({ position }) => position.x === 3 && position.y === 4)).toBe(true)
  })

  it('escrutar: se reordena, se manda al fondo y se confirma todo junto', () => {
    const match = cast(field({ faction: 'goblins', deck: ['oso-forestal', 'el-gran-petardo', 'coheteador'], hand: ['rebusca-en-la-chatarra', 'maquina-andante'] }), 'rebusca-en-la-chatarra')
    const { view, calls } = show(match)
    expect([view.step, view.note]).toEqual(['scry', 'Al terminar robas la primera.'])
    const [bear, rocket] = view.candidates.map(({ id }) => id)
    fireEvent.click(screen.getByRole('button', { name: 'Oso Forestal: robarla después' }))
    fireEvent.click(screen.getByRole('button', { name: 'Listo' }))
    expect(calls.onScry).toHaveBeenLastCalledWith([rocket, bear], [])
    fireEvent.click(screen.getByRole('button', { name: /^Oso Forestal: se queda arriba/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Listo' }))
    expect(calls.onScry).toHaveBeenLastCalledWith([rocket], [bear])
    const done = applyAction(match, resolveChoice(view, { order: [rocket!], bottom: [bear!] }))
    expect(done.ok).toBe(true)
    expect(done.state.players.player.hand.at(-1)!.cardId).toBe('el-gran-petardo')
  })

  it('descartar: se elige la carta de la mano, y no se puede rechazar', () => {
    const match = deploy(field({ faction: 'arcane', deck: ['oso-forestal'], hand: ['duelista-prisma', 'maquina-andante', 'coheteador'] }), 'duelista-prisma', 3)
    const { view, calls } = show(match)
    expect(view.title).toBe('Elige qué carta descartas')
    fireEvent.click(screen.getByRole('button', { name: /Coheteador/ }))
    expect(calls.onPiece).toHaveBeenCalledWith(view.candidates[1]!.id)
    expect(choosePiece(view, view.candidates[1]!.id).choice).toEqual({ pieceId: view.candidates[1]!.id })
    expect(screen.queryByRole('button', { name: 'No, gracias' })).toBeNull()
  })

  it('una fila o columna se elige desde cualquiera de sus casillas', () => {
    const match = withDecision(field({ faction: 'fimbul' }), { kind: 'line' })
    expect(chooseAt(decisionView(match, 'player')!, { x: 2, y: 5 }).choice).toEqual({ axis: 'row', index: 5 })
    expect(chooseAt(decisionView(match, 'player', undefined, 'column')!, { x: 2, y: 5 }).choice).toEqual({ axis: 'column', index: 2 })
  })

  it('las elecciones del rival no se enseñan como propias', () => {
    expect(decisionView(withDecision(field({ faction: 'enanos' }), { owner: 'ai' }), 'player')).toBeUndefined()
  })
})
