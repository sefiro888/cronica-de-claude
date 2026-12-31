import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Board3D } from '../../../battle/Board3D'
import { findBestPlay, type PlayMoment } from '../../../battle/bestPlay'
import { eventDuration } from '../../../battle/eventTiming'
import { playEventSound } from '../../../battle/eventSound'
import type { FieldProjector } from '../../../battle/FrameTap'
import { NEXUS_WORLD, gridToWorldX, gridToWorldZ } from '../../../battle/grid/gridCoordinates'
import { boardLayoutForScenario, resolveScenario } from '../../../battle/scenarioForFaction'
import { BATTLE_CARD_BY_ID as CARD_BY_ID, COMMANDER_BY_ID, FACTION_BY_ID, type AnimationEvent, type MatchState, type PlayerId } from '../../../game'
import type { MatchTape } from '../../../game/tape'
import { playSynthCue } from '../../../services/audio'
import { usePreferences } from '../../../store/preferences'
import { FACTION_LABELS } from '../../../utils/cardLabels'
import { startFilm, type Film, type FilmRoll } from './clipRecorder'
import { CLIP_HEIGHT, CLIP_WIDTH, CLOSING_SECONDS, OPENING_SECONDS, freezeBoard, loadClipArt, paintBoard, paintClosing, paintOpening, type ClipArt, type ClipHit, type ClipStory } from './clipPaint'
import styles from './ClipStudio.module.css'

const NOTHING = [] as const
const NO_READY: ReadonlySet<string> = new Set()
const noop = () => undefined
/** A cámara lenta, como la repetición de siempre. */
const SLOW = { animationSpeed: 0.72, reducedMotion: false } as const
/** Fotogramas de rodaje antes de grabar: los primeros aún suben texturas y se atascan. */
const WARM_UP = 40

/** El golpe del que va el vídeo; el contraataque que se lleva quien pega no lo es. */
const strongest = (events: readonly AnimationEvent[]): AnimationEvent | undefined => events.reduce<AnimationEvent | undefined>((top, event) =>
  (event.type === 'damage' || event.type === 'nexus-damage') && !event.retaliation && (event.amount ?? 0) > (top?.amount ?? 0) ? event : top, undefined)

const tellStory = ({ best, before, after, events }: PlayMoment): ClipStory | undefined => {
  const card = CARD_BY_ID[best.cardId ?? '']
  if (!card) return undefined
  const rival: PlayerId = best.by === 'player' ? 'ai' : 'player'
  const hit = strongest(events)
  const target = before.board.find(({ instanceId }) => instanceId === hit?.targetId)
  const nexus = COMMANDER_BY_ID[before.players[rival].commanderId]?.name.split(',')[0]
  return {
    name: card.name, art: card.art.webp, faction: card.faction, people: FACTION_LABELS[card.faction], accent: FACTION_BY_ID[card.faction].accentColor,
    turn: best.turn, amount: best.amount, wins: after.winner === best.by,
    against: target ? CARD_BY_ID[target.cardId]?.name.split(' · ')[0] ?? 'su rival' : nexus ? `Nexo de ${nexus}` : 'Nexo rival',
  }
}

interface Shot {
  readonly state: MatchState
  readonly active?: AnimationEvent
  readonly pending: readonly AnimationEvent[]
}

interface Reel { stage: 'warm' | 'opening' | 'board' | 'closing' | 'over'; since: number; focus?: readonly [number, number, number]; pushSince: number; waiting: { at: readonly [number, number, number]; amount: number; minor: boolean }[]; hits: ClipHit[]; frozen?: HTMLCanvasElement; warm: number }

type Result = { readonly kind: 'filming' } | { readonly kind: 'done'; readonly url: string; readonly file: File } | { readonly kind: 'cut'; readonly why: string }

const spotOf = (event: AnimationEvent, board: MatchState['board']): readonly [number, number, number] | undefined => {
  const nexus = event.targetId ? NEXUS_WORLD[event.targetId] : undefined
  if (nexus) return [nexus[0], 1.5, nexus[1]]
  const cell = event.to ?? board.find(({ instanceId }) => instanceId === event.targetId)?.position
  return cell && [gridToWorldX(cell.x), 0.6, gridToWorldZ(cell.y)]
}

export interface ClipStudioProps {
  readonly tape: MatchTape
  /** De quién se busca la jugada; sin decirlo, la mejor de las dos partes. */
  readonly me?: PlayerId
  readonly onClose: () => void
}

/**
 * G39 · el vídeo de tu mejor jugada. La partida se vuelve a jugar hasta el
 * momento justo de antes y la jugada se rueda otra vez en el campo de verdad,
 * aparte de la mesa: así salen también las unidades que cayeron en ella.
 */
export function ClipStudio({ tape, me, onClose }: ClipStudioProps) {
  const [moment] = useState(() => findBestPlay(tape, me))
  const story = moment && tellStory(moment)
  const [take, setTake] = useState(0)
  const closeRef = useRef<HTMLButtonElement>(null)
  useEffect(() => { closeRef.current?.focus() }, [])
  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      onClose()
    }
    window.addEventListener('keydown', close, true)
    return () => window.removeEventListener('keydown', close, true)
  }, [onClose])
  return createPortal(
    <div className={styles.backdrop} role="dialog" aria-modal="true" aria-label="Vídeo de tu mejor jugada" data-testid="estudio">
      <div className={styles.panel} style={{ '--accent': story?.accent ?? '#e8dfcf' } as React.CSSProperties}>
        <header>
          <h2>{me ? 'Vídeo de tu mejor jugada' : 'Vídeo de la mejor jugada'}</h2>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Cerrar">×</button>
        </header>
        {moment && story
          ? <Take key={take} moment={moment} story={story} onAgain={() => setTake((current) => current + 1)} />
          : <p className={styles.note}>En esta partida no hay ningún golpe del que hacer un vídeo.</p>}
      </div>
    </div>,
    document.body,
  )
}

function Take({ moment, story, onAgain }: { readonly moment: PlayMoment; readonly story: ClipStory; readonly onAgain: () => void }) {
  const preferences = usePreferences()
  const me = moment.best.by
  const flip = me === 'ai' ? -1 : 1
  const [scenario] = useState(() => {
    const home = COMMANDER_BY_ID[moment.before.players[me].commanderId]?.faction ?? 'fury'
    const chosen = resolveScenario(preferences.scenario, home)
    // Los obstáculos y las puertas son del campo en el que se jugó: en otro quedarían fuera de sitio.
    return boardLayoutForScenario(chosen) === moment.before.boardLayout ? chosen : resolveScenario('auto', home)
  })
  const [shot, setShot] = useState<Shot>({ state: moment.before, pending: NOTHING })
  const [result, setResult] = useState<Result>({ kind: 'filming' })
  const [rolling, setRolling] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const art = useRef<ClipArt | undefined>(undefined)
  const reel = useRef<Reel>({ stage: 'warm', since: 0, pushSince: Infinity, waiting: [], hits: [], warm: 0 })
  const rollRef = useRef<FilmRoll | undefined>(undefined)
  const calm = preferences.reduceFlashes || preferences.reducedMotion

  useEffect(() => { void loadClipArt(story).then((loaded) => { art.current = loaded }) }, [story])

  const onFrame = useCallback((frame: HTMLCanvasElement, project: FieldProjector) => {
    const current = reel.current
    const ctx = canvas.current?.getContext('2d')
    if (!ctx || current.stage === 'over') return
    if (current.stage === 'warm') {
      current.warm += 1
      if (current.warm === WARM_UP) setRolling(true)
      return
    }
    if (!art.current) return
    const now = performance.now()
    const t = (now - current.since) / 1000
    const place = ([x, y, z]: readonly [number, number, number]) => project(x * flip, y, z * flip)
    if (current.stage === 'opening') paintOpening(ctx, art.current, story, t)
    else if (current.stage === 'board') {
      for (const { at, amount, minor } of current.waiting.splice(0)) current.hits.push({ at: place(at), amount, minor, startedAt: now })
      paintBoard(ctx, art.current, story, {
        frame, t, now, calm, hits: current.hits,
        push: (now - current.pushSince) / 1500,
        focus: current.focus ? place(current.focus) : [0.5, 0.5],
      })
    } else {
      current.frozen ??= freezeBoard(frame)
      paintClosing(ctx, art.current, story, current.frozen, t)
    }
    rollRef.current?.capture()
  }, [story, flip, calm])

  useEffect(() => {
    if (!rolling) return undefined
    let cut = false
    let roll: FilmRoll | undefined
    const wait = (ms: number) => new Promise<void>((resolve, reject) => { window.setTimeout(() => (cut ? reject(new Error('cortado')) : resolve()), ms) })
    const stage = (next: Reel['stage']) => { reel.current.stage = next; reel.current.since = performance.now() }
    const sound = (cue: Parameters<typeof playSynthCue>[0]) => { if (!preferences.muted) playSynthCue(cue, story.faction) }
    // Con la ventana escondida el navegador deja de pintar: saldría un vídeo congelado.
    const hidden = () => {
      if (!document.hidden) return
      cut = true
      roll?.discard()
      reel.current.stage = 'over'
      setResult({ kind: 'cut', why: 'Se ha cortado porque la ventana ha quedado escondida. Déjala a la vista mientras se graba.' })
    }
    document.addEventListener('visibilitychange', hidden)
    const film = async () => {
      while (!art.current) await wait(80)
      roll = canvas.current ? await startFilm(canvas.current) : undefined
      if (cut) { roll?.discard(); return }
      stage('opening')
      rollRef.current = roll
      if (!roll) { setResult({ kind: 'cut', why: 'Este navegador no sabe grabar vídeo.' }); return }
      sound('spotlight')
      await wait(OPENING_SECONDS * 1000)
      stage('board')
      const main = strongest(moment.events)
      reel.current.focus = main && spotOf(main, moment.before.board)
      await wait(650)
      reel.current.pushSince = performance.now()
      await wait(650)
      for (const [index, event] of moment.events.entries()) {
        const active = { ...event, durationMs: eventDuration(event, SLOW) }
        setShot({ state: moment.after, active, pending: moment.events.slice(index + 1) })
        if (!preferences.muted) playEventSound(event, me, moment.before.board)
        const spot = (event.type === 'damage' || event.type === 'nexus-damage') && event.amount ? spotOf(event, moment.before.board) : undefined
        if (spot) reel.current.waiting.push({ at: spot, amount: event.amount!, minor: Boolean(event.retaliation) })
        await wait(active.durationMs)
      }
      setShot({ state: moment.after, pending: NOTHING })
      await wait(story.wins ? 500 : 1000)
      stage('closing')
      sound(story.wins ? 'victory' : 'reveal')
      await wait(CLOSING_SECONDS * 1000)
      reel.current.stage = 'over'
      const done = await roll.finish()
      if (!done) { setResult({ kind: 'cut', why: 'El vídeo no se ha podido guardar.' }); return }
      const file = new File([done.blob], fileName(story, done), { type: done.blob.type })
      setResult({ kind: 'done', file, url: URL.createObjectURL(file) })
    }
    film().catch(() => undefined)
    return () => {
      cut = true
      roll?.discard()
      document.removeEventListener('visibilitychange', hidden)
    }
    // Un solo rodaje por toma: cambiar un ajuste a mitad no debe volver a empezar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rolling])

  useEffect(() => () => { if (result.kind === 'done') URL.revokeObjectURL(result.url) }, [result])

  const health = (owner: PlayerId) => shot.state.players[owner].nexusHealth + shot.pending
    .reduce((sum, event) => sum + (event.type === 'nexus-damage' && event.targetId === `${owner}-nexus` ? event.amount ?? 0 : 0), 0)
  const fullHealth = (owner: PlayerId) => Math.max(COMMANDER_BY_ID[shot.state.players[owner].commanderId]?.nexusHealth ?? 35, moment.before.players[owner].nexusHealth)
  const share = result.kind === 'done' && navigator.canShare?.({ files: [result.file] })
    ? () => { void navigator.share({ files: [result.file], title: 'Crónicas del Nexo' }).catch(() => undefined) } : undefined

  return (
    <>
      <div className={styles.screen} data-state={result.kind}>
        {result.kind === 'done'
          ? <video src={result.url} controls autoPlay loop playsInline data-testid="video-jugada" />
          : <canvas ref={canvas} width={CLIP_WIDTH} height={CLIP_HEIGHT} aria-label={`Rodando: ${story.name}`} />}
        {!rolling && result.kind === 'filming' && <p className={styles.setting}>Preparando el campo…</p>}
        {rolling && result.kind === 'filming' && <span className={styles.rec}>Grabando</span>}
        {result.kind === 'cut' && <p className={styles.setting} role="alert">{result.why}</p>}
      </div>
      <footer>
        {result.kind === 'filming' && <p className={styles.note}>{preferences.muted ? 'Tienes el sonido quitado: el vídeo saldrá mudo.' : 'Son unos segundos. Deja esta ventana a la vista.'}</p>}
        {result.kind === 'done' && <>
          <a className={styles.main} href={result.url} download={result.file.name}>Guardar vídeo</a>
          {share && <button type="button" onClick={share}>Compartir</button>}
        </>}
        {result.kind !== 'filming' && <button type="button" onClick={onAgain}>Grabar otra vez</button>}
      </footer>
      {result.kind === 'filming' && <div className={styles.set} aria-hidden="true">
        <Board3D
          state={shot.state}
          localPlayerId={me}
          displayedNexusHealth={{ player: health('player'), ai: health('ai') }}
          nexusMaxHealth={{ player: fullHealth('player'), ai: fullHealth('ai') }}
          activeEvent={shot.active}
          pendingEvents={shot.pending}
          validCells={NOTHING} validTargets={NOTHING} readyPieceIds={NO_READY} cellIntent="move"
          onCell={noop} onPiece={noop} onNexus={noop}
          reducedMotion={false} reduceFlashes={preferences.reduceFlashes} effectsIntensity={preferences.effectsIntensity}
          quality={preferences.graphicsQuality} scenario={scenario}
          onFrame={onFrame}
        />
      </div>}
    </>
  )
}

const fileName = (story: ClipStory, film: Film): string => {
  const slug = story.name.split(' · ')[0]!.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return `cronicas-nexo-${slug}-turno-${story.turn}.${film.extension}`
}
