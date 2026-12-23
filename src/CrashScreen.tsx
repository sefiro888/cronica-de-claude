import { useState } from 'react'
import { downloadCrashReport } from './services/crashReport'
import { withBase } from './utils/assets'
import styles from './CrashScreen.module.css'

/**
 * Lo que se ve si algo se rompe del todo. Antes era una pantalla negra sin
 * explicación. No usa rutas, almacenes ni componentes del juego: cualquiera de
 * ellos podría ser justo lo que ha fallado.
 */
export function CrashScreen({ outdated = false }: { readonly outdated?: boolean }) {
  const [saved, setSaved] = useState(false)
  const inBattle = location.pathname.endsWith('/battle')
  return (
    <main className={styles.screen} role="alert" data-testid="pantalla-error" style={{ backgroundImage: `linear-gradient(180deg, #05070ccc, #05070c66 45%, #05070cf2), url("${withBase('/assets/interface/nexo-convergencia-v1-small.webp')}")` }}>
      <section>
        <span className={styles.crack} aria-hidden="true" />
        <p className={styles.eyebrow}>{outdated ? 'Versión nueva' : 'Algo se ha roto'}</p>
        <h1>{outdated ? 'El Nexo ha cambiado mientras jugabas' : 'El Nexo se ha quebrado'}</h1>
        <p>{outdated
          ? 'Hay una versión más reciente del juego. Recarga y seguirás donde estabas: tu progreso está guardado en este equipo.'
          : 'Ha ocurrido un error y esta pantalla no puede seguir. Tus cartas, tus mazos y tu progreso están a salvo en este equipo.'}</p>
        <div className={styles.actions}>
          <button type="button" className={styles.primary} onClick={() => location.reload()}>{inBattle ? 'Volver a la batalla' : 'Recargar'}</button>
          <button type="button" onClick={() => location.assign(import.meta.env.BASE_URL)}>Ir al inicio</button>
          {inBattle && (
            <button type="button" onClick={() => { localStorage.removeItem('cronicas-nexo-match'); location.assign(import.meta.env.BASE_URL) }}>
              Abandonar esta batalla
            </button>
          )}
        </div>
        {!outdated && (
          <p className={styles.report}>
            <button type="button" onClick={() => { downloadCrashReport(); setSaved(true) }}>Descargar informe</button>
            <span role="status">{saved ? 'Guardado en tus descargas.' : 'Es un archivo para ti: no se envía nada a ningún sitio.'}</span>
          </p>
        )}
      </section>
    </main>
  )
}
