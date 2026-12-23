import { FactionAdvisor } from './FactionAdvisor'
import { rivalSummary } from './rivalSummary'
import { SCENARIO_OPTIONS as SCENARIOS } from '../battle/scenarioCatalog'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CARD_BY_ID, COMMANDER_BY_ID, COMMANDERS, FACTION_BY_ID, OPTIONAL_RULES, STARTER_DECKS, commanderForDeck } from '../game'
import { adaptiveDifficulty } from '../store/adaptiveDifficulty'
import { DIFFICULTY_OPTIONS, MIRROR_RIVAL, usePreferences, type AiDifficulty, type RivalPersonality, type ScenarioId } from '../store/preferences'
import { useRecords } from '../store/records'
import { factionRank, factionRankLine } from '../store/factionRank'
import { evaluateDailyChallenge } from '../store/dailyChallenge'
import { withBase } from '../utils/assets'
import { preloadBattleAssets } from '../battle/preloadBattleAssets'
import { FACTION_LESSONS, LESSONS } from '../game/tutorialLessons'
import { completedLessons } from './battle/LessonPanel'
import styles from './PlayPage.module.css'

const showcase: Record<string, readonly string[]> = {
  fury:   ['sabueso-brasa', 'dragon-caldera', 'lluvia-ceniza'],
  arcane: ['centinela-cristal', 'tejedora-escarcha', 'cometa-arcano'],
  nature: ['ciervo-sagrado', 'oso-forestal', 'crecimiento-salvaje'],
  order:  ['angel-celestial', 'paladin-glorioso', 'juicio-divino'],
  shadow: ['murcielago-sombra', 'nigromante-oscuro', 'pesadilla-mortal'],
  void:   ['basilisco-caos', 'leviatan-abismal', 'aniquilacion-vacio'],
  duna:   ['coloso-de-la-necropolis', 'devoradora-del-inframundo', 'escorpion-de-basalto'],
  fimbul: ['gigante-de-la-escarcha', 'lobo-de-fenrir', 'valquiria-de-la-eleccion'],
  samsara: ['danzante-de-la-destruccion', 'avatar-del-jabali', 'garuda-de-alas-de-sol'],
  jade:   ['dragon-del-rio-amarillo', 'general-de-los-mil-estandartes', 'zorra-de-nueve-colas'],
  olimpo: ['titan-encadenado', 'heroe-de-los-doce-trabajos', 'hidra-de-lerna'],
  sol: ['tzitzimitl-estrella-caida', 'serpiente-emplumada', 'monolito-viviente'],
  bestiario: ['behemot', 'kraken-del-abismo', 'bakunawa'],
  plaga: ['titan-de-la-plaga', 'zombi-contagiado', 'golem-de-carne-cosida'],
  marea: ['leviatan-de-las-simas', 'coloso-de-marea', 'oraculo-de-las-mareas'],
  forja: ['coloso-de-la-fundicion', 'titan-de-cuerda', 'reloj-del-gremio'],
  alba: ['kyros-el-que-salio-del-laberinto', 'ser-aldric-escudo-de-la-puerta', 'bran-pastor-de-robles'],
  grillete: ['el-desterrado-del-monte', 'el-sin-cuernos', 'sir-edmar-el-perjuro'],
  goblins: ['maquina-andante', 'el-gran-petardo', 'ingeniera-jefa'],
  tercios: ['piquero-de-flandes', 'el-gran-capitan', 'mosquetero-veterano'],
  kalevala: ['aguila-de-pohjola', 'ilmarinen-el-herrero', 'louhi-senora-de-pohjola'],
  corsarios: ['corsarios-capitan-de-la-quilla-negra', 'corsarios-abordador-del-velo', 'corsarios-navio-de-la-quilla-negra'],
  hongos: ['hongos-coloso-de-la-caverna', 'hongos-tejedor-de-filamentos', 'hongos-santuario-de-esporas'],
  enanos: ['enanos-coloso-de-las-puertas', 'enanos-cantero-del-porton', 'enanos-bastion-del-umbral'],
  centauros: ['centauros-senor-de-las-grandes-llanuras', 'centauros-jinete-de-la-tormenta', 'centauros-arquero-de-la-luna'],
  minotauros: ['minotauros-titan-de-los-pasajes', 'minotauros-campeon-de-bronce', 'minotauros-desafio-de-honor'],
  orcos: ['portador-de-cascos', 'berserker-de-la-pira', 'rinoceronte-de-guerra'],
  colosos: ['tiranosaurio-rex-el-ultimo-rey', 'megalodon-sombra-del-abismo', 'nido-de-raptores'],
}

const DECK_DESCRIPTIONS: Readonly<Record<string, string>> = {
  fury:   'Ataca pronto, domina la primera línea y convierte cada intercambio en brasas.',
  arcane: 'Frena el avance rival, congela sus piezas y gana ventaja con conocimiento.',
  nature: 'Crece sin prisa, cura tus unidades y aplasta al rival con la fuerza del bosque.',
  order:  'Forma una línea defensiva infranqueable y castiga con la justicia del Orden.',
  shadow: 'Drena la vida enemiga, revive desde el cementerio y conquista con el miedo.',
  void:   'Distorsiona el espacio, aniquila estructuras y golpea antes de que te vean venir.',
  duna:   'Paga con tu propia Vida como Ofrenda y remonta cuando el Tribunal falla a tu favor.',
  fimbul: 'Desafía a lo más fuerte del rival y pega más cuanto peor está tu propia unidad.',
  samsara: 'Deja morir a tus unidades a propósito: la rueda las devuelve mayores cada vez.',
  jade:   'Arrebata el Mandato Celestial y hazlo rendir mientras lo conserves.',
  olimpo: 'Golpea el Nexo enemigo para crecer sin freno, y decide a tiempo cuándo parar.',
  sol: 'Sacrifica a tus propias unidades para pagar cartas más fuertes y alimentar la Cuenta del Sol.',
  bestiario: 'Sin trucos: los cuerpos más grandes y directos del juego, coste por coste.',
  plaga: 'Infecta al ejército rival y quédate con lo que caiga: la horda crece de ambos lados del tablero.',
  forja: 'Empieza floja y se vuelve temible: cada fábrica que levantas da cuerda a tus autómatas. Si sobrevive al turno seis, gana.',
  marea: 'No mata: descoloca. Empuja al rival donde no quiere estar y cambia de plan según suba o baje el agua.',
  goblins: 'Tienta a la suerte con Chispa y convierte cada baja en una explosión. Bromuro te deja elegir entre dos resultados.',
  tercios: 'Mantén unidas tus filas: Formación refuerza tus tropas y Descarga permite disparar a través de tus aliados.',
  kalevala: 'Acumula Runo con tus hechizos para fortalecer al ejército. El Canto hunde al enemigo y retrasa su regreso.',
  corsarios: 'Versión de prueba: protege tus tropas con Niebla y activa Saqueo al destruir unidades rivales.',
  hongos: 'Versión de prueba: conecta tus unidades mediante el Micelio para curar y fortalecer la red.',
  enanos: 'Versión de prueba: levanta puertas, ábrelas para avanzar y ciérralas para resistir.',
  centauros: 'Versión de prueba: muévete antes de atacar y retírate para cambiar la línea de batalla.',
  minotauros: 'Versión de prueba: avanza dos casillas en línea recta para cargar; despeja corredores antes de atacar.',
  orcos: 'Versión de prueba: acumula Trofeos por las bajas y devora Despojos para fortalecer a tus Orcos.',
  colosos: 'Cría una manada en sus Nidos, alimenta a los superdepredadores y decide cuándo desencadenar la Extinción.',
  alba: 'Protege a tus héroes con Juramentos mientras suman Gestas: a la tercera se convierten en Leyenda.',
  grillete: 'Hiere, rodea y sube la Infamia: las unidades acorraladas del rival acaban desertando a tu bando.',
}

/** Mejora 24 · carácter del rival: cómo mueve las piezas que no tienen un golpe a mano. */
const PERSONALITIES: readonly { value: RivalPersonality; label: string; hint: string }[] = [
  { value: 'auto', label: 'Según su facción', hint: 'Cada facción tiene su carácter propio.' },
  { value: 'aggressive', label: 'Agresivo', hint: 'Avanza hacia tu Nexo en cuanto puede.' },
  { value: 'guarded', label: 'Defensivo', hint: 'Sale a cerrar el paso a quien pisa su mitad del tablero.' },
  { value: 'opportunist', label: 'Oportunista', hint: 'Se arrima a tus unidades más débiles para rematarlas.' },
]


export function PlayPage() {
  const navigate = useNavigate()
  const [lessonsDone] = useState(completedLessons)
  // La guía arranca en la facción del mazo elegido.
  const [guideFaction, setGuideFaction] = useState<string>(() =>
    STARTER_DECKS.find((deck) => deck.id === usePreferences.getState().selectedDeckId)?.faction ?? 'fury')
  const preferences = usePreferences()
  const records = useRecords((state) => state.records)
  const daily = useMemo(() => evaluateDailyChallenge(records), [records])
  const deck = useMemo(() => STARTER_DECKS.find((candidate) => candidate.id === preferences.selectedDeckId) ?? STARTER_DECKS[0]!, [preferences.selectedDeckId])
  // Mejora 114: rango con la facción elegida, según tus victorias contra la IA.
  const rankLine = useMemo(() => factionRankLine(
    FACTION_BY_ID[deck.faction].name,
    factionRank(records, new Set(STARTER_DECKS.filter((candidate) => candidate.faction === deck.faction).map((candidate) => candidate.id))),
  ), [records, deck])
  const commanderId = commanderForDeck(deck, preferences.commanderByDeck[deck.id]).id

  const rival = useMemo(
    () => STARTER_DECKS.find((candidate) => candidate.id === preferences.opponentDeckId),
    [preferences.opponentDeckId],
  )
  useEffect(() => {
    // Deja responder al selector antes de anticipar solo las cartas de ambos mazos elegidos.
    const timer = window.setTimeout(() => preloadBattleAssets(deck, preferences.scenario, commanderId, rival), 450)
    return () => window.clearTimeout(timer)
  }, [deck, preferences.scenario, commanderId, rival])
  const summary = useMemo(() => rival && rivalSummary(rival), [rival])
  const rivalHint = preferences.opponentDeckId === MIRROR_RIVAL
    ? 'Tus mismas cartas y tu mismo comandante, en manos de la IA. Solo cuenta jugar mejor.'
    : rival
    ? DECK_DESCRIPTIONS[rival.faction] ?? ''
    // El número sale del catálogo: decía «las otras cinco» a mano y se quedó
    // viejo en cuanto entró la séptima facción.
    : `Se sortea entre las otras ${STARTER_DECKS.length - 1} facciones al empezar.`

  const start = () => {
    // La campanilla la pone la capa de menús (AppShell): aquí sonaba doble.
    navigate('/battle')
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div><small>Escaramuza contra la IA</small><h1>Selecciona tu mazo</h1></div>
        <p>Cada mazo contiene 50 cartas y un comandante.<br /><span className={styles.note}>Nexo a 35 · tablero 8 × 8</span></p>
      </header>
      <div className={styles.daily} data-done={daily.done}>
        <span className={styles.dailyBadge}>{daily.done ? '✓' : '◆'}</span>
        <div className={styles.dailyBody}>
          <small>Reto de hoy{daily.done ? ' · completado' : ''}</small>
          <strong>{daily.title}</strong>
          <span>{daily.description}</span>
        </div>
      </div>
      {/* Tutorial jugable: tres partidas cortas con una idea cada una. Va
          antes de los preparativos porque es lo primero que necesita quien
          llega nuevo, y quien ya sabe jugar lo salta de un vistazo. */}
      <section className={styles.lessons} aria-label="Aprende a jugar">
        <small>Aprende a jugar · tres partidas cortas · <Link className={styles.atlasLink} to="/aprender">partidas de ejemplo y cuestionario</Link></small>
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
      <FactionAdvisor onChoose={(deckId) => {
        preferences.setSelectedDeck(deckId)
        document.querySelector('[data-selected="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }} />
      {/* Preparativos de la escaramuza: hasta ahora el rival lo sorteaba la
          semilla sin que se pudiera elegir, y la dificultad y el escenario
          estaban escondidos en Ajustes — tres decisiones de partida que se
          toman justo aquí, antes de entrar. */}
      <p className={styles.factionRank} data-testid="faction-rank">{rankLine}</p>
      <section className={styles.setup} aria-label="Preparativos de la escaramuza">
        <div className={styles.setupField}>
          <label htmlFor="rival">Rival</label>
          <select
            id="rival"
            value={preferences.opponentDeckId}
            onChange={(event) => preferences.setOpponentDeck(event.target.value)}
          >
            <option value="random">Al azar</option>
            <option value={MIRROR_RIVAL}>Espejo · tu propio mazo</option>
            {STARTER_DECKS.filter((candidate) => candidate.id !== deck?.id).map((candidate) => (
              <option key={candidate.id} value={candidate.id}>
                {COMMANDER_BY_ID[candidate.commanderId]?.name} · {candidate.name}
              </option>
            ))}
          </select>
          <small>{rivalHint}</small>
          {rival && summary && (
            <div className={styles.rivalSummary} data-testid="rival-summary">
              <span><b>Comandante:</b> {COMMANDER_BY_ID[rival.commanderId]?.name} · {COMMANDER_BY_ID[rival.commanderId]?.power.name}</span>
              <span><b>A vigilar:</b> {summary.threats.join(', ')}</span>
              {summary.keywords.length > 0 && <span><b>Palabras clave:</b> {summary.keywords.map((entry) => `${entry.label} ×${entry.count}`).join(' · ')}</span>}
            </div>
          )}
        </div>
        <div className={styles.setupField}>
          <label htmlFor="difficulty">Dificultad</label>
          <select
            id="difficulty"
            value={preferences.aiDifficulty}
            onChange={(event) => preferences.setAiDifficulty(event.target.value as AiDifficulty)}
          >
            {DIFFICULTY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
          <small>{DIFFICULTY_OPTIONS.find((option) => option.value === preferences.aiDifficulty)?.hint}</small>
          {preferences.dynamicDifficulty && <small data-testid="dificultad-adaptada">Adaptable: ahora jugaría en {DIFFICULTY_OPTIONS.find((option) => option.value === adaptiveDifficulty(preferences.aiDifficulty, records))?.label}.</small>}
        </div>
        <div className={styles.setupField}>
          <label htmlFor="personality">Carácter</label>
          <select
            id="personality"
            value={preferences.rivalPersonality}
            onChange={(event) => preferences.setRivalPersonality(event.target.value as RivalPersonality)}
          >
            {PERSONALITIES.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
          <small>{PERSONALITIES.find((option) => option.value === preferences.rivalPersonality)?.hint}</small>
        </div>
        <div className={styles.setupField}>
          <label htmlFor="stage">Escenario</label>
          <select
            id="stage"
            value={preferences.scenario}
            onChange={(event) => preferences.setScenario(event.target.value as ScenarioId)}
          >
            {SCENARIOS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
          <small>{SCENARIOS.find((option) => option.value === preferences.scenario)?.hint} <Link className={styles.atlasLink} to="/atlas">Elegir en el Atlas</Link></small>
        </div>
        <div className={styles.setupField} data-testid="reglas-activas">
          <span className={styles.setupTitle}>Reglas opcionales</span>
          <small>{preferences.optionalRules.length
            ? OPTIONAL_RULES.filter(({ id }) => preferences.optionalRules.includes(id)).map(({ name }) => name).join(' · ')
            : 'Ninguna: se juega con las reglas de siempre.'} <Link className={styles.atlasLink} to="/settings#reglas">{preferences.optionalRules.length ? 'Cambiar' : 'Elegir reglas'}</Link></small>
        </div>
      </section>
      <div className={styles.decks}>
        {STARTER_DECKS.map((candidate) => {
          const commander = commanderForDeck(candidate, preferences.commanderByDeck[candidate.id])
          const leaders = COMMANDERS.filter((option) => option.faction === candidate.faction)
          const selected = candidate.id === deck?.id
          return (
            <div key={candidate.id} className={`${styles.deck} ${styles[candidate.faction]}`} data-selected={selected}>
              {/* display:contents: es el botón que selecciona el mazo (para que
                  el lector de pantalla lo anuncie como tal), pero sin envolver
                  en él la caja visual, así el botón «Entrar al tablero» de
                  abajo puede ser un elemento hermano en vez de ir anidado
                  dentro de otro botón. */}
              <button type="button" className={styles.deckSelect} aria-pressed={selected} onClick={() => preferences.setSelectedDeck(candidate.id)}>
                {selected && <span className={styles.selected}>Seleccionado</span>}
                <div className={styles.deckArt} aria-hidden="true">
                  {showcase[candidate.faction]?.map((cardId) => {
                    const art = CARD_BY_ID[cardId]?.art.webp
                    return art ? <img key={cardId} src={withBase(art)} alt="" /> : null
                  })}
                </div>
                <h2>{candidate.name}</h2>
                <div className={styles.commander}>{commander?.name} · {commander?.title}</div>
                <p className={styles.description}>{DECK_DESCRIPTIONS[candidate.faction]}</p>
                <div className={styles.metrics}><span>Cartas<strong>50</strong></span><span>Fuentes<strong>20</strong></span><span>Identidad<strong>{FACTION_BY_ID[candidate.faction].name}</strong></span></div>
              </button>
              {/* Solo en la tarjeta ya elegida: así el botón para empezar
                  aparece justo donde el jugador acaba de hacer clic, en vez
                  de obligarle a bajar hasta el final de la página. */}
              {/* El líder se elige FUERA del botón de seleccionar mazo: un botón
                  dentro de otro no es HTML válido y el lector de pantalla no
                  sabría cuál está anunciando. */}
              {selected && leaders.length > 1 && (
                <div className={styles.leaderPicker} role="group" aria-label={`Comandante de ${candidate.name}`}>
                  <span className={styles.leaderLabel}>Al mando</span>
                  <div className={styles.leaderOptions}>
                    {leaders.map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        className={styles.leaderOption}
                        aria-pressed={option.id === commander.id}
                        data-selected={option.id === commander.id}
                        onClick={() => preferences.setCommander(candidate.id, option.id)}
                        title={option.rules}
                      >
                        {option.name}
                      </button>
                    ))}
                  </div>
                  <small className={styles.leaderRules}>{commander.rules}</small>
                </div>
              )}
              {selected && (
                <button className={styles.enterBoard} onClick={start}>Entrar al tablero →</button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
