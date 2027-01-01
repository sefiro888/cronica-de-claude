/** Cuánto se ha gastado el retrato: 0 entero, 3 a punto de romperse. */
export type WoundStage = 0 | 1 | 2 | 3

/**
 * Por fracción y no por cifra: en la Torre y en los retos hay Nexos de 20 y de
 * 60, y con cifras fijas unos salían ya rotos y otros no se rompían nunca.
 */
export const woundStage = (health: number, maxHealth: number): WoundStage => {
  const left = maxHealth > 0 ? health / maxHealth : 1
  return left <= 0.25 ? 3 : left <= 0.5 ? 2 : left <= 0.75 ? 1 : 0
}
