import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import phases from 'virtual:hoja-de-ruta'
import { ModeHero } from '../../components/ModeHero'
import styles from './InfoPages.module.css'

const STATE = { done: 'Hecho', doing: 'En marcha', next: 'Por llegar' } as const

/** Hoja de ruta (149): lo que se ha hecho y lo que viene, leído del plan al compilar. */
export function RoadmapPage() {
  const all = phases.flatMap(({ items }) => items)
  const done = all.filter(({ state }) => state === 'done').length
  return (
    <>
      <ModeHero painting="territorios-imperios-v1" focus={[0.5, 0.35]} emblem="atlas" light="#8fd0ff" eyebrow="El camino del Nexo" title="Hoja de ruta">
        <p>{done} de {all.length} pasos dados. Lo que ya está en el juego y lo que viene detrás.</p>
      </ModeHero>
      <div className={styles.page}>
        <ol className={styles.path} style={{ '--done': `${(done / all.length) * 100}%` } as CSSProperties}>
          {phases.map(({ title, items }) => {
            const ready = items.filter(({ state }) => state === 'done').length
            return (
              <li key={title} className={styles.phase} data-complete={ready === items.length || undefined}>
                <details open={ready < items.length || undefined}>
                  <summary><h2>{title}</h2><span>{ready} de {items.length}</span></summary>
                  <ul>
                    {items.map((item) => (
                      <li key={item.id} data-state={item.state}>
                        <span>{item.text}</span>
                        {item.state !== 'done' && <em>{STATE[item.state]}</em>}
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            )
          })}
        </ol>
        <p className={styles.foot}>Las novedades de cada versión están en <Link to="/">Inicio</Link>. El orden puede cambiar.</p>
      </div>
    </>
  )
}
