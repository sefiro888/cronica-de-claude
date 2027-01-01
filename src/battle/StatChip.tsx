import type { ReactNode } from 'react'
import styles from './Board3D.module.css'

/**
 * Silueta de cada cifra de la mesa: un estallido para el Ataque, un corazón
 * para la Vida y un escudo para la Resistencia de las estructuras.
 *
 * La forma sustituye al icono que iba al lado del número. Con las casillas del
 * fondo a unos 48 px no caben icono y cifra a un tamaño que se lea: el icono
 * pasa a ser el fondo, y la cifra puede crecer.
 */
const burst = (() => {
  const points = Array.from({ length: 16 }, (_, index) => {
    const radius = index % 2 ? 8.7 : 11.3
    const angle = index * Math.PI / 8 - Math.PI / 2
    return `${(12 + Math.cos(angle) * radius).toFixed(2)} ${(12 + Math.sin(angle) * radius).toFixed(2)}`
  })
  return `M${points.join('L')}Z`
})()

const SHAPES = {
  attack: burst,
  health: 'M12 22.6C4.4 17.2 .9 13 .9 8.3.9 4.4 3.7 1.4 7.2 1.4c2 0 3.8 1 4.8 2.6 1-1.6 2.8-2.6 4.8-2.6 3.5 0 6.3 3 6.3 6.9 0 4.7-3.5 8.9-11.1 14.3Z',
  shield: 'M12 .9 22.4 4.2c.2 8.6-2.9 14.9-10.4 18.9C4.5 19.1 1.4 12.8 1.6 4.2Z',
} as const

export type StatShape = keyof typeof SHAPES

export function StatChip({ shape, children }: { readonly shape: StatShape; readonly children: ReactNode }) {
  return <>
    {/* Estirable a lo ancho: con dos cifras la silueta se ensancha, no se sale. */}
    <svg className={styles.statShape} viewBox="0 0 24 24" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d={SHAPES[shape]} /></svg>
    <b>{children}</b>
  </>
}
