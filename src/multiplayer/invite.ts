import { withBase } from '../utils/assets'

/** Los códigos de sala no usan 0, O, 1, I ni L (ver `room.ts`): así se dictan sin errores. */
const CODE = /^[A-HJKMNP-Z2-9]{4,8}$/

/** Dirección que abre el juego con la sala ya puesta: el amigo no tiene que escribir nada. */
export const inviteLink = (code: string, origin = window.location.origin): string =>
  `${origin}${withBase('/multiplayer')}?sala=${encodeURIComponent(code)}`

/** Sala a la que invita un enlace. Un código imposible se ignora en vez de rellenar basura. */
export const invitedTo = (search: string): string | undefined => {
  const code = new URLSearchParams(search).get('sala')?.trim().toUpperCase()
  return code && CODE.test(code) ? code : undefined
}
