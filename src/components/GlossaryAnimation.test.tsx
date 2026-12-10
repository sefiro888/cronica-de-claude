import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CARD_GLOSSARY } from './GlossaryText'
import { GlossaryAnimation, hasGlossaryAnimation } from './GlossaryAnimation'

describe('glosario con animación (mejora 74)', () => {
  it('cada término animado existe en el glosario y dibuja su escena', () => {
    const ids = new Set(CARD_GLOSSARY.map((entry) => entry.id))
    const animated = [...ids].filter(hasGlossaryAnimation)
    expect(animated.length).toBeGreaterThanOrEqual(10)
    for (const id of animated) {
      const { container, unmount } = render(<GlossaryAnimation id={id} />)
      expect(container.querySelector(`svg[data-term="${id}"] circle`)).not.toBeNull()
      unmount()
    }
  })

  it('los términos sin animación no dibujan nada', () => {
    const { container } = render(<GlossaryAnimation id="esencia" />)
    expect(container.innerHTML).toBe('')
  })
})
