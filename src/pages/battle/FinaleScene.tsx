import { useEffect, type CSSProperties } from 'react'
import { BATTLE_CARD_BY_ID as CARD_BY_ID, COMMANDER_BY_ID, FACTION_BY_ID, type MatchState, type PlayerId } from '../../game'
import { finaleMark, finaleText, HAIR_HEALTH, type Finale } from '../../battle/finale'
import { idleKindOf } from '../../battle/idlePose'
import { NEXUS_CHARGE, NEXUS_FALL } from '../../battle/nexus/nexusTimeline'
import { playSynthCue } from '../../services/audio'
import { withBase } from '../../utils/assets'
import { isSeal, markPaths } from './finaleMarks'
import styles from './FinaleScene.module.css'

/** El campo acaba donde empezaba la mano; de ahí para abajo solo hay fondo y se funde con él. */
const findFloor = (scene: HTMLDivElement | null) => {
  const board = document.querySelector('[data-testid="battle-board"]')?.getBoundingClientRect()
  if (scene && board) scene.style.setProperty('--floor', `${Math.max(0, Math.round(window.innerHeight - board.bottom))}px`)
}

const RUNES = Array.from({ length: 28 }, (_, index) => index * 360 / 28)
/** Estrella de siete puntas de un solo trazo. */
const STAR = Array.from({ length: 7 }, (_, index) => { const turn = index * 3 / 7 * Math.PI * 2; return `${(Math.sin(turn) * 262).toFixed(1)},${(-Math.cos(turn) * 262).toFixed(1)}` }).join(' ')
/** Ceniza repartida por índice: al azar temblaría en cada redibujado. */
const ASH = Array.from({ length: 26 }, (_, index) => ({ x: (index * 37 + 11) % 100, delay: (index * 0.173) % 1.6, size: 3 + index * 7 % 5, drift: (index * 53 % 90) - 45 }))

function Seal({ rings }: { rings: boolean }) {
  return (
    <svg className={styles.seal} data-rings={rings || undefined} viewBox="-300 -300 600 600">
      <circle r="286" /><circle r="262" /><circle r="150" />
      {rings ? [60, 105, 205, 235].map((radius) => <circle key={radius} r={radius} />) : <>
        <polygon points={STAR} />
        {RUNES.map((turn, index) => <path key={turn} transform={`rotate(${turn}) translate(0 -274)`} d={index % 4 ? 'M-4 -8V8M-4 0H5' : 'M0 -9L6 0L0 9L-6 0Z'} />)}
      </>}
    </svg>
  )
}

/**
 * G35 · un final para cada forma de ganar. Mientras cae el Nexo se cuenta quién
 * lo ha hecho y cómo: la marca de su arma si fue un golpe, un sello si fue un
 * hechizo, ceniza si se apagó solo y un latido si fue por los pelos. Es solo
 * presentación: cuando aparece, el motor ya ha terminado.
 */
export function FinaleScene({ finale, match, me, durationMs, muted, reduceFlashes }: {
  readonly finale: Finale
  readonly match: MatchState
  readonly me: PlayerId
  /** Lo que tarda en caer el Nexo con la velocidad elegida. */
  readonly durationMs: number
  readonly muted: boolean
  readonly reduceFlashes: boolean
}) {
  const card = finale.cardId ? CARD_BY_ID[finale.cardId] : undefined
  const commander = COMMANDER_BY_ID[match.players[finale.winner].commanderId]
  const mark = finaleMark(finale)
  const { over, title, line } = finaleText(finale, match, me)
  const hair = finale.left <= HAIR_HEALTH
  const burst = durationMs * NEXUS_CHARGE / NEXUS_FALL
  const art = finale.kind === 'agotamiento' || finale.kind === 'centro' || finale.kind === 'ruina' ? commander?.art.webp : card?.art.webp ?? commander?.art.webp

  useEffect(() => {
    if (muted) return undefined
    const timers: number[] = []
    const at = (ms: number, cue: Parameters<typeof playSynthCue>[0]) => timers.push(window.setTimeout(() => playSynthCue(cue), ms))
    if (hair) { at(0, 'finale-heart'); at(burst * 0.52, 'finale-heart') }
    if (finale.kind === 'agotamiento') at(burst * 0.7, 'finale-fade')
    // Quien lo ha derribado ruge sobre las ruinas.
    const voice = finale.kind === 'golpe' && card ? idleKindOf(card.id, card.keywords.includes('flying')) : 'still'
    if (voice !== 'still') at(burst + durationMs * 0.24, `cry-${voice}`)
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [burst, card, durationMs, finale.kind, hair, muted])

  const accent = commander ? FACTION_BY_ID[commander.faction].accentColor : '#d8cfb8'
  // El fuego es de Furia; el dragón de Jade o la serpiente de Fimbul echan el aliento de su pueblo.
  // El acento de Fimbul es el oro de sus runas, y lo suyo es hielo.
  const tone = commander?.faction === 'fimbul' ? '#86cdf0' : accent
  const breath = commander && commander.faction !== 'fury'
    ? [`color-mix(in srgb, ${tone} 45%, #fff)`, tone, `color-mix(in srgb, ${tone} 65%, #000)`, `color-mix(in srgb, ${tone} 30%, #000)`]
    : ['#ffd58a', '#ff8a2c', '#d8380f', '#7a1405']
  return (
    <div ref={findFloor} className={styles.scene} data-testid="final-partida" data-kind={finale.kind} data-mark={mark} data-side={finale.winner === me ? 'mine' : 'rival'}
      data-hair={hair || undefined} data-calm={reduceFlashes || undefined} role="status"
      style={{ '--accent': accent, '--burst': `${Math.round(burst)}ms`, '--fall': `${Math.round(durationMs)}ms` } as CSSProperties}>
      <span className={styles.shade} aria-hidden="true" />
      {hair && <span className={styles.pulse} aria-hidden="true" />}
      {art && <img className={styles.art} src={withBase(art)} alt="" />}
      {isSeal(mark) && <Seal rings={mark === 'rings'} />}
      {markPaths(mark).length > 0 && (
        <svg className={styles.marks} viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          {mark === 'breath' && <defs>
            <linearGradient id="final-llama">{[1, .85, .5, 0].map((opacity, index) => <stop key={index} offset={[0, .34, .7, 1][index]} style={{ stopColor: breath[index], stopOpacity: opacity }} />)}</linearGradient>
            <linearGradient id="final-ascua">{[1, .8, 0].map((opacity, index) => <stop key={index} offset={[0, .4, .8][index]} style={{ stopColor: index ? breath[index - 1] : '#fffbe8', stopOpacity: opacity }} />)}</linearGradient>
          </defs>}
          {markPaths(mark).map((path, index) => <path key={index} d={path} style={{ '--n': index } as CSSProperties} />)}
        </svg>
      )}
      {mark === 'ash' && <span className={styles.ash} aria-hidden="true">
        {ASH.map(({ x, delay, size, drift }, index) => <i key={index} style={{ left: `${x}%`, width: size, height: size, animationDelay: `${delay}s`, '--drift': `${drift}px` } as CSSProperties} />)}
      </span>}
      <div className={styles.words}>
        <small>{over}</small>
        <strong>{title}</strong>
        <span>{line}</span>
      </div>
    </div>
  )
}
