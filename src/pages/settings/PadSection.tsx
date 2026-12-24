import { BATTLE_KEYS, MENU_KEYS, PadKeys } from '../../input/PadLegend'
import { usePad } from '../../input/padStore'
import { usePreferences } from '../../store/preferences'
import styles from '../SettingsPage.module.css'
import { Toggle } from './Toggle'
import own from './PadSection.module.css'

/** Ajustes → Mando (G49): qué hace cada botón, con los nombres del que esté conectado. */
export function PadSection() {
  const connected = usePad((state) => state.connected)
  const { padRumble, setPadRumble } = usePreferences()
  return (
    <section id="mando" className={styles.section} aria-labelledby="mando-titulo" data-testid="mando">
      <h2 id="mando-titulo">Mando</h2>
      <p>{connected ? 'Tu mando está conectado. Puedes jugar entero desde el sofá.' : 'Conecta un mando de consola, pulsa cualquier botón y podrás jugar entero desde el sofá.'}</p>
      <div className={own.maps}>
        <div><h3>En la batalla</h3><PadKeys lines={BATTLE_KEYS} /></div>
        <div><h3>En los menús</h3><PadKeys lines={MENU_KEYS} /></div>
      </div>
      <Toggle label="Vibración" hint="El mando tiembla con los golpes a un Nexo." pressed={padRumble} onChange={setPadRumble} />
    </section>
  )
}
