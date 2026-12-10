import { Sparkles } from '@react-three/drei'
import type { ComponentProps } from 'react'
import { budgetedCount, useParticleBudget } from './particleBudget'

/** `Sparkles` de drei con el presupuesto global de partículas (mejora 90). */
export function BudgetSparkles({ count = 100, ...props }: ComponentProps<typeof Sparkles>) {
  const budget = useParticleBudget()
  return <Sparkles count={budgetedCount(count, budget)} {...props} />
}
