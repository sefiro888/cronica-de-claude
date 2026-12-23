import type { FactionId } from '../../game'

/** Nexo esculpido de cada facción (`tools/nexo/generar.py`), ya partido en trozos por dentro. */
export const nexusModelPath = (faction: FactionId): string => `/assets/nexus/${faction}.glb`
