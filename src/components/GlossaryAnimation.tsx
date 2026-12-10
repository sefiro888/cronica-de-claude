import styles from './GlossaryAnimation.module.css'

/**
 * Mejora 74 · glosario con animación: un tablero de 3 × 3 casillas en el que
 * se ve el término en acción (dorado: tu unidad; rojo: la rival; barra: un
 * Nexo). Solo para los términos que se entienden mejor viéndolos moverse.
 * Con movimiento reducido queda quieto en su fotograma final.
 */
const ANIMATED = new Set(['impulso', 'golpe-veloz', 'guardia', 'volador', 'perforar', 'vinculo-vital', 'aturdir', 'alcance', 'adyacencia', 'congelar', 'escudo'])

export const hasGlossaryAnimation = (id: string): boolean => ANIMATED.has(id)

const CELL = 20
const center = (index: number) => index * CELL + CELL / 2

export function GlossaryAnimation({ id }: { id: string }) {
  if (!ANIMATED.has(id)) return null
  return (
    <svg className={styles.stage} data-term={id} viewBox="0 0 60 72" width="60" height="72" aria-hidden="true">
      <rect className={styles.nexusRival} x="2" y="0" width="56" height="4" rx="2" />
      <g transform="translate(0 6)">
        {[0, 1, 2].flatMap((x) => [0, 1, 2].map((y) => (
          <rect key={`${x}-${y}`} className={styles.cell} data-reach={(id === 'adyacencia' && Math.abs(x - 1) + Math.abs(y - 1) === 1) || (id === 'alcance' && x === 1 && y < 2) || undefined} x={x * CELL + 1} y={y * CELL + 1} width={CELL - 2} height={CELL - 2} rx="2" />
        )))}
        {id === 'impulso' && <circle className={`${styles.ally} ${styles.enterMove}`} cx={center(1)} cy={center(2)} r="6" />}
        {id === 'golpe-veloz' && <>
          <circle className={styles.enemy} cx={center(1)} cy={center(0)} r="6" />
          <circle className={`${styles.ally} ${styles.enterStrike}`} cx={center(1)} cy={center(1)} r="6" />
        </>}
        {id === 'guardia' && <>
          <circle className={styles.enemy} cx={center(0)} cy={center(0)} r="6" />
          <circle className={styles.enemy} cx={center(2)} cy={center(0)} r="6" />
          <path className={styles.shieldIcon} d={`M${center(0) - 4} ${center(0) - 3} h8 v3 q0 5 -4 7 q-4 -2 -4 -7 z`} />
          <circle className={`${styles.ally} ${styles.guardHit}`} cx={center(0)} cy={center(1)} r="6" />
        </>}
        {id === 'volador' && <>
          <circle className={styles.enemy} cx={center(1)} cy={center(1)} r="6" />
          <circle className={`${styles.ally} ${styles.fly}`} cx={center(1)} cy={center(2)} r="6" />
        </>}
        {id === 'perforar' && <>
          <circle className={styles.enemy} cx={center(1)} cy={center(0)} r="6" />
          <circle className={styles.ally} cx={center(1)} cy={center(2)} r="6" />
          <circle className={styles.bolt} cx={center(1)} cy={center(2)} r="2.5" />
        </>}
        {id === 'vinculo-vital' && <>
          <circle className={styles.enemy} cx={center(1)} cy={center(0)} r="6" />
          <circle className={styles.ally} cx={center(1)} cy={center(1)} r="6" />
          <path className={styles.heart} d={`M${center(1)} ${center(2) + 3} l-4 -4 a2.4 2.4 0 0 1 4 -3 a2.4 2.4 0 0 1 4 3 z`} />
        </>}
        {id === 'aturdir' && <>
          <circle className={styles.enemy} cx={center(1)} cy={center(1)} r="6" />
          <g className={styles.stars} style={{ transformOrigin: `${center(1)}px ${center(1) - 8}px` }}>
            <circle cx={center(1) - 5} cy={center(1) - 8} r="1.5" /><circle cx={center(1) + 5} cy={center(1) - 8} r="1.5" />
          </g>
        </>}
        {(id === 'alcance' || id === 'adyacencia') && <circle className={styles.ally} cx={center(1)} cy={center(id === 'alcance' ? 2 : 1)} r="6" />}
        {id === 'congelar' && <circle className={`${styles.enemy} ${styles.freeze}`} cx={center(1)} cy={center(1)} r="6" />}
        {id === 'escudo' && <>
          <circle className={styles.ally} cx={center(1)} cy={center(1)} r="6" />
          <circle className={styles.bubble} cx={center(1)} cy={center(1)} r="9" />
        </>}
      </g>
      <rect className={styles.nexusOwn} x="2" y="68" width="56" height="4" rx="2" />
    </svg>
  )
}
