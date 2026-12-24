import { type CSSProperties } from 'react'
import { FACTION_BY_ID, STARTER_DECKS } from '../../game'
import { FactionSigil } from '../../components/FactionSigil'
import { StandardCloth } from '../../components/standard/StandardCloth'
import { commanderOfDuelist, type DuelistCard } from '../../multiplayer/lobby'
import { CARD_BACKS } from '../../progress/cardBacks'
import { withBase } from '../../utils/assets'
import styles from './FaceOff.module.css'

export const duelistName = (duelist: DuelistCard, fallback: string): string => duelist.name || fallback

function Duelist({ duelist, side }: { duelist: DuelistCard; side: 'mine' | 'theirs' }) {
  const commander = commanderOfDuelist(duelist)
  const deck = STARTER_DECKS.find((entry) => entry.id === duelist.deckId)
  if (!commander || !deck) return null
  const faction = FACTION_BY_ID[deck.faction]
  const back = CARD_BACKS.find((entry) => entry.id === duelist.back)
  return (
    <article className={styles.duelist} data-side={side} style={{ '--accent': faction.accentColor } as CSSProperties}>
      <img className={styles.portrait} src={withBase(commander.art.webp)} alt="" />
      <StandardCloth className={styles.standard} faction={deck.faction} standard={duelist.standard} />
      {back && <img className={styles.back} src={withBase(back.image)} alt={`Dorso ${back.name}`} />}
      <div className={styles.plate}>
        <strong>{duelistName(duelist, side === 'mine' ? 'Tú' : 'Tu rival')}</strong>
        <em>«{duelist.title}»</em>
        <span><FactionSigil faction={deck.faction} size="small" decorative />{commander.name}, {duelist.rank} de {faction.name}</span>
        <small>{duelist.deckName ? `Mazo propio: ${duelist.deckName}` : deck.name}</small>
      </div>
    </article>
  )
}

/** Cara a cara de la sala: con quién vas a jugar, qué trae y cómo vais entre vosotros. */
export function FaceOff({ mine, theirs, tally }: { mine: DuelistCard; theirs: DuelistCard; tally: string }) {
  return (
    <section className={styles.faceOff} aria-label="Los dos duelistas" data-testid="cara-a-cara">
      <Duelist duelist={mine} side="mine" />
      <Duelist duelist={theirs} side="theirs" />
      <p className={styles.tally}>{tally}</p>
    </section>
  )
}
