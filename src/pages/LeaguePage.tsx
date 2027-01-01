import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import { COMMANDERS, FACTION_BY_ID, STARTER_DECKS, commanderForDeck, type FactionId } from '../game'
import { FactionSigil } from '../components/FactionSigil'
import { FactionFaces } from '../components/FactionFaces'
import { ModeHero } from '../components/ModeHero'
import { commanderPortrait } from '../utils/commanderArt'
import {
  CUP_TEAMS, fixtureMargin, positionChange, roundCount, roundFixtures, seasonSummary, standings, teamCalendar, tieScore,
  type CupStage, type CupTie, type LeagueSeason,
} from '../league/league'
import { nextSimulation, playerMatchUp, useLeague } from '../store/league'
import { usePreferences } from '../store/preferences'
import { useMatchStore } from '../store/match'
import { leagueMatchIsPrepared, leagueMatchKey } from '../league/battle'
import styles from './LeaguePage.module.css'
import { LeagueHerald } from './league/LeagueHerald'
import { callCommander } from '../services/commanderCalls'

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
        <caption className={styles.srOnly}>Clasificación de la liga: puesto, facción, partidos jugados, ganados, perdidos, diferencia de Nexo, puntos y últimos resultados. Los {CUP_TEAMS} primeros van a la copa.</caption>
        <thead>
          <tr><th scope="col">#</th><th scope="col" className={styles.left}>Facción</th><th scope="col" title="Partidos jugados"><abbr title="Partidos jugados">PJ</abbr></th><th scope="col"><abbr title="Ganados">G</abbr></th><th scope="col"><abbr title="Perdidos">P</abbr></th>
            <th scope="col" title="Diferencia de Nexo: Vida quitada menos Vida perdida">Dif.</th><th scope="col"><abbr title="Puntos">Pts</abbr></th><th scope="col" className={styles.formHead}>Últimos</th></tr>
        </thead>
        <tbody>
          {rows.map((row, index) => {
            const change = positionChange(season, row.team)
            return (
              <tr key={row.team} data-me={row.team === season.playerTeam || undefined} aria-current={row.team === season.playerTeam ? 'true' : undefined} data-cup={index < CUP_TEAMS || undefined}
                data-cut={index === CUP_TEAMS - 1 || undefined}>
                <td className={styles.position}>
                  {index + 1}
                  {change !== 0 && <i className={styles.arrow} data-up={change > 0 || undefined} title={`${change > 0 ? 'Sube' : 'Baja'} ${Math.abs(change)}`}>{change > 0 ? '▲' : '▼'}</i>}
                </td>
                <td className={styles.left}><Team team={row.team} me={season.playerTeam} compact /></td>
                <td>{row.played}</td><td>{row.won}</td><td>{row.lost}</td>
                <td>{row.nexusDiff > 0 ? `+${row.nexusDiff}` : row.nexusDiff}</td>
                <td className={styles.points}>{row.points}</td>
                <td className={styles.form} aria-label={`Últimos: ${row.form.map((mark) => (mark === 'W' ? 'victoria' : 'derrota')).join(', ') || 'ninguno'}`}>
                  {row.form.map((mark, at) => <b key={at} aria-hidden="true" data-win={mark === 'W' || undefined}>{mark === 'W' ? 'V' : 'D'}</b>)}
                </td>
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

/** Mejora 2: tus partidos de liga, con el de la jornada en curso marcado. */
function MyCalendar({ season }: { season: LeagueSeason }) {
  const fixtures = teamCalendar(season, season.playerTeam)
  return (
    <section className={styles.panel} aria-labelledby="calendario">
      <h2 id="calendario">Tu calendario</h2>
      <ol className={styles.calendar} data-testid="calendario-liga">
        {fixtures.map((fixture) => {
          const rival = fixture.home === season.playerTeam ? fixture.away : fixture.home
          const won = fixture.result && fixture.result.winner === season.playerTeam
          const current = season.phase === 'league' && fixture.round === season.round
          const margin = fixtureMargin(fixture, season.playerTeam)
          return (
            <li key={fixture.round} data-current={current || undefined} aria-current={current ? 'step' : undefined}
              data-result={fixture.result ? (won ? 'win' : 'loss') : undefined}>
              <span className={styles.calendarRound}>J{fixture.round + 1}</span>
              <Team team={rival} me={season.playerTeam} compact />
              <small>{fixture.home === season.playerTeam ? 'casa' : 'fuera'}</small>
              <b>{fixture.result ? `${won ? 'V' : 'D'} ${margin > 0 ? `+${margin}` : margin}` : current ? 'ahora' : '—'}</b>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

/** Mejora 3: cómo llega el rival y qué pasó la última vez. */
function RivalScouting({ season, rival }: { season: LeagueSeason; rival: string }) {
  const table = standings(season)
  const index = table.findIndex((row) => row.team === rival)
  const row = table[index]
  const meeting = season.fixtures.find((fixture) => fixture.result
    && ((fixture.home === rival && fixture.away === season.playerTeam) || (fixture.home === season.playerTeam && fixture.away === rival)))
  if (!row) return null
  return (
    <p className={styles.scouting} data-testid="ficha-rival">
      <span>{nameOf(rival)}: <strong>{index + 1}.º</strong> con {row.points} puntos</span>
      {row.form.length > 0 && <span className={styles.form} aria-label={`Racha del rival: ${row.form.map((mark) => (mark === 'W' ? 'victoria' : 'derrota')).join(', ')}`}>
        {row.form.map((mark, at) => <b key={at} aria-hidden="true" data-win={mark === 'W' || undefined}>{mark === 'W' ? 'V' : 'D'}</b>)}
      </span>}
      {meeting && <span>En liga {meeting.result!.winner === season.playerTeam ? 'le ganaste' : 'te ganó'} ({meeting.result!.turns} turnos)</span>}
    </p>
  )
}

/** Mejora 9: las reglas de la Liga, a mano en la propia pantalla. */
function LeagueRules({ open = false }: { open?: boolean }) {
  return (
    <details className={styles.rules} open={open} data-testid="reglas-liga">
      <summary>Cómo funciona la Liga</summary>
      <ul>
        <li><strong>Liga:</strong> las {STARTER_DECKS.length} facciones juegan todas contra todas una vez, {STARTER_DECKS.length - 1} jornadas. Tú juegas tu partido; los demás los juega la IA contra sí misma.</li>
        <li><strong>Puntos:</strong> victoria 3, derrota 0. No hay empates: si una partida se alarga sin final, gana quien conserva más Vida de Nexo.</li>
        <li><strong>Desempates:</strong> puntos; si empatan dos, quién ganó su partido; después la diferencia de Nexo (Vida quitada menos Vida perdida) y, por último, quién gana más rápido.</li>
        <li><strong>En casa o fuera:</strong> el local pone el escenario de su facción.</li>
        <li><strong>Copa del Nexo:</strong> los 8 primeros, cruces por sorteo, eliminación directa y cada cruce al mejor de 3. Si no entras, la ves jugar hasta el campeón.</li>
        <li><strong>Guardado:</strong> la temporada se guarda en este navegador; puedes dejarla y seguir otro día.</li>
      </ul>
    </details>
  )
}

const CUP_REACH_LABEL = { quarter: 'cuartos de final', semi: 'semifinales', final: 'la final', champion: 'campeón' } as const

/** Mejora 5: el resumen de tu temporada, en cuanto termina la liga. */
function MySeason({ season }: { season: LeagueSeason }) {
  const summary = seasonSummary(season, season.playerTeam)
  const position = standings(season).findIndex((row) => row.team === season.playerTeam) + 1
  return (
    <section className={styles.panel} aria-labelledby="tu-temporada" data-testid="resumen-temporada">
      <h2 id="tu-temporada">Tu temporada</h2>
      <dl className={styles.summary}>
        <div><dt>Puesto en liga</dt><dd>{position}.º</dd></div>
        <div><dt>Victorias</dt><dd>{summary.won} de {summary.played}</dd></div>
        <div><dt>Mejor racha</dt><dd>{summary.longestWinStreak} seguidas</dd></div>
        {summary.bestWin && <div><dt>Mejor victoria</dt><dd>+{summary.bestWin.margin} a {nameOf(summary.bestWin.rival)} (J{summary.bestWin.round + 1})</dd></div>}
        <div><dt>Copa</dt><dd>{summary.cupReach ? (summary.cupReach === 'champion' ? '¡Campeón!' : `Llegaste a ${CUP_REACH_LABEL[summary.cupReach]}`) : 'No entraste'}</dd></div>
      </dl>
    </section>
  )
}

export function LeaguePage() {
  const navigate = useNavigate()
  const { season, history, simulating, start, abandon, simulatePending } = useLeague()
  const selectedDeckId = usePreferences((state) => state.selectedDeckId)
  const commanderByDeck = usePreferences((state) => state.commanderByDeck)
  const setCommander = usePreferences((state) => state.setCommander)
  const [choice, setChoice] = useState(selectedDeckId)
  const [confirmAbandon, setConfirmAbandon] = useState(false)
  const chosenDeck = STARTER_DECKS.find((deck) => deck.id === choice)
  const leaders = chosenDeck ? COMMANDERS.filter((option) => option.faction === chosenDeck.faction) : []
  const leader = chosenDeck ? commanderForDeck(chosenDeck, commanderByDeck[chosenDeck.id]) : undefined
  const pending = season ? nextSimulation(season) : undefined
  const savedMatch = useMatchStore((state) => state.match)

  // Lo que no juega el jugador se simula solo al entrar.
  useEffect(() => {
    if (pending && !simulating) void simulatePending()
  }, [pending, simulating, simulatePending])

  if (!season) {
    return (
      <>
      <ModeHero painting="territorios-imperios-v1" focus={[0.5, 0.56]} emblem="liga" light="#ffcf5e" eyebrow="Modo de temporada" title="Liga del Nexo">
        <p>Las {STARTER_DECKS.length} facciones, todos contra todos. Juegas tu partido de cada jornada y el resto se disputa entre la IA.
          Al final, los {CUP_TEAMS} primeros se juegan la Copa del Nexo: cruces por sorteo, al mejor de 3.</p>
      </ModeHero>
      <div className={styles.page}>
        <section className={styles.panel} aria-labelledby="elige">
          <h2 id="elige">Elige tu facción</h2>
          <FactionFaces selected={choice} verb="Competir con" onChoose={setChoice} />
          {chosenDeck && leader && leaders.length > 1 && (
            <div className={styles.leaders} role="group" aria-label={`Comandante de ${FACTION_BY_ID[chosenDeck.faction].name}`}>
              <span>Al mando</span>
              {leaders.map((option) => (
                <button key={option.id} type="button" aria-pressed={option.id === leader.id} data-selected={option.id === leader.id || undefined}
                  onClick={() => { setCommander(chosenDeck.id, option.id); callCommander(option) }} title={option.rules}>
                  {option.name}
                </button>
              ))}
              <small>{leader.rules}</small>
            </div>
          )}
          <button type="button" className={styles.primary} data-testid="empezar-liga" onClick={() => { start(choice); window.scrollTo(0, 0) }}>Empezar la temporada</button>
        </section>
        <LeagueRules open />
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
      </>
    )
  }

  const matchUp = playerMatchUp(season)
  const rival = matchUp && (matchUp.home === season.playerTeam ? matchUp.away : matchUp.home)
  const total = roundCount(season)
  const myPosition = standings(season).findIndex((row) => row.team === season.playerTeam) + 1
  // Partido de esta jornada empezado y sin terminar: se ofrece continuarlo.
  const halfPlayed = matchUp && savedMatch && !savedMatch.winner && leagueMatchIsPrepared(savedMatch, leagueMatchKey(season.id, matchUp)) ? savedMatch : undefined

  return (
    <>
    <ModeHero compact painting="territorios-imperios-v1" focus={[0.5, 0.56]} emblem="liga" light="#ffcf5e" title="Liga del Nexo"
      eyebrow={season.phase === 'league' ? `Jornada ${season.round + 1} de ${total}` : season.phase === 'cup' ? 'Copa del Nexo' : 'Temporada terminada'}>
        <p>
          Juegas con <strong>{nameOf(season.playerTeam)}</strong> · {season.phase === 'league' ? `vas ${myPosition}.º` : `acabaste la liga ${myPosition}.º`}
          {season.phase !== 'league' && (myPosition <= CUP_TEAMS ? ' y entraste en la copa' : ', fuera de la copa')}
        </p>
    </ModeHero>
    <div className={styles.page}>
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

      {/* La clave es la jornada cerrada: cada número nuevo llega desplegado. */}
      {season.phase === 'league' && <LeagueHerald key={`${season.id}-${season.positionsByRound.length}`} season={season} />}

      {matchUp && rival && (
        <section className={styles.next} data-testid="tu-partido" data-duel="true">
          {[season.playerTeam, rival].map((team, index) => {
            const entry = STARTER_DECKS.find((deck) => deck.id === team)
            return entry && <img key={team} className={styles.fighter} data-side={index ? 'rival' : 'own'} alt=""
              src={commanderPortrait(commanderForDeck(entry, index ? undefined : commanderByDeck[team]))} />
          })}
          <small>{matchUp.label} · {matchUp.home === season.playerTeam ? 'en casa' : 'fuera'}</small>
          <div className={styles.versus}>
            <Team team={season.playerTeam} me={season.playerTeam} />
            <b>vs</b>
            <Team team={rival} me={season.playerTeam} />
          </div>
          <RivalScouting season={season} rival={rival} />
          {halfPlayed && <p className={styles.halfPlayed} data-testid="liga-a-medias">Lo dejaste a medias en el turno {halfPlayed.turn}: sigue donde ibas.</p>}
          <button type="button" className={styles.primary} data-testid="jugar-liga" onClick={() => navigate('/battle?liga=1')}>
            {halfPlayed ? 'Continuar el partido' : 'Jugar el partido'}
          </button>
          <p className={styles.live} role="status" aria-live="polite">{simulating ? 'Los demás partidos se están jugando ahora mismo…' : ''}</p>
        </section>
      )}
      {!matchUp && season.phase !== 'finished' && (
        <section className={styles.next}>
          <small>{season.phase === 'cup' ? 'Ya no sigues en la copa' : 'Jornada en juego'}</small>
          <p className={simulating ? styles.live : undefined} role="status" aria-live="polite">{simulating ? (season.phase === 'cup' ? 'La copa se está jugando: mira cómo avanza el cuadro.' : 'Se están jugando los demás partidos…') : 'Todo listo.'}</p>
        </section>
      )}

      {season.phase !== 'league' && <MySeason season={season} />}
      {season.phase !== 'league' && <Bracket season={season} />}
      <div className={styles.columns}>
        <Standings season={season} />
        <div className={styles.side}>
          <RoundResults key={season.round} season={season} />
          <MyCalendar season={season} />
        </div>
      </div>
      <LeagueRules />
      {/* Mejora 7: confirmación dentro de la página, no la ventana del navegador. */}
      {confirmAbandon ? (
        <div className={styles.confirm} role="alertdialog" aria-labelledby="abandonar-titulo" data-testid="confirmar-abandono">
          <strong id="abandonar-titulo">¿Abandonar esta temporada? Se perderá todo lo jugado.</strong>
          <button type="button" className={styles.danger} onClick={() => { setConfirmAbandon(false); abandon() }} autoFocus>Sí, abandonar</button>
          <button type="button" className={styles.cancel} onClick={() => setConfirmAbandon(false)}>Seguir jugando</button>
        </div>
      ) : (
        <button type="button" className={styles.abandon} onClick={() => setConfirmAbandon(true)}>Abandonar la temporada</button>
      )}
    </div>
    </>
  )
}
