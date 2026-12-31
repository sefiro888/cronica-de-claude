import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HowToPlay } from './HowToPlay'

afterEach(cleanup)

describe('ayuda de las reglas actuales', () => {
  it('explica el comandante, el límite y la defensa en una partida nueva', () => {
    render(<HowToPlay commanderTrial onClose={vi.fn()} />)
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent('Máximo seis criaturas por bando, más el comandante aparte')
    expect(dialog).toHaveTextContent('Ataque 2, alcance 1 y movimiento 1')
    expect(dialog).toHaveTextContent('Nexo vacío es inmune')
    expect(dialog).toHaveTextContent('primer ataque propio por turno')
    expect(dialog).toHaveTextContent('De lado o por detrás no hay contragolpe normal')
    expect(dialog).toHaveTextContent('recibes cinco, como máximo dos veces por bando')
    expect(dialog).toHaveTextContent('tener solo Esencia no garantiza una criatura')
  })

  it('no promete sacar al comandante en un ejercicio o guardado sin esa modalidad', () => {
    render(<HowToPlay onClose={vi.fn()} />)
    expect(screen.queryByRole('heading', { name: 'Saca al comandante' })).not.toBeInTheDocument()
    expect(screen.getByRole('dialog')).toHaveTextContent('comandante permanece en el Nexo')
    expect(screen.getByRole('dialog')).toHaveTextContent('recibes cinco, como máximo dos veces por bando')
  })
})
