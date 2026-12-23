import { CARD_BY_ID, FACTION_BY_ID, type FactionId } from '../../game'
import { recallForAi, useAiMemory } from '../../store/aiMemory'
import styles from '../SettingsPage.module.css'

/** Enseña lo que la IA recuerda del jugador y permite borrarlo (2.5 y F6). */
export function RivalMemory() {
  const memory = useAiMemory()
  const recall = recallForAi(memory)
  const feared = Object.entries(memory.feared).sort((a, b) => b[1] - a[1]).map(([id]) => CARD_BY_ID[id]?.name).filter(Boolean).slice(0, 5)
  const habit = recall?.rush === undefined ? undefined
    : recall.rush >= 0.6 ? 'Vas directo al Nexo: se cubre antes.'
      : recall.rush <= 0.3 ? 'Limpias la mesa antes de avanzar: aprieta más.'
        : 'Repartes tus golpes entre la mesa y el Nexo.'
  return (
    <details className={styles.memory} data-testid="memoria-rival">
      <summary>Lo que recuerda el rival</summary>
      {!habit && !feared.length && !memory.lost.length
        ? <p>Todavía nada. Aprende al terminar cada partida contra la IA.</p>
        : <>
            {habit && <p>{habit}</p>}
            {feared.length > 0 && <p>Teme a {feared.join(', ')}.</p>}
            {memory.lost.length > 0 && (
              <ul>
                {memory.lost.slice(0, 5).map((game) => (
                  <li key={game.at}>
                    Perdió con {FACTION_BY_ID[game.faction as FactionId]?.name ?? game.faction} en el turno {game.turn}
                    {game.cards.length > 0 && <>, sobre todo por {game.cards.map((id) => CARD_BY_ID[id]?.name ?? id).join(', ')}</>}.
                  </li>
                ))}
              </ul>
            )}
            <button type="button" className={styles.inlineAction} onClick={memory.forget}>Que lo olvide todo</button>
          </>}
    </details>
  )
}
