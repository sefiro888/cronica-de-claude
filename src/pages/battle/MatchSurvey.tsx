import { SURVEY_OPTIONS, useMatchSurvey } from '../../store/matchSurvey'
import styles from '../BattlePage.module.css'

/** Mejora 145 · una pregunta rápida al terminar; se guarda solo en este navegador. */
export function MatchSurvey({ seed, won }: { seed: number; won: boolean }) {
  const chosen = useMatchSurvey((state) => state.entries.find((entry) => entry.seed === seed)?.answer)
  const answer = useMatchSurvey((state) => state.answer)
  return (
    <div className={styles.survey} data-testid="match-survey" role="group" aria-label="¿Te ha gustado esta partida?">
      <span>{chosen ? '¡Gracias! Se guarda solo en este navegador.' : '¿Te ha gustado esta partida?'}</span>
      {SURVEY_OPTIONS.map((option) => (
        <button key={option.answer} type="button" aria-pressed={chosen === option.answer} onClick={() => answer(seed, option.answer, won)}>
          {option.label}
        </button>
      ))}
    </div>
  )
}
