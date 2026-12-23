import licenses from 'virtual:licencias'
import { Link } from 'react-router-dom'
import type { License } from './types'
import styles from './InfoPages.module.css'

const Entry = ({ entry }: { readonly entry: License }) => (
  <li>
    <details>
      <summary><strong>{entry.name}</strong><span>{entry.version}</span><em>{entry.license}</em></summary>
      {/* Con foco propio: un texto que se desplaza tiene que poder leerse con el teclado. */}
      {entry.text ? <pre tabIndex={0}>{entry.text}</pre> : <p>El paquete declara esta licencia, pero no incluye su texto.</p>}
    </details>
  </li>
)

/** Licencias (F99): se reúnen solas al compilar, a partir de los archivos de cada paquete. */
export function LicensesPage() {
  const code = licenses.filter(({ kind }) => kind === 'code')
  const assets = licenses.filter(({ kind }) => kind === 'asset')
  return (
    <div className={styles.page} data-plain="">
      <header className={styles.head}>
        <h1>Licencias</h1>
        <p>Crónicas del Nexo se apoya en el trabajo de otras personas, que lo comparten con estas licencias. Las ilustraciones, los obstáculos, las voces de las criaturas y la música son del propio juego. <Link to="/settings">Volver a Ajustes</Link></p>
      </header>
      <section aria-labelledby="sonidos">
        <h2 id="sonidos">Sonidos</h2>
        <ul className={styles.licenses}>{assets.map((entry) => <Entry key={entry.version} entry={entry} />)}</ul>
      </section>
      <section aria-labelledby="codigo">
        <h2 id="codigo">Código y tipografías</h2>
        <ul className={styles.licenses}>{code.map((entry) => <Entry key={`${entry.name}@${entry.version}`} entry={entry} />)}</ul>
      </section>
    </div>
  )
}
