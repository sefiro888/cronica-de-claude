import { useEffect, type ReactNode } from 'react'
import { PACE_LABELS, PRESENTATION_PACES } from '../../battle/presentation'
import { playSynthCue, resumeAudio } from '../../services/audio'
import { NIGHT_SOUND_OPTIONS } from '../../services/nightSound'
import { usePreferences } from '../../store/preferences'
import { EFFECTS_OPTIONS, HINT_DELAYS, QUALITY_OPTIONS, SPEED_OPTIONS, VOLUME_CHANNELS } from '../settings/options'
import styles from './QuickSettings.module.css'

function Choice<T extends string | number>({ label, value, options, onChange }: {
  readonly label: string
  readonly value: T
  readonly options: readonly { readonly value: T; readonly label: string; readonly hint?: string }[]
  readonly onChange: (value: T) => void
}) {
  return (
    <fieldset className={styles.choice}>
      <legend>{label}</legend>
      <div>
        {options.map((option) => (
          <button key={option.value} type="button" title={option.hint} aria-pressed={option.value === value} onClick={() => onChange(option.value)}>{option.label}</button>
        ))}
      </div>
    </fieldset>
  )
}

function Switch({ label, on, onChange }: { readonly label: ReactNode; readonly on: boolean; readonly onChange: (on: boolean) => void }) {
  return <button type="button" className={styles.switch} role="switch" aria-checked={on} onClick={() => onChange(!on)}><span>{label}</span><i aria-hidden="true" /></button>
}

/**
 * Ajustes sin salir (G23): lo que uno quiere cambiar a mitad de partida, y
 * nada más. No detiene el juego ni tapa la mesa, para ver y oír el cambio en
 * el momento; el resto sigue en la página de Ajustes.
 */
export function QuickSettings({ onClose }: { readonly onClose: () => void }) {
  const settings = usePreferences()

  useEffect(() => {
    // En captura: Escape cierra este panel antes de que la batalla lo use para soltar la carta elegida.
    const close = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      onClose()
    }
    window.addEventListener('keydown', close, true)
    return () => window.removeEventListener('keydown', close, true)
  }, [onClose])

  return (
    // Las flechas de un deslizador no deben mover también el cursor del tablero.
    <aside className={styles.panel} role="dialog" aria-label="Ajustes rápidos" data-testid="ajustes-rapidos" onKeyDown={(event) => event.stopPropagation()}>
      <header><b>Ajustes rápidos</b><button type="button" onClick={onClose} aria-label="Cerrar los ajustes rápidos">×</button></header>
      <div className={styles.body}>
        <section aria-label="Sonido">
          {VOLUME_CHANNELS.map(([key, label]) => (
            <label key={key} className={styles.slider}>
              <span>{label}</span>
              <input type="range" min="0" max="1" step="0.05" value={settings[key]} disabled={settings.muted}
                onChange={(event) => settings.setVolume(key, Number(event.target.value))}
                onPointerUp={() => { if (key !== 'musicVolume') { resumeAudio(); playSynthCue('impact') } }} />
              <output>{Math.round(settings[key] * 100)}</output>
            </label>
          ))}
          <Choice label="Sonido de noche" value={settings.nightSound} options={NIGHT_SOUND_OPTIONS} onChange={settings.setNightSound} />
          <Switch label="Silenciar todo" on={settings.muted} onChange={settings.setMuted} />
        </section>
        <section aria-label="Ritmo">
          <Choice label="Pausas en las jugadas" value={settings.presentationPace} onChange={settings.setPresentationPace}
            options={PRESENTATION_PACES.map((value) => ({ value, label: PACE_LABELS[value].name, hint: PACE_LABELS[value].hint }))} />
          <Choice label="Velocidad" value={settings.animationSpeed} options={SPEED_OPTIONS} onChange={settings.setAnimationSpeed} />
        </section>
        <section aria-label="Imagen">
          <Choice label="Calidad" value={settings.graphicsQuality} options={QUALITY_OPTIONS} onChange={settings.setGraphicsQuality} />
          <Choice label="Efectos" value={settings.effectsIntensity} options={EFFECTS_OPTIONS} onChange={settings.setEffectsIntensity} />
          <Switch label="Menos movimiento" on={settings.reducedMotion} onChange={settings.setReducedMotion} />
          <Switch label="Sin destellos" on={settings.reduceFlashes} onChange={settings.setReduceFlashes} />
        </section>
        <section aria-label="Ayudas">
          <Choice label="Ayudas al pasar el ratón" value={settings.hintDelay} options={HINT_DELAYS} onChange={settings.setHintDelay} />
        </section>
      </div>
      <footer>Se guardan solos. El resto está en Ajustes, desde la portada.</footer>
    </aside>
  )
}
