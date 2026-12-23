/// <reference types="vite/client" />

/** Configuración del backend de multijugador (ver src/multiplayer/supabaseClient.ts). */
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_ANON_KEY?: string
}

declare module '*.module.css' {
  const classes: Record<string, string>
  export default classes
}

/** La pone vite.config.ts: fecha y commit de la compilación. */
declare const __APP_VERSION__: string

/** Las dos las genera vite/generatedPages.ts al compilar. Una declaración de módulo
 * ambiental no admite `import type` con ruta relativa: el tipo va en línea. */
/* eslint-disable @typescript-eslint/consistent-type-imports */
declare module 'virtual:licencias' {
  const licenses: readonly import('./pages/info/types').License[]
  export default licenses
}
declare module 'virtual:hoja-de-ruta' {
  const phases: readonly import('./pages/info/types').RoadmapPhase[]
  export default phases
}
