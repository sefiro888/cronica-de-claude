import { useState } from 'react'
import { STARTER_DECKS } from '../game'
import { FACTION_LABELS } from '../utils/cardLabels'
import { adviseFaction, type Complexity, type WinStyle } from './factionAdvice'
import styles from './PlayPage.module.css'

const STYLES: readonly { value: WinStyle; label: string }[] = [
  { value: 'attack', label: 'Atacando pronto' },
  { value: 'defend', label: 'Defendiendo y resistiendo' },
  { value: 'grow', label: 'Creciendo poco a poco' },
]
const COMPLEXITY: readonly { value: Complexity; label: string }[] = [
  { value: 'simple', label: 'Sencilla' },
  { value: 'deeper', label: 'Con más decisiones' },
]

/** Dos preguntas para quien no sabe con qué facción empezar (mejora 70). */
export function FactionAdvisor({ onChoose }: { onChoose: (deckId: string) => void }) {
  const [style, setStyle] = useState<WinStyle>()
  const [complexity, setComplexity] = useState<Complexity>()
  const advice = style && complexity ? adviseFaction(style, complexity) : undefined
  const deck = advice && STARTER_DECKS.find((candidate) => candidate.faction === advice.faction)
  return (
    <details className={styles.advisor} data-testid="faction-advisor">
      <summary>¿No sabes qué facción elegir?</summary>
      <div className={styles.advisorQuestion}>
        <span>¿Cómo te gusta ganar?</span>
        {STYLES.map((option) => (
          <button key={option.value} type="button" aria-pressed={style === option.value} onClick={() => setStyle(option.value)}>{option.label}</button>
        ))}
      </div>
      <div className={styles.advisorQuestion}>
        <span>¿Qué partida prefieres?</span>
        {COMPLEXITY.map((option) => (
          <button key={option.value} type="button" aria-pressed={complexity === option.value} onClick={() => setComplexity(option.value)}>{option.label}</button>
        ))}
      </div>
      {advice && deck && (
        <p className={styles.advisorResult}>
          Te recomendamos <strong>{FACTION_LABELS[advice.faction]}</strong>: {advice.why}{' '}
          <button type="button" onClick={() => onChoose(deck.id)}>Elegir este mazo</button>
        </p>
      )}
    </details>
  )
}
