import type { TurnForesight } from '../../battle/foresight'
import styles from './OrdersDock.module.css'

const LIMIT = 3
const shorten = (lines: readonly string[]) =>
  lines.length > LIMIT ? `${lines.slice(0, LIMIT).join(' · ')} y ${lines.length - LIMIT} más` : lines.join(' · ')

/** F18: qué saltará solo al ceder el turno y al empezar el siguiente. */
export function TurnForesightNote({ foresight }: { foresight: TurnForesight }) {
  const { closing, opening } = foresight
  if (!closing.length && !opening.length) return null
  return (
    <dl className={styles.foresight} title={[...closing, ...opening].join('\n')}>
      {closing.length > 0 && <div><dt>Al ceder</dt><dd>{shorten(closing)}</dd></div>}
      {opening.length > 0 && <div><dt>Tu próximo turno</dt><dd>{shorten(opening)}</dd></div>}
    </dl>
  )
}
