import { BufferAttribute, Color, ExtrudeGeometry, Shape, type BufferGeometry } from 'three'
import type { CardDefinition, FactionId } from '../game'
import { mantisArm } from './pawModels'
import { blend, join, limb, mix, roundTip, type Coat, type Point } from './weaponModels'

/**
 * La armería: con qué tajea y con qué aplasta cada pueblo. Un tajo era un arco
 * de luz igual para todos; ahora se ve el arma que lo da, y un corsario no lleva
 * la misma que un verdugo del Grillete ni que un guerrero del Quinto Sol.
 *
 * Las armas van de la mano (el origen) a la punta (+X) y miden algo más de una
 * casilla; el filo mira a -Y.
 */
export type BladeKind = 'sword' | 'saber' | 'katana' | 'scimitar' | 'khopesh' | 'axe' | 'labrys' | 'scythe' | 'macuahuitl' | 'cleaver' | 'butcher' | 'rapier' | 'crystal' | 'lava' | 'leaf' | 'glaive' | 'mantis'
export type CrushKind = 'hammer' | 'mace' | 'fist' | 'foot' | 'hoof'

const shapeOf = (path: string): Shape => {
  const shape = new Shape()
  for (const [, command, rest] of path.matchAll(/([MLQ])([^MLQZ]*)/g)) {
    const n = rest!.trim().split(/[ ,]+/).map(Number)
    if (command === 'M') shape.moveTo(n[0]!, n[1]!)
    else if (command === 'L') shape.lineTo(n[0]!, n[1]!)
    else shape.quadraticCurveTo(n[0]!, n[1]!, n[2]!, n[3]!)
  }
  return shape
}

const tint = new Color()
/** Chapa recortada con el filo vivo: las caras llevan un color y el canto biselado otro más claro. */
export const plate = (path: string, face: string, edge: string, options: { readonly thick?: number; readonly bevel?: number } = {}): BufferGeometry => {
  const { thick = 0.018, bevel = 0.022 } = options
  const made = new ExtrudeGeometry(shapeOf(path), { depth: thick, bevelEnabled: true, bevelThickness: bevel * 0.6, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: 10 })
  made.translate(0, 0, -thick / 2)
  const at = made.getAttribute('position')
  const color = new Float32Array(at.count * 4)
  for (let i = 0; i < at.count; i += 1) {
    tint.set(Math.abs(at.getZ(i)) > thick / 2 + bevel * 0.3 ? face : edge)
    color.set([tint.r, tint.g, tint.b, 1], i * 4)
  }
  made.setAttribute('color', new BufferAttribute(color, 4))
  made.deleteAttribute('uv')
  return made
}
/** Las chapas no llevan índice y los miembros sí: para unirlos tienen que ir iguales. */
const loose = (geometry: BufferGeometry) => (geometry.index ? geometry.toNonIndexed() : geometry)
export const assemble = (...parts: readonly BufferGeometry[]) => join(parts.map(loose))

const bar = (from: Point, to: Point, radius: number, color: string, options: { readonly wraps?: string; readonly flat?: number; readonly taper?: number } = {}) => limb({
  path: [from, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2 + 0.0001], to],
  radius: (u) => radius * (1 - (options.taper ?? 0) * u), flat: options.flat ?? 1, sides: 10, rings: options.wraps ? 40 : 6,
  shade: (u) => [options.wraps && Math.floor(u * 15) % 2 ? options.wraps : color],
})
/** Empuñadura con su pomo y su guarda. */
const hilt = (grip: string, wrap: string, metal: string, guard = 0.15, curve = 0) => [
  bar([0.03, 0, 0], [0.30, 0, 0], 0.032, grip, { wraps: wrap }),
  limb({ path: [[-0.035, 0, 0], [0, 0, 0], [0.04, 0, 0]], radius: (u) => 0.055 * Math.sin(Math.PI * mix(0.12, 0.9, u)), shade: () => [metal], sides: 12, rings: 12 }),
  limb({ path: [[0.32 + curve, guard, 0], [0.31, guard * 0.5, 0], [0.31, 0, 0], [0.31, -guard * 0.5, 0], [0.32 + curve, -guard, 0]], radius: (u) => 0.022 + 0.014 * Math.abs(Math.cos(u * Math.PI)), shade: () => [metal], sides: 9, rings: 22 }),
]
const shaft = (long: number, wood: string, band: string) => [bar([-0.05, 0, 0], [long, 0, 0], 0.030, wood), bar([0.02, 0, 0], [0.24, 0, 0], 0.036, band, { wraps: wood }), bar([long - 0.03, 0, 0], [long + 0.03, 0, 0], 0.044, band)]
const fuller = (from: number, to: number, color: string) => [1, -1].map((side) => limb({ path: [[from, 0, 0.022 * side], [(from + to) / 2, 0, 0.022 * side], [to, 0, 0.018 * side]], radius: (u) => 0.012 * (1 - u * 0.6), shade: () => [color], flat: 0.5, sides: 6, rings: 10 }))

const BLADES: Readonly<Record<BladeKind, () => BufferGeometry>> = {
  sword: () => assemble(plate('M.30,-.062 L1.08,-.052 L1.24,0 L1.08,.052 L.30,.062 Z', '#aab6c2', '#ffffff'), ...fuller(0.36, 0.96, '#6f7c89'), ...hilt('#3a2517', '#6b4426', '#e0b04a', 0.17)),
  saber: () => assemble(plate('M.30,-.055 Q.80,-.140 1.24,.16 Q.84,-.005 .30,.050 Z', '#b4c0ca', '#ffffff'), ...hilt('#22262c', '#4b5563', '#d9a63e', 0.09),
    // Guardamano de cazoleta: la silueta de un sable de abordaje.
    limb({ path: [[0.31, -0.10, 0], [0.16, -0.16, 0], [0.0, -0.10, 0], [-0.02, 0, 0]], radius: () => 0.018, shade: () => ['#d9a63e'], flat: 1.8, sides: 8, rings: 20 })),
  katana: () => assemble(plate('M.30,-.040 Q.82,-.085 1.27,.075 L1.22,.105 Q.82,.000 .30,.036 Z', '#c3ccd4', '#ffffff'), ...hilt('#101418', '#b8322e', '#caa24a', 0.075)),
  scimitar: () => assemble(plate('M.30,-.045 Q.66,-.115 .92,-.120 Q1.16,-.080 1.27,.190 Q1.08,.065 .90,.045 Q.62,.020 .30,.045 Z', '#c0c8cc', '#ffffff'), ...hilt('#3b1f4a', '#8b4fb0', '#f0c04e', 0.13, -0.05),
    limb({ path: [[-0.03, 0, 0], [-0.07, -0.05, 0], [-0.05, -0.11, 0]], radius: (u) => 0.03 * (1 - u * 0.5), shade: () => ['#f0c04e'], sides: 8, rings: 10 })),
  khopesh: () => assemble(plate('M.30,-.030 L.60,-.030 Q.64,-.205 .92,-.205 Q1.20,-.180 1.25,.070 L1.17,.085 Q1.09,-.070 .92,-.085 Q.75,-.090 .72,.030 L.30,.030 Z', '#c9a468', '#fff1c8'), ...hilt('#1d3a4a', '#d2a13c', '#d2a13c', 0.06)),
  axe: () => assemble(plate('M.84,-.03 Q.84,-.20 .70,-.36 Q.97,-.47 1.24,-.34 Q1.11,-.18 1.10,-.03 Z', '#98a4ae', '#ffffff', { thick: 0.03, bevel: 0.03 }), plate('M.88,.02 L.96,.19 L1.07,.02 Z', '#7e8a94', '#dfe6ea', { thick: 0.03 }), ...shaft(1.12, '#5b3a20', '#b98b4a')),
  labrys: () => assemble(...[1, -1].map((side) => plate(`M.82,${0.02 * side} Q.84,${0.18 * side} .68,${0.34 * side} Q.96,${0.45 * side} 1.24,${0.34 * side} Q1.10,${0.18 * side} 1.12,${0.02 * side} Z`, '#b98b53', '#ffe9b8', { thick: 0.03, bevel: 0.03 })), ...shaft(1.20, '#4a2416', '#d5a24a')),
  scythe: () => assemble(plate('M1.02,.060 Q1.22,.050 1.19,-.09 Q1.08,-.50 .50,-.72 Q.92,-.38 1.02,-.03 Z', '#8c93a8', '#f2f4ff'), ...shaft(1.14, '#2a2030', '#7c6a94')),
  macuahuitl: () => assemble(plate('M.30,-.050 L.40,-.085 L1.14,-.090 L1.19,0 L1.14,.090 L.40,.085 L.30,.050 Z', '#8a5427', '#b9783a', { thick: 0.05 }),
    // Lascas de obsidiana engastadas en los dos cantos.
    ...[1, -1].flatMap((side) => Array.from({ length: 7 }, (_, index) => { const x = 0.42 + index * 0.102; return plate(`M${x},${0.072 * side} L${x + 0.022},${0.150 * side} L${x + 0.070},${0.158 * side} L${x + 0.094},${0.072 * side} Z`, '#1b2230', '#a9c2e6', { thick: 0.014, bevel: 0.014 }) })),
    bar([0.0, 0, 0], [0.32, 0, 0], 0.036, '#c0392b', { wraps: '#e8c15a' })),
  cleaver: () => assemble(plate('M.28,-.055 L.50,-.135 L.58,-.095 L.70,-.175 L.80,-.120 L.94,-.165 L1.08,-.030 L1.00,.075 L.84,.045 L.74,.085 L.28,.055 Z', '#8f8a7c', '#f3ecd6'), bar([-0.02, 0, 0], [0.30, 0, 0], 0.036, '#6b4a2a', { wraps: '#a83a24' }), limb({ path: [[0.46, 0, 0.03], [0.48, 0.01, 0.03], [0.50, 0, 0.03]], radius: () => 0.022, shade: () => ['#caa24a'], sides: 8, rings: 6 })),
  butcher: () => assemble(plate('M.32,-.190 L1.04,-.205 L1.08,-.02 L1.04,.060 L.32,.055 Z', '#9aa08c', '#eef2dc', { thick: 0.022 }), bar([-0.04, 0, 0], [0.34, 0, 0], 0.038, '#3d2c1c', { wraps: '#6e5433' })),
  rapier: () => assemble(limb({ path: [[0.30, 0, 0], [0.78, 0, 0.0001], [1.32, 0, 0]], radius: (u) => 0.022 * (1 - u * 0.9), shade: (u) => [blend([[0, '#8a96a2'], [0.3, '#dbe4ec'], [1, '#ffffff']], u)], flat: 0.5, sides: 6, rings: 20 }), ...hilt('#1c1c20', '#8d6f3a', '#e6c265', 0.20),
    limb({ path: [[0.27, 0, 0], [0.32, 0, 0.0001], [0.37, 0, 0]], radius: (u) => 0.095 * (1 - u * u), shade: () => ['#e6c265'], sides: 16, rings: 10 }),
    limb({ path: [[0.31, -0.06, 0], [0.16, -0.12, 0], [0.0, -0.05, 0]], radius: () => 0.013, shade: () => ['#e6c265'], sides: 7, rings: 16 })),
  crystal: () => assemble(plate('M.28,-.045 L.50,-.130 L.66,-.085 L.90,-.120 L1.26,.01 L.96,.085 L.74,.060 L.54,.105 L.28,.045 Z', '#8fc4ff', '#ffffff', { thick: 0.03, bevel: 0.045 }), ...hilt('#26306e', '#5f6cd8', '#bfe0ff', 0.13, 0.06)),
  lava: () => assemble(plate('M.28,-.070 L.40,-.125 L.62,-.100 L.84,-.130 L1.08,-.095 L1.26,0 L1.08,.100 L.80,.085 L.60,.115 L.40,.100 L.28,.070 Z', '#3a1a12', '#ff8a2a', { thick: 0.034, bevel: 0.036 }),
    // Venas de magma por las dos caras.
    ...[1, -1].flatMap((side) => [limb({ path: [[0.36, 0.01, 0.036 * side], [0.56, -0.035, 0.040 * side], [0.74, 0.03, 0.040 * side], [0.94, -0.02, 0.038 * side], [1.16, 0.0, 0.030 * side]], radius: (u) => 0.016 * (1 - u * 0.5), shade: () => ['#ffd066'], sides: 6, rings: 26 })]), ...hilt('#1e0f0b', '#8a2c12', '#ff9a3c', 0.17, -0.04)),
  leaf: () => assemble(plate('M.28,-.035 Q.58,-.165 .92,-.100 Q1.12,-.055 1.27,.02 Q1.10,.085 .92,.095 Q.60,.150 .28,.035 Z', '#4f8a34', '#d8f59a'), ...[1, -1].map((side) => limb({ path: [[0.28, 0, 0.022 * side], [0.7, -0.005, 0.026 * side], [1.18, 0.01, 0.018 * side]], radius: (u) => 0.014 * (1 - u), shade: () => ['#c7ea84'], sides: 6, rings: 14 })), bar([-0.02, 0, 0], [0.30, 0, 0], 0.034, '#5a3c1f', { wraps: '#7fae45' })),
  glaive: () => assemble(plate('M.72,-.035 Q.90,-.150 1.08,-.110 Q1.22,-.050 1.28,.10 Q1.06,.035 .72,.035 Z', '#b9c5cd', '#ffffff'), ...shaft(0.76, '#6a3a1e', '#d1a04a'), limb({ path: [[0.70, 0.02, 0.03], [0.62, -0.10, 0.05], [0.58, -0.22, 0.03]], radius: (u) => 0.05 * (1 - u * 0.7), shade: () => ['#c0392b'], flat: 0.5, sides: 7, rings: 12 })),
  // No es un arma: la mantis despliega el brazo y corta con él.
  mantis: mantisArm,
}
const blades = new Map<BladeKind, BufferGeometry>()
export const bladeModel = (kind: BladeKind) => {
  let made = blades.get(kind)
  if (!made) { made = BLADES[kind](); blades.set(kind, made) }
  return made
}

/** De qué es cada hoja. La de lava, la de cristal y la de hoja llevan su propio color, y el pulido del acero lo tapaba. */
export const bladeCoat = (kind: BladeKind): Coat | undefined => kind === 'mantis' ? 'shell' : kind === 'lava' || kind === 'crystal' || kind === 'leaf' ? undefined : 'steel'

const PEOPLE_BLADE: Readonly<Record<FactionId, BladeKind>> = {
  corsarios: 'saber', enanos: 'axe', minotauros: 'labrys', centauros: 'glaive', orcos: 'axe', hongos: 'leaf', fury: 'lava', arcane: 'crystal', nature: 'leaf',
  order: 'sword', shadow: 'scythe', void: 'crystal', duna: 'khopesh', fimbul: 'axe', samsara: 'scimitar', jade: 'katana', olimpo: 'sword', sol: 'macuahuitl',
  bestiario: 'glaive', plaga: 'butcher', marea: 'saber', forja: 'butcher', goblins: 'cleaver', tercios: 'rapier', kalevala: 'sword', colosos: 'macuahuitl',
  alba: 'katana', grillete: 'butcher', genios: 'scimitar', licantropos: 'cleaver',
}
/** El nombre manda sobre el pueblo: un verdugo lleva hacha aunque su gente use sable. */
const NAMED_BLADE: readonly (readonly [BladeKind, RegExp])[] = [
  ['mantis', /mantis/],
  ['scythe', /guadan|segador|parca|muerte|sepultur|enterrador/], ['axe', /hacha|verdugo|lenador|talador|berserker/], ['glaive', /lancer|piquero|alabard|guardia-de|jinete/],
  ['rapier', /duelista|espadachin|mosquetero|esgrim/], ['cleaver', /ladron|picaro|asesin|sicario|contraband|grumete/], ['butcher', /cocinero|carnicero|matarife/], ['katana', /ronin|samurai|daga|cuchill/],
  ['sword', /paladin|arcangel|caballero|capitan-de-la-guardia|espada/],
]
export const bladeFor = (card: Pick<CardDefinition, 'id' | 'faction'> | undefined): BladeKind => {
  if (!card) return 'sword'
  return NAMED_BLADE.find(([, words]) => words.test(card.id))?.[0] ?? PEOPLE_BLADE[card.faction]
}

/** Martillo de guerra, maza de pinchos, puño de piedra, pata de saurio y cascos de caballo. Golpean con la cara de abajo (-Y), que queda en el origen. */
const CRUSHERS: Readonly<Record<CrushKind, () => BufferGeometry>> = {
  hammer: () => assemble(
    plate('M-.30,.02 L-.24,-.02 L.24,-.02 L.30,.02 L.30,.44 L.24,.48 L-.24,.48 L-.30,.44 Z', '#8d969e', '#e9eff3', { thick: 0.34, bevel: 0.05 }),
    // Flejes de oro que ciñen la cabeza y mango hacia arriba.
    plate('M-.33,.09 L.33,.09 L.33,.15 L-.33,.15 Z', '#d6a53f', '#fff0b8', { thick: 0.38, bevel: 0.02 }), plate('M-.33,.33 L.33,.33 L.33,.39 L-.33,.39 Z', '#d6a53f', '#fff0b8', { thick: 0.38, bevel: 0.02 }),
    bar([0, 0.46, 0], [0, 1.62, 0], 0.052, '#5a3920', { wraps: '#8a5c30' }), limb({ path: [[0, 1.58, 0], [0, 1.66, 0.0001], [0, 1.74, 0]], radius: (u) => 0.095 * Math.sin(Math.PI * mix(0.12, 0.9, u)), shade: () => ['#d6a53f'], sides: 12, rings: 12 })),
  mace: () => assemble(
    limb({ path: [[0, 0.0, 0], [0, 0.26, 0.0001], [0, 0.56, 0]], radius: (u) => 0.27 * Math.pow(Math.sin(Math.PI * mix(0.10, 0.90, u)), 0.7), shade: (u) => [Math.abs(u - 0.5) < 0.1 ? '#8a6a3a' : '#5f5a55'], sides: 16, rings: 24 }),
    ...Array.from({ length: 14 }, (_, index) => { const a = (index % 7) / 7 * Math.PI * 2 + (index > 6 ? 0.45 : 0), y = index > 6 ? 0.16 : 0.36, c = Math.cos(a), s = Math.sin(a); return limb({ path: [[c * 0.20, y, s * 0.20], [c * 0.32, y - 0.02, s * 0.32], [c * 0.45, y - 0.05, s * 0.45]], radius: (u) => 0.055 * (1 - u), shade: (u) => [u > 0.6 ? '#ffffff' : '#b8b2a8'], sides: 7, rings: 8 }) }),
    bar([0, 0.52, 0], [0, 1.58, 0], 0.050, '#4e3420', { wraps: '#7b2a1d' })),
  fist: () => assemble(
    // Cuatro dedos cerrados, pulgar y antebrazo de piedra.
    ...[0, 1, 2, 3].map((finger) => limb({ path: [[-0.27 + finger * 0.18, 0.46, 0.10], [-0.28 + finger * 0.187, 0.16, 0.24], [-0.27 + finger * 0.18, 0.02, 0.06], [-0.26 + finger * 0.175, 0.10, -0.14]], radius: (u) => 0.108 * Math.pow(Math.sin(Math.PI * mix(0.16, 0.86, u)), 0.35) * (1 + 0.05 * Math.sin(u * 21 + finger)), shade: (u) => [blend([[0, '#6b6259'], [0.4, '#a2968a'], [1, '#6b6259']], u)], sides: 10, rings: 22 })),
    limb({ path: [[-0.40, 0.50, 0.14], [-0.34, 0.28, 0.32], [-0.08, 0.20, 0.36], [0.06, 0.20, 0.30]], radius: (u) => 0.105 * Math.pow(Math.sin(Math.PI * mix(0.14, 0.88, u)), 0.4), shade: () => ['#94887c'], sides: 10, rings: 20 }),
    limb({ path: [[0, 0.30, 0], [0, 0.72, -0.02], [0.04, 1.20, -0.10], [0.10, 1.80, -0.24]], radius: (u) => 0.33 + 0.07 * Math.sin(u * 6) - 0.05 * u, shade: (u) => [blend([[0, '#8c8176'], [0.5, '#6e645a'], [1, '#2c2723']], u), 1 - Math.max(0, u - 0.62) * 2.5], flat: 0.8, sides: 12, rings: 26 })),
  foot: () => assemble(
    limb({ path: [[0, 0.02, 0], [0, 0.20, 0.0001], [0.02, 0.62, -0.02], [0.06, 1.20, -0.08], [0.10, 1.90, -0.18]], radius: (u) => (u < 0.10 ? 0.42 : mix(0.42, 0.34, (u - 0.1) * 2.4)) * roundTip(u, 0.05), shade: (u) => [blend([[0, '#4f5a3c'], [0.3, '#7c8a5c'], [0.7, '#56623f'], [1, '#1c2114']], u), 1 - Math.max(0, u - 0.60) * 2.4], flat: 0.9, sides: 20, rings: 40 }),
    // Uñas romas de saurópodo y pliegues del tobillo.
    ...[-0.9, -0.35, 0.2, 0.75].map((turn) => limb({ path: [[Math.sin(turn) * 0.32, 0.17, Math.cos(turn) * 0.32], [Math.sin(turn) * 0.44, 0.12, Math.cos(turn) * 0.44], [Math.sin(turn) * 0.50, 0.01, Math.cos(turn) * 0.50]], radius: (u) => 0.095 * Math.sin(Math.PI * mix(0.22, 0.90, u)), shade: () => ['#d9cba0'], sides: 10, rings: 12 })),
    ...[0.44, 0.58, 0.74].map((y) => limb({ path: Array.from({ length: 9 }, (_, index) => { const a = -1.3 + index * 0.325; return [Math.sin(a) * 0.375, y + Math.sin(index * 2.1) * 0.012, Math.cos(a) * 0.345] as const }), radius: (u) => 0.018 * Math.sin(Math.PI * mix(0.1, 0.9, u)), shade: () => ['#39422a'], sides: 6, rings: 22 }))),
  // Las dos manos de un caballo encabritado, una más alta que la otra. El pelo va claro: el color lo pone `hoofTint`.
  hoof: () => assemble(...[[-0.20, 0], [0.19, 0.24]].flatMap(([x, high]) => [
    limb({ path: [[x! - 0.02, high!, 0.06], [x!, high! + 0.11, 0.05], [x! + 0.01, high! + 0.23, 0.02]], radius: (u) => mix(0.168, 0.118, u) * roundTip(u, 0.06), shade: (u) => [blend([[0, '#8d969e'], [0.10, '#c8d0d6'], [0.16, '#1c1512'], [1, '#4a3a30']], u)], sides: 16, rings: 26 }),
    limb({ path: [[x! + 0.01, high! + 0.20, 0.02], [x! + 0.02, high! + 0.40, 0], [x! + 0.03, high! + 0.80, 0.02], [x! + 0.02, high! + 1.12, 0], [x! + 0.06, high! + 1.95, -0.22]], radius: (u) => 0.082 + 0.030 * Math.exp(-Math.pow((u - 0.10) / 0.06, 2)) + 0.036 * Math.exp(-Math.pow((u - 0.55) / 0.10, 2)) + 0.12 * Math.max(0, u - 0.62), shade: (u) => [blend([[0, '#b8b0a6'], [0.3, '#f2ece2'], [0.6, '#dcd4c8'], [1, '#4c4640']], u), 1 - Math.max(0, u - 0.62) * 2.5], sides: 16, rings: 46 }),
    // Cernejas: el mechón de pelo que cae sobre el casco.
    ...[-0.8, -0.3, 0.3, 0.8].map((turn) => limb({ path: [[x! + Math.sin(turn) * 0.07, high! + 0.34, Math.cos(turn) * 0.07], [x! + Math.sin(turn) * 0.14, high! + 0.24, Math.cos(turn) * 0.13], [x! + Math.sin(turn) * 0.16, high! + 0.12, Math.cos(turn) * 0.15]], radius: (u) => 0.036 * Math.pow(1 - u, 0.6), shade: () => ['#ffffff'], sides: 7, rings: 10 })),
  ])),
}
const crushers = new Map<CrushKind, BufferGeometry>()
export const crushModel = (kind: CrushKind) => {
  let made = crushers.get(kind)
  if (!made) { made = CRUSHERS[kind](); crushers.set(kind, made) }
  return made
}
export const toolCoat = (kind: CrushKind): Coat => kind === 'fist' ? 'stone' : kind === 'foot' ? 'leather' : kind === 'hoof' ? 'hide' : 'steel'
const PEOPLE_CRUSH: Readonly<Partial<Record<FactionId, CrushKind>>> = { colosos: 'foot', enanos: 'hammer', forja: 'hammer', fimbul: 'hammer', order: 'hammer', orcos: 'mace', goblins: 'mace', tercios: 'mace', minotauros: 'mace', plaga: 'mace', grillete: 'mace' }
const plainId = (id: string) => id.toLowerCase()
export const crushFor = (card: Pick<CardDefinition, 'id' | 'faction' | 'subtype'> | undefined): CrushKind => {
  if (!card) return 'hammer'
  const id = plainId(card.id)
  if (/martillo|herrero|forja|minero|cantero/.test(id)) return 'hammer'
  if (/caballo|yegua|corcel|pegaso|mulo|pesadilla/.test(id)) return 'hoof'
  // «Lohuecotitan» lleva «titan» dentro, pero es un saurópodo.
  if (card.faction === 'colosos') return 'foot'
  if (/golem|coloso|titan|gigante|monolito|automata|treant|puno|hongo|micelio/.test(id) || /constructo|gigante|treant|artefacto|autómata|micel/i.test(card.subtype ?? '')) return 'fist'
  if (/saurio|sauropod|tortuga|elefante|mamut|behemot|caracol|armadillo|rinoceronte|arquelon|babosa/.test(id) || /herb[ií]voro|reptil/i.test(card.subtype ?? '')) return 'foot'
  return PEOPLE_CRUSH[card.faction] ?? 'hammer'
}
