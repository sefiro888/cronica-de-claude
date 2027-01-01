import { useMemo, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { RELEASE_NOTES } from './home/releaseNotes'
import { CARD_BY_ID, FACTION_BY_ID, PLAYABLE_FACTIONS, STARTER_DECKS } from '../game'
import { Drawers } from '../components/Drawers'
import { FactionSigil } from '../components/FactionSigil'
import { WorldAtmosphere } from '../components/WorldAtmosphere'
import { useFestival } from '../progress/useFestival'
import { LivingPainting } from '../components/living/LivingPainting'
import { evaluateAchievements } from '../store/achievements'
import { evaluateDailyChallenge } from '../store/dailyChallenge'
import { FeatureMedallions, PlayerChronicle } from './home/HomeStats'
import { ProgressBoard } from './home/ProgressBoard'
import { TodayCorner } from './home/TodayCorner'
import { WhatsNew } from './home/WhatsNew'
import { useProgress } from '../progress/store'
import { ModeGates, type ModeGate } from './home/ModeGates'
import { useOpening } from '../intro/openingStore'
import { useMatchStore } from '../store/match'
import { usePreferences } from '../store/preferences'
import { useRecords } from '../store/records'
import { useLastFaction } from '../store/lastFaction'
import { isCardDiscovered, totalPacks, useCollection } from '../store/collection'
import { TOWER_FLOORS, towerFloorCount, useTower } from '../store/tower'
import { LESSONS } from '../game/tutorialLessons'
import { SCENARIO_OPTIONS } from '../battle/scenarioCatalog'
import { completedLessons } from './battle/LessonPanel'
import { isLeagueStamped } from '../league/battle'
import { roundCount, standings } from '../league/league'
import { useLeague } from '../store/league'
import { playerName, usePlayers } from '../store/players'
import { withBase } from '../utils/assets'
import { gameFacts, resumableMatch, summarizeForHome } from './home/homeSummary'
import { WORLD_CHAPTERS } from './home/worldAtlas'
import styles from './HomePage.module.css'

/** Un territorio abierto: su pintura de fondo y sus pueblos, cada uno a un clic de jugar con él. */
function Realm({ chapter, onPick }: { readonly chapter: (typeof WORLD_CHAPTERS)[number]; readonly onPick: (deckId: string) => void }) {
  return (
    <div className={styles.realm} style={{ '--realm-color': chapter.color } as CSSProperties}>
      <LivingPainting name={chapter.image} focus={[0.5, 0.46]} tint={chapter.color} />
      <div className={styles.realmShade} aria-hidden="true" />
      <p className={styles.realmIntro}>{chapter.description}</p>
      <ul className={styles.factions} data-count={chapter.factions.length}>
        {chapter.factions.map((id) => {
          const faction = FACTION_BY_ID[id]
          const deck = STARTER_DECKS.find((candidate) => candidate.faction === id)
          return <li key={id}>
            <Link className={styles.faction} data-faction={id} to="/play" onClick={() => { if (deck) onPick(deck.id) }} aria-label={`Elegir ${faction.name}`}>
              <img src={withBase(`/assets/territorios/${id}.webp`)} alt="" width="648" height="480" loading="lazy" decoding="async" />
              <span className={styles.factionText}><FactionSigil faction={id} size="small" decorative /><strong>{faction.name}</strong><span className={styles.factionArrow} aria-hidden="true">↗</span><small>{faction.themes.join(' · ')}</small></span>
            </Link>
          </li>
        })}
      </ul>
    </div>
  )
}

export function HomePage() {
  const festival = useFestival()
  const records = useRecords((state) => state.records)
  const claimed = useCollection((state) => state.claimed)
  const packs = useCollection(totalPacks)
  const match = useMatchStore((state) => state.match)
  // Una partida de la Torre o de la Liga se reanuda en su modo: en «/battle» a
  // secas se tomaría por escaramuza y empezaría otra.
  const resumePath = match && 'towerPreparation' in match ? '/battle?tower=1'
    : isLeagueStamped(match) ? '/battle?liga=1'
    : match?.arranged?.startsWith('serie|') ? '/battle?serie=1'
    : match?.practiceTurn !== undefined ? '/battle?intento=1'
      : '/battle'
  const setSelectedDeck = usePreferences((state) => state.setSelectedDeck)
  const conquered = useProgress((state) => Object.keys(state.conquests).length)
  const [nowMs] = useState(() => Date.now())
  const notes = useRef<HTMLDetailsElement>(null)
  // Solo hace falta decirlo si en este ordenador juega alguien más.
  const playing = usePlayers(({ roster: { active, players } }) => (players.length > 1 ? playerName(players.find(({ id }) => id === active)!, players.findIndex(({ id }) => id === active)) : undefined))
  const activeFaction = FACTION_BY_ID[useLastFaction()]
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
  const owned = useCollection((state) => state.owned)
  const towerRun = useTower((state) => state.run)
  const [lessonsDone] = useState(() => completedLessons().length)
  const discovered = useMemo(() => Object.keys(CARD_BY_ID).filter((id) => isCardDiscovered(id, owned)).length, [owned])
  const seasonShort = useMemo(() => {
    if (!season) return 'Empieza tu temporada'
    if (season.phase === 'league') return `Jornada ${season.round + 1} de ${roundCount(season)}`
    return season.phase === 'cup' ? 'Se juega la Copa' : 'Temporada terminada'
  }, [season])
  const modes: readonly ModeGate[] = [
    { id: 'escaramuza', to: '/play', name: 'Escaramuza', tagline: 'Un duelo contra la IA, a tu manera.', status: daily.done ? 'Reto de hoy superado' : `Reto: ${daily.title}`, calling: !daily.done },
    { id: 'torre', to: '/tower', name: 'Torre del Nexo', tagline: 'Sube sin curarte. Llega a la cima.', status: towerRun ? `Piso ${towerRun.floor} de ${towerFloorCount(towerRun)}` : `${TOWER_FLOORS} pisos te esperan`, calling: Boolean(towerRun) },
    { id: 'liga', to: '/liga', name: 'Liga del Nexo', tagline: 'Una temporada, una copa.', status: seasonShort, calling: season !== undefined && season.phase !== 'finished' },
    { id: 'aprender', to: '/aprender', name: 'Academia', tagline: 'Lecciones y partidas comentadas.', status: lessonsDone >= LESSONS.length ? 'Lecciones completas' : `${lessonsDone} de ${LESSONS.length} lecciones` },
    { id: 'atlas', to: '/atlas', name: 'Atlas', tagline: 'Los campos de batalla del Nexo.', status: conquered > 0 ? `${conquered} de ${PLAYABLE_FACTIONS.length} pueblos te han visto ganar` : `${SCENARIO_OPTIONS.filter((option) => option.value !== 'auto').length} escenarios` },
    { id: 'coleccion', to: '/album', name: 'Colección', tagline: 'Sobres, forja y álbum.', status: packs > 0 ? `${packs} ${packs === 1 ? 'sobre' : 'sobres'} por abrir` : `${discovered} cartas descubiertas`, calling: packs > 0 },
  ]

  return (
    <div className={styles.page} style={{ '--home-accent': activeFaction.accentColor } as CSSProperties}>
      <section className={styles.hero} aria-labelledby="home-title">
        <LivingPainting name="nexo-convergencia-v1" focus={[0.66, 0]} eager tint={activeFaction.accentColor} />
        <div className={styles.heroShade} aria-hidden="true" />
        <WorldAtmosphere />
        <div className={styles.heroContent}>
          {festival
            ? <span className={styles.eyebrow} title={festival.tale} data-testid="fiesta-de-hoy"><span aria-hidden="true">✦</span> Hoy en el Nexo: {festival.name}</span>
            : <span className={styles.eyebrow}><span aria-hidden="true">✦</span> Un mundo. {PLAYABLE_FACTIONS.length} destinos.</span>}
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
          {playing && <p className={styles.resume} data-testid="jugando-como">Juegas como <strong>{playing}</strong>. <Link to="/settings#jugadores">Cambiar de jugador</Link></p>}
        </div>
        <ModeGates modes={modes} />
      </section>

      <FeatureMedallions facts={{ board: facts.board, cards: facts.cards, factions: PLAYABLE_FACTIONS.length, cardsPerDeck: facts.cardsPerDeck }} />

      {records[0] && <WhatsNew lastPlayed={records[0].finishedAt} now={nowMs} onSeeAll={() => {
        const all = notes.current
        if (!all) return
        all.open = true
        all.scrollIntoView({ block: 'start' })
        all.querySelector('summary')?.focus({ preventScroll: true })
      }} />}
      <TodayCorner now={nowMs} />

      {me.hasHistory && (
        <>
          <PlayerChronicle progress={{
            played: me.played, won: me.won, winRate: me.winRate, streak: me.streak,
            unlocked, achievements: achievements.length, lastDeckName: me.lastDeckName,
            packs,
          }} />
          <ProgressBoard records={records} daily={daily} now={nowMs} />
        </>
      )}

      <section id="territorios" className={styles.atlas} aria-labelledby="atlas-title">
        <header className={styles.sectionHeader}>
          <div><span className={styles.eyebrow}>El atlas del Nexo</span><h2 id="atlas-title">Elige a quién perteneces.</h2></div>
          <p>{PLAYABLE_FACTIONS.length} facciones. Todas abiertas desde el primer día.<br />Cada una, otra forma de conquistar el tablero.</p>
        </header>
        <Drawers label="Los territorios del Nexo" drawers={WORLD_CHAPTERS.map((chapter) => ({
          id: `territorio-${chapter.id}`, title: chapter.title, kicker: chapter.label, tint: chapter.color,
          image: withBase(`/assets/interface/${chapter.image}-small.webp`),
          note: <span className={styles.peoples}>{chapter.factions.map((id) => <FactionSigil key={id} faction={id} decorative />)}<b>{chapter.factions.length} pueblos</b></span>,
          children: <Realm chapter={chapter} onPick={setSelectedDeck} />,
        }))} />
      </section>

      <div className={styles.callouts}>
      <section className={styles.towerCallout} aria-labelledby="tower-callout-title">
        <LivingPainting name="torre-asedio-v1" focus={[0.65, 0.3]} storm={1} tint="#7fd8ff" />
        <div className={styles.calloutShade} aria-hidden="true" />
        <WorldAtmosphere tower />
        <div className={styles.calloutContent}><span className={styles.eyebrow}>El desafío de los conquistadores</span><h2 id="tower-callout-title">Una cima.<br />{TOWER_FLOORS} razones para caer.</h2><p>Tu Nexo conserva las heridas. Tus decisiones, las consecuencias. Asciende hasta enfrentarte a ti mismo.</p><Link className={styles.primary} to="/tower">Descubrir la Torre <span aria-hidden="true">↗</span></Link></div>
      </section>
      <section className={styles.leagueCallout} aria-labelledby="league-callout-title" data-testid="liga-portada">
        <img className={styles.leagueCup} src={withBase('/assets/interface/modo-liga.webp')} alt="" width="720" height="720" loading="lazy" decoding="async" />
        <span className={styles.eyebrow}>Una temporada entera</span>
        <h2 id="league-callout-title">{PLAYABLE_FACTIONS.length} facciones.<br />Una copa.</h2>
        <p>Todos contra todos, jornada a jornada. Los ocho mejores se juegan la Copa del Nexo al mejor de tres.</p>
        {seasonLine && <p className={styles.leagueStatus}>{seasonLine}</p>}
        <Link className={styles.primary} to="/liga">{season ? 'Seguir la temporada' : 'Jugar la Liga'} <span aria-hidden="true">↗</span></Link>
        <div className={styles.leagueSigils} aria-hidden="true">
          {PLAYABLE_FACTIONS.map((faction) => <FactionSigil key={faction.id} faction={faction.id} decorative />)}
        </div>
      </section>
      </div>
      <div className={styles.closing}><span aria-hidden="true">✦</span><p>La próxima crónica empieza con una decisión.</p><Link className={styles.secondary} to="/play">Elige tu comandante <span aria-hidden="true">→</span></Link></div>
      <details ref={notes} className={styles.releaseNotes} data-testid="release-notes">
        <summary>Novedades · {RELEASE_NOTES[0]!.date}</summary>
        {RELEASE_NOTES.map((note) => (
          <section key={note.title}>
            <h3>{note.title} <small>{note.date}</small></h3>
            <ul>{note.items.map((item) => <li key={item}>{item}</li>)}</ul>
          </section>
        ))}
        <p><Link to="/hoja-de-ruta">Ver la hoja de ruta: lo hecho y lo que viene</Link></p>
      </details>
    </div>
  )
}
