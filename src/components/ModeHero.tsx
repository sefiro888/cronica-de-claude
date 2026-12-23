import type { CSSProperties, ReactNode } from 'react'
import { withBase } from '../utils/assets'
import { WorldAtmosphere } from './WorldAtmosphere'
import { LivingPainting, type PaintingName } from './living/LivingPainting'
import styles from './ModeHero.module.css'

/** Cabecera de un modo de juego: su pintura viva y su emblema en grande. */
export function ModeHero({ painting, focus, emblem, light, eyebrow, title, children, compact = false }: {
  painting: PaintingName
  focus: readonly [number, number]
  emblem: 'liga' | 'aprender' | 'atlas' | 'coleccion'
  light: string
  eyebrow: string
  title: string
  children?: ReactNode
  compact?: boolean
}) {
  return (
    <header className={styles.hero} data-compact={compact || undefined} style={{ '--light': light } as CSSProperties}>
      <LivingPainting name={painting} focus={focus} zoom={1.12} eager tint={light} />
      <div className={styles.shade} aria-hidden="true" />
      <WorldAtmosphere />
      <div className={styles.words}>
        <span className={styles.eyebrow}>{eyebrow}</span>
        <h1>{title}</h1>
        {children}
      </div>
      <img className={styles.emblem} src={withBase(`/assets/interface/modo-${emblem}.webp`)} alt="" width="720" height="720" />
    </header>
  )
}
