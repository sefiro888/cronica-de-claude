import { useEffect, type CSSProperties } from 'react'
import { FACTION_BY_ID, type CommanderDefinition } from '../../game'
import { talkBetween } from '../../progress/peopleBonds'
import { useRivalPast } from '../../progress/useRivalPast'
import { withBase } from '../../utils/assets'
import { playSample } from '../../services/audio'
import { CALL_GAIN, RIVAL_CALL_AT, commanderCallFile } from '../../services/commanderCalls'
import styles from './BattleIntro.module.css'

/** Cuánto dura la presentación antes de cerrarse sola. */
export const BATTLE_INTRO_MS = 3600
/** Si el rival te recuerda, hay una frase más larga que leer. */
const REUNION_MS = 6000

interface BattleIntroProps {
  own: CommanderDefinition
  /** Sin él, el rival va tapado y solo se ve su sombra. */
  rival?: CommanderDefinition
  onDone: () => void
  ownTitle?: string
  /** Contra otra persona: cómo se llama cada uno y el título que lleva el rival. */
  ownName?: string
  rivalName?: string
  rivalTitle?: string
  /** Reparte los turnos de palabra entre lo que os une y lo que recuerda de ti. */
  seed?: number
}

/**
 * Presentación al empezar la batalla: los dos comandantes cara a cara, cada
 * uno desde su lado, con su frase y un «VS» que estalla en medio, como en un
 * juego de lucha. Se puede saltar con un clic o con Espacio.
 */
export function BattleIntro({ own, rival, onDone, ownTitle, ownName, rivalName, rivalTitle, seed = 0 }: BattleIntroProps) {
  // Contra otra persona no hay recuerdos de la IA que valgan.
  const past = useRivalPast(rivalName ? undefined : rival?.faction, rival?.id)
  // Dos pueblos con historia se hablan de lo suyo; si además te recuerda, una partida cada cosa.
  const bond = rival && talkBetween(own.faction, rival.faction)
  const talk = past.greeting && seed % 2 ? undefined : bond
  const greeting = talk ? undefined : past.greeting
  const life = talk || greeting ? REUNION_MS : BATTLE_INTRO_MS
  useEffect(() => {
    const timer = window.setTimeout(onDone, life)
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== ' ' && event.key !== 'Enter' && event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      onDone()
    }
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [onDone, life])

  // G40: cada uno llega con su llamada. Si se salta la presentación, se callan.
  useEffect(() => {
    const calls = [playSample(commanderCallFile(own), CALL_GAIN.own, 0.25, -0.35)]
    if (rival) calls.push(playSample(commanderCallFile(rival), CALL_GAIN.rival, RIVAL_CALL_AT, 0.35))
    return () => calls.forEach((hush) => hush())
  }, [own, rival])

  const side = (commander: CommanderDefinition, which: 'own' | 'rival', name?: string, title?: string) => (
    <div className={styles.side} data-side={which} data-nemesis={(which === 'rival' && past.nemesis) || undefined} style={{ '--accent': FACTION_BY_ID[commander.faction].accentColor } as CSSProperties}>
      <img src={withBase(commander.art.webp)} alt="" />
      <div className={styles.plate}>
        <small>{name ? `Comandante de ${name}` : which === 'own' ? 'Tu comandante' : past.nemesis ? 'Tu némesis' : 'Comandante rival'}</small>
        <strong>{commander.name}</strong>
        <span>{commander.title}</span>
        {title && <em className={styles.profileTitle}>«{title}»</em>}
        {which === 'rival' && greeting
          ? <q className={styles.greeting} data-testid="te-recuerda">{greeting}</q>
          : talk ? <q className={styles.greeting} data-testid={`se-hablan-${which}`}>{talk[which === 'own' ? 0 : 1]}</q> : <q>{commander.flavor}</q>}
      </div>
    </div>
  )

  return (
    <div className={styles.intro} style={{ '--life': `${life}ms` } as CSSProperties} onClick={onDone} role="dialog" aria-label={`${own.name} contra ${rival?.name ?? 'un rival tapado'}`} data-testid="battle-intro">
      {side(own, 'own', ownName, ownTitle)}
      {rival ? side(rival, 'rival', rivalName, rivalTitle) : (
        <div className={styles.side} data-side="rival" data-veiled="true">
          <b aria-hidden="true">?</b>
          <div className={styles.plate}><small>Comandante rival</small><strong>Rival tapado</strong><span>Sabrás quién es cuando juegue</span></div>
        </div>
      )}
      <span className={styles.split} aria-hidden="true" />
      <span className={styles.versus} aria-hidden="true">VS</span>
      <span className={styles.hint}>Clic o Espacio para empezar</span>
    </div>
  )
}
