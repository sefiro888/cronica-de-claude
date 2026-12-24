import type { FinaleMark } from '../../battle/finale'

type Point = readonly [number, number]

/** Trazo afilado por las dos puntas, con la barriga hacia un lado: un tajo, no una raya. */
const blade = ([x0, y0]: Point, [x1, y1]: Point, width: number, bend = 0): string => {
  const length = Math.hypot(x1 - x0, y1 - y0) || 1
  const nx = -(y1 - y0) / length
  const ny = (x1 - x0) / length
  const at = (side: number) => `${((x0 + x1) / 2 + nx * (bend + side)).toFixed(1)} ${((y0 + y1) / 2 + ny * (bend + side)).toFixed(1)}`
  return `M${x0} ${y0}Q${at(width)} ${x1} ${y1}Q${at(-width * 0.35)} ${x0} ${y0}Z`
}

/** Grieta que nace en el centro y zigzaguea hacia fuera, cada vez más fina. */
const crack = ([cx, cy]: Point, angle: number, from: number, to: number, seed: number): string => {
  const steps = 5
  const spine = Array.from({ length: steps + 1 }, (_, index) => {
    const reach = from + (to - from) * index / steps
    const turn = angle + (index === 0 ? 0 : Math.sin(seed * 7.3 + index * 2.9) * 0.13)
    return { x: cx + Math.cos(turn) * reach, y: cy + Math.sin(turn) * reach * 0.8, half: (1 - index / steps) * 9 + 0.4 }
  })
  const side = (sign: number) => spine.map(({ x, y, half }) => `${(x - Math.sin(angle) * half * sign).toFixed(1)} ${(y + Math.cos(angle) * half * sign).toFixed(1)}`)
  return `M${side(1).join('L')}L${side(-1).reverse().join('L')}Z`
}

const star = (count: number, center: Point, from: number, to: number): string[] =>
  Array.from({ length: count }, (_, index) => crack(center, index / count * Math.PI * 2 + Math.sin(index * 5.1) * 0.16, from, to * (0.7 + (index * 37 % 10) / 22), index))

/** Lienzo de 1600 × 900 con el Nexo en el centro. */
const HEART: Point = [800, 430]

/** El dibujo de cada marca. Vacío cuando el final no deja ninguna (se cuenta de otra manera). */
export const markPaths = (mark: FinaleMark): readonly string[] => {
  switch (mark) {
    case 'slash': return [blade([210, 760], [1420, 120], 34, -90), blade([330, 90], [1330, 800], 20, 70)]
    case 'claw': return [-150, 0, 150].map((shift, index) => blade([500 + shift, 40 + index * 26], [900 + shift, 850 - index * 34], 30, 95))
    case 'crush': return star(13, HEART, 46, 560)
    case 'shot': return star(9, HEART, 26, 300)
    case 'cracks': return [blade([770, -40], [800, 430], 22, 26), ...star(9, HEART, 20, 470)]
    case 'arrow': return [[-70, 26], [0, 0], [64, -30]].map(([shift = 0, tilt = 0]) => blade([60, 640 + shift + tilt], [1010, 400 + shift], 9, -120))
    case 'barbs': return [-0.5, -0.24, 0, 0.24, 0.5].map((spread) => blade([140, 450 + spread * 900], [HEART[0], HEART[1]], 12, spread * 160))
    case 'bolt': return [
      'M330 -30L742 250L668 292L1010 520L920 548L1240 930L826 588L912 556L560 330L640 288Z',
      'M742 250L980 190L930 226L1190 150L958 262L1002 230L760 292Z',
    ]
    // Una lengua de fuego que se abre desde quien la echa, con el corazón más claro.
    case 'breath': return [
      'M120 760C360 700 560 470 900 250C1090 130 1330 60 1660 -40L1700 760C1420 640 1180 640 960 620C640 590 380 760 120 760Z',
      'M150 752C420 690 640 520 930 340C1140 215 1360 190 1660 150L1690 560C1420 520 1180 560 950 552C640 560 400 740 150 752Z',
      'M180 744C480 670 700 560 950 430C1150 335 1380 320 1640 300L1650 430C1400 410 1160 480 940 492C680 520 440 720 180 744Z',
    ]
    case 'spectral': return [0, 1, 2, 3].map((index) => {
      const turn = index * Math.PI / 2 + 0.4
      return blade([HEART[0] + Math.cos(turn) * 520, HEART[1] + Math.sin(turn) * 380], [HEART[0] + Math.cos(turn + 1.9) * 120, HEART[1] + Math.sin(turn + 1.9) * 90], 26, 210)
    })
    default: return []
  }
}

/** Los que se dibujan como un sello de líneas que gira en vez de como un tajo. */
export const isSeal = (mark: FinaleMark): boolean => mark === 'seal' || mark === 'orb' || mark === 'rings'
