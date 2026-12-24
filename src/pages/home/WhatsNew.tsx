import { useEffect, useMemo } from 'react'
import { daysAgo, freshItems, useWhatsNew } from '../../store/whatsNew'
import { RELEASE_NOTES } from './releaseNotes'
import styles from './WhatsNew.module.css'

const LINES = 3
const everything = RELEASE_NOTES.flatMap((note) => note.items)

/** «Tu estandarte: diséñalo…» → lo que se lee de un vistazo y el resto. */
const split = (item: string): readonly [string, string] => {
  const cut = item.search(/[:.] /)
  return cut > 0 && cut < 70 ? [item.slice(0, cut), item.slice(cut + 2)] : ['', item]
}

/** G50 · lo que ha cambiado en el juego desde la última vez que jugaste. Se va solo al jugar. */
export function WhatsNew({ lastPlayed, now, onSeeAll }: { readonly lastPlayed: number; readonly now: number; readonly onSeeAll: () => void }) {
  const seen = useWhatsNew((state) => state.seen)
  const fresh = useMemo(() => freshItems(RELEASE_NOTES, seen), [seen])
  useEffect(() => useWhatsNew.getState().show(everything), [])
  if (!fresh.length) return null
  const more = fresh.length - LINES
  return (
    <section className={styles.news} aria-labelledby="lo-nuevo" data-testid="lo-nuevo">
      <header>
        <h2 id="lo-nuevo">Nuevo desde tu última partida</h2>
        <p>Jugaste {daysAgo(lastPlayed, now)}.</p>
      </header>
      <ul>
        {fresh.slice(0, LINES).map((item) => {
          const [lead, rest] = split(item)
          return <li key={item}>{lead && <strong>{lead}</strong>}<span>{rest.charAt(0).toLocaleUpperCase('es') + rest.slice(1)}</span></li>
        })}
      </ul>
      <footer>
        {more > 0 && <button type="button" onClick={onSeeAll}>{more === 1 ? 'Y una novedad más' : `Y ${more} novedades más`}</button>}
        <button type="button" onClick={() => useWhatsNew.getState().settle()}>Entendido</button>
      </footer>
    </section>
  )
}
