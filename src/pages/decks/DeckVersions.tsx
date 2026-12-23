import type { DeckList } from '../../store/decks'
import styles from './DeckEditor.module.css'

const formatDate = (timestamp: number): string =>
  new Date(timestamp).toLocaleDateString('es', { day: 'numeric', month: 'short' })

/** Historial de cambios de una lista, con lo que rindió cada versión. */
export function DeckVersions({ list }: { list: DeckList }) {
  return (
    <details className={styles.more} data-testid="versiones-mazo">
      <summary>Historial de cambios ({list.versions.length})</summary>
      <ol className={styles.versions}>
        {list.versions.map((version, index) => (
          <li key={`${version.savedAt}-${index}`}>
            <b>{formatDate(version.savedAt)}</b>
            <span>{version.summary}</span>
            <small>{version.played === 0 ? 'Sin partidas todavía' : `${version.won} de ${version.played} ${version.played === 1 ? 'partida ganada' : 'partidas ganadas'}`}</small>
          </li>
        ))}
      </ol>
    </details>
  )
}
