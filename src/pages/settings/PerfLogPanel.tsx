import { perfSummaryLine, usePerfLog } from '../../store/perfLog'
import styles from '../SettingsPage.module.css'

/** Mejora 147 · lo medido con «Mostrar rendimiento», guardado solo en este navegador. */
export function PerfLogPanel() {
  const sessions = usePerfLog((state) => state.sessions)
  const clear = usePerfLog((state) => state.clear)
  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(sessions, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'cronicas-nexo-rendimiento.json'
    link.click()
    URL.revokeObjectURL(url)
  }
  return (
    <div className={styles.perfLog} data-testid="perf-log">
      <small>{perfSummaryLine(sessions)} Se guarda solo en este navegador.</small>
      {sessions.length > 0 && <>
        <button type="button" className={styles.keyReset} onClick={download}>Descargar medidas</button>
        <button type="button" className={styles.keyReset} onClick={clear}>Borrar</button>
      </>}
    </div>
  )
}
