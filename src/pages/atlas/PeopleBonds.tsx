import type { CSSProperties } from 'react'
import { FactionSigil } from '../../components/FactionSigil'
import { FACTION_BY_ID, type FactionId } from '../../game'
import { bondsOf } from '../../progress/peopleBonds'
import styles from './PeopleBonds.module.css'

/** Con quién se lleva bien y mal un pueblo, y por qué (idea G29). */
export function PeopleBonds({ faction, onVisit }: { readonly faction: FactionId; readonly onVisit: (faction: FactionId) => void }) {
  const bonds = [...bondsOf(faction)].sort((a, b) => a.kind.localeCompare(b.kind))
  return (
    <section className={styles.bonds} aria-label="Alianzas y odios" data-testid="alianzas-y-odios">
      <h3>Con quién se lleva</h3>
      <ul>
        {bonds.map(({ other, kind, why }) => (
          <li key={other} data-kind={kind} style={{ '--accent': FACTION_BY_ID[other].accentColor } as CSSProperties}>
            <button type="button" onClick={() => onVisit(other)}>
              <FactionSigil faction={other} size="small" decorative />
              <strong>{FACTION_BY_ID[other].name}</strong><em>{kind === 'amistad' ? 'Se llevan bien' : 'No se soportan'}</em>
            </button>
            <p>{why}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
