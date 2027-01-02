import { useEffect, useRef, useState } from 'react'
import { usePreferences } from '../../store/preferences'
import styles from '../SettingsPage.module.css'

/** Las ocho partes de Ajustes, en el orden en que salen. */
export const SETTINGS_SECTIONS = [
  { id: 'sonido', label: 'Sonido' },
  { id: 'graficos', label: 'Gráficos' },
  { id: 'reglas', label: 'Reglas' },
  { id: 'ritmo', label: 'Ritmo' },
  { id: 'mando', label: 'Mando' },
  { id: 'jugadores', label: 'Jugadores' },
  { id: 'viaje', label: 'Sin internet' },
  { id: 'copia', label: 'Copia' },
] as const

/** Por debajo de la cabecera fija: lo que ha pasado de aquí es lo que se está leyendo. */
const READING_LINE = 160

const currentSection = (picked: string): string => {
  // Las últimas son cortas y nunca llegan arriba: al final de la página manda la que se haya pedido y, si no, la última.
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4 && window.scrollY > 0) {
    const asked = document.getElementById(picked)?.getBoundingClientRect()
    return asked && asked.top >= 0 ? picked : SETTINGS_SECTIONS.at(-1)!.id
  }
  return SETTINGS_SECTIONS.reduce((current, { id }) => {
    const top = document.getElementById(id)?.getBoundingClientRect().top
    return top !== undefined && top <= READING_LINE ? id : current
  }, SETTINGS_SECTIONS[0].id as string)
}

/** Índice fijo al lado: son ochenta opciones en ocho pantallas de alto y había que bajar a ciegas. */
export function SettingsIndex() {
  const reducedMotion = usePreferences((state) => state.reducedMotion)
  const [current, setCurrent] = useState<string>(SETTINGS_SECTIONS[0].id)
  // También cuenta como pedida la parte del enlace: «/settings#jugadores».
  const picked = useRef(window.location.hash.slice(1))
  useEffect(() => {
    let frame = 0
    const look = () => { frame = 0; setCurrent(currentSection(picked.current)) }
    // Con la rueda ya se está buscando otra cosa.
    const forget = () => { picked.current = '' }
    const onScroll = () => { frame ||= window.requestAnimationFrame(look) }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    window.addEventListener('wheel', forget, { passive: true })
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      window.removeEventListener('wheel', forget)
    }
  }, [])

  const go = (id: string) => {
    const section = document.getElementById(id)
    if (!section) return
    picked.current = id
    // Entre dos de las últimas la página no se mueve, así que nadie avisaría del cambio.
    setCurrent(id)
    section.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' })
    // Con teclado, seguir tabulando tiene que llevar a las opciones de esa parte, no a la siguiente del índice.
    section.tabIndex = -1
    section.focus({ preventScroll: true })
  }

  return (
    <nav className={styles.index} aria-label="Índice de Ajustes">
      {SETTINGS_SECTIONS.map(({ id, label }) => (
        <button key={id} type="button" aria-current={current === id || undefined} onClick={() => go(id)}>{label}</button>
      ))}
    </nav>
  )
}
