import { createContext, useContext } from 'react'

/**
 * Mejora 90 · presupuesto global de partículas. Cuando el monitor de
 * rendimiento detecta caída de FPS, además de bajar la resolución se
 * reducen a la mitad todas las chispas de ambiente de la escena.
 */
export const PARTICLE_BUDGET_LOW = 0.5

export const ParticleBudgetContext = createContext(1)

export const useParticleBudget = (): number => useContext(ParticleBudgetContext)

/** Cantidad de partículas tras aplicar el presupuesto; nunca menos de una. */
export const budgetedCount = (count: number, budget: number): number => Math.max(1, Math.round(count * budget))
