import type { CSSProperties } from 'react'
import { FACTION_BY_ID, type CommanderDefinition } from '../../game'
import { RankLaurel } from '../../components/RankLaurel'
import { withBase } from '../../utils/assets'
import styles from './CommanderQuote.module.css'

/**
 * Bocadillo del comandante: su retrato y la frase, del lado de su bando (el
 * propio abajo a la izquierda, el rival arriba a la derecha). Entra con un
 * pequeño rebote y se va solo; no tapa el centro del tablero. Con `aside` deja
 * libre la esquina donde se cuenta cómo ha acabado la partida.
 */
export function CommanderQuote({ commander, text, mine, duel, aside, rank }: { commander: CommanderDefinition; text: string; mine: boolean; duel?: boolean; aside?: boolean; rank?: string }) {
  return (
    <div
      className={styles.quote}
      data-side={mine ? 'own' : 'rival'}
      data-duel={duel || undefined}
      data-aside={aside || undefined}
      style={{ '--accent': FACTION_BY_ID[commander.faction].accentColor } as CSSProperties}
      role="status"
      aria-live="polite"
    >
      <span className={styles.portrait}><img src={withBase(commander.art.webp)} alt="" />{rank && <RankLaurel name={rank} />}</span>
      <p className={styles.bubble}>
        <strong>{commander.name}</strong>
        <span>«{text}»</span>
      </p>
    </div>
  )
}
