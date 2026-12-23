import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useRecords } from '../store/records'
import { useCollection } from '../store/collection'
import { evaluateAchievements, type Achievement } from '../store/achievements'
import { playSynthCue } from '../services/audio'
import styles from './AchievementToast.module.css'

/**
 * Vigía global de logros: vive fuera del enrutado (en AppShell, que se
 * mantiene montado incluso en /battle) para avisar en el momento en que un
 * logro se desbloquea, en vez de que el jugador lo descubra días después al
 * visitar la página de Mazos.
 */
export function AchievementToast() {
  const records = useRecords((state) => state.records)
  const claimed = useCollection((state) => state.claimed)
  // Los logros se desbloquean al terminar una partida, y justo entonces el
  // resumen de fin de batalla ya los lista dentro del propio modal. Sacarlos
  // además flotando arriba duplica la noticia y, en un móvil, le roba al
  // resumen setenta píxeles de una pantalla que va justa.
  const enBatalla = useLocation().pathname === '/battle'
  const seen = useRef<Set<string> | undefined>(undefined)
  const [queue, setQueue] = useState<readonly Achievement[]>([])

  useEffect(() => {
    const achievements = evaluateAchievements(records, claimed)
    if (!seen.current) {
      // Primera vez que se evalúa en esta sesión: los ya conseguidos antes de
      // abrir la app no deben anunciarse de nuevo, solo los que se desbloqueen
      // a partir de ahora.
      seen.current = new Set(achievements.filter((achievement) => achievement.unlocked).map((achievement) => achievement.id))
      return
    }
    const newlyUnlocked = achievements.filter((achievement) => achievement.unlocked && !seen.current!.has(achievement.id))
    if (newlyUnlocked.length === 0) return
    for (const achievement of newlyUnlocked) seen.current.add(achievement.id)
    playSynthCue('achievement')
    setQueue((current) => [...current, ...newlyUnlocked])
  }, [records, claimed])

  useEffect(() => {
    if (queue.length === 0) return
    const timer = window.setTimeout(() => setQueue((current) => current.slice(1)), 4200)
    return () => window.clearTimeout(timer)
  }, [queue])

  const current = queue[0]
  if (!current || enBatalla) return null

  return (
    <div className={styles.toast} role="status" key={current.id}>
      <span className={styles.icon} aria-hidden="true">{current.icon}</span>
      <div className={styles.body}>
        <small>Logro desbloqueado</small>
        <strong>{current.name}</strong>
      </div>
    </div>
  )
}
