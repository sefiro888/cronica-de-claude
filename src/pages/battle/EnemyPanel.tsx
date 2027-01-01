import { COMMANDER_BY_ID, headStartEssence, summarizeMana, type PlayerState } from '../../game'
import { withBase } from '../../utils/assets'
import { HABIT_GAMES } from '../../progress/rivalMemory'
import { useRivalPast } from '../../progress/useRivalPast'
import { ESSENCE_LABELS } from './labels'
import { PortraitWounds } from './PortraitWounds'
import styles from '../BattlePage.module.css'

interface EnemyPanelProps {
  rival: PlayerState
  /** Rival tapado: se ven sus cuentas, no quién es. */
  veiled?: boolean
  /** Contra una persona no hay manías que contar. */
  human?: boolean
  /** Vida con la que empezó: marca cuánto se ha gastado su retrato. */
  maxHealth?: number
  onClose: () => void
  onInspectDiscard: () => void
}

/** Panel desplegable con los datos del rival: vida, esencia, mazo y descarte. */
export function EnemyPanel({ rival, veiled = false, human = false, maxHealth = 35, onClose, onInspectDiscard }: EnemyPanelProps) {
  const commander = veiled ? undefined : COMMANDER_BY_ID[rival.commanderId]
  const { habit } = useRivalPast(commander?.faction)
  const extra = headStartEssence(rival)
  const mana = summarizeMana(extra.own)
  return (
    <aside className={styles.enemyPanel} role="dialog" aria-label="Datos del rival">
      <button className={styles.enemyPanelClose} onClick={onClose} aria-label="Cerrar">×</button>
      <div className={styles.commander}>
        {commander && <span className={styles.portraitFrame}><img className={styles.portrait} src={withBase(commander.art.webp)} alt="" /><PortraitWounds health={rival.nexusHealth} maxHealth={maxHealth} /></span>}
        <div><strong>{commander?.name ?? 'Rival tapado'}</strong><small>{commander?.title ?? 'Se descubre en su primer turno'}</small></div>
      </div>
      <div className={styles.lifeRow}>
        <span>Vida del Nexo</span>
        <span key={rival.nexusHealth} className={styles.life}>♥ {rival.nexusHealth}</span>
      </div>
      <div className={styles.deckCounters}>
        <div className={styles.counter}><strong key={rival.hand.length}>{rival.hand.length}</strong><span>Mano</span></div>
        <div className={styles.counter}><strong key={rival.deck.length}>{rival.deck.length}</strong><span>Mazo</span></div>
        <button type="button" className={`${styles.counter} ${styles.counterButton}`} onClick={onInspectDiscard} aria-label={`Ver descarte rival: ${rival.discard.length} cartas`}><strong key={rival.discard.length}>{rival.discard.length}</strong><span>Descarte</span></button>
      </div>
      <p className={styles.essenceNote} title={commander && ESSENCE_LABELS[commander.faction]}>
        Esencia: <strong>{mana.available} / {mana.total}</strong>{mana.exhausted > 0 ? ` · ${mana.exhausted} agotadas` : ''}
      </p>
      {extra.turnsLeft > 0 && (
        <p className={styles.headStartNote}>
          <strong>+1 por jugar segundo.</strong> En sus primeros turnos tiene una Esencia más de las fuentes que ves: le {extra.turnsLeft === 1 ? 'queda 1 turno' : `quedan ${extra.turnsLeft} turnos`} así.
        </p>
      )}
      {commander && !human && (habit
        ? <p className={styles.habit} data-testid="mania-del-rival"><strong>Su manía.</strong> {habit.tell} <em>{habit.answer}</em></p>
        : <p className={styles.habit}><strong>Su manía.</strong> Todavía no se la has pillado: la sabrás tras {HABIT_GAMES} partidas contra este pueblo.</p>)}
    </aside>
  )
}
