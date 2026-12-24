import type { Combo } from '../battle/matchCombos'

/** «14 de daño y 2 bajas»: lo que consiguió una combinación. */
export const comboDeed = ({ damage, kills }: Pick<Combo, 'damage' | 'kills'>): string =>
  [damage > 0 ? `${damage} de daño` : '', kills > 0 ? `${kills} ${kills === 1 ? 'baja' : 'bajas'}` : ''].filter(Boolean).join(' y ')
