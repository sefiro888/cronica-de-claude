import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { BATTLE_CARD_BY_ID as CARD_BY_ID, FACTION_BY_ID, type CardDefinition, type FactionId } from '../../game'
import { FactionSigil } from '../../components/FactionSigil'
import { SCENARIO_ENVIRONMENTS, type SceneId } from '../../battle/scenarioEnvironments'
import { withBase } from '../../utils/assets'
import { activeBack } from '../../progress/cardBacks'
import { useProgress } from '../../progress/store'
import { playSynthCue } from '../../services/audio'
import { usePreferences } from '../../store/preferences'
import { useCollection } from '../../store/collection'
import { deckPlace, type DeckPlace } from './deckPlace'
import styles from './BattleDeckDock.module.css'

interface BattleDeckDockProps {
  readonly count: number
  readonly faction: FactionId
  readonly scenario: SceneId
  readonly draw?: { readonly eventId: string; readonly targetId: string; readonly card: CardDefinition; readonly durationMs: number }
  readonly reducedMotion?: boolean
  /** F41: se baraja una vez por partida, cuando ya están de vuelta las cartas de la mano inicial. */
  readonly shuffle?: { readonly key: number; readonly delayMs: number } | undefined
}

/** Sigue al campo de batalla: cambia con la ventana y al recoger la mano. */
const useDeckPlace = (dock: RefObject<HTMLElement | null>): DeckPlace | undefined => {
  const [place, setPlace] = useState<DeckPlace>()
  useLayoutEffect(() => {
    const field = dock.current?.offsetParent
    if (!field) return undefined
    const measure = () => {
      // Lo que ocupan los paneles lo dice el propio tablero (`--scene-bleed`).
      const board = field.querySelector('[data-testid="battle-board"]')
      const panel = board ? Number.parseFloat(getComputedStyle(board).getPropertyValue('--scene-bleed')) || 0 : 0
      setPlace(deckPlace(field.clientWidth, field.clientHeight, panel))
    }
    measure()
    const watcher = new ResizeObserver(measure)
    watcher.observe(field)
    return () => watcher.disconnect()
  }, [dock])
  return place
}

/** El mazo es una presencia física al lado de la mesa; solo enseña la carta tras robarla. */
export function BattleDeckDock({ count, faction, scenario, draw, reducedMotion, shuffle }: BattleDeckDockProps) {
  const dockRef = useRef<HTMLDivElement>(null)
  const place = useDeckPlace(dockRef)
  const stackRef = useRef<HTMLDivElement>(null)
  const [flight, setFlight] = useState<{ eventId: string; x: number; y: number }>()
  const sourceArt = useMemo(() => Object.values(CARD_BY_ID).find((card) => card.faction === faction && card.type === 'mana')?.art.webp, [faction])
  const backId = useProgress((state) => state.backId)
  const claimed = useCollection((state) => state.claimed)
  const back = activeBack(backId, claimed)
  const environment = SCENARIO_ENVIRONMENTS[scenario]
  const eventId = draw?.eventId
  const shuffleKey = shuffle?.key
  const shuffleDelay = shuffle?.delayMs ?? 0
  const [shuffling, setShuffling] = useState<number>()
  useEffect(() => {
    if (shuffleKey === undefined || reducedMotion) return undefined
    const start = window.setTimeout(() => {
      setShuffling(shuffleKey)
      if (!usePreferences.getState().muted) playSynthCue('shuffle')
    }, shuffleDelay)
    const stop = window.setTimeout(() => setShuffling(undefined), shuffleDelay + 1150)
    return () => { window.clearTimeout(start); window.clearTimeout(stop) }
  }, [reducedMotion, shuffleDelay, shuffleKey])
  const targetId = draw?.targetId
  useLayoutEffect(() => {
    if (!eventId || !targetId) return
    const target = [...document.querySelectorAll<HTMLElement>('[data-hand-instance]')]
      .find((node) => node.dataset.handInstance === targetId)
    const origin = stackRef.current?.getBoundingClientRect()
    const destination = target?.getBoundingClientRect()
    if (!origin || !destination) return
    setFlight({ eventId,
      x: destination.left + destination.width / 2 - origin.left - origin.width / 2,
      y: destination.top + destination.height / 3 - origin.top - origin.height / 2 })
  }, [eventId, targetId])
  return <div ref={dockRef} className={styles.dock} data-testid="battle-deck-dock" data-family={environment.family} data-front={place?.inFront || undefined}
    style={{ ...(place && { left: place.left, bottom: place.bottom, '--pile': place.scale }), '--deck-floor': `url("${withBase(environment.floor)}")`, '--deck-accent': FACTION_BY_ID[faction].accentColor } as CSSProperties}
    role="img" aria-label={`Tu mazo boca abajo: ${count} ${count === 1 ? 'carta' : 'cartas'}`}>
    <span className={styles.pedestal} aria-hidden="true" />
    <div ref={stackRef} className={styles.stack} data-empty={count === 0 || undefined} data-shuffling={shuffling !== undefined || undefined} aria-hidden="true">
      <span className={styles.layer} /><span className={styles.layer} /><span className={styles.layer} />
      <span className={styles.back}>
        {back ? <img className={styles.chosenBack} src={withBase(back.image)} alt="" /> : <>
          {sourceArt && <img className={styles.backArt} src={withBase(sourceArt)} alt="" />}
          <span className={styles.ornament}><FactionSigil faction={faction} decorative size="medium" /></span>
        </>}
      </span>
      {shuffling !== undefined && Array.from({ length: 10 }, (_, index) => <span key={index} className={styles.riffle} data-half={index % 2 === 0 ? 'left' : 'right'}
        style={{ '--turn': index } as CSSProperties}>{back && <img className={styles.chosenBack} src={withBase(back.image)} alt="" />}</span>)}
    </div>
    <span className={styles.readout}><strong>{count}</strong><small>Mazo</small></span>
    {draw && !reducedMotion && <span key={draw.eventId} className={styles.flight} data-testid="deck-drawn-card"
      style={{ '--flight-duration': `${draw.durationMs}ms`,
        '--flight-x': `${flight?.eventId === draw.eventId ? flight.x : 190}px`,
        '--flight-y': `${flight?.eventId === draw.eventId ? flight.y : 112}px` } as CSSProperties} aria-hidden="true">
      <span className={styles.flightBack}>
        {back ? <img className={styles.chosenBack} src={withBase(back.image)} alt="" /> : <>
          {sourceArt && <img className={styles.backArt} src={withBase(sourceArt)} alt="" />}
          <span className={styles.flightSigil}><FactionSigil faction={faction} decorative size="medium" /></span>
        </>}
      </span>
      <span className={styles.flightFront}><img src={withBase(draw.card.art.webp)} alt="" /><i>{draw.card.name}</i></span>
    </span>}
  </div>
}
