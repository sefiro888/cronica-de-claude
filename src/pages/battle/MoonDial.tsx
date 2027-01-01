import type { MatchState } from '../../game'
import { BONFIRE_HEAL, hasMoon, isFullMoon, MOON_CYCLE, turnsToMoon } from '../../game/fullMoon'
import styles from './MoonDial.module.css'

const RULE = `Cada ${MOON_CYCLE} turnos cae la noche y dura un turno de cada bando. Los Licántropos con Transformación se vuelven bestias; el otro pueblo enciende hogueras y su Nexo recupera ${BONFIRE_HEAL} de Vida.`

/** I7 · La luna: crece turno a turno en su esquina y, al llenarse, tiñe la mesa de noche. */
export function MoonDial({ match }: { readonly match: MatchState }) {
  if (!hasMoon(match)) return null
  const full = isFullMoon(match)
  const left = turnsToMoon(match)
  // Lo que falta por tapar: la sombra se retira hasta dejar el disco limpio.
  const shade = full ? 100 : ((MOON_CYCLE - left) / MOON_CYCLE) * 82
  return (
    <>
      {full && <div className={styles.night} aria-hidden="true" />}
      <div className={styles.dial} data-full={full || undefined} title={RULE} data-testid="luna">
        <span className={styles.moon} aria-hidden="true"><i style={{ transform: `translateX(${shade}%)` }} /></span>
        <span role="status">{full ? 'Luna llena' : left === 1 ? 'Luna llena el próximo turno' : `Luna llena en ${left} turnos`}</span>
      </div>
      {full && match.turn % MOON_CYCLE === 0 && (
        <p key={match.turn} className={styles.rise} data-testid="cae-la-noche"><strong>Cae la noche</strong><span>Los lobos cambian de piel. Los demás encienden hogueras: +{BONFIRE_HEAL} de Vida.</span></p>
      )}
    </>
  )
}
