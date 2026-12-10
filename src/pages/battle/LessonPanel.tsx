import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { LESSONS, lessonProgress, type Lesson } from '../../game/tutorialLessons'
import type { MatchState } from '../../game'
import styles from './LessonPanel.module.css'

const STORAGE_KEY = 'cronicas-nexo-lecciones'

/** Lecciones superadas, guardadas en este navegador. */
export const completedLessons = (): readonly string[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}

export const markLessonCompleted = (id: string): void => {
  const done = new Set(completedLessons())
  if (done.has(id)) return
  done.add(id)
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...done])) } catch { /* almacenamiento lleno o bloqueado: no impide jugar */ }
}

/**
 * Objetivos de la lección en curso. Se marcan solos al cumplirse (el estado
 * del motor lo dice), sin botón «siguiente»: así la lección no se adelanta a
 * lo que el jugador ha hecho de verdad.
 */
export function LessonPanel({ lesson, start, match }: { lesson: Lesson; start: MatchState; match: MatchState }) {
  const progress = useMemo(() => lessonProgress(lesson, start, match), [lesson, start, match])
  const next = lesson.faction ? undefined : LESSONS.find((candidate) => candidate.number === lesson.number + 1)
  const finished = match.winner === 'player'
  return (
    <aside className={styles.panel} aria-label={lesson.faction ? lesson.title : `Lección ${lesson.number}: ${lesson.title}`} data-finished={finished || undefined}>
      <small>{lesson.faction ? 'Guía de facción' : `Lección ${lesson.number} de ${LESSONS.length}`}</small>
      <strong>{lesson.title}</strong>
      <p>{lesson.summary}</p>
      <ol>
        {lesson.goals.map((goal, index) => (
          <li key={goal.id} data-done={progress[index] || undefined}>
            <span aria-hidden="true">{progress[index] ? '✓' : '○'}</span> {goal.label}
          </li>
        ))}
      </ol>
      {finished && (
        <div className={styles.next}>
          {next
            ? <Link to={`/battle?leccion=${next.id}`} reloadDocument>Siguiente: {next.title} →</Link>
            : <Link to="/play">{lesson.faction ? 'Guía completada · Elegir mazo →' : 'Tutorial completado · Elegir mazo →'}</Link>}
        </div>
      )}
    </aside>
  )
}
