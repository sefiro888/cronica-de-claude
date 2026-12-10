import { describe, expect, it } from 'vitest'
import { budgetedCount, PARTICLE_BUDGET_LOW } from './particleBudget'

describe('presupuesto global de partículas (mejora 90)', () => {
  it('reduce a la mitad con el presupuesto bajo y nunca deja cero', () => {
    expect(budgetedCount(70, 1)).toBe(70)
    expect(budgetedCount(70, PARTICLE_BUDGET_LOW)).toBe(35)
    expect(budgetedCount(5, PARTICLE_BUDGET_LOW)).toBe(3)
    expect(budgetedCount(1, PARTICLE_BUDGET_LOW)).toBe(1)
  })
})
