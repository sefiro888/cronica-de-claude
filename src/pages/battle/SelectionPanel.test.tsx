import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CARD_BY_ID } from '../../game'
import { SelectionPanel } from './SelectionPanel'

const options = [{ id: 'a', name: 'Cargador de Tributo', attack: 1, health: 2 }, { id: 'b', name: 'Guerrero Jaguar', attack: 2, health: 4 }]

afterEach(cleanup)

describe('panel de la carta elegida', () => {
  it('en un Sacrificio deja elegir a quién se entrega y dice quién caerá', () => {
    const onChoose = vi.fn()
    render(<SelectionPanel card={CARD_BY_ID['corazon-ofrecido']} heading="Selección" canCast onCast={() => {}} sacrifice={{ chosen: 'a', options, onChoose }} />)
    expect(screen.getByRole('group', { name: 'A quién sacrificas' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cargador de Tributo, 1 de Ataque y 2 de Vida' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'Guerrero Jaguar, 2 de Ataque y 4 de Vida' }))
    expect(onChoose).toHaveBeenCalledWith('b')
  })

  it('las demás cartas no preguntan nada', () => {
    render(<SelectionPanel card={CARD_BY_ID['oso-otso']} heading="Selección" canCast={false} onCast={() => {}} />)
    expect(screen.queryByText('¿A quién sacrificas?')).not.toBeInTheDocument()
  })
})
