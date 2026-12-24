import type { CardDefinition } from '../game'
import { isCardDiscovered, useCollection } from '../store/collection'
import { SHOWCASE_SIZE, useKeepsakes, type FoundHow } from '../store/keepsakes'
import styles from './CardDiary.module.css'

const HOW: Readonly<Record<FoundHow, string>> = {
  sobre: 'te salió en un sobre', forja: 'la forjaste con tus Esquirlas', elegida: 'la elegiste entre tres', mazo: 'llegó con un mazo',
}
const day = (at: number): string => new Date(at).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' })

/** Lo que has vivido con una carta (G16) y el botón de lucirla en la vitrina del Álbum (G14). */
export function CardDiary({ card }: { readonly card: CardDefinition }) {
  const found = useKeepsakes((state) => state.found[card.id])
  const premiere = useKeepsakes((state) => state.premieres[card.id])
  const shown = useKeepsakes((state) => state.showcase.includes(card.id))
  const full = useKeepsakes((state) => state.showcase.length >= SHOWCASE_SIZE)
  const toggle = useKeepsakes((state) => state.toggleShowcase)
  const discovered = useCollection((state) => isCardDiscovered(card.id, state.owned))
  if (card.type === 'mana' || !discovered) return null
  return (
    <section className={styles.diary} data-testid="diario-carta">
      {(found || premiere) && (
        <ol>
          {found && <li><b>{day(found.at)}</b> {HOW[found.how]}.</li>}
          {premiere && <li><b>{day(premiere.at)}</b> la estrenaste contra {premiere.against}: {premiere.won ? 'victoria' : 'derrota'}.</li>}
        </ol>
      )}
      <button type="button" aria-pressed={shown} disabled={!shown && full} onClick={() => toggle(card.id)}
        title={!shown && full ? `Tu vitrina ya tiene ${SHOWCASE_SIZE}. Quita una para poner esta.` : undefined}>
        {shown ? 'Quitar de mi vitrina' : full ? 'Vitrina completa' : 'Poner en mi vitrina'}
      </button>
    </section>
  )
}
