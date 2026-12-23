import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { GlossaryPanel } from '../components'
import { ModeHero } from '../components/ModeHero'
import { PLAYABLE_FACTIONS, STARTER_DECKS, type FactionId } from '../game'
import { LESSONS } from '../game/tutorialLessons'
import { completedLessons } from './battle/LessonPanel'
import { MiniReel } from '../learning/MiniReel'
import { sampleMatch, type SampleFrame } from '../learning/sampleMatch'
import { QUIZ_LENGTH, QUIZ_PASS, buildQuiz } from '../learning/quiz'
import { QUIZ_PASSED } from '../store/achievements'
import { useCollection } from '../store/collection'
import { usePreferences } from '../store/preferences'
import { playSynthCue } from '../services/audio'
import styles from './LearnPage.module.css'

/** Aprender (fase 4): las lecciones, una partida de ejemplo por facción y el cuestionario. */
export function LearnPage() {
  const [glossary, setGlossary] = useState(false)
  const done = completedLessons()
  return (
    <>
    <ModeHero painting="territorios-umbrales-v1" focus={[0.5, 0.3]} emblem="aprender" light="#ffb347" eyebrow="Academia del Nexo" title="Aprender">
        <p>Juega una lección corta, mira una partida entera comentada o ponte a prueba. Las reglas están siempre a mano en el <button type="button" className={styles.inline} onClick={() => setGlossary(true)}>glosario</button>.</p>
    </ModeHero>
    <div className={styles.page}>
      <section className={styles.panel} aria-labelledby="lecciones">
        <h2 id="lecciones">Tres partidas cortas</h2>
        <div className={styles.lessons}>
          {LESSONS.map((lesson) => (
            <Link key={lesson.id} to={`/battle?leccion=${lesson.id}`} data-done={done.includes(lesson.id) || undefined}>
              <b>{done.includes(lesson.id) ? '✓' : lesson.number}</b>
              <span><strong>{lesson.title}</strong><small>{lesson.summary}</small></span>
            </Link>
          ))}
        </div>
      </section>
      <SampleMatchPanel />
      <QuizPanel />
      {glossary && <GlossaryPanel onClose={() => setGlossary(false)} />}
    </div>
    </>
  )
}

function SampleMatchPanel() {
  const [faction, setFaction] = useState<FactionId>(() =>
    STARTER_DECKS.find((deck) => deck.id === usePreferences.getState().selectedDeckId)?.faction ?? 'fury')
  return (
    <section className={styles.panel} aria-labelledby="ejemplo">
      <div className={styles.panelHead}>
        <div>
          <h2 id="ejemplo">Mira una partida</h2>
          <p>Dos comandantes juegan de principio a fin y cada palabra nueva se explica al aparecer.</p>
        </div>
        <label>
          <span>Facción</span>
          <select value={faction} onChange={(event) => setFaction(event.target.value as FactionId)}>
            {PLAYABLE_FACTIONS.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
      </div>
      <SampleReel key={faction} faction={faction} />
    </section>
  )
}

/** Las viñetas se calculan a ratos cortos: la primera sale al instante y el resto, mientras se mira. */
function SampleReel({ faction }: { readonly faction: FactionId }) {
  const [frames, setFrames] = useState<readonly SampleFrame[]>([])
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const story = sampleMatch(faction)
    const found: SampleFrame[] = []
    let timer = 0
    const work = () => {
      const started = performance.now()
      let next = story.next()
      while (!next.done) {
        found.push(next.value)
        if (performance.now() - started > 8) break
        next = story.next()
      }
      setFrames([...found])
      if (next.done) setReady(true)
      else timer = window.setTimeout(work, 16)
    }
    timer = window.setTimeout(work, 0)
    return () => window.clearTimeout(timer)
  }, [faction])
  return (
    <MiniReel
      frames={frames}
      loading={!ready}
      label="Partida de ejemplo"
      note={(frame) => {
        const lesson = (frame as SampleFrame).lesson
        return lesson && <p className={styles.lesson}><strong>{lesson.term}</strong> {lesson.text}</p>
      }}
    />
  )
}

const LETTERS = ['A', 'B', 'C', 'D']

function QuizPanel() {
  const [seed, setSeed] = useState<number>()
  const [position, setPosition] = useState(0)
  const [chosen, setChosen] = useState<number>()
  const [hits, setHits] = useState(0)
  const passed = useCollection((state) => state.claimed.includes(QUIZ_PASSED))
  const claimMark = useCollection((state) => state.claimMark)
  const quiz = useMemo(() => (seed === undefined ? [] : buildQuiz(seed)), [seed])
  const question = quiz[position]

  const start = () => { setSeed(Date.now() >>> 0); setPosition(0); setChosen(undefined); setHits(0) }
  const answer = (option: number) => {
    if (chosen !== undefined || !question) return
    const right = option === question.answer
    setChosen(option)
    playSynthCue(right ? 'trait' : 'ui')
    if (!right) return
    setHits(hits + 1)
    if (hits + 1 >= QUIZ_PASS) claimMark(QUIZ_PASSED)
  }

  return (
    <section className={styles.panel} aria-labelledby="cuestionario">
      <h2 id="cuestionario">Ponte a prueba</h2>
      {seed === undefined && (
        <div className={styles.quizStart}>
          <p>{QUIZ_LENGTH} preguntas, distintas cada vez. Con {QUIZ_PASS} aciertos ganas el título <strong>Erudito del Nexo</strong> y el marco de retrato <strong>Pergamino</strong>.</p>
          {passed && <p className={styles.passed}>✓ Aprobado: el título y el marco ya son tuyos. Los eliges en Mazos.</p>}
          <button type="button" className={styles.primary} onClick={start}>{passed ? 'Repetir el cuestionario' : 'Empezar'}</button>
        </div>
      )}
      {question && (
        <div className={styles.quiz}>
          <small>Pregunta {position + 1} de {QUIZ_LENGTH} · {hits} {hits === 1 ? 'acierto' : 'aciertos'}</small>
          <p className={styles.prompt}>{question.prompt}</p>
          <div className={styles.options} role="group" aria-label="Respuestas">
            {question.options.map((option, index) => (
              <button
                key={option} type="button" onClick={() => answer(index)} aria-disabled={chosen !== undefined}
                data-state={chosen === undefined ? undefined : index === question.answer ? 'right' : index === chosen ? 'wrong' : 'idle'}
              >
                <b aria-hidden="true">{chosen !== undefined && index === question.answer ? '✓' : chosen === index ? '✕' : LETTERS[index]}</b>{option}
              </button>
            ))}
          </div>
          <div className={styles.verdict} role="status">
            {chosen !== undefined && <p><strong>{chosen === question.answer ? '¡Eso es!' : 'No exactamente.'}</strong> {question.why}</p>}
          </div>
          {chosen !== undefined && (
            <button type="button" className={styles.primary} onClick={() => { setPosition(position + 1); setChosen(undefined) }}>
              {position + 1 === QUIZ_LENGTH ? 'Ver el resultado' : 'Siguiente'}
            </button>
          )}
        </div>
      )}
      {seed !== undefined && position >= QUIZ_LENGTH && (
        <div className={styles.quizStart} role="status">
          <p className={styles.score}>{hits} de {QUIZ_LENGTH}</p>
          <p>{hits >= QUIZ_PASS ? 'Dominas las reglas: llevas el título Erudito del Nexo y el marco Pergamino, que puedes lucir desde Mazos.' : `Te han faltado ${QUIZ_PASS - hits} para el título. Mira una partida de ejemplo y vuelve cuando quieras.`}</p>
          <button type="button" className={styles.primary} onClick={start}>Otra ronda</button>
        </div>
      )}
    </section>
  )
}
