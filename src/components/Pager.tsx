import { pagerPages } from './pagerPages'
import styles from './Pager.module.css'

/** Páginas de una colección larga, con salto directo. Las cuenta desde 0 por dentro y desde 1 a la vista. */
export function Pager({ label, page, count, onPage }: { readonly label: string; readonly page: number; readonly count: number; readonly onPage: (page: number) => void }) {
  if (count <= 1) return null
  return (
    <nav className={styles.pager} aria-label={label}>
      <button type="button" disabled={page === 0} onClick={() => onPage(page - 1)}>← Anterior</button>
      <ol>
        {pagerPages(page, count).map((entry, index) => (
          <li key={entry === 'gap' ? `hueco-${index}` : entry}>
            {entry === 'gap' ? <span aria-hidden="true">…</span>
              : <button type="button" aria-label={`Página ${entry + 1}`} aria-current={entry === page ? 'page' : undefined} onClick={() => onPage(entry)}>{entry + 1}</button>}
          </li>
        ))}
      </ol>
      <button type="button" disabled={page + 1 >= count} onClick={() => onPage(page + 1)}>Siguiente →</button>
    </nav>
  )
}
