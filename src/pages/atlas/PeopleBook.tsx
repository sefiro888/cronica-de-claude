import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { SCENARIO_ATLAS } from '../../battle/scenarioEnvironments'
import { FactionSigil } from '../../components/FactionSigil'
import { CARD_BY_ID, COMMANDER_BY_ID, FACTION_BY_ID, STARTER_DECKS, type FactionId } from '../../game'
import { PAGE_WINS, PEOPLE_BOOKS, openPages } from '../../progress/peopleBooks'
import { useProgress } from '../../progress/store'
import { playSynthCue } from '../../services/audio'
import { usePreferences } from '../../store/preferences'
import { withBase } from '../../utils/assets'
import { commanderPortrait } from '../../utils/commanderArt'
import { DECK_SHOWCASE } from '../play/playContent'
import styles from './PeopleBook.module.css'

const NUMERALS = ['I', 'II', 'III', 'IV']

/** Una lámina por página: su tierra, dos de sus figuras y quien los guía. */
const platesOf = (faction: FactionId): readonly { readonly src: string; readonly caption: string }[] => {
  const scene = SCENARIO_ATLAS.find((entry) => entry.faction === faction)
  const figures = (DECK_SHOWCASE[faction] ?? []).map((id) => CARD_BY_ID[id]).filter((card) => card !== undefined)
  const leader = COMMANDER_BY_ID[STARTER_DECKS.find((deck) => deck.faction === faction)?.commanderId ?? '']
  const plate = (index: number) => ({ src: withBase(figures[index]?.art.webp ?? scene?.panorama ?? ''), caption: figures[index]?.name.split(' · ')[0] ?? '' })
  return [
    { src: withBase(scene?.panorama ?? ''), caption: scene?.name ?? '' }, plate(0), plate(1),
    { src: leader ? commanderPortrait(leader) : '', caption: leader ? `${leader.name}, ${leader.title}` : '' },
  ]
}

/** El libro de un pueblo (idea G28): cuatro páginas que se abren ganando con él. */
export function PeopleBook({ faction, onClose }: { readonly faction: FactionId; readonly onClose: () => void }) {
  const wins = useProgress((state) => state.factionWins[faction] ?? 0)
  const muted = usePreferences((state) => state.muted)
  const open = openPages(wins)
  const [page, setPage] = useState(0)
  const [way, setWay] = useState(1)
  const dialog = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const previous = document.activeElement
    dialog.current?.focus()
    return () => { if (previous instanceof HTMLElement) previous.focus() }
  }, [])
  const { name, accentColor } = FACTION_BY_ID[faction]
  const pages = PEOPLE_BOOKS[faction]
  const readable = page < open
  const plate = platesOf(faction)[page]!
  const missing = PAGE_WINS[page]! - wins
  const turn = (next: number) => {
    if (next < 0 || next >= pages.length || next === page) return
    setWay(next > page ? 1 : -1)
    setPage(next)
    if (!muted) playSynthCue('shuffle')
  }
  return (
    <div ref={dialog} className={styles.overlay} role="dialog" aria-modal="true" aria-label={`El libro de ${name}`} tabIndex={-1} data-testid="libro-del-pueblo"
      style={{ '--accent': accentColor } as CSSProperties} onClick={(event) => { if (event.target === event.currentTarget) onClose() }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') { event.stopPropagation(); onClose() }
        else if (event.key === 'ArrowRight') turn(page + 1)
        else if (event.key === 'ArrowLeft') turn(page - 1)
      }}>
      <article className={styles.book}>
        <div className={styles.leaf} data-side="left" data-locked={!readable || undefined} key={`lamina-${page}`} data-way={way}>
          <img src={plate.src} alt={readable ? plate.caption : ''} />
          {readable ? <small>{plate.caption}</small> : <span className={styles.seal}><FactionSigil faction={faction} size="large" decorative /></span>}
        </div>
        <div className={styles.leaf} data-side="right" key={`texto-${page}`} data-way={way} aria-live="polite">
          <p className={styles.people}><FactionSigil faction={faction} size="small" decorative />{name}</p>
          <span className={styles.numeral} aria-label={`Página ${page + 1} de ${pages.length}`}>{NUMERALS[page]}</span>
          <h2>{pages[page]!.title}</h2>
          {readable ? <p className={styles.text}>{pages[page]!.text}</p>
            : <p className={styles.closed}>Esta página sigue pegada. Gana {missing === 1 ? 'una partida más' : `${missing} partidas más`} con este pueblo para leerla.</p>}
        </div>
      </article>
      <nav className={styles.pages} aria-label="Páginas del libro">
        <button type="button" onClick={() => turn(page - 1)} disabled={page === 0}>Anterior</button>
        {pages.map((entry, index) => <button key={entry.title} type="button" className={styles.mark} aria-pressed={index === page} data-locked={index >= open || undefined}
          aria-label={`Página ${index + 1}${index >= open ? ', cerrada' : ''}`} onClick={() => turn(index)}>{NUMERALS[index]}</button>)}
        <button type="button" onClick={() => turn(page + 1)} disabled={page === pages.length - 1}>Siguiente</button>
        <button type="button" className={styles.close} onClick={onClose}>Cerrar el libro</button>
      </nav>
    </div>
  )
}
