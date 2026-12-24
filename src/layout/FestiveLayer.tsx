import type { CSSProperties } from 'react'
import { usePreferences } from '../store/preferences'
import type { FestivalId } from '../progress/festivals'
import { useFestival } from '../progress/useFestival'
import styles from './FestiveLayer.module.css'

/** Reparto fijo y desigual: parece azar, pero sale igual en cada pintado. */
const spread = (index: number, step: number, span = 100): number => (index * step + 11) % span
const vars = (values: Record<string, string>) => values as CSSProperties

const LIGHTS = ['#ffd98a', '#ff8a6b', '#8fd3ff', '#a9e08c', '#ffc1e3'] as const
const SWAG = 150
const SWAGS = 18

/** Guirnalda de abeto con luces, colgada del filo de la cabecera. */
function Garland({ lanterns = false }: { lanterns?: boolean }) {
  const sag = lanterns ? 18 : 46
  const rope = Array.from({ length: SWAGS }, (_, index) => `${index ? '' : 'M0 0 '}Q${index * SWAG + SWAG / 2} ${sag} ${(index + 1) * SWAG} 0`).join(' ')
  const hung = Array.from({ length: SWAGS * (lanterns ? 1 : 5) }, (_, index) => {
    const part = lanterns ? 0.5 : ((index % 5) + 0.5) / 5
    // Punto de la misma curva cuadrática de la cuerda.
    return { x: (Math.floor(lanterns ? index : index / 5) + part) * SWAG, y: 2 * part * (1 - part) * 46, color: LIGHTS[(index * 2) % LIGHTS.length]! }
  })
  return (
    <svg className={styles.garland} viewBox={`0 0 ${SWAG * SWAGS} 74`} width={SWAG * SWAGS} height={74}>
      {lanterns ? <path d={rope} className={styles.cord} /> : <><path d={rope} className={styles.fir} />{[0, 1, 2].map((layer) => <path key={layer} d={rope} className={styles.needles} data-capa={layer} />)}</>}
      {hung.map(({ x, y, color }, index) => (lanterns
        ? <g key={x} className={styles.lamp} style={vars({ '--delay': `${-index * 0.7}s` })}>
            <path d={`M${x} ${y * 0.4}v5`} className={styles.cord} />
            <rect x={x - 7} y={y * 0.4 + 5} width={14} height={17} rx={5} />
            <path d={`M${x - 4} ${y * 0.4 + 5}h8M${x - 4} ${y * 0.4 + 22}h8`} className={styles.lampRim} />
          </g>
        : <circle key={x} cx={x} cy={y + 5} r={3.6} fill={color} className={styles.bulb} style={vars({ '--luz': color, '--delay': `${-(index % 7) * 0.6}s` })} />))}
    </svg>
  )
}

const SCENES: Readonly<Record<FestivalId, () => React.JSX.Element>> = {
  'noche-blanca': () => (
    <>
      <Garland />
      {Array.from({ length: 64 }, (_, index) => (
        <i key={index} className={styles.flake} style={vars({
          '--x': `${spread(index, 37)}%`, '--size': `${index % 9 === 0 ? 11 : 3 + (index % 5) * 1.1}px`, '--fall': `${11 + (index * 7) % 13}s`,
          '--delay': `${-spread(index, 13, 24)}s`, '--sway': `${14 + (index % 6) * 7}px`, '--shine': `${index % 9 === 0 ? 0.32 : 0.5 + (index % 5) * 0.1}`, '--soft': index % 9 === 0 ? '2.5px' : '0px',
        })} />
      ))}
    </>
  ),
  fuegos: () => (
    <>
      <Garland />
      {Array.from({ length: 6 }, (_, burst) => (
        <span key={burst} className={styles.burst} style={vars({
          '--x': `${8 + spread(burst, 31, 84)}%`, '--y': `${14 + spread(burst, 17, 38)}%`, '--delay': `${burst * 1.35}s`, '--luz': LIGHTS[burst % LIGHTS.length]!,
        })}>
          {Array.from({ length: 28 }, (_, ray) => <i key={ray} style={vars({ '--turn': `${ray * (360 / 28)}deg`, '--reach': `${[150, 96, 126][ray % 3]}px` })} />)}
        </span>
      ))}
    </>
  ),
  hogueras: () => (
    <>
      {(['left', 'right'] as const).map((side) => (
        <span key={side} className={styles.bonfire} data-side={side}>{Array.from({ length: 5 }, (_, index) => <i key={index} style={vars({ '--n': `${index}` })} />)}</span>
      ))}
      {Array.from({ length: 34 }, (_, index) => (
        <i key={index} className={styles.spark} style={vars({
          // Las chispas salen de las dos hogueras, no de todo el ancho.
          '--x': `${index % 2 ? 100 - spread(index, 7, 22) : spread(index, 7, 22)}%`, '--fall': `${5 + (index * 3) % 7}s`, '--delay': `${-spread(index, 5, 11)}s`, '--sway': `${(index % 2 ? -1 : 1) * (20 + (index % 7) * 22)}px`,
        })} />
      ))}
    </>
  ),
  faroles: () => (
    <>
      <Garland lanterns />
      {Array.from({ length: 11 }, (_, index) => (
        <i key={index} className={styles.lantern} style={vars({
          '--x': `${spread(index, 29)}%`, '--grow': `${0.5 + (index % 4) * 0.22}`, '--fall': `${26 + (index * 5) % 19}s`, '--delay': `${-spread(index, 7, 40)}s`, '--sway': `${18 + (index % 5) * 12}px`,
        })} />
      ))}
    </>
  ),
}

/** Lo que las fiestas ponen por encima de los menús. Solo adorno: no recibe el ratón ni lo leen los lectores de pantalla. */
export function FestiveLayer() {
  const festival = useFestival()
  const quiet = usePreferences((state) => state.reducedMotion || state.graphicsQuality === 'low')
  if (!festival) return null
  const Scene = SCENES[festival.id]
  return <div className={styles.layer} data-fiesta={festival.id} data-quiet={quiet || undefined} data-testid="fiesta" aria-hidden="true"><Scene /></div>
}
