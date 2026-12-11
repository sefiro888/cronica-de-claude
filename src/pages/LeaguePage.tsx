import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import { FACTION_BY_ID, STARTER_DECKS, type FactionId } from '../game'
import { FactionSigil } from '../components/FactionSigil'
import {
  CUP_TEAMS, positionChange, roundCount, roundFixtures, standings, tieScore, type CupStage, type CupTie, type LeagueSeason,
} from '../league/league'
import { nextSimulation, playerMatchUp, useLeague } from '../store/league'
import { usePreferences } from '../store/preferences'
import styles from './LeaguePage.module.css'

/**
 * Liga contra la IA (checklist 263). Tres momentos:
 * - sin temporada: se elige facción y se empieza;
 * - liga: tu partido de la jornada, la clasificación y los resultados;
 * - copa: el cuadro de los 8 primeros, al mejor de 3, y el campeón.
 * Los partidos IA contra IA se simulan solos al entrar y tras cada partido
 * del jugador.
 */
const deckOf = (team: string) => STARTER_DECKS.find((deck) => deck.id === team)
const factionOf = (team: string): FactionId => deckOf(team)?.faction ?? 'fury'
const nameOf = (team: string) => FACTION_BY_ID[factionOf(team)].name

function Team({ team, me, compact = false }: { team: string; me: string; compact?: boolean }) {
  const faction = factionOf(team)
  return (
    <span className={styles.team} data-me={team === me || undefined} data-compact={compact || undefined}
      style={{ '--team-color': FACTION_BY_ID[faction].accentColor } as CSSProperties}>
      <FactionSigil faction={faction} decorative size="small" />
      <span>{nameOf(team)}</span>
    </span>
  )
}

const TIES_PER_STAGE: Readonly<Record<CupStage, number>> = { quarter: 4, semi: 2, final: 1 }

const STAGE_LABEL: Readonly<Record<CupStage, string>> = { quarter: 'Cuartos de final', semi: 'Semifinales', final: 'Final' }

function Standings({ season }: { season: LeagueSeason }) {
  const rows = useMemo(() => standings(season), [season])
  return (
    <section className={styles.panel} aria-labelledby="clasificacion">
      <h2 id="clasificacion">Clasificación</h2>
      <table className={styles.table} data-testid="clasificacion-liga">
        <thead>
          <tr><th>#</th><th className={styles.left}>Facción</th><th title="Partidos jugados">PJ</th><th title="Ganados">G</th><th title="Perdidos">P</th>
            <th title="Diferencia de Nexo: Vida quitada menos Vida perdida">Dif.</th><th>Pts</th><th className={styles.formHead}>Últimos</th></tr>
        </thead>
        <tbody>
          {rows.map((row, index) => {
            const change = positionChange(season, row.team)
            return (
              <tr key={row.team} data-me={row.team === season.playerTeam || undefined} data-cup={index < CUP_TEAMS || undefined}
                data-cut={index === CUP_TEAMS - 1 || undefined}>
                <td className={styles.position}>
                  {index + 1}
                  {change !== 0 && <i className={styles.arrow} data-up={change > 0 || undefined} title={`${change > 0 ? 'Sube' : 'Baja'} ${Math.abs(change)}`}>{change > 0 ? '▲' : '▼'}</i>}
                </td>
                <td className={styles.left}><Team team={row.team} me={season.playerTeam} compact /></td>
                <td>{row.played}</td><td>{row.won}</td><td>{row.lost}</td>
                <td>{row.nexusDiff > 0 ? `+${row.nexusDiff}` : row.nexusDiff}</td>
                <td className={styles.points}>{row.points}</td>
                <td className={styles.form}>{row.form.map((mark, at) => <b key={at} data-win={mark === 'W' || undefined}>{mark === 'W' ? 'V' : 'D'}</b>)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className={styles.note}>Los {CUP_TEAMS} primeros juegan la Copa del Nexo. Victoria: 3 puntos. Derrota: 0.</p>
    </section>
  )
}

function RoundResults({ season }: { season: LeagueSeason }) {
  const shown = season.phase === 'league' ? season.round : roundCount(season) - 1
  const [round, setRound] = useState(shown)
  const current = Math.min(round, roundCount(season) - 1)
  const fixtures = roundFixtures(season, current)
  return (
    <section className={styles.panel} aria-labelledby="resultados">
      <header className={styles.panelHead}>
        <h2 id="resultados">Jornada {current + 1}</h2>
        <span className={styles.pager}>
          <button type="button" onClick={() => setRound(Math.max(0, current - 1))} disabled={current === 0} aria-label="Jornada anterior">‹</button>
          <button type="button" onClick={() => setRound(Math.min(shown, current + 1))} disabled={current >= shown} aria-label="Jornada siguiente">›</button>
        </span>
      </header>
      <ul className={styles.results}>
        {fixtures.map((fixture) => (
          <li key={`${fixture.home}-${fixture.away}`} data-me={fixture.home === season.playerTeam || fixture.away === season.playerTeam || undefined}>
            <span data-won={fixture.result?.winner === fixture.home || undefined}><Team team={fixture.home} me={season.playerTeam} compact /></span>
            <b>{fixture.result ? (fixture.result.winner === fixture.home ? 'V – D' : 'D – V') : 'vs'}</b>
            <span data-won={fixture.result?.winner === fixture.away || undefined}><Team team={fixture.away} me={season.playerTeam} compact /></span>
            {fixture.result && <small>{fixture.result.turns} turnos</small>}
          </li>
        ))}
      </ul>
    </section>
  )
}

function Bracket({ season }: { season: LeagueSeason }) {
  const stages: CupStage[] = ['quarter', 'semi', 'final']
  const tie = (entry: CupTie) => {
    const [a, b] = tieScore(entry)
    return (
      // La clave cambia con cada partida jugada: el cruce destella al actualizarse.
      <li key={`${entry.id}-${entry.games.filter((game) => game.result).length}`} className={styles.tie} data-me={entry.a === season.playerTeam || entry.b === season.playerTeam || undefined}>
        <span data-won={entry.winner === entry.a || undefined}><Team team={entry.a} me={season.playerTeam} compact /><b>{a}</b></span>
        <span data-won={entry.winner === entry.b || undefined}><Team team={entry.b} me={season.playerTeam} compact /><b>{b}</b></span>
      </li>
    )
  }
  return (
    <section className={styles.panel} aria-labelledby="copa">
      <h2 id="copa">Copa del Nexo · al mejor de 3</h2>
      <div className={styles.bracket} data-testid="cuadro-copa">
        {stages.map((stage) => (
          <div key={stage} className={styles.stage}>
            <h3>{STAGE_LABEL[stage]}</h3>
            <ul>
              {season.cup.filter((entry) => entry.stage === stage).map(tie)}
              {season.cup.every((entry) => entry.stage !== stage) && Array.from({ length: TIES_PER_STAGE[stage] }, (_, at) => (
                <li key={`${stage}-pendiente-${at}`} className={styles.tie} data-pending>
                  <span>Por decidir</span><span>Por decidir</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}

export function LeaguePage() {
  const navigate = useNavigate()
  const { season, history, simulating, start, abandon, simulatePending } = useLeague()
  const selectedDeckId = usePreferences((state) => state.selectedDeckId)
  const [choice, setChoice] = useState(selectedDeckId)
  const pending = season ? nextSimulation(season) : undefined

  // Lo que no juega el jugador se simula solo al entrar.
  useEffect(() => {
    if (pending && !simulating) void simulatePending()
  }, [pending, simulating, simulatePending])

  if (!season) {
    return (
      <div className={styles.page}>
        <header className={styles.hero}>
          <span className={styles.eyebrow}>Modo de temporada</span>
          <h1>Liga del Nexo</h1>
          <p>Las 26 facciones, todos contra todos. Juegas tu partido de cada jornada y el resto se disputa entre la IA.
            Al final, los 8 primeros se juegan la Copa del Nexo: cruces por sorteo, al mejor de 3.</p>
        </header>
        <section className={styles.panel} aria-labelledby="elige">
          <h2 id="elige">Elige tu facción</h2>
          <div className={styles.picker}>
            {STARTER_DECKS.map((deck) => (
              <button key={deck.id} type="button" className={styles.pick} data-selected={deck.id === choice || undefined}
                style={{ '--team-color': FACTION_BY_ID[deck.faction].accentColor } as CSSProperties}
                onClick={() => setChoice(deck.id)} aria-pressed={deck.id === choice}>
                <FactionSigil faction={deck.faction} decorative size="medium" />
                <span>{FACTION_BY_ID[deck.faction].name}</span>
              </button>
            ))}
          </div>
          <button type="button" className={styles.primary} data-testid="empezar-liga" onClick={() => start(choice)}>Empezar la temporada</button>
        </section>
        {history.length > 0 && (
          <section className={styles.panel} aria-labelledby="historial">
            <h2 id="historial">Temporadas anteriores</h2>
            <ul className={styles.history}>
              {history.map((entry) => (
                <li key={`${entry.id}-${entry.finishedAt}`}>
                  <Team team={entry.playerTeam} me={entry.playerTeam} compact />
                  <span>{entry.position}.º en liga</span>
                  {entry.champion && <span>🏆 {nameOf(entry.champion)}{entry.champion === entry.playerTeam ? ' · ¡tú!' : ''}</span>}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    )
  }

  const matchUp = playerMatchUp(season)
  const rival = matchUp && (matchUp.home === season.playerTeam ? matchUp.away : matchUp.home)
  const total = roundCount(season)
  const myPosition = standings(season).findIndex((row) => row.team === season.playerTeam) + 1

  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <span className={styles.eyebrow}>
          {season.phase === 'league' ? `Jornada ${season.round + 1} de ${total}` : season.phase === 'cup' ? 'Copa del Nexo' : 'Temporada terminada'}
        </span>
        <h1>Liga del Nexo</h1>
        <p>
          Juegas con <strong>{nameOf(season.playerTeam)}</strong> · {season.phase === 'league' ? `vas ${myPosition}.º` : `acabaste la liga ${myPosition}.º`}
          {season.phase !== 'league' && (myPosition <= CUP_TEAMS ? ' y entraste en la copa' : ', fuera de la copa')}
        </p>
      </header>

      {season.phase === 'finished' && season.champion && (
        <section className={styles.champion} data-testid="campeon-liga" style={{ '--team-color': FACTION_BY_ID[factionOf(season.champion)].accentColor } as CSSProperties}>
          <span className={styles.trophy} aria-hidden="true">🏆</span>
          <div>
            <small>Campeón de la Copa del Nexo</small>
            <strong>{nameOf(season.champion)}{season.champion === season.playerTeam ? ' · ¡eres tú!' : ''}</strong>
          </div>
          <button type="button" className={styles.primary} onClick={abandon}>Nueva temporada</button>
        </section>
      )}

      {matchUp && rival && (
        <section className={styles.next} data-testid="tu-partido">
          <small>{matchUp.label} · {matchUp.home === season.playerTeam ? 'en casa' : 'fuera'}</small>
          <div className={styles.versus}>
            <Team team={season.playerTeam} me={season.playerTeam} />
            <b>vs</b>
            <Team team={rival} me={season.playerTeam} />
          </div>
          <button type="button" className={styles.primary} data-testid="jugar-liga" onClick={() => navigate('/battle?liga=1')}>
            Jugar el partido
          </button>
          {simulating && <p className={styles.live}>Los demás partidos se están jugando ahora mismo…</p>}
        </section>
      )}
      {!matchUp && season.phase !== 'finished' && (
        <section className={styles.next}>
          <small>{season.phase === 'cup' ? 'Ya no sigues en la copa' : 'Jornada en juego'}</small>
          <p className={simulating ? styles.live : undefined}>{simulating ? (season.phase === 'cup' ? 'La copa se está jugando: mira cómo avanza el cuadro.' : 'Se están jugando los demás partidos…') : 'Todo listo.'}</p>
        </section>
      )}

      {season.phase !== 'league' && <Bracket season={season} />}
      <div className={styles.columns}>
        <Standings season={season} />
        <RoundResults key={season.round} season={season} />
      </div>
      <button type="button" className={styles.abandon} onClick={() => { if (window.confirm('¿Abandonar esta temporada? Se perderá lo jugado.')) abandon() }}>
        Abandonar la temporada
      </button>
    </div>
  )
}
