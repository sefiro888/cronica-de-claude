import { SCENARIO_ENVIRONMENTS } from './scenarioEnvironments'
import { withBase } from '../utils/assets'
import styles from './BoardUnavailable.module.css'

const steps = [
  ['Activa la aceleración por hardware', 'En Chrome o Edge: Configuración → Sistema → «Usar aceleración de gráficos cuando esté disponible». Después reinicia el navegador.'],
  ['Actualiza los controladores de la tarjeta gráfica', 'Con uno muy antiguo, el navegador apaga el 3D para protegerse.'],
  ['Prueba con otro navegador', 'Chrome, Edge o Firefox al día. Tu progreso se queda en este, así que vuelve cuando lo arregles.'],
] as const

/** Sin WebGL no hay tablero (F62). Se dice por qué y cómo arreglarlo, sobre el campo que tocaba. */
export function BoardUnavailable({ scenario, lost = false }: { readonly scenario: string; readonly lost?: boolean }) {
  const panorama = SCENARIO_ENVIRONMENTS[scenario as keyof typeof SCENARIO_ENVIRONMENTS]?.panorama ?? SCENARIO_ENVIRONMENTS['aether-citadel']!.panorama
  return (
    <div className={styles.field} data-testid="battle-board" data-unavailable="" style={{ backgroundImage: `linear-gradient(180deg, #06080ee6, #06080e8c 40%, #06080ef2), url("${withBase(panorama)}")` }}>
      <section role="alert">
        <h2>{lost ? 'La tarjeta gráfica ha soltado el tablero' : 'Este navegador no puede dibujar el tablero'}</h2>
        <p>{lost
          ? 'Suele pasar tras suspender el equipo o si otro programa la acapara. La partida está guardada: al recargar sigues donde estabas.'
          : 'El campo de batalla es en 3D y la aceleración gráfica está apagada. La partida te espera guardada; el resto del juego funciona igual.'}</p>
        {!lost && <ol>{steps.map(([title, detail]) => <li key={title}><strong>{title}</strong><span>{detail}</span></li>)}</ol>}
        <div className={styles.actions}>
          <button type="button" onClick={() => location.reload()}>{lost ? 'Recargar la batalla' : 'Volver a intentarlo'}</button>
          <a href={import.meta.env.BASE_URL}>Ir al inicio</a>
        </div>
      </section>
    </div>
  )
}
