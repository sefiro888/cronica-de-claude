import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DevourChoices } from './DevourChoices'

describe('elección de alimento', () => {
  it('explica el coste y entrega el identificador de la presa elegida', () => {
    const onSelect = vi.fn()
    render(<DevourChoices targets={[{ id: 'cria-1', name: 'Cría de Herbívoro' }, { id: 'cria-2', name: 'Aragosaurio' }]} onSelect={onSelect} />)
    expect(screen.getByText(/Gasta el ataque y no activa Depredar/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Alimentarse de Aragosaurio' }))
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('cria-2')
  })

  it('no muestra la acción si no hay objetivos válidos', () => {
    const { container } = render(<DevourChoices targets={[]} onSelect={() => undefined} />)
    expect(container).toBeEmptyDOMElement()
  })
})
