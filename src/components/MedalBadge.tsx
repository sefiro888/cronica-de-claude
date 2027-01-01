import type { CSSProperties } from 'react'
import type { Medal } from '../progress/medals'
import styles from './MedalBadge.module.css'

/** La medalla de un territorio: bronce, plata u oro; sin ella, el hueco de hierro que la espera. */
export function MedalBadge({ medal, size }: { readonly medal?: Medal; readonly size?: number }) {
  return <span className={styles.medal} data-medal={medal ?? 'ninguna'} aria-hidden="true" style={size ? { width: size } as CSSProperties : undefined}><i /></span>
}
