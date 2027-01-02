import { useEffect, useRef, useState } from 'react'
import { loadOfflineFiles, missingFiles, saveOffline, type OfflineFile } from '../../services/offlineCopy'
import styles from '../SettingsPage.module.css'
import own from './OfflineSection.module.css'

type Stage = 'looking' | 'unavailable' | 'pending' | 'saving' | 'saved'

const weigh = (files: readonly OfflineFile[]): number => files.reduce((sum, { bytes }) => sum + bytes, 0)
const megas = (bytes: number): string => `${Math.ceil(bytes / 1_000_000).toLocaleString('es-ES')} MB`
/** El trabajador termina de escribir un poco después de entregar el archivo. */
const SETTLE_MS = 1500

/** Ajustes → Jugar sin internet: el juego entero en este aparato, para un viaje. */
export function OfflineSection() {
  const [stage, setStage] = useState<Stage>('looking')
  const [missing, setMissing] = useState<readonly OfflineFile[]>([])
  const [total, setTotal] = useState(0)
  const [left, setLeft] = useState(0)
  const [notice, setNotice] = useState<string>()
  const files = useRef<readonly OfflineFile[]>([])
  const stopper = useRef<AbortController>(null)

  const look = async (): Promise<number> => {
    const lacking = await missingFiles(files.current)
    setMissing(lacking)
    setLeft(weigh(lacking))
    setStage(lacking.length ? 'pending' : 'saved')
    return lacking.length
  }
  useEffect(() => {
    let alive = true
    void loadOfflineFiles().then(async (found) => {
      if (!alive) return
      if (!found) { setStage('unavailable'); return }
      files.current = found
      setTotal(weigh(found))
      await look()
    })
    return () => { alive = false; stopper.current?.abort() }
  }, [])

  const save = async () => {
    const stop = new AbortController()
    stopper.current = stop
    setNotice(undefined)
    setStage('saving')
    let trouble: string | undefined
    try {
      await saveOffline(missing, (bytes) => setLeft((current) => Math.max(0, current - bytes)), stop.signal)
    } catch {
      if (!stop.signal.aborted) trouble = 'Se ha cortado la descarga. Lo que ya se guardó se queda: recarga la página, comprueba la conexión y sigue.'
    }
    await new Promise((done) => window.setTimeout(done, SETTLE_MS))
    const lacking = await look()
    if (lacking && !trouble && !stop.signal.aborted) trouble = 'No ha cabido todo en este aparato. Libera algo de espacio y sigue.'
    setNotice(trouble)
  }

  const done = total - left
  return (
    <section id="viaje" className={styles.section} aria-labelledby="viaje-titulo" data-testid="sin-internet" data-stage={stage}>
      <h2 id="viaje-titulo">Jugar sin internet</h2>
      <p>Guarda el juego entero en este aparato para jugar contra la IA en un avión o donde no haya conexión. Hazlo antes de salir, con wifi. Las partidas contra otra persona sí necesitan internet.</p>
      {stage === 'unavailable' && <p className={own.state}>Aquí no se puede guardar. Abre el juego desde su página web y vuelve a probar.</p>}
      {stage === 'saved' && <p className={own.state} role="status"><strong>Todo guardado.</strong> Ya puedes jugar sin conexión desde este mismo navegador.</p>}
      {(stage === 'pending' || stage === 'saving') && (
        <div className={own.row}>
          {stage === 'pending'
            ? <button type="button" className={styles.reset} onClick={() => void save()}>{done > 0 ? `Guardar lo que falta (${megas(left)})` : `Guardar el juego (${megas(left)})`}</button>
            : <button type="button" className={styles.reset} onClick={() => stopper.current?.abort()}>Parar</button>}
          {stage === 'saving' && <>
            <progress className={own.bar} max={total} value={done} aria-label="Juego guardado" />
            <span className={own.state}>{megas(done)} de {megas(total)}. No cierres esta página.</span>
          </>}
        </div>
      )}
      {notice && <p role="alert" className={own.notice}>{notice}</p>}
    </section>
  )
}
