import { useMemo, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { RELEASE_NOTES } from './home/releaseNotes'
import { CARD_BY_ID, FACTION_BY_ID, PLAYABLE_FACTIONS, STARTER_DECKS } from '../game'
import { FactionSigil } from '../components/FactionSigil'
import { WorldAtmosphere } from '../components/WorldAtmosphere'
import { evaluateAchievements } from '../store/achievements'
import { evaluateDailyChallenge } from '../store/dailyChallenge'
import { FeatureMedallions, PlayerChronicle } from './home/HomeStats'
import { useOpening } from '../intro/openingStore'
import { useMatchStore } from '../store/match'
import { usePreferences } from '../store/preferences'
import { useRecords } from '../store/records'
import { totalPacks, useCollection } from '../store/collection'
import { TOWER_FLOORS } from '../store/tower'
import { isLeagueStamped } from '../league/battle'
import { roundCount, standings } from '../league/league'
import { useLeague } from '../store/league'
import { withBase } from '../utils/assets'
import { gameFacts, resumableMatch, summarizeForHome } from './home/homeSummary'
import { WORLD_CHAPTERS, WORLD_CREATURES } from './home/worldAtlas'
import styles from './HomePage.module.css'

function SceneImage({ name, eager = false, className }: { name: string; eager?: boolean; className: string | undefined }) {
  return <img className={className} src={withBase(`/assets/interface/${name}.webp`)}
    srcSet={`${withBase(`/assets/interface/${name}-small.webp`)} 800w, ${withBase(`/assets/interface/${name}.webp`)} 1680w`}
    sizes="(max-width: 720px) 1400px, 100vw" alt="" loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} decoding="async" />
}

export function HomePage() {
  const records = useRecords((state) => state.records)
  const claimed = useCollection((state) => state.claimed)
  const packs = useCollection(totalPacks)
  const match = useMatchStore((state) => state.match)
  // Una partida de la Torre o de la Liga se reanuda en su modo: en «/battle» a
  // secas se tomaría por escaramuza y empezaría otra.
  const resumePath = match && 'towerPreparation' in match ? '/battle?tower=1'
    : isLeagueStamped(match) ? '/battle?liga=1'
      : '/battle'
  const selectedDeckId = usePreferences((state) => state.selectedDeckId)
  const setSelectedDeck = usePreferences((state) => state.setSelectedDeck)
  const firstWinFactions = usePreferences((state) => state.firstWinFactions)
  const [nowMs] = useState(() => Date.now())
  const weeklySummary = useMemo(() => {
    const weekAgo = nowMs - 7 * 24 * 60 * 60 * 1000
    const recent = records.filter((r) => r.finishedAt >= weekAgo)
    const wins = recent.filter((r) => r.won).length
    return { total: recent.length, wins, rate: recent.length > 0 ? Math.round((wins / recent.length) * 100) : 0 }
  }, [records, nowMs])
  const activeFaction = FACTION_BY_ID[STARTER_DECKS.find((deck) => deck.id === selectedDeckId)?.faction ?? 'fury']
  const resume = useMemo(() => resumableMatch(match), [match])
  const me = useMemo(() => summarizeForHome(records), [records])
  const daily = useMemo(() => evaluateDailyChallenge(records), [records])
  const achievements = useMemo(() => evaluateAchievements(records, claimed), [records, claimed])
  const unlocked = achievements.filter((achievement) => achievement.unlocked).length
  const facts = useMemo(() => gameFacts(), [])
  const season = useLeague((state) => state.season)
  const seasonLine = useMemo(() => {
    if (!season) return undefined
    const position = standings(season).findIndex((row) => row.team === season.playerTeam) + 1
    const team = FACTION_BY_ID[STARTER_DECKS.find((deck) => deck.id === season.playerTeam)?.faction ?? 'fury'].name
    if (season.phase === 'league') return `Tu temporada con ${team}: jornada ${season.round + 1} de ${roundCount(season)}, vas ${position}.º`
    if (season.phase === 'cup') return `Tu temporada con ${team}: se juega la Copa del Nexo`
    return `Tu temporada con ${team} ha terminado: ${season.champion === season.playerTeam ? '¡eres campeón!' : 'mira quién se llevó la copa'}`
  }, [season])

  return (
    <div className={styles.page} style={{ '--home-accent': activeFaction.accentColor } as CSSProperties}>
      <section className={styles.hero} aria-labelledby="home-title">
        <SceneImage name="nexo-convergencia-v1" eager className={styles.heroArt} />
        <div className={styles.heroShade} style={{ background: `radial-gradient(ellipse at 50% 30%, color-mix(in srgb, ${activeFaction.accentColor} 18%, transparent), transparent 68%)` }} aria-hidden="true" />
        <WorldAtmosphere />
        <div className={styles.heroContent}>
          <span className={styles.eyebrow}><span aria-hidden="true">✦</span> Un mundo. {PLAYABLE_FACTIONS.length} destinos.</span>
          <h1 id="home-title" className={styles.title} aria-label="CRÓNICAS DEL NEXO">CRÓNICAS <span>DEL NEXO</span></h1>
          <p className={styles.lead}>Los mundos convergen.<br />Tu voluntad decide qué permanece.</p>
          <p className={styles.heroDescription}>Canaliza la Esencia, despliega tus cartas sobre un tablero vivo y quiebra el Nexo de tu rival.</p>
          <div className={styles.buttons}>
            {resume && <Link className={styles.primary} to={resumePath}>Continuar partida <span aria-hidden="true">↗</span></Link>}
            <Link className={resume ? styles.secondary : styles.primary} to="/play">{resume ? 'Nueva escaramuza' : 'Iniciar partida'} <span aria-hidden="true">↗</span></Link>
            <Link className={styles.secondary} to="/gallery">Explorar cartas</Link>
            <button type="button" className={styles.secondary} onClick={() => useOpening.getState().play()}>Ver la presentación <span aria-hidden="true">▶</span></button>
          </div>
          {resume && <p className={styles.resume}>Turno {resume.turn} contra {resume.rivalCommanderName} · tu Nexo {resume.myNexus} — el suyo {resume.rivalNexus}{resume.myTurn ? ' · te toca mover' : ' · mueve el rival'}</p>}
        </div>
        <a className={styles.scrollHint} href="#territorios"><span aria-hidden="true">↓</span> Explora los territorios</a>
        <div className={styles.heroCaption} aria-hidden="true"><span>EL NEXO</span>Todos los caminos se encuentran aquí.</div>
      </section>

      <FeatureMedallions facts={{ board: facts.board, cards: facts.cards, factions: PLAYABLE_FACTIONS.length, cardsPerDeck: facts.cardsPerDeck }} />

      {me.hasHistory && (
        <>
          <PlayerChronicle progress={{
            played: me.played, won: me.won, winRate: me.winRate, streak: me.streak,
            unlocked, achievements: achievements.length, lastDeckName: me.lastDeckName,
            daily, packs,
          }} />
          <div style={{ maxWidth: 1120, margin: '0 auto 18px', padding: '10px 16px', borderRadius: 12, background: 'rgba(14,18,28,0.84)', border: '1px solid rgba(239,202,119,0.26)', display: 'flex', flexWrap: 'wrap', gap: 18, justifyContent: 'center', fontSize: 13 }}>
            <span>📅 <strong>Últimos 7 días:</strong> {weeklySummary.total} partidas · {weeklySummary.wins} victorias ({weeklySummary.rate}%)</span>
            <span>🏆 <strong>Facciones conquistadas:</strong> {firstWinFactions.length} / {PLAYABLE_FACTIONS.length}</span>
          </div>
        </>
      )}

      <section id="territorios" className={styles.atlas} aria-labelledby="atlas-title">
        <header className={styles.sectionHeader}>
          <div><span className={styles.eyebrow}>El atlas del Nexo</span><h2 id="atlas-title">Elige a quién perteneces.</h2></div>
          <p>{PLAYABLE_FACTIONS.length} facciones. Todas abiertas desde el primer día.<br />Cada una, otra forma de conquistar el tablero.</p>
        </header>
        {WORLD_CHAPTERS.map((chapter, index) => (
          <section key={chapter.id} id={`territorio-${chapter.id}`} className={styles.realm} style={{ '--realm-color': chapter.color } as CSSProperties} aria-labelledby={`chapter-${chapter.id}`}>
            <SceneImage name={chapter.image} className={styles.realmArt} />
            <div className={styles.realmShade} aria-hidden="true" />
            <div className={styles.realmIntro}>
              <span className={styles.chapterNumber} aria-hidden="true">0{index + 1}</span>
              <span className={styles.eyebrow}>{chapter.label}</span>
              <h3 id={`chapter-${chapter.id}`}>{chapter.title}</h3><p>{chapter.description}</p>
            </div>
            <ul className={styles.factions} style={{ '--faction-count': chapter.factions.length } as CSSProperties}>
              {chapter.factions.map((id) => {
                const faction = FACTION_BY_ID[id]
                const creature = CARD_BY_ID[WORLD_CREATURES[id]]
                const deck = STARTER_DECKS.find((candidate) => candidate.faction === id)
                return <li key={id}>
                  <Link className={styles.faction} data-faction={id} to="/play" onClick={() => { if (deck) setSelectedDeck(deck.id) }} aria-label={`Elegir ${faction.name}`}>
                    <img src={withBase(creature?.art.webp ?? '')} alt="" loading="lazy" decoding="async" />
                    <span className={styles.factionText}><FactionSigil faction={id} size="small" decorative /><strong>{faction.name}</strong><span className={styles.factionArrow} aria-hidden="true">↗</span><small>{faction.themes.join(' · ')}</small></span>
                  </Link>
                </li>
              })}
            </ul>
          </section>
        ))}
      </section>

      <section className={styles.towerCallout} aria-labelledby="tower-callout-title">
        <SceneImage name="torre-asedio-v1" className={styles.towerArt} />
        <div className={styles.calloutShade} aria-hidden="true" />
        <WorldAtmosphere tower />
        <div className={styles.calloutContent}><span className={styles.eyebrow}>El desafío de los conquistadores</span><h2 id="tower-callout-title">Una cima.<br />{TOWER_FLOORS} razones para caer.</h2><p>Tu Nexo conserva las heridas. Tus decisiones, las consecuencias. Asciende hasta enfrentarte a ti mismo.</p><Link className={styles.primary} to="/tower">Descubrir la Torre <span aria-hidden="true">↗</span></Link></div>
        <span className={styles.calloutSeal} aria-hidden="true">{TOWER_FLOORS}<span>LA ASCENSIÓN</span></span>
      </section>
      <section className={styles.leagueCallout} aria-labelledby="league-callout-title" data-testid="liga-portada">
        <div className={styles.leagueSigils} aria-hidden="true">
          {PLAYABLE_FACTIONS.map((faction) => <FactionSigil key={faction.id} faction={faction.id} size="small" decorative />)}
        </div>
        <span className={styles.eyebrow}>Una temporada entera</span>
        <h2 id="league-callout-title">{PLAYABLE_FACTIONS.length} facciones. Una copa.</h2>
        <p>Todos contra todos, jornada a jornada. Los ocho mejores se juegan la Copa del Nexo al mejor de tres.</p>
        {seasonLine && <p className={styles.leagueStatus}>{seasonLine}</p>}
        <Link className={styles.primary} to="/liga">{season ? 'Seguir la temporada' : 'Jugar la Liga'} <span aria-hidden="true">↗</span></Link>
      </section>
      <div className={styles.closing}><span aria-hidden="true">✦</span><p>La próxima crónica empieza con una decisión.</p><Link className={styles.secondary} to="/play">Elige tu comandante <span aria-hidden="true">→</span></Link></div>
      <details className={styles.releaseNotes} data-testid="release-notes">
        <summary>Novedades · {RELEASE_NOTES[0]!.date}</summary>
        {RELEASE_NOTES.map((note) => (
          <section key={note.date}>
            <h3>{note.title} <small>{note.date}</small></h3>
            <ul>{note.items.map((item) => <li key={item}>{item}</li>)}</ul>
          </section>
        ))}
      </details>
    </div>
  )
}
