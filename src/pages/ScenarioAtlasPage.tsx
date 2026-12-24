import { lazy, Suspense, useMemo, useState, type CSSProperties } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { FACTION_LABELS, FactionSigil } from '../components/FactionSigil'
import { createMatch, STARTER_DECKS, type FactionId } from '../game'
import { SCENARIO_ATLAS, SCENARIO_ENVIRONMENTS, type SceneId } from '../battle/scenarioEnvironments'
import { resolveScenario } from '../battle/scenarioForFaction'
import { usePreferences } from '../store/preferences'
import { useListening } from '../store/listening'
import { resumeAudio } from '../services/audio'
import { SCENARIO_MOODS, SCENARIO_MOOD_LABELS, ScenarioMoodPreview, useScenarioMood, type ScenarioMood } from '../store/scenarioMood'
import { WorldAtlas } from './WorldAtlas'
import { ModeHero } from '../components/ModeHero'
import { withBase } from '../utils/assets'
import { MEDAL_LABELS, medalFor } from '../progress/medals'
import { useProgress } from '../progress/store'
import { PeopleBonds } from './atlas/PeopleBonds'
import { PeopleBook } from './atlas/PeopleBook'
import { TerritoryRecord } from './atlas/TerritoryRecord'
import { LETTER_TITLES, type ReceivedLetter } from '../progress/commanderLetters'
import { LetterDialog } from '../components/LetterDialog'
import { bondsOf } from '../progress/peopleBonds'
import { openPages } from '../progress/peopleBooks'
import { Bestiary } from './atlas/Bestiary'
import { BESTIARY_READY } from './atlas/bestiaryEntries'
import styles from './ScenarioAtlasPage.module.css'

const Board3D = lazy(() => import('../battle/Board3D').then((module) => ({ default: module.Board3D })))
const EMPTY = new Set<string>()
const nothing = () => undefined
/** Muestra del bestiario, de menor a mayor: solo la lámina y cuánto ocupa de alto. */
const BEAST_ROW = [['coselete', 22], ['oso-otso', 34], ['toro-de-las-columnas', 46], ['escorpion-de-basalto', 58], ['ancestro-del-bosque', 74], ['gigante-magma', 92]] as const

export function ScenarioAtlasPage() {
  const preferences = usePreferences()
  const chosenDeck = STARTER_DECKS.find((deck) => deck.id === preferences.selectedDeckId)
  const [params, setParams] = useSearchParams()
  // «/atlas?libro=alba» abre el libro de ese pueblo sobre su territorio.
  const book = SCENARIO_ATLAS.find((entry) => entry.faction === params.get('libro'))
  const [selected, setSelected] = useState<SceneId>(() => book?.id ?? resolveScenario(preferences.scenario, chosenDeck?.faction))
  const savedMood = useScenarioMood((state) => state.mood)
  const setMood = useScenarioMood((state) => state.setMood)
  const [mood, setPreviewMood] = useState<ScenarioMood>(savedMood)
  const [exploring, setExploring] = useState(false)
  const [cameraKey, setCameraKey] = useState(0)
  const { scene: hearing, listen, stop: hush } = useListening()
  const [message, setMessage] = useState('')
  const scene = SCENARIO_ATLAS.find((entry) => entry.id === selected)!
  const match = useMemo(() => {
    const deck = STARTER_DECKS.find((candidate) => candidate.faction === SCENARIO_ENVIRONMENTS[selected].faction) ?? STARTER_DECKS[0]!
    return createMatch(deck, STARTER_DECKS.find((candidate) => candidate.id !== deck.id) ?? deck, 903)
  }, [selected])

  const mastery = useProgress((state) => state.scenarios)
  const pages = useProgress((state) => openPages(state.factionWins[scene.faction] ?? 0))
  const letters = useProgress((state) => state.letters)
  const mail = letters.filter(({ faction }) => faction === scene.faction)
  const [letter, setLetter] = useState<ReceivedLetter>()
  const conquests = useProgress((state) => state.conquests)
  const markers = SCENARIO_ATLAS.map(({ id }) => {
    const medal = medalFor(mastery[id])
    return { id, ...(medal ? { medal, statusLabel: MEDAL_LABELS[medal] } : {}) }
  })
  const medals = markers.filter((marker) => marker.medal).length
  const sceneOf = (faction: FactionId) => SCENARIO_ATLAS.find((entry) => entry.faction === faction)!.id
  const bonds = bondsOf(scene.faction).map(({ other, kind }) => ({ id: sceneOf(other), kind }))
  const conquered = SCENARIO_ATLAS.filter((entry) => conquests[entry.faction])

  const selectScene = (id: SceneId) => {
    setSelected(id)
    setMessage('')
  }

  return <>
    <ModeHero compact painting="territorios-salvajes-v1" focus={[0.5, 0.3]} emblem="atlas" light="#6fd6ff" eyebrow="Los mundos de Crónicas del Nexo" title="Atlas de escenarios">
      <p>{SCENARIO_ATLAS.length} territorios, cada uno con su suelo, su luz y su historia. Gana con un pueblo y su camino al Nexo se enciende. <Link to="/play" className={styles.playLink}>Volver a jugar</Link></p>
    </ModeHero>
    <div className={styles.page}>
    <section className={styles.worldMap} aria-label="Mapa ilustrado del Nexo">
      <WorldAtlas label="Territorios del atlas" markers={markers} roads={conquered.map((entry) => entry.id)} bonds={bonds}
        selected={selected} onSelect={selectScene} />
      <div className={styles.mapCaption}>
        <p aria-live="polite"><small>Territorio seleccionado</small><strong>{scene.name}</strong></p>
        <p className={styles.tally}><span><b>{conquered.length}</b> de {SCENARIO_ATLAS.length} pueblos conquistados</span><span><b>{medals}</b> {medals === 1 ? 'medalla' : 'medallas'}</span></p>
        <a href="#ficha-del-escenario" className={styles.back}>Ver ficha del escenario <span aria-hidden="true">↓</span></a>
      </div>
    </section>
    {BESTIARY_READY && <button type="button" className={styles.beasts} onClick={() => setParams({ bestiario: '1' }, { replace: true })} data-testid="abrir-bestiario">
      <span><strong>Bestiario a escala</strong>De un colibrí a una isla que nada: las criaturas del Nexo con su tamaño real, al lado de una persona.</span>
      <i aria-hidden="true">{BEAST_ROW.map(([id, tall]) => <img key={id} src={withBase(`assets/bestiario/${id}.webp`)} alt="" loading="lazy" style={{ height: `${tall}%` }} />)}</i>
    </button>}
    <section id="ficha-del-escenario" className={styles.detail} aria-labelledby="atlas-scene-title" style={{ '--scene-accent': scene.accent } as CSSProperties}>
      <div className={styles.preview}>
        {exploring ? <ScenarioMoodPreview mood={mood}>
          <Suspense fallback={<p className={styles.loading}>Abriendo el territorio…</p>}>
            <Board3D key={`${selected}-${cameraKey}`} state={match} localPlayerId="player" validCells={[]} cellIntent="move" validTargets={[]} readyPieceIds={EMPTY}
              onCell={nothing} onPiece={nothing} onNexus={nothing} photoMode reducedMotion={preferences.reducedMotion} quality={preferences.graphicsQuality} scenario={selected} />
          </Suspense>
        </ScenarioMoodPreview> : <>
          <img src={withBase(scene.panorama)} alt={`${scene.name}: ${scene.setting}`} className={styles.panorama} />
          <div className={styles.previewShade} /><button className={styles.explore} type="button" onClick={() => setExploring(true)}>Explorar el escenario en 3D <span>Gira y acerca la cámara libremente</span></button>
        </>}
        {exploring && <div className={styles.previewTools}><button type="button" onClick={() => setCameraKey((key) => key + 1)}>Restablecer cámara</button><button type="button" onClick={() => setExploring(false)}>Ver panorama</button></div>}
      </div>
      <div className={styles.story}>
        <span className={styles.faction}><FactionSigil faction={scene.faction} size="small" decorative />{FACTION_LABELS[scene.faction]}</span>
        <h2 id="atlas-scene-title">{scene.name}</h2><p className={styles.setting}>{scene.setting}</p><p className={styles.lore}>{scene.lore}</p>
        <button type="button" className={styles.listen} data-silent-click aria-pressed={hearing === selected} data-testid="escuchar-lugar"
          onClick={() => { if (hearing === selected) hush(); else { resumeAudio(); listen(selected) } }}>
          <span aria-hidden="true">{hearing === selected ? '❚❚' : '►'}</span>{hearing === selected ? 'Dejar de escuchar este lugar' : 'Escuchar este lugar'}</button>
        <button type="button" className={styles.book} onClick={() => setParams({ libro: scene.faction }, { replace: true })} data-testid="abrir-libro">Leer el libro de este pueblo <span>{pages} de 4 páginas abiertas</span></button>
        {mail.length > 0 && <p className={styles.mail}>Cartas que te ha escrito: {mail.map((letter) => <button key={letter.moment} type="button" onClick={() => setLetter(letter)}>{LETTER_TITLES[letter.moment]}{letter.read ? '' : ' (sin abrir)'}</button>)}</p>}
        <TerritoryRecord scene={scene.id} faction={scene.faction} />
        <PeopleBonds faction={scene.faction} onVisit={(faction) => selectScene(sceneOf(faction))} />
        <ul className={styles.features}>{scene.details.map((detail) => <li key={detail}>{detail}</li>)}</ul>
        <div className={styles.material}><img src={withBase(scene.floor)} alt={`Suelo propio de ${FACTION_LABELS[scene.faction]}`} /><div><strong>El pavimento de este mundo</strong><p>El escenario conserva su suelo propio también al elegirlo manualmente.</p></div></div>
        <fieldset className={styles.moods}><legend>Iluminación</legend>{SCENARIO_MOODS.map((option) => <button key={option} type="button" aria-pressed={mood === option} onClick={() => setPreviewMood(option)}>{SCENARIO_MOOD_LABELS[option]}</button>)}</fieldset>
        <p className={styles.note}>Explorar no cambia tu elección. La variante de luz se aprecia en la vista 3D. Con «{SCENARIO_MOOD_LABELS.clock}», la mesa amanece, atardece y tiene luna según tu reloj.</p>
        <button type="button" className={styles.apply} onClick={() => { preferences.setScenario(selected); setMood(mood); setMessage(`${scene.name} y ${SCENARIO_MOOD_LABELS[mood].toLowerCase()} preparados para jugar. Tu mazo se conserva.`) }}>Usar este escenario y su luz</button>
        <p role="status" className={styles.status}>{message}</p>
      </div>
    </section>
    </div>
    {letter && <LetterDialog letter={letter} onClose={() => setLetter(undefined)} />}
    {params.has('bestiario') && <Bestiary onClose={() => setParams({}, { replace: true })} />}
    {book && <PeopleBook key={book.faction} faction={book.faction} onClose={() => setParams({}, { replace: true })} />}
  </>
}
