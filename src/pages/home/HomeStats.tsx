import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { StreakEmblem } from '../../components/ProfileBadges'
import { usePreferences } from '../../store/preferences'
import styles from './HomeStats.module.css'

/** Vale tanto la preferencia del sistema como la del propio juego. */
const prefersReducedMotion = () => usePreferences.getState().reducedMotion
  || (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

/**
 * Cifra que sube desde cero cuando entra en pantalla. El valor final está
 * siempre en el texto (oculto a la vista) para lectores de pantalla y
 * pruebas; lo que se anima es solo la copia visible.
 */
function CountUp({ value, format = String, duration = 1400 }: { value: number; format?: (n: number) => string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [shown, setShown] = useState(() => (prefersReducedMotion() || typeof IntersectionObserver === 'undefined' ? value : 0))
  const started = useRef(false)

  useEffect(() => {
    const element = ref.current
    if (!element || started.current) return undefined
    if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
      const timer = window.setTimeout(() => setShown(value), 0)
      return () => window.clearTimeout(timer)
    }
    let frame = 0
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      observer.disconnect()
      started.current = true
      const from = performance.now()
      const tick = (now: number) => {
        const t = Math.min(1, (now - from) / duration)
        const eased = 1 - Math.pow(1 - t, 3)
        setShown(Math.round(value * eased))
        if (t < 1) frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }, { threshold: 0.4 })
    observer.observe(element)
    return () => { observer.disconnect(); cancelAnimationFrame(frame) }
  }, [value, duration])

  return (
    <span ref={ref} className={styles.count}>
      <span className={styles.srOnly}>{format(value)}</span>
      <span className={styles.gold} aria-hidden="true">{format(shown)}</span>
    </span>
  )
}

/** Iconos de trazo propio para los medallones (24×24). */
const GLYPHS = {
  board: 'M4 4h16v16H4ZM4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16',
  cards: 'M8 3.5h9l1 1v14l-1 1H8l-1-1v-14ZM4.5 7 7 6.3M4.5 7l3 12.5M12.5 8.5l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.2-2.4 1.2.5-2.6-1.9-1.8 2.6-.4Z',
  factions: 'M12 3l8 4.5v9L12 21l-8-4.5v-9ZM12 3v18M4 7.5l16 9M20 7.5l-16 9',
  deck: 'M6 7h11v13H6ZM9 4h11v13M3 10v10',
  swords: 'M5 19 15 9M9 5l10 10M14 4l6 6M4 14l6 6M7 17l-3 3M17 7l3-3',
  crown: 'M4 18h16M5 18 3.5 8l5 4L12 5l3.5 7 5-4L19 18M12 14.5h.01',
  flame: 'M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.4 2.7-5.3 3.6-8.8 1.9 1.3 2.6 3 2.4 4.9 1.1-.8 1.9-2.3 1.9-4 2.6 1.7 5.1 4.8 5.1 8.2 0 3.4-2.7 5.9-6.5 5.9Zm0 0c-1.6 0-2.7-1.1-2.7-2.6 0-1.6 1.4-2.5 2.7-4.4 1.3 1.9 2.7 2.8 2.7 4.4 0 1.5-1.1 2.6-2.7 2.6Z',
  star: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6-4.5-4.2 6.1-.7Z',
  seal: 'M12 3l2.1 1.6 2.6-.3 1 2.4 2.4 1-.3 2.6L21 12l-1.6 2.1.3 2.6-2.4 1-1 2.4-2.6-.3L12 21l-2.1-1.6-2.6.3-1-2.4-2.4-1 .3-2.6L3 12l1.6-2.1-.3-2.6 2.4-1 1-2.4 2.6.3ZM8.5 12l2.4 2.4 4.6-4.8',
} as const

function Glyph({ name }: { name: keyof typeof GLYPHS }) {
  return <svg className={styles.glyph} viewBox="0 0 24 24" aria-hidden="true"><path d={GLYPHS[name]} /></svg>
}

function Medallion({ glyph, label, children, tone }: { glyph: keyof typeof GLYPHS; label: string; children: ReactNode; tone?: 'win' | 'loss' }) {
  return (
    <div className={styles.medallion} data-tone={tone}>
      <span className={styles.emblem}><Glyph name={glyph} /></span>
      <strong className={styles.figure}>{children}</strong>
      <span className={styles.label}>{label}</span>
    </div>
  )
}

export interface HomeFacts { readonly board: string; readonly cards: number; readonly factions: number; readonly cardsPerDeck: number }

/** Las cuatro cifras del juego, en medallones de oro bajo el héroe. */
export function FeatureMedallions({ facts }: { facts: HomeFacts }) {
  const [rows, cols] = facts.board.split('×').map((part) => part.trim())
  return (
    <div className={styles.features} aria-label="Características del prototipo">
      <span className={styles.featuresGlow} aria-hidden="true" />
      <Medallion glyph="board" label="El campo de batalla">
        <span className={`${styles.count} ${styles.gold}`}>{cols ? <>{rows}<span className={styles.times}>×</span>{cols}</> : facts.board}</span>
      </Medallion>
      <Medallion glyph="cards" label="Cartas originales"><CountUp value={facts.cards} /></Medallion>
      <Medallion glyph="factions" label="Facciones sin límites"><CountUp value={facts.factions} /></Medallion>
      <Medallion glyph="deck" label="Cartas en tu mazo"><CountUp value={facts.cardsPerDeck} /></Medallion>
    </div>
  )
}

export interface PlayerProgress {
  readonly played: number
  readonly won: number
  readonly winRate: number
  readonly streak: number
  readonly unlocked: number
  readonly achievements: number
  readonly lastDeckName?: string
  readonly daily: { readonly title: string; readonly description: string; readonly done: boolean }
  readonly packs: number
}

const signed = (n: number) => (n === 0 ? '—' : `${n > 0 ? '+' : ''}${n}`)

/** «Tu crónica»: el progreso del jugador como un panel de trofeos. */
export function PlayerChronicle({ progress }: { progress: PlayerProgress }) {
  const { played, won, winRate, streak, unlocked, achievements, lastDeckName, daily, packs } = progress
  const ring = 2 * Math.PI * 42
  return (
    <section className={styles.chronicle} aria-label="Tu progreso">
      <header className={styles.chronicleHead}>
        <span className={styles.eyebrow}>Tu crónica</span>
        {lastDeckName && <p className={styles.lastDeck}>Última partida con <strong>{lastDeckName}</strong></p>}
      </header>
      <div className={styles.trophies}>
        <Medallion glyph="swords" label="Escaramuzas"><CountUp value={played} /></Medallion>
        <Medallion glyph="crown" label="Victorias"><CountUp value={won} /></Medallion>
        <div className={styles.gauge}>
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle className={styles.gaugeTrack} cx="50" cy="50" r="42" />
            <circle className={styles.gaugeFill} cx="50" cy="50" r="42" strokeDasharray={ring} strokeDashoffset={ring * (1 - winRate / 100)} />
          </svg>
          <strong className={styles.gaugeValue}><CountUp value={winRate} format={(n) => `${n}%`} /></strong>
          <span className={styles.label}>Acierto</span>
        </div>
        <Medallion glyph="flame" label={streak >= 0 ? 'Racha' : 'Racha adversa'} tone={streak > 0 ? 'win' : streak < 0 ? 'loss' : undefined}>
          <CountUp value={streak} format={signed} />
        </Medallion>
        <Medallion glyph="star" label="Logros">
          <CountUp value={unlocked} format={(n) => `${n}/${achievements}`} />
          <span className={styles.bar} aria-hidden="true"><span style={{ width: `${achievements ? (unlocked / achievements) * 100 : 0}%` }} /></span>
        </Medallion>
      </div>
      <aside className={styles.daily} data-done={daily.done}>
        <span className={styles.dailySeal}><Glyph name="seal" /></span>
        <div className={styles.dailyText}>
          <small>Reto de hoy{daily.done ? ' · completado' : ''}</small>
          <strong>{daily.title}</strong>
          <span>{daily.description}</span>
        </div>
        <div className={styles.rewards}>
          <StreakEmblem streak={Math.max(0, streak)} />
          <Link className={styles.packLink} to="/album" data-ready={packs > 0 || undefined}>
            ✦ {packs > 0 ? `${packs} ${packs === 1 ? 'sobre por abrir' : 'sobres por abrir'}` : 'Álbum de colección'}
          </Link>
        </div>
      </aside>
    </section>
  )
}
