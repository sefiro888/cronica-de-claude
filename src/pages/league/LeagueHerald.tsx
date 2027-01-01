import { useMemo, useState } from 'react'
import { FACTION_BY_ID, STARTER_DECKS, commanderForDeck, type CommanderDefinition } from '../../game'
import { heraldEdition, lastEdition, rivalWords } from '../../league/herald'
import type { LeagueSeason } from '../../league/league'
import { usePreferences } from '../../store/preferences'
import { commanderPortrait } from '../../utils/commanderArt'
import styles from './LeagueHerald.module.css'

/** Último número que el jugador ha doblado: al volver a la Liga no se le abre otra vez. */
const READ_KEY = 'cronicas-nexo-heraldo-leido'
const readMark = (): string | null => { try { return localStorage.getItem(READ_KEY) } catch { return null } }
const saveMark = (mark: string): void => { try { localStorage.setItem(READ_KEY, mark) } catch { /* sin almacenamiento solo se vuelve a abrir */ } }

const deckOf = (team: string) => STARTER_DECKS.find((deck) => deck.id === team)
const nameOf = (team: string): string => { const deck = deckOf(team); return deck ? FACTION_BY_ID[deck.faction].name : team }

/**
 * H21 · El Heraldo de la Liga. Sale desplegado con cada jornada nueva y, una
 * vez doblado, queda en una tira con el titular: así no aleja el botón de
 * jugar a quien solo quiere el siguiente partido.
 */
export function LeagueHerald({ season }: { readonly season: LeagueSeason }) {
  const commanderByDeck = usePreferences((state) => state.commanderByDeck)
  const last = lastEdition(season)
  const mark = `${season.id}:${last}`
  const [folded, setFolded] = useState(() => readMark() === mark)
  const [round, setRound] = useState(last ?? 0)
  const edition = useMemo(() => heraldEdition(season, round, nameOf), [season, round])
  const words = useMemo(() => rivalWords(season, nameOf), [season])
  if (last === undefined || !edition) return null

  const leaderOf = (team: string): CommanderDefinition | undefined => {
    const deck = deckOf(team)
    return deck && commanderForDeck(deck, team === season.playerTeam ? commanderByDeck[team] : undefined)
  }
  const fold = () => { saveMark(mark); setFolded(true); setRound(last) }

  if (folded) {
    return (
      <button type="button" className={styles.strip} onClick={() => setFolded(false)} data-testid="heraldo-doblado" aria-expanded="false">
        <b>El Heraldo del Nexo</b><span>Jornada {last + 1}: {edition.headline}</span><i>Abrir</i>
      </button>
    )
  }

  const winner = leaderOf(edition.cover.result!.winner)
  const speaker = words && round === last ? leaderOf(words.rival) : undefined
  return (
    <article className={styles.paper} aria-labelledby="heraldo-titular" data-testid="heraldo">
      <header className={styles.masthead}>
        <span className={styles.issue}>
          <button type="button" onClick={() => setRound(round - 1)} disabled={round === 0} aria-label="Número anterior">‹</button>
          Número {round + 1}
          <button type="button" onClick={() => setRound(round + 1)} disabled={round >= last} aria-label="Número siguiente">›</button>
        </span>
        <strong>El Heraldo del Nexo</strong>
        <button type="button" className={styles.fold} onClick={fold}>Doblar el periódico</button>
      </header>
      <div className={styles.body}>
        <section className={styles.front}>
          <h2 id="heraldo-titular">{edition.headline}</h2>
          {winner && <figure><img src={commanderPortrait(winner)} alt="" /><figcaption>{winner.name}, al mando de {nameOf(edition.cover.result!.winner)}.</figcaption></figure>}
          <p className={styles.lead}>{edition.lead}</p>
        </section>
        <section className={styles.stories}>
          {edition.surprise && <div><h3>{edition.surprise.title}</h3><p>{edition.surprise.text}</p></div>}
          {words && speaker && (
            <blockquote data-testid="heraldo-rival">
              <h3>Habla tu próximo rival</h3>
              <img src={commanderPortrait(speaker)} alt="" />
              <p>«{words.text}»</p>
              <cite>{speaker.name}, de {nameOf(words.rival)}</cite>
            </blockquote>
          )}
          <div><h3>Breves</h3><ul>{edition.briefs.map((brief) => <li key={brief}>{brief}</li>)}</ul></div>
        </section>
        <section className={styles.scores}>
          <h3>Resultados</h3>
          <ul>
            {edition.results.map((fixture) => (
              <li key={fixture.home} data-me={fixture === edition.cover || undefined}>
                {[fixture.home, fixture.away].map((team) => (
                  <span key={team} data-won={fixture.result!.winner === team || undefined}>{nameOf(team)}{fixture.result!.winner === team && <span className={styles.srOnly}> (gana)</span>}</span>
                ))}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </article>
  )
}
