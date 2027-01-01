import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { STARTER_DECKS, createMatch } from '../../game'
import { FirstSteps } from './FirstSteps'
import { firstStepsCast } from './firstStepsCast'

afterEach(cleanup)

const playerOf = (index: number) => createMatch(STARTER_DECKS[index]!, STARTER_DECKS[(index + 1) % STARTER_DECKS.length]!, 128).players.player

describe('los tres primeros pasos', () => {
  it('dibuja cada pueblo con su propia fuente y una criatura suya que puede pegar', () => {
    for (const [index, deck] of STARTER_DECKS.entries()) {
      const { source, creature, foe, extra } = firstStepsCast(playerOf(index), deck.faction)
      expect([source.type, source.faction], deck.id).toEqual(['mana', deck.faction])
      expect([creature.type, creature.faction], deck.id).toEqual(['unit', deck.faction])
      expect(creature.attack, deck.id).toBeGreaterThan(0)
      // La rival es de muestra: si saliera de su mazo, destaparía a un rival secreto.
      expect(foe.faction, deck.id).not.toBe(deck.faction)
      expect(extra.id, deck.id).not.toBe(creature.id)
    }
  })

  it('prefiere las cartas de la mano, que son las que se tienen delante al cerrar', () => {
    const { hand, deck } = playerOf(0)
    const held = new Set(hand.map(({ cardId }) => cardId))
    const { source, creature } = firstStepsCast({ hand, deck }, STARTER_DECKS[0]!.faction)
    expect(held).toContain(source.id)
    expect(held).toContain(creature.id)
  })

  it('cuenta el turno en tres pasos y pocas palabras, y ofrece las reglas completas', () => {
    const onClose = vi.fn()
    const onRules = vi.fn()
    render(<FirstSteps player={playerOf(0)} faction={STARTER_DECKS[0]!.faction} reducedMotion onClose={onClose} onRules={onRules} />)
    const dialog = screen.getByRole('dialog', { name: 'Tu turno, en tres gestos' })
    // Los dibujos no se leen en voz alta: lo que dicen ya está escrito debajo.
    expect(within(dialog).getAllByRole('listitem').map((step) => within(step).getByRole('heading').textContent)).toEqual(['Pon una fuente', 'Saca una criatura', 'Ataca'])
    const words = [...dialog.querySelectorAll('header, li > h3, li > p, footer')].map((part) => part.textContent ?? '').join(' ').trim().split(/\s+/)
    expect(words.length).toBeLessThan(90)
    expect(within(dialog).getByRole('button', { name: 'Entendido, a jugar' })).toHaveFocus()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Ver todas las reglas' }))
    expect(onRules).toHaveBeenCalledOnce()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledOnce()
  })
})
