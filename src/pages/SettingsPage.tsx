import { Link } from 'react-router-dom'
import { PACE_LABELS, PRESENTATION_PACES, type PresentationPace } from '../battle/presentation'
import { SCENARIO_OPTIONS } from '../battle/scenarioCatalog'
import { useOpening } from '../intro/openingStore'
import { playSynthCue, resumeAudio } from '../services/audio'
import { useState } from 'react'
import { DIFFICULTY_OPTIONS, usePreferences, type AiDifficulty, type BindableAction, type EffectsIntensity, type GraphicsQuality, type HintDelay, type ScenarioId, type UiTextScale } from '../store/preferences'
import styles from './SettingsPage.module.css'
import { BackupSection } from './settings/BackupSection'
import { OptionalRulesSection } from './settings/OptionalRulesSection'
import { downloadCrashReport } from '../services/crashReport'
import { PerfLogPanel } from './settings/PerfLogPanel'
import { RivalMemory } from './settings/RivalMemory'
import { Toggle } from './settings/Toggle'

const QUALITY_OPTIONS: readonly { value: GraphicsQuality; label: string; hint: string }[] = [
  { value: 'low', label: 'Bajo', hint: 'Sin sombras ni partículas; máxima fluidez.' },
  { value: 'medium', label: 'Medio', hint: 'Equilibrio recomendado para equipos de gama media.' },
  { value: 'high', label: 'Alto', hint: 'Sombras, partículas y resolución completas.' },
]

const SPEED_OPTIONS = [
  { value: 1, label: 'Normal' },
  { value: 1.5, label: 'Rápida' },
  { value: 2, label: 'Muy rápida' },
] as const

/** Mejora 77: atajos que se pueden cambiar, con su nombre visible. */
const KEY_BINDING_LABELS: readonly { action: BindableAction; label: string }[] = [
  { action: 'endTurn', label: 'Ceder el turno' },
  { action: 'tuckHand', label: 'Esconder la mano' },
  { action: 'overview', label: 'Ver todas tus jugadas' },
  { action: 'inspect', label: 'Ficha de la carta' },
]

/** V96: aparte de la calidad gráfica, cuánto se notan partículas y temblores. */
const EFFECTS_OPTIONS = [
  { value: 1, label: 'Alta', hint: 'Todas las chispas y sacudidas' },
  { value: 0.6, label: 'Media', hint: 'Algo más contenidos' },
  { value: 0.3, label: 'Baja', hint: 'Mínimos, para no distraer' },
] as const

const TEXT_SCALE_OPTIONS = [
  { value: 1, label: 'Normal' },
  { value: 1.2, label: 'Grande' },
  { value: 1.4, label: 'Muy grande' },
] as const

const UI_TEXT_SCALE_OPTIONS: readonly { value: UiTextScale; label: string }[] = [
  { value: 'normal', label: 'Normal' },
  { value: 'large', label: 'Grande (+12 %)' },
  { value: 'xlarge', label: 'Muy grande (+25 %)' },
]

const HINT_DELAYS: readonly { value: HintDelay; label: string; hint: string }[] = [
  { value: 'instant', label: 'Al instante', hint: 'Salen nada más pasar por encima.' },
  { value: 'normal', label: 'Normales', hint: 'Esperan casi medio segundo.' },
  { value: 'calm', label: 'Tranquilas', hint: 'Esperan más de un segundo: solo salen si te paras.' },
  { value: 'never', label: 'Nunca', hint: 'No sale ninguna. Las reglas siguen en la ficha y en el glosario.' },
]

export function SettingsPage() {
  const settings = usePreferences()
  const [keyNotice, setKeyNotice] = useState<string>()
  const volumes = [
    ['masterVolume', 'Volumen general'],
    ['musicVolume', 'Música'],
    ['effectsVolume', 'Efectos'],
  ] as const

  return (
    <div className={styles.page}>
      <header className={styles.header}><small>Preferencias locales</small><h1>Ajustes</h1><p>Los cambios se guardan automáticamente en este dispositivo.</p></header>
      <div className={styles.panel}>
        <section className={styles.section}>
          <h2>Sonido</h2><p>Todo el audio se sintetiza en el momento: los efectos de combate y el ambiente del lugar donde peleas —viento y campanillas en la Ciudadela, goteo en el Santuario, brasas en la Caldera—. «Música» controla solo ese fondo; a cero, silencio.</p>
          {volumes.map(([key, label]) => (
            <div className={styles.control} key={key}>
              <label htmlFor={key}>{label}</label>
              <input id={key} type="range" min="0" max="1" step="0.05" value={settings[key]} onChange={(event) => settings.setVolume(key, Number(event.target.value))} />
              <output>{Math.round(settings[key] * 100)}%</output>
            </div>
          ))}
          <div className={styles.control}>
            <label htmlFor="sound-test">Probar la mezcla</label>
            <button id="sound-test" type="button" className={styles.select} onClick={() => { resumeAudio(); playSynthCue('impact') }}>
              Reproducir un golpe
            </button>
            <output>Comprueba el nivel sin entrar en una partida.</output>
          </div>
          <Toggle label="Silenciar todo" hint="Conserva tus niveles de mezcla." pressed={settings.muted} onChange={settings.setMuted} />
        </section>
        <section className={styles.section}>
          <h2>Gráficos</h2><p>El campo de batalla se adapta a tu equipo sin perder legibilidad.</p>
          <div className={styles.control}>
            <label htmlFor="scenario">Escenario de batalla</label>
            <select
              id="scenario"
              className={styles.select}
              value={settings.scenario}
              onChange={(event) => settings.setScenario(event.target.value as ScenarioId)}
            >
              {SCENARIO_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
            <output>{SCENARIO_OPTIONS.find((option) => option.value === settings.scenario)?.hint}</output>
          </div>
          <div className={styles.control}>
            <label htmlFor="quality">Calidad visual</label>
            <select
              id="quality"
              className={styles.select}
              value={settings.graphicsQuality}
              onChange={(event) => settings.setGraphicsQuality(event.target.value as GraphicsQuality)}
            >
              {QUALITY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
            <output>{QUALITY_OPTIONS.find((option) => option.value === settings.graphicsQuality)?.hint}</output>
          </div>
          <div className={styles.control}>
            <label htmlFor="effectsIntensity">Intensidad de efectos</label>
            <select
              id="effectsIntensity"
              className={styles.select}
              value={settings.effectsIntensity}
              onChange={(event) => settings.setEffectsIntensity(Number(event.target.value) as EffectsIntensity)}
            >
              {EFFECTS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
            <output>{EFFECTS_OPTIONS.find((option) => option.value === settings.effectsIntensity)?.hint}</output>
          </div>
          <Toggle label="Modo ahorro de batería" hint="El tablero se dibuja a 30 imágenes por segundo, sin sombras y con la mitad de partículas." pressed={settings.batterySaver} onChange={settings.setBatterySaver} />
          <Toggle label="Mostrar rendimiento" hint="FPS, llamadas de dibujo, memoria y texturas durante la batalla." pressed={settings.showPerfTelemetry} onChange={settings.setShowPerfTelemetry} />
          {settings.showPerfTelemetry && <PerfLogPanel />}
          <div className={styles.control}>
            <label htmlFor="animationSpeed">Velocidad de animaciones</label>
            <select
              id="animationSpeed"
              className={styles.select}
              value={settings.animationSpeed}
              onChange={(event) => settings.setAnimationSpeed(Number(event.target.value) as 1 | 1.5 | 2)}
            >
              {SPEED_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
            <output>×{settings.animationSpeed}</output>
          </div>
          <div className={styles.control}>
            <label htmlFor="presentationPace">Ritmo de la partida</label>
            <select
              id="presentationPace"
              className={styles.select}
              value={settings.presentationPace}
              onChange={(event) => settings.setPresentationPace(event.target.value as PresentationPace)}
            >
              {PRESENTATION_PACES.map((pace) => (
                <option key={pace} value={pace}>{PACE_LABELS[pace].name}</option>
              ))}
            </select>
            <output>{PACE_LABELS[settings.presentationPace].hint}</output>
          </div>
        </section>
        <OptionalRulesSection />
        <section className={styles.section}>
          <h2>Accesibilidad y ritmo</h2><p>Ajusta la presentación sin alterar las reglas.</p>
          <label className={styles.toggleRow}><span><strong>Aviso de Nexo en peligro</strong><small>Elige la intensidad del aviso cuando queda poca Vida.</small></span><select className={styles.select} value={settings.nexusWarning} onChange={(event) => settings.setNexusWarning(event.target.value as 'off' | 'subtle' | 'pulse')}><option value="off">Desactivado</option><option value="subtle">Sutil y fijo</option><option value="pulse">Pulso suave</option></select></label>
          <Toggle label="Presentación al abrir" hint={<>El vídeo de apertura, una vez por visita. <button type="button" className={styles.inlineAction} onClick={() => useOpening.getState().play()}>Verla ahora</button></>} pressed={settings.openingCinematic} onChange={settings.setOpeningCinematic} />
          <Toggle label="Reducir movimiento" hint="Acorta transiciones, golpes de cámara y partículas." pressed={settings.reducedMotion} onChange={settings.setReducedMotion} />
          <Toggle label="Reducir destellos" hint="Quita los fogonazos de pantalla de los golpes; el resto de efectos sigue igual." pressed={settings.reduceFlashes} onChange={settings.setReduceFlashes} />
          <Toggle label="Narrador" hint="Una frase al empezar la partida y en sus grandes giros. No da consejos ni explica reglas." pressed={settings.narrator} onChange={settings.setNarrator} />
          <Toggle label="Modo cine en el turno rival" hint="Mientras juega el rival, los paneles y la mano se atenúan para ver el tablero entero; vuelven al empezar tu turno." pressed={settings.cinemaRivalTurn} onChange={settings.setCinemaRivalTurn} />
          <Toggle label="Alto contraste en el tablero" hint="Nombres, Ataque, Vida y estados de las fichas sobre fondo negro con borde marcado, para leerlos sobre cualquier ilustración." pressed={settings.highContrastPieces} onChange={settings.setHighContrastPieces} />
          <Toggle label="Mano ampliada" hint="Al pasar el ratón por una carta de tu mano, crece bastante más para leer su texto sin abrir la ficha." pressed={settings.largeHand} onChange={settings.setLargeHand} />
          <Toggle label="Modo daltonismo" hint={'Cambia el verde de "casilla de despliegue" por ámbar, para no confundirlo con el rojo de "casilla amenazada".'} pressed={settings.colorblindMode} onChange={settings.setColorblindMode} />
          <Toggle label="Avisar al ceder el turno" hint="Si te quedan unidades sin actuar, cartas jugables o la fuente de Esencia del turno sin jugar, la primera pulsación avisa y la segunda cede igualmente." pressed={settings.confirmEndTurn} onChange={settings.setConfirmEndTurn} />
          <Toggle label="Lanzar hechizos de blanco único al vuelo" hint="Si un hechizo solo tiene un objetivo válido, lo aplica directamente sin pedir un segundo clic." pressed={settings.autoSingleTarget} onChange={settings.setAutoSingleTarget} />
          <Toggle label="Subtítulos tácticos de sonido" hint="Muestra rótulos discretos en pantalla cuando suena un golpe, hechizo, baja o cambio de turno." pressed={settings.soundCaptions} onChange={settings.setSoundCaptions} />
          <Toggle label="Modo para zurdos" hint="Invierte la disposición de los paneles laterales durante la batalla." pressed={settings.leftHanded} onChange={settings.setLeftHanded} />
          <Toggle label="Cursor grande en el tablero" hint="Amplía el anillo de selección y la casilla señalada en el tablero 3D." pressed={settings.largeBoardCursor} onChange={settings.setLargeBoardCursor} />
          <Toggle label="Alto contraste en toda la interfaz" hint="Refuerza bordes y textos en menús, mazos, galería y batalla." pressed={settings.uiHighContrast} onChange={settings.setUiHighContrast} />
          <Toggle label="Invertir giro de cámara" hint="Invierte la rotación horizontal al arrastrar la cámara en batalla." pressed={settings.invertCameraOrbit} onChange={settings.setInvertCameraOrbit} />
          <div className={styles.control}>
            <label htmlFor="uiTextScale">Tamaño de texto de la interfaz</label>
            <select
              id="uiTextScale"
              className={styles.select}
              value={settings.uiTextScale}
              onChange={(event) => settings.setUiTextScale(event.target.value as UiTextScale)}
            >
              {UI_TEXT_SCALE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
            <output>Escala global en menús y paneles.</output>
          </div>
          <div className={styles.control}>
            <label htmlFor="cameraSensitivity">Sensibilidad de cámara</label>
            <input id="cameraSensitivity" type="range" min="0.5" max="2" step="0.1" value={settings.cameraSensitivity} onChange={(event) => settings.setCameraSensitivity(Number(event.target.value))} />
            <output>×{settings.cameraSensitivity.toFixed(1)}</output>
          </div>
          <div className={styles.control}>
            <label htmlFor="hintDelay">Ayudas emergentes</label>
            <select id="hintDelay" className={styles.select} value={settings.hintDelay} onChange={(event) => settings.setHintDelay(event.target.value as HintDelay)}>
              {HINT_DELAYS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
            <output>{HINT_DELAYS.find(({ value }) => value === settings.hintDelay)?.hint}</output>
          </div>
          <div className={styles.control} data-testid="key-bindings">
            <label>Atajos de teclado en la batalla</label>
            <div className={styles.keyBindings}>
              {KEY_BINDING_LABELS.map(({ action, label }) => (
                <label key={action} className={styles.keyBinding}>
                  <span>{label}</span>
                  <input
                    value={settings.keyBindings[action].toUpperCase()}
                    aria-label={`Tecla para ${label.toLowerCase()}`}
                    readOnly
                    onKeyDown={(event) => {
                      if (event.key === 'Tab') return
                      event.preventDefault()
                      setKeyNotice(settings.setKeyBinding(action, event.key) ? undefined : `«${event.key.toUpperCase()}» no está libre: la usan la cámara, la crónica, el Nexo, las cartas de la mano u otro atajo.`)
                    }}
                  />
                </label>
              ))}
              <button type="button" className={styles.keyReset} onClick={() => { settings.resetKeyBindings(); setKeyNotice(undefined) }}>Restablecer</button>
            </div>
            <output>{keyNotice ?? 'Pulsa una casilla y luego la letra que quieras.'}</output>
          </div>
          <div className={styles.control}>
            <label htmlFor="boardTextScale">Tamaño del texto en el tablero</label>
            <select
              id="boardTextScale"
              className={styles.select}
              value={settings.boardTextScale}
              onChange={(event) => settings.setBoardTextScale(Number(event.target.value) as 1 | 1.2 | 1.4)}
            >
              {TEXT_SCALE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
            <output>Nombre, Ataque y Vida sobre las cartas del tablero.</output>
          </div>
          <div className={styles.control}>
            <label htmlFor="aiDifficulty">Dificultad del rival</label>
            <select
              id="aiDifficulty"
              className={styles.select}
              value={settings.aiDifficulty}
              onChange={(event) => settings.setAiDifficulty(event.target.value as AiDifficulty)}
            >
              {DIFFICULTY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
            <output>{DIFFICULTY_OPTIONS.find((option) => option.value === settings.aiDifficulty)?.hint}</output>
          </div>
          <Toggle label="Dificultad adaptable" hint="Sube un peldaño si ganas casi siempre y baja uno si no ganas nunca." pressed={settings.dynamicDifficulty} onChange={settings.setDynamicDifficulty} />
          <Toggle label="El rival aprende de ti" hint="En Difícil y Maestro tiene en cuenta cómo atacas y qué cartas le han ganado. No sale de este equipo." pressed={settings.aiLearns} onChange={settings.setAiLearns} />
          <RivalMemory />
          <div className={styles.control}>
            <label htmlFor="aiDelay">Pausa de la IA</label>
            <input id="aiDelay" type="range" min="150" max="1200" step="50" value={settings.aiDelayMs} onChange={(event) => settings.setAiDelay(Number(event.target.value))} />
            <output>{settings.aiDelayMs}ms</output>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <button className={styles.reset} onClick={settings.reset}>Restaurar valores</button>
            <button type="button" className={styles.select} onClick={downloadCrashReport}>Descargar informe local</button>
          </div>
          <p style={{ marginTop: 14, fontSize: 12, opacity: 0.72 }}>Crónicas del Nexo · {__APP_VERSION__} · <Link to="/hoja-de-ruta" className={styles.inlineAction}>Hoja de ruta</Link> · <Link to="/licencias" className={styles.inlineAction}>Licencias</Link></p>
        </section>
        <BackupSection />
      </div>
    </div>
  )
}
