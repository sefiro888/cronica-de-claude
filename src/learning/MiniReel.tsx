import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { BOARD_SIZE, BATTLE_CARD_BY_ID as CARD_BY_ID, FACTION_BY_ID } from '../game'
import { usePreferences } from '../store/preferences'
import { miniArt } from '../utils/assets'
import type { MiniFrame } from './miniFrame'
import { lycanFromRegistry } from '../game/geniosLicantropos'
import styles from './MiniReel.module.css'

const CELLS = Array.from({ length: BOARD_SIZE * BOARD_SIZE }, (_, index) => ({ x: index % BOARD_SIZE, y: Math.floor(index / BOARD_SIZE) }))
const STEP_MS = 3400

const percent = (value: number) => `${(value * 100) / BOARD_SIZE}%`

export interface MiniReelProps {
  readonly frames: readonly MiniFrame[]
  readonly label: string
  /** Quedan viñetas por llegar: el final aún no es el final. */
  readonly loading?: boolean
  readonly autoPlay?: boolean
  readonly compact?: boolean
  readonly note?: (frame: MiniFrame) => ReactNode
}

// Entrar en juego ya se ve en la propia ficha: el rótulo taparía a sus vecinas.
const labels = (piece: MiniFrame['pieces'][number]) => (piece.changes ?? []).filter(({ label: text }) => text !== 'Entra en juego').slice(0, 2)

/** Solo la mesa de una viñeta, con los dos Nexos. */
export function MiniBoard({ frame, moment = 0 }: { readonly frame: MiniFrame; readonly moment?: number }) {
  // Orden fijo por identidad: si React recolocase los nodos, no habría deslizamiento.
  const pieces = useMemo(() => [...frame.pieces].sort((a, b) => a.id.localeCompare(b.id)), [frame])
  return (
    <div className={styles.table}>
      <div className={styles.nexus} data-owner="ai"><span>Nexo rival</span><strong key={frame.nexus.ai}>{Math.max(0, frame.nexus.ai)}</strong></div>
      <div className={styles.board} role="img" aria-label={`${frame.title}. ${frame.caption}`}>
        {CELLS.map(({ x, y }) => <i key={`${x}-${y}`} data-odd={(x + y) % 2 === 1 || undefined} />)}
        {pieces.map((piece) => {
          const card = lycanFromRegistry(piece, CARD_BY_ID)
          return (
            <span
              key={piece.id}
              className={styles.piece}
              data-owner={piece.owner}
              data-fallen={piece.health <= 0 || undefined}
              data-changed={labels(piece).length > 0 || undefined}
              data-focus={piece.id === frame.focus || undefined}
              data-structure={card?.type === 'structure' || undefined}
              title={card?.name}
              style={{ left: percent(piece.x), top: percent(piece.y), '--tint': card && FACTION_BY_ID[card.faction].accentColor } as CSSProperties}
            >
              {card && <img src={miniArt(card.art.webp)} alt="" loading="lazy" draggable={false} />}
              {piece.health > 0 && <b>{piece.health}</b>}
              {labels(piece).length > 0 && (
                <span className={styles.changes} key={`${moment}-${piece.id}`}>
                  {labels(piece).map((change) => <em key={change.label} data-tone={change.tone}>{change.label}</em>)}
                </span>
              )}
            </span>
          )
        })}
      </div>
      <div className={styles.nexus} data-owner="player"><span>Tu Nexo</span><strong key={frame.nexus.player}>{Math.max(0, frame.nexus.player)}</strong></div>
    </div>
  )
}

/**
 * Minitablero animado: viñetas que se pueden pasar a mano o dejar correr. Las
 * fichas se deslizan solas entre una y otra porque conservan su identidad.
 * Con movimiento reducido no arranca solo ni anima nada, pero se pasa igual.
 */
export function MiniReel({ frames, label, loading = false, autoPlay = false, compact = false, note }: MiniReelProps) {
  const reducedMotion = usePreferences((state) => state.reducedMotion)
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(autoPlay && !reducedMotion)
  const shown = Math.min(index, Math.max(0, frames.length - 1))
  const frame = frames[shown]
  const last = shown >= frames.length - 1 && !loading

  useEffect(() => {
    if (!playing || last) return
    const timer = window.setTimeout(() => setIndex(shown + 1), STEP_MS)
    return () => window.clearTimeout(timer)
  }, [playing, last, shown])

  if (!frame) return <p className={styles.waiting} role="status">Preparando la mesa…</p>

  const go = (next: number) => { setPlaying(false); setIndex(Math.max(0, Math.min(frames.length - 1, next))) }
  const running = playing && !last
  return (
    <section className={styles.reel} aria-label={label} data-compact={compact || undefined} data-still={reducedMotion || undefined}>
      <MiniBoard frame={frame} moment={shown} />
      <div className={styles.story}>
        <div className={styles.text} aria-live={running ? 'off' : 'polite'}>
          <h3>{frame.title}</h3>
          <p>{frame.caption}</p>
          {note?.(frame)}
        </div>
        <div className={styles.controls}>
          <button type="button" onClick={() => go(shown - 1)} disabled={shown === 0} aria-label="Viñeta anterior">◀</button>
          <button
            type="button"
            className={styles.playButton}
            onClick={() => { if (last) setIndex(0); setPlaying(last ? true : !running) }}
          >
            {last ? '↺ Repetir' : running ? '❚❚ Pausa' : '▶ Ver'}
          </button>
          <button type="button" onClick={() => go(shown + 1)} disabled={shown >= frames.length - 1} aria-label="Viñeta siguiente">▶</button>
          <span className={styles.count}>{shown + 1} / {frames.length}{loading ? '…' : ''}</span>
        </div>
        {frames.length > 6 && (
          <input
            type="range" min={0} max={frames.length - 1} value={shown} aria-label="Momento de la partida"
            aria-valuetext={frame.title} onChange={(event) => go(Number(event.target.value))}
          />
        )}
      </div>
    </section>
  )
}
