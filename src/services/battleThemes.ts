import type { FactionId } from '../game/types'
import type { ScenarioId } from '../store/preferences'

/**
 * Temas grabados (25 dic. 2026): 69 segundos en bucle a −18 LUFS, hechos con
 * `tools/audio/temas/preparar_tema.py`. Sustituyen al zumbido y a la melodía
 * sintetizados; el aire y los sucesos del lugar siguen sonando por debajo.
 * El resto de pueblos conserva su motivo sintetizado.
 */
const RECORDED: Partial<Record<FactionId, string>> = {
  kalevala: 'temas/kalevala.ogg',
  marea: 'temas/marea.ogg',
  orcos: 'temas/orcos.ogg',
}

/** Casas de esos pueblos: quien juegue allí sin tema propio oye el del lugar. */
const AT_HOME: Partial<Record<ScenarioId, FactionId>> = {
  'lago-kalevala': 'kalevala',
  shore: 'marea',
  'bastion-orcos': 'orcos',
}

/** Primero el tema del pueblo que juegas; si no tiene, el del sitio donde se pelea. */
export const recordedTheme = (faction?: FactionId, scenario?: ScenarioId): string | undefined => {
  const host = scenario && AT_HOME[scenario]
  return (faction && RECORDED[faction]) ?? (host && RECORDED[host])
}
