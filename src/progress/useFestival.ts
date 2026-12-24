import { usePreferences } from '../store/preferences'
import { FESTIVALS, festivalAt, type Festival } from './festivals'

/**
 * La fiesta de hoy, si el jugador no las ha apagado. Con «?fiesta=hogueras» en
 * la dirección se ve cualquiera sin esperar al calendario.
 */
export const useFestival = (): Festival | undefined => {
  const enabled = usePreferences((state) => state.festivals)
  if (!enabled) return undefined
  const asked = new URLSearchParams(window.location.search).get('fiesta')
  return (asked && FESTIVALS.find(({ id }) => id === asked)) || festivalAt(new Date())
}
