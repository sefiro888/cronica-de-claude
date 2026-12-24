import { useState } from 'react'
import { createBackup, readBackup, restoreBackup, summarizeBackup, type Backup } from '../../store/backup'
import { downloadJson } from '../../utils/downloadJson'
import styles from '../SettingsPage.module.css'
import own from './BackupSection.module.css'

const describe = (backup: Backup): string => {
  const { cards, decks, matches } = summarizeBackup(backup)
  const count = (amount: number, one: string, many: string) => `${amount} ${amount === 1 ? one : many}`
  return [count(cards, 'carta conseguida', 'cartas conseguidas'), count(decks, 'mazo propio', 'mazos propios'), count(matches, 'partida apuntada', 'partidas apuntadas')].join(', ')
}

const saveCopy = () => downloadJson(`cronicas-del-nexo-copia-${new Date().toISOString().slice(0, 10)}.json`, createBackup())

/** Ajustes → Copia de seguridad: todo tu progreso, en un archivo que guardas tú. */
export function BackupSection() {
  const [found, setFound] = useState<Backup>()
  const [notice, setNotice] = useState<string>()

  const open = async (file: File | undefined) => {
    if (!file) return
    const backup = readBackup(await file.text())
    setFound(backup)
    setNotice(backup ? undefined : 'Ese archivo no es una copia del juego. Elige uno que hayas guardado desde aquí.')
  }
  const restore = () => {
    if (!found) return
    if (restoreBackup(found)) window.location.reload()
    else { setFound(undefined); setNotice('No cabe en el espacio que da el navegador. No se ha cambiado nada: tu progreso sigue como estaba.') }
  }

  return (
    <section id="copia" className={styles.section} aria-labelledby="copia-titulo">
      <h2 id="copia-titulo">Copia de seguridad</h2>
      <p>Tu colección, tus mazos y tu progreso viven solo en este navegador. Guárdalos en un archivo para no perderlos si borras sus datos, o para llevártelos a otro ordenador.</p>
      <div className={own.actions}>
        <button type="button" className={styles.reset} onClick={saveCopy}>Guardar una copia</button>
        <label className={own.file}>
          <input type="file" accept="application/json,.json" onChange={(event) => { void open(event.target.files?.[0]); event.target.value = '' }} />
          <span>Recuperar una copia</span>
        </label>
      </div>
      {notice && <p role="alert" className={own.notice}>{notice}</p>}
      {found && (
        <div className={own.confirm} role="group" aria-label="Recuperar esta copia">
          <strong>Copia del {new Date(found.savedAt).toLocaleString('es-ES', { dateStyle: 'long', timeStyle: 'short' })}</strong>
          <span>En la copia: {describe(found)}.</span>
          <span>Ahora mismo tienes: {describe(createBackup())}.</span>
          <span>Lo que tienes ahora se sustituye por lo de la copia. Si quieres conservarlo, guarda antes otra copia.</span>
          <div className={own.actions}>
            <button type="button" className={own.primary} onClick={restore}>Sustituir por la copia</button>
            <button type="button" className={styles.reset} onClick={() => setFound(undefined)}>Dejarlo como está</button>
          </div>
        </div>
      )}
    </section>
  )
}
