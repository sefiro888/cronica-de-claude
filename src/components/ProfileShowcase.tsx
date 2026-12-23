import { useState, type CSSProperties } from 'react'
import { useCollection } from '../store/collection'
import { FACTION_BY_ID, FACTION_IDS } from '../game'
import { CARD_BACKS } from '../progress/cardBacks'
import { SEASONS, SEASON_REWARDS, seasonAt, type SeasonKind } from '../progress/seasons'
import { useProgress } from '../progress/store'
import { TITLE_STORIES } from '../progress/titleStories'
import { FACTION_LABELS } from '../utils/cardLabels'
import { COLLECTOR_FRAMES, COLLECTOR_TITLES, PROFILE_FRAMES, PROFILE_TITLES, SEASON_FRAMES, SEASON_TITLES, achievementName, collectorId, unlockedFrames, unlockedTitles, type ProfileFrame, type ProfileTitle } from '../store/profile'
import { withBase } from '../utils/assets'
import { essenceArtLarge } from '../utils/essences'
import { FramedPortrait, StreakEmblem } from './ProfileBadges'
import { rankFromWins } from '../store/factionRank'
import { RankLaurel } from './RankLaurel'
import { useProfile } from './useProfile'
import styles from './ProfileShowcase.module.css'

const seasonOf = (id: string) => SEASONS[id.replace('temporada-', '') as SeasonKind]
const stepsFor = (kind: 'titulo' | 'marco' | 'dorso') => SEASON_REWARDS.find((reward) => reward.kind === kind)!.at

/**
 * Tu perfil: el comandante de tu mazo con el marco elegido, tu título con su
 * historia y tu racha. Al lado, todo lo que se puede lucir; lo que falta dice
 * cómo se consigue.
 */
export function ProfileShowcase() {
  const { commander, title, frame, streak, achievements, completed } = useProfile()
  const setTitle = useCollection((state) => state.setTitle)
  const setFrame = useCollection((state) => state.setFrame)
  const claimed = useCollection((state) => state.claimed)
  const backId = useProgress((state) => state.backId)
  const setBack = useProgress((state) => state.setBack)
  const wins = useProgress((state) => (commander ? state.factionWins[commander.faction] ?? 0 : 0))
  /** Título que se está mirando sin haberlo elegido. */
  const [peeked, setPeeked] = useState<ProfileTitle>()
  const [season] = useState(() => seasonAt(new Date()))
  const titles = new Set(unlockedTitles(achievements, completed, claimed).map((entry) => entry.id))
  const frames = new Set(unlockedFrames(achievements, completed, claimed).map((entry) => entry.id))
  const portrait = commander ? withBase(commander.art.webp) : undefined

  const howTo = (entry: ProfileTitle | ProfileFrame, kind: 'titulo' | 'marco'): string => {
    if (entry.mark) {
      const { kind: when, name } = seasonOf(entry.id)
      return `Se gana con ${stepsFor(kind)} huellas en la temporada «${name}»${when === season.kind ? ', la de ahora' : ''}.`
    }
    if (entry.factionId) return `Se gana descubriendo todas las cartas de ${FACTION_LABELS[entry.factionId]}.`
    return `Se gana con el logro «${achievementName(entry.achievementId, achievements)}».`
  }
  const shown = peeked ?? title
  const shownStory = titles.has(shown.id) ? TITLE_STORIES[shown.id] : howTo(shown, 'titulo')
  const peek = (entry: ProfileTitle) => ({ onMouseEnter: () => setPeeked(entry), onFocus: () => setPeeked(entry), onBlur: () => setPeeked(undefined) })
  const ownedBacks = CARD_BACKS.filter((back) => !back.mark || claimed.includes(back.mark)).length

  return (
    <section id="perfil" className={styles.profile} aria-label="Tu perfil">
      <div className={styles.identity}>
        <FramedPortrait src={portrait} frameId={frame.id} size={148}><RankLaurel name={rankFromWins(wins).name} /></FramedPortrait>
        <small>Tu perfil</small>
        <strong>{commander?.name ?? 'Comandante'}</strong>
        <span className={styles.title}>{title.label}</span>
        {commander && <small className={styles.rank}>{rankFromWins(wins).name} de {FACTION_LABELS[commander.faction]}</small>}
        <StreakEmblem streak={streak} />
        <blockquote className={styles.story} data-locked={!titles.has(shown.id) || undefined} aria-live="polite">
          <cite>{shown.label}</cite>
          <p key={shown.id}>{shownStory}</p>
        </blockquote>
      </div>
      <div className={styles.pickers}>
        <div onMouseLeave={() => setPeeked(undefined)}>
          <h2>Títulos <small>{titles.size}/{PROFILE_TITLES.length + SEASON_TITLES.length + COLLECTOR_TITLES.length}</small></h2>
          <ul className={styles.titles}>
            {[...PROFILE_TITLES, ...SEASON_TITLES].map((entry) => {
              const unlocked = titles.has(entry.id)
              return (
                <li key={entry.id}>
                  <button
                    type="button"
                    aria-disabled={!unlocked}
                    aria-pressed={entry.id === title.id}
                    onClick={() => { if (unlocked) setTitle(entry.id) }}
                    {...peek(entry)}
                  >
                    {!unlocked && <Lock />}{entry.label}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
        <div>
          <h2>Marcos <small>{frames.size}/{PROFILE_FRAMES.length + SEASON_FRAMES.length + COLLECTOR_FRAMES.length}</small></h2>
          <ul className={styles.frames}>
            {[...PROFILE_FRAMES, ...SEASON_FRAMES].map((entry) => {
              const unlocked = frames.has(entry.id)
              return (
                <li key={entry.id}>
                  <button
                    type="button"
                    disabled={!unlocked}
                    aria-pressed={entry.id === frame.id}
                    onClick={() => setFrame(entry.id)}
                    title={unlocked ? entry.label : howTo(entry, 'marco')}
                    aria-label={`Marco ${entry.label}${unlocked ? '' : ', bloqueado'}`}
                  >
                    <FramedPortrait src={portrait} frameId={entry.id} size={46} />
                    <span>{unlocked ? entry.label : <Lock />}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
        <div>
          <h2>Dorsos de tu mazo <small>{ownedBacks + 1}/{CARD_BACKS.length + 1}</small></h2>
          <ul className={styles.backs}>
            <li>
              <button type="button" aria-pressed={!backId} onClick={() => setBack(undefined)}
                style={{ '--accent': commander ? FACTION_BY_ID[commander.faction].accentColor : '#d8b46a' } as CSSProperties}>
                <span className={styles.factionBack}>{commander && <img src={withBase(essenceArtLarge(commander.faction))} alt="" loading="lazy" />}</span>
                <span>De tu facción</span>
              </button>
            </li>
            {CARD_BACKS.map((back) => {
              const unlocked = !back.mark || claimed.includes(back.mark)
              return (
                <li key={back.id}>
                  <button type="button" disabled={!unlocked} aria-pressed={backId === back.id} onClick={() => setBack(back.id)}
                    title={unlocked ? undefined : `Se gana con ${stepsFor('dorso')} huellas en la temporada «${back.name}»${back.season === season.kind ? ', la de ahora' : ''}.`}>
                    <img src={withBase(back.image)} alt="" loading="lazy" width="720" height="1075" />
                    <span>{!unlocked && <Lock />}{back.name}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
        <details className={styles.collector}>
          <summary>De coleccionista · {completed.size} de {FACTION_IDS.length} facciones completas</summary>
          <p>Descubre todas las cartas de una facción para ganar su título y su marco.</p>
          <ul>
            {FACTION_IDS.map((faction) => {
              const id = collectorId(faction)
              const unlocked = completed.has(faction)
              const entry = COLLECTOR_TITLES.find((candidate) => candidate.id === id)!
              return (
                <li key={id} data-unlocked={unlocked || undefined}>
                  <button type="button" disabled={!unlocked} aria-pressed={frame.id === id} onClick={() => setFrame(id)}
                    aria-label={`Marco de colección de ${FACTION_LABELS[faction]}${unlocked ? '' : ', bloqueado'}`}>
                    <FramedPortrait src={portrait} frameId={id} size={42} />
                  </button>
                  <button type="button" aria-disabled={!unlocked} aria-pressed={title.id === id} onClick={() => { if (unlocked) setTitle(id) }} {...peek(entry)}>
                    {!unlocked && <Lock />}{entry.label}<small>{FACTION_LABELS[faction]}</small>
                  </button>
                </li>
              )
            })}
          </ul>
        </details>
      </div>
    </section>
  )
}

function Lock() {
  return <svg className={styles.lock} viewBox="0 0 12 14" aria-label="Bloqueado"><path d="M2 6h8v7H2ZM4 6V4a2 2 0 0 1 4 0v2" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
}
