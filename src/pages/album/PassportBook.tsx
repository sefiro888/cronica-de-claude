import { useMemo, useState, type CSSProperties } from 'react'
import { FACTION_BY_ID } from '../../game'
import { SCENARIO_ENVIRONMENTS } from '../../battle/scenarioEnvironments'
import { readPassport } from '../../progress/passport'
import { useProgress } from '../../progress/store'
import { withBase } from '../../utils/assets'
import { commanderFace } from '../../utils/commanderArt'
import styles from './PassportBook.module.css'

const FILTERS = [['all', 'Todas las páginas'], ['open', 'Por completar'], ['full', 'Completas']] as const
const wins = (count: number) => (count === 1 ? '1 victoria' : `${count} victorias`)

/** I14 · El Pasaporte: una página por pueblo, con el sello de su tierra y los de sus dos comandantes. */
export function PassportBook() {
  const scenarios = useProgress((state) => state.scenarios)
  const commanderWins = useProgress((state) => state.commanderWins)
  const passport = useMemo(() => readPassport(scenarios, commanderWins), [scenarios, commanderWins])
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>('all')
  const pages = passport.pages.filter((page) => filter === 'all' || page.complete === (filter === 'full'))

  return (
    <section className={styles.passport} aria-labelledby="pasaporte" data-testid="pasaporte">
      <header className={styles.header}>
        <div>
          <h2 id="pasaporte">Pasaporte del Nexo</h2>
          <p>Un sello por ganar en cada escenario y otro por ganar con cada comandante. Cuentan las partidas contra la IA.</p>
        </div>
        <p className={styles.tally}><strong>{passport.stamped}</strong> de {passport.total} sellos</p>
        <div className={styles.filters} role="group" aria-label="Qué páginas ver">
          {FILTERS.map(([id, label]) => <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>)}
        </div>
      </header>
      {pages.length === 0 && <p className={styles.empty}>{filter === 'full' ? 'Ninguna página completa todavía: gana en la tierra de un pueblo y con sus dos comandantes.' : 'No te queda ninguna página por completar.'}</p>}
      <ul className={styles.pages}>
        {pages.map(({ faction, place, leaders, complete }) => (
          <li key={faction} data-complete={complete || undefined} style={{ '--ink': FACTION_BY_ID[faction].accentColor } as CSSProperties}>
            <h3>{FACTION_BY_ID[faction].name}</h3>
            {place && (
              <figure className={styles.place} data-stamped={place.wins > 0 || undefined}>
                <img src={withBase(SCENARIO_ENVIRONMENTS[place.id].panorama.replace(/\.webp$/, '-low.webp'))} alt="" loading="lazy" decoding="async" />
                <figcaption><strong>{place.name}</strong><small>{place.wins > 0 ? wins(place.wins) : 'Gana aquí'}</small></figcaption>
              </figure>
            )}
            <div className={styles.leaders}>
              {leaders.map((leader, index) => (
                <figure key={leader.id} className={styles.leader} data-stamped={leader.wins > 0 || undefined} data-tilt={index}>
                  <img src={commanderFace(leader.commander)} alt="" loading="lazy" decoding="async" />
                  <figcaption><strong>{leader.name}</strong><small>{leader.wins > 0 ? wins(leader.wins) : 'Sin sello'}</small></figcaption>
                </figure>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
