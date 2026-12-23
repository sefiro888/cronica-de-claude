import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CARD_BY_ID, COMMANDER_BY_ID } from '../../game'
import { COMMANDER_VOICES, VOICE_STEPS } from '../../progress/commanderVoices'
import { useProgress } from '../../progress/store'
import { usePreferences } from '../../store/preferences'
import { aiRecords, currentStreak, memorablePlays, pvpRecords, summarizeByDeck, summarizeByOpponent, summarizeRecords, useRecords } from '../../store/records'
import { useCollection } from '../../store/collection'
import { evaluateAchievements } from '../../store/achievements'
import { diaryEntries } from '../../store/commanderDiary'
import { withBase } from '../../utils/assets'
import styles from '../DecksPage.module.css'

type ChronicleTab = 'history' | 'achievements' | 'plays' | 'diary'
const TABS: readonly { readonly id: ChronicleTab; readonly label: string }[] = [
  { id: 'history', label: 'Historial' }, { id: 'achievements', label: 'Logros' },
  { id: 'plays', label: 'Jugadas memorables' }, { id: 'diary', label: 'Diario' },
]

/** Lo que has vivido con tus mazos: historial, logros, golpes memorables y diario. */
export function DeckChronicle({ commanderName }: { commanderName?: string }) {
  const [tab, setTab] = useState<ChronicleTab>('history')
  return (
    <div className={styles.chronicleWrap}>
      <div className={styles.chronicleTabs} role="tablist" aria-label="Crónica del jugador">
        {TABS.map((entry) => (
          <button key={entry.id} type="button" role="tab" aria-selected={tab === entry.id} data-active={tab === entry.id || undefined} onClick={() => setTab(entry.id)}>{entry.label}</button>
        ))}
      </div>
      {tab === 'history' && <MatchHistory />}
      {tab === 'achievements' && <AchievementsPanel />}
      {tab === 'plays' && <MemorablePlays />}
      {tab === 'diary' && <CommanderDiary commanderName={commanderName} />}
    </div>
  )
}

function AchievementsPanel() {
  const records = useRecords((state) => state.records)
  const claimed = useCollection((state) => state.claimed)
  const achievements = useMemo(() => evaluateAchievements(records, claimed), [records, claimed])
  const unlocked = achievements.filter((achievement) => achievement.unlocked).length

  return (
    <section className={styles.history}>
      <header className={styles.historyHeader}>
        <h3>Logros</h3>
        <span className={styles.achieveCount}>{unlocked} / {achievements.length}</span>
      </header>
      <div className={styles.achievements}>
        {achievements.map((achievement) => (
          <article key={achievement.id} className={styles.achievement} data-unlocked={achievement.unlocked}>
            <span className={styles.achieveIcon} aria-hidden="true">{achievement.icon}</span>
            <div className={styles.achieveBody}>
              <h4>{achievement.name}</h4>
              <p>{achievement.description}</p>
              {!achievement.unlocked && achievement.progress > 0 && (
                <div className={styles.achieveBar}><span style={{ width: `${Math.round(achievement.progress * 100)}%` }} /></div>
              )}
            </div>
            {achievement.unlocked && <span className={styles.achieveCheck} aria-label="Conseguido">✓</span>}
          </article>
        ))}
      </div>
    </section>
  )
}

function EmptyTab({ title, text }: { title: string; text: string }) {
  return (
    <section className={styles.history}>
      <header className={styles.historyHeader}><h3>{title}</h3></header>
      <p className={styles.historyEmpty}>{text}</p>
    </section>
  )
}

const relativeDay = (timestamp: number): string => {
  const days = Math.floor((Date.now() - timestamp) / 86_400_000)
  if (days <= 0) return 'Hoy'
  if (days === 1) return 'Ayer'
  return `Hace ${days} días`
}

/** Mejora 116: las últimas partidas del comandante del mazo elegido, como diario. */
function CommanderDiary({ commanderName }: { commanderName?: string }) {
  const records = useRecords((state) => state.records)
  const entries = useMemo(() => commanderName ? diaryEntries(records, commanderName) : [], [records, commanderName])
  const commander = Object.values(COMMANDER_BY_ID).find((entry) => entry.name === commanderName)
  const wins = useProgress((state) => (commander ? state.commanderWins[commander.id] ?? 0 : 0))
  const voices = commander && COMMANDER_VOICES[commander.id]
  if (!commanderName) return <EmptyTab title="Diario" text="Elige un mazo para ver el diario de su comandante." />
  return (
    <section className={styles.history} data-testid="commander-diary">
      <header className={styles.historyHeader}><h3>Diario de {commanderName}</h3></header>
      {voices && (
        <ul className={styles.voices} aria-label={`Frases de ${commanderName}`}>
          {VOICE_STEPS.map((step, index) => wins >= step.wins
            ? <li key={step.moment} data-unlocked><q>{voices[index]}</q><small>La dirá {step.when}</small></li>
            : <li key={step.moment}><span>Una frase por descubrir</span><small>{step.wins - wins === 1 ? 'Gana 1 partida más' : `Gana ${step.wins - wins} partidas más`} con {commanderName}</small></li>)}
        </ul>
      )}
      {entries.length === 0 && <p className={styles.historyEmpty}>El diario se escribe solo: aparecerá cuando termines una partida con este comandante.</p>}
      <ol className={styles.diary}>
        {entries.map((entry) => (
          <li key={entry.id} data-won={entry.won || undefined}>
            <small>{relativeDay(entry.finishedAt)}</small>
            <p>{entry.text}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

/** Mejora 122: tus golpes más fuertes, con la carta que los dio. */
function MemorablePlays() {
  const records = useRecords((state) => state.records)
  const plays = useMemo(() => memorablePlays(records), [records])
  if (plays.length === 0) return <EmptyTab title="Jugadas memorables" text="Tus golpes más fuertes se guardarán aquí en cuanto termines una partida." />
  return (
    <section className={styles.history} data-testid="memorable-plays">
      <header className={styles.historyHeader}><h3>Jugadas memorables</h3></header>
      <ol className={styles.memorable}>
        {plays.map((record) => {
          const card = record.highlight?.cardId ? CARD_BY_ID[record.highlight.cardId] : undefined
          return (
            <li key={record.id}>
              {card?.art.webp && <img src={withBase(card.art.webp)} alt="" loading="lazy" />}
              <span>
                <strong>{record.highlight!.amount} de daño</strong>
                <small>{card?.name ?? 'Golpe'} · turno {record.highlight!.turn} · contra {record.opponentDeckName}{record.won ? ' · victoria' : ''}</small>
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function MatchHistory() {
  const records = useRecords((state) => state.records)
  const clear = useRecords((state) => state.clear)
  const preferences = usePreferences()
  const navigate = useNavigate()
  const repeatMatch = (record: { deckId: string; seed: number }) => {
    // Misma facción y misma semilla: el motor es determinista, así que
    // reproduce exactamente la misma partida turno a turno.
    preferences.setSelectedDeck(record.deckId)
    navigate(`/battle?seed=${record.seed}`)
  }
  // El historial de campaña (contra la IA) y el de multijugador se cuentan
  // aparte: mezclarlos daría un ratio de victorias sin sentido (rivales de
  // dificultad muy distinta) y el "por mazo" mezclaría bots con personas.
  const vsAi = useMemo(() => aiRecords(records), [records])
  const vsPvp = useMemo(() => pvpRecords(records), [records])
  const tally = useMemo(() => summarizeRecords(vsAi), [vsAi])
  const pvpTally = useMemo(() => summarizeRecords(vsPvp), [vsPvp])
  const byDeck = useMemo(() => summarizeByDeck(vsAi), [vsAi])
  // Solo contra la IA, igual que `byDeck`: mezclar rivales humanos y bots en
  // el mismo ratio no tendría sentido (dificultad muy distinta). El nombre
  // del rival ya se guardaba en cada registro pero nunca se agregaba — solo
  // se veía suelto, fila a fila, en la lista de abajo.
  const byOpponent = useMemo(() => summarizeByOpponent(vsAi), [vsAi])
  const streak = useMemo(() => currentStreak(vsAi), [vsAi])
  const streakLabel = streak > 0 ? `${streak} victoria${streak === 1 ? '' : 's'}` : streak < 0 ? `${-streak} derrota${streak === -1 ? '' : 's'}` : '—'

  if (records.length === 0) {
    return (
      <section className={styles.history}>
        <header className={styles.historyHeader}><h3>Historial de escaramuzas</h3></header>
        <p className={styles.historyEmpty}>Aún no has terminado ninguna partida. Al concluir una escaramuza aparecerá aquí.</p>
      </section>
    )
  }

  return (
    <section className={styles.history}>
      <header className={styles.historyHeader}>
        <h3>Historial de escaramuzas</h3>
        <button className={styles.historyClear} onClick={clear}>Borrar historial</button>
      </header>
      <div className={styles.historyTally}>
        <div className={styles.stat}><strong>{tally.played}</strong><span>Jugadas</span></div>
        <div className={styles.stat}><strong>{tally.won}</strong><span>Victorias</span></div>
        <div className={styles.stat}><strong>{tally.lost}</strong><span>Derrotas</span></div>
        <div className={styles.stat}><strong>{tally.winRate}%</strong><span>Ratio</span></div>
        <div className={styles.stat} data-streak={streak > 0 ? 'win' : streak < 0 ? 'loss' : undefined}><strong>{streakLabel}</strong><span>Racha actual</span></div>
      </div>
      {byDeck.length > 1 && (
        <>
          <span className={styles.pvpTallyLabel}>Tus mazos</span>
          <ul className={styles.byDeck}>
            {byDeck.map((entry) => (
              <li key={entry.deckId}>
                <span>{entry.deckName}</span>
                <strong>{entry.won}/{entry.played}</strong>
              </li>
            ))}
          </ul>
        </>
      )}
      {byOpponent.length > 1 && (
        <>
          <span className={styles.pvpTallyLabel}>Contra cada rival</span>
          <ul className={styles.byDeck}>
            {byOpponent.map((entry) => (
              <li key={entry.opponentDeckName}>
                <span>{entry.opponentDeckName}</span>
                <strong>{entry.won}/{entry.played}</strong>
              </li>
            ))}
          </ul>
        </>
      )}
      {vsPvp.length > 0 && (
        <div className={styles.pvpTally}>
          <span className={styles.pvpTallyLabel}>Multijugador (PvP)</span>
          <div className={styles.historyTally}>
            <div className={styles.stat}><strong>{pvpTally.played}</strong><span>Jugadas</span></div>
            <div className={styles.stat}><strong>{pvpTally.won}</strong><span>Victorias</span></div>
            <div className={styles.stat}><strong>{pvpTally.lost}</strong><span>Derrotas</span></div>
            <div className={styles.stat}><strong>{pvpTally.winRate}%</strong><span>Ratio</span></div>
          </div>
        </div>
      )}
      <ol className={styles.historyList}>
        {records.slice(0, 12).map((record) => (
          <li key={record.id} className={styles.historyRow} data-won={record.won}>
            <span className={styles.historyResult}>{record.won ? 'Victoria' : 'Derrota'}</span>
            <span className={styles.historyDeck}>
              {record.mode === 'pvp' && <span className={styles.pvpBadge}>PvP</span>}
              {record.deckName} <small>vs {record.opponentDeckName}</small>
            </span>
            <span className={styles.historyMeta}>{record.turns} turnos · {record.seconds}s · {relativeDay(record.finishedAt)}</span>
            {/* Repetir reproduce la misma semilla contra la IA: no tiene
                sentido para una partida PvP, cuyo rival fue una persona. */}
            {record.mode !== 'pvp' && (
              <button
                className={styles.historyRepeat}
                onClick={() => repeatMatch(record)}
                title="Vuelve a jugar exactamente esta misma partida, turno a turno"
              >
                ↻ Repetir
              </button>
            )}
          </li>
        ))}
      </ol>
    </section>
  )
}
