import { useMemo, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { SEASON_REWARDS, seasonAt, seasonRewardId } from '../../progress/seasons'
import { missionsOf } from '../../progress/missions'
import { useProgress } from '../../progress/store'
import { summarizeWeek } from '../../progress/week'
import type { DailyChallenge } from '../../store/dailyChallenge'
import { useCollection } from '../../store/collection'
import type { MatchRecord } from '../../store/records'
import { miniArt, withBase } from '../../utils/assets'
import styles from './ProgressBoard.module.css'

const RING = 2 * Math.PI * 17

function Ring({ value, done }: { value: number; done: boolean }) {
  return <svg className={styles.ring} viewBox="0 0 40 40" data-done={done || undefined} aria-hidden="true">
    <circle cx="20" cy="20" r="17" />
    <circle className={styles.ringFill} cx="20" cy="20" r="17" strokeDasharray={RING} strokeDashoffset={RING * (1 - value)} />
    {done && <path d="M13 20.5l5 5 9-11" />}
  </svg>
}

/** Lo que cambia cada día: misiones, temporada y la semana. Todo se calcula en este equipo. */
export function ProgressBoard({ records, daily, now }: { records: readonly MatchRecord[]; daily: DailyChallenge; now: number }) {
  const footprints = useProgress((state) => state.footprints)
  const claimed = useCollection((state) => state.claimed)
  const missions = useMemo(() => missionsOf(records, new Date(now)), [records, now])
  const season = useMemo(() => seasonAt(new Date(now)), [now])
  const week = useMemo(() => summarizeWeek(records, now), [records, now])
  const steps = footprints[season.id] ?? 0
  const last = SEASON_REWARDS[SEASON_REWARDS.length - 1]!.at
  const next = SEASON_REWARDS.find((reward) => steps < reward.at)
  const busiest = Math.max(1, ...week.days.map((day) => day.played))

  return <section className={styles.board} aria-label="Hoy en el Nexo" style={{ '--season': season.color } as CSSProperties}>
    <div className={styles.missions}>
      <h2>Misiones de hoy</h2>
      <ul>
        <li data-done={daily.done || undefined} data-main>
          <Ring value={daily.done ? 1 : 0} done={daily.done} />
          <div><small>Reto de hoy{daily.done ? ' · completado' : ''}</small><strong>{daily.title}</strong><span>{daily.description}</span></div>
          <em>1 sobre</em>
        </li>
        {missions.map((mission) => <li key={mission.id} data-done={mission.done || undefined}>
          <Ring value={mission.progress / mission.goal} done={mission.done} />
          <div><strong>{mission.title}</strong><span>{mission.description}{mission.goal > 1 && !mission.done ? ` Llevas ${mission.progress}.` : ''}</span></div>
          <em>{mission.shards} Esquirlas</em>
        </li>)}
      </ul>
    </div>

    <div className={styles.season}>
      <img className={styles.back} src={withBase(`/assets/interface/dorso-${season.kind}-v1.webp`)} alt="" loading="lazy" width="720" height="1075" />
      <div className={styles.seasonText}>
        <h2>{season.name}</h2>
        <p className={styles.motto}>{season.motto}</p>
        <p className={styles.steps}><strong>{steps}</strong> {steps === 1 ? 'huella' : 'huellas'} · quedan {season.daysLeft} {season.daysLeft === 1 ? 'día' : 'días'}</p>
      </div>
      <div className={styles.trail} role="img" aria-label={next ? `${steps} huellas. Siguiente premio, ${next.label.toLowerCase()}, con ${next.at}.` : 'Todos los premios de la temporada conseguidos.'}>
        <span style={{ width: `${Math.min(1, steps / last) * 100}%` }} />
        {SEASON_REWARDS.map((reward) => <i key={reward.kind} data-won={claimed.includes(seasonRewardId(season.kind, reward.kind)) || steps >= reward.at || undefined} style={{ left: `${(reward.at / last) * 100}%` }}>
          <b>{reward.at}</b><span>{reward.label}</span>
        </i>)}
      </div>
      <p className={styles.how}>Cada misión, reto o desafío deja una huella. <Link to="/album#perfil">Ver mis premios</Link></p>
    </div>

    <div className={styles.week}>
      <h2>Tu semana</h2>
      {week.played === 0 ? <p className={styles.quiet}>Siete días sin batallas. El Nexo sigue donde lo dejaste.</p> : <>
        <p className={styles.weekLine}><strong>{week.won}</strong> {week.won === 1 ? 'victoria' : 'victorias'} en {week.played} {week.played === 1 ? 'partida' : 'partidas'}{week.favourite ? <>, casi siempre con <b>{week.favourite}</b></> : null}.</p>
        <ol className={styles.days} aria-label="Partidas de los últimos siete días">
          {week.days.map((day, index) => <li key={index} title={`${day.played} ${day.played === 1 ? 'partida' : 'partidas'}, ${day.won} ganadas`}>
            <span style={{ height: `${(day.played / busiest) * 100}%` }}><i style={{ height: `${day.played ? (day.won / day.played) * 100 : 0}%` }} /></span>
            <small>{day.label}</small>
          </li>)}
        </ol>
        {week.star && <div className={styles.star}>
          <img src={miniArt(week.star.card.art.webp)} alt="" loading="lazy" />
          <p><small>Carta de la semana</small><strong>{week.star.card.name}</strong><span>{week.star.amount} de daño en tus mejores golpes</span></p>
        </div>}
      </>}
    </div>
  </section>
}
