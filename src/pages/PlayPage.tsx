import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FactionAdvisor } from './FactionAdvisor'
import { rivalSummary } from './rivalSummary'
import { RIVAL_TIPS } from './rivalTips'
import { nemesisOf } from '../progress/rivalMemory'
import { useKeepsakes, versusTally } from '../store/keepsakes'
import { DECK_DESCRIPTIONS, DECK_SHOWCASE, PERSONALITIES } from './play/playContent'
import { FactionRoster, type RosterSide } from './play/FactionRoster'
import { Fighter } from './play/Fighter'
import { MysteryRival } from './play/MysteryRival'
import { completedLessons } from './battle/LessonPanel'
import { WorldAtmosphere } from '../components/WorldAtmosphere'
import { SCENARIO_OPTIONS as SCENARIOS } from '../battle/scenarioCatalog'
import { SCENARIO_ATLAS } from '../battle/scenarioEnvironments'
import { resolveScenario } from '../battle/scenarioForFaction'
import { preloadBattleAssets } from '../battle/preloadBattleAssets'
import { CARD_BY_ID, COMMANDER_BY_ID, COMMANDERS, FACTION_BY_ID, OPTIONAL_RULES, STARTER_DECKS, commanderForDeck } from '../game'
import { FACTION_LESSONS, LESSONS } from '../game/tutorialLessons'
import { adaptiveDifficulty } from '../store/adaptiveDifficulty'
import { DIFFICULTY_OPTIONS, HIDDEN_RIVAL, MIRROR_RIVAL, usePreferences, type RivalPersonality, type ScenarioId } from '../store/preferences'
import { useRecords } from '../store/records'
import { useProgress } from '../progress/store'
import { factionRankLine, rankFromWins } from '../store/factionRank'
import { evaluateDailyChallenge } from '../store/dailyChallenge'
import { miniArt, withBase } from '../utils/assets'
import stage from './play/DuelStage.module.css'
import styles from './PlayPage.module.css'
import { callCommander } from '../services/commanderCalls'

/** Sala de duelo: los dos comandantes frente a frente sobre el escenario
 * elegido, con todas las facciones y las condiciones a la vista. */
export function PlayPage() {
  const navigate = useNavigate()
  const [lessonsDone] = useState(completedLessons)
  const [side, setSide] = useState<RosterSide>('own')
  // La guía arranca en la facción del mazo elegido.
  const [guideFaction, setGuideFaction] = useState<string>(() =>
    STARTER_DECKS.find((deck) => deck.id === usePreferences.getState().selectedDeckId)?.faction ?? 'fury')
  const preferences = usePreferences()
  const records = useRecords((state) => state.records)
  const daily = useMemo(() => evaluateDailyChallenge(records), [records])
  const deck = useMemo(() => STARTER_DECKS.find((candidate) => candidate.id === preferences.selectedDeckId) ?? STARTER_DECKS[0]!, [preferences.selectedDeckId])
  const wins = useProgress((state) => state.factionWins[deck.faction] ?? 0)
  // Mejora 114: rango con la facción elegida, según tus victorias contra la IA.
  const rankLine = useMemo(() => factionRankLine(
    FACTION_BY_ID[deck.faction].name,
    rankFromWins(wins),
  ), [wins, deck])
  const commander = commanderForDeck(deck, preferences.commanderByDeck[deck.id])
  const leaders = COMMANDERS.filter((option) => option.faction === deck.faction)
  const mirror = preferences.opponentDeckId === MIRROR_RIVAL
  const hidden = preferences.opponentDeckId === HIDDEN_RIVAL
  // Elegir para uno mismo la facción que tenía el rival la deja sin dueño al
  // otro lado: la partida sortea otra, y aquí se enseña eso mismo.
  const rival = useMemo(
    () => STARTER_DECKS.find((candidate) => candidate.id === preferences.opponentDeckId && candidate.id !== deck.id),
    [preferences.opponentDeckId, deck.id],
  )
  useEffect(() => {
    // Deja responder al selector antes de anticipar solo las cartas de ambos mazos elegidos.
    const timer = window.setTimeout(() => preloadBattleAssets(deck, preferences.scenario, commander.id, rival), 450)
    return () => window.clearTimeout(timer)
  }, [deck, preferences.scenario, commander.id, rival])
  const summary = useMemo(() => rival && rivalSummary(rival), [rival])
  const versus = useKeepsakes((state) => state.versus)
  const history = useRecords((state) => state.records)
  const tally = versusTally({ versus }, history)
  const score = rival && tally[rival.faction]
  const nemesis = Boolean(rival) && nemesisOf(tally) === rival?.faction
  const scene = SCENARIO_ATLAS.find((entry) => entry.id === resolveScenario(preferences.scenario, deck.faction))
  const candidates = useMemo(() => STARTER_DECKS.filter((candidate) => candidate.id !== deck.id).map((candidate) => commanderForDeck(candidate, undefined)), [deck.id])
  const difficulty = DIFFICULTY_OPTIONS.find((option) => option.value === preferences.aiDifficulty)

  const rivalPicker = (
    <label className={stage.rivalSelect}>
      <span>Rival</span>
      <select id="rival" value={rival || mirror || hidden ? preferences.opponentDeckId : 'random'} onChange={(event) => preferences.setOpponentDeck(event.target.value)}>
        <option value="random">Al azar</option>
        <option value={HIDDEN_RIVAL}>Tapado · no sabrás quién es</option>
        <option value={MIRROR_RIVAL}>Espejo · tu propio mazo</option>
        {STARTER_DECKS.filter((candidate) => candidate.id !== deck.id).map((candidate) => (
          <option key={candidate.id} value={candidate.id}>
            {COMMANDER_BY_ID[candidate.commanderId]?.name} · {candidate.name}
          </option>
        ))}
      </select>
    </label>
  )

  return (
    <div className={styles.page}>
      <div className={stage.hall}>
        <div className={stage.backdrop} aria-hidden="true">
          {scene && <img key={scene.id} src={withBase(scene.panorama)} alt="" />}
        </div>
        <WorldAtmosphere />
        <div className={stage.duel}>
          <Fighter side="own" label="Tu bando" commander={commander} title={deck.name}>
            <p className={stage.description}>{DECK_DESCRIPTIONS[deck.faction]}</p>
            <div className={stage.insignia} aria-label="Cartas insignia" role="group">
              {DECK_SHOWCASE[deck.faction]?.map((cardId) => {
                const card = CARD_BY_ID[cardId]
                return card ? <img key={cardId} src={miniArt(card.art.webp)} alt={card.name} title={card.name} /> : null
              })}
            </div>
            {leaders.length > 1 && (
              <div className={stage.leaders} role="group" aria-label={`Comandante de ${deck.name}`}>
                {leaders.map((option) => (
                  <button key={option.id} type="button" aria-pressed={option.id === commander.id} title={option.rules}
                    onClick={() => { preferences.setCommander(deck.id, option.id); callCommander(option) }}>{option.name}</button>
                ))}
              </div>
            )}
            <p className={stage.power}>{commander.rules} <b>{commander.power.name}:</b> {commander.power.description}</p>
            <p className={stage.rank} data-testid="faction-rank">{rankLine}</p>
          </Fighter>

          <div className={stage.center}>
            <header>
              <small>Escaramuza contra la IA</small>
              <h1>Selecciona tu mazo</h1>
              <p className={stage.daily} data-done={daily.done || undefined}>
                <span aria-hidden="true">{daily.done ? '✓' : '◆'}</span>
                <span><b>Reto de hoy{daily.done ? ' superado' : ''}: {daily.title}.</b> {daily.description}</span>
              </p>
            </header>
            <img className={stage.versus} src={withBase('/assets/interface/modo-escaramuza.webp')} alt="" width="720" height="720" />
            <section className={stage.terms} aria-label="Preparativos de la escaramuza">
              <div className={stage.difficulty} role="group" aria-label="Dificultad">
                {DIFFICULTY_OPTIONS.map((option, index) => (
                  <button key={option.value} type="button" data-level={index + 1} aria-pressed={option.value === preferences.aiDifficulty}
                    onClick={() => preferences.setAiDifficulty(option.value)}>
                    <i aria-hidden="true">{Array.from({ length: index + 1 }, (_, gem) => <b key={gem} />)}</i>{option.label}
                  </button>
                ))}
              </div>
              <p className={stage.hint}>{difficulty?.hint}{preferences.dynamicDifficulty && <span data-testid="dificultad-adaptada"> Adaptable: ahora jugaría en {DIFFICULTY_OPTIONS.find((option) => option.value === adaptiveDifficulty(preferences.aiDifficulty, records))?.label}.</span>}</p>
              <div className={stage.selects}>
                <div>
                  <label htmlFor="stage">Escenario</label>
                  <select id="stage" value={preferences.scenario} title={SCENARIOS.find((option) => option.value === preferences.scenario)?.hint}
                    onChange={(event) => preferences.setScenario(event.target.value as ScenarioId)}>
                    {SCENARIOS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="personality">Carácter</label>
                  <select id="personality" value={preferences.rivalPersonality} title={PERSONALITIES.find((option) => option.value === preferences.rivalPersonality)?.hint}
                    onChange={(event) => preferences.setRivalPersonality(event.target.value as RivalPersonality)}>
                    {PERSONALITIES.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                </div>
              </div>
              <p className={stage.rules} data-testid="reglas-activas">
                <span>{preferences.optionalRules.length
                  ? OPTIONAL_RULES.filter(({ id }) => preferences.optionalRules.includes(id)).map(({ name }) => name).join(' · ')
                  : 'Con las reglas de siempre'}</span>
                <Link to="/settings#reglas">{preferences.optionalRules.length ? 'Cambiar' : 'Elegir reglas'}</Link>
                <Link to="/atlas">Ver el Atlas</Link>
              </p>
            </section>
            {/* La campanilla la pone la capa de menús (AppShell): aquí sonaba doble. */}
            <button type="button" className={stage.enter} onClick={() => navigate('/battle')}><span>Entrar al tablero →</span></button>
          </div>

          {rival
            ? <Fighter side="rival" label={nemesis ? 'Tu rival · tu némesis' : 'Tu rival'} commander={COMMANDER_BY_ID[rival.commanderId] ?? commander} title={rival.name}>
              <p className={stage.description}>{DECK_DESCRIPTIONS[rival.faction]}</p>
              {summary && (
                <div className={stage.scouting} data-testid="rival-summary">
                  <span data-testid="tanteo-rival"><b>{score?.played ? `Le has ganado ${score.won} de ${score.played}.` : 'Aún no os habéis enfrentado.'}</b> {RIVAL_TIPS[rival.faction]}</span>
                  <span><b>Su poder:</b> {COMMANDER_BY_ID[rival.commanderId]?.power.name}</span>
                  <span><b>A vigilar:</b> {summary.threats.join(', ')}</span>
                  {summary.keywords.length > 0 && <span><b>Palabras clave:</b> {summary.keywords.map((entry) => `${entry.label} ×${entry.count}`).join(' · ')}</span>}
                </div>
              )}
              {rivalPicker}
            </Fighter>
            : mirror
              ? <Fighter side="rival" label="Tu rival" commander={commander} title="Tu propio reflejo" mirrored>
                <p className={stage.description}>Tus mismas cartas y tu mismo comandante, en manos de la IA. Solo cuenta jugar mejor.</p>
                {rivalPicker}
              </Fighter>
              : <MysteryRival candidates={candidates} hidden={hidden}>
                {/* El número sale del catálogo para que no se quede viejo. */}
                <p className={stage.description}>{hidden ? 'Eliges tu mano y juegas tu primer turno a ciegas: el rival se descubre cuando le toca jugar.' : `Se sortea entre las otras ${STARTER_DECKS.length - 1} facciones al empezar.`}</p>
                {rivalPicker}
              </MysteryRival>}
        </div>
        <FactionRoster side={side} onSide={setSide} />
      </div>

      <div id="antes-de-jugar" className={styles.below}>
        <section className={styles.lessons} aria-label="Aprende a jugar">
          <h2>Aprende a jugar</h2>
          <p>Cuatro partidas cortas, con una idea cada una.</p>
          <div className={styles.lessonList}>
            {LESSONS.map((lesson) => (
              <Link key={lesson.id} to={`/battle?leccion=${lesson.id}`} className={styles.lesson} data-done={lessonsDone.includes(lesson.id) || undefined}>
                <span className={styles.lessonNumber}>{lessonsDone.includes(lesson.id) ? '✓' : lesson.number}</span>
                <span><strong>{lesson.title}</strong><em>{lesson.summary}</em></span>
              </Link>
            ))}
          </div>
          {/* Mejora 76: una partida guiada por cada facción, con su mazo, su
              comandante y su poder. Por defecto, la del mazo elegido. */}
          <div className={styles.factionGuide}>
            <label>
              <span>Guía de facción</span>
              <select value={guideFaction} onChange={(event) => setGuideFaction(event.target.value)} aria-label="Facción de la guía">
                {FACTION_LESSONS.map((lesson) => (
                  <option key={lesson.id} value={lesson.faction}>{lesson.title.replace('Guía de ', '')}{lessonsDone.includes(lesson.id) ? ' ✓' : ''}</option>
                ))}
              </select>
            </label>
            <Link to={`/battle?leccion=faccion-${guideFaction}`} className={styles.factionGuideStart}>Jugar la guía →</Link>
          </div>
        </section>
        <aside className={styles.advice} aria-label="Consejo para elegir">
          <h2>¿Por dónde empiezo?</h2>
          <p>Dos preguntas y te proponemos una facción a tu medida.</p>
          <FactionAdvisor onChoose={(deckId) => {
            preferences.setSelectedDeck(deckId)
            setSide('own')
            window.scrollTo({ top: 0, behavior: preferences.reducedMotion ? 'auto' : 'smooth' })
          }} />
          <Link className={styles.academy} to="/aprender">Ir a la Academia: partidas de ejemplo y cuestionario →</Link>
        </aside>
      </div>
    </div>
  )
}
