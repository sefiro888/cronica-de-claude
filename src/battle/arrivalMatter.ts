import {
  AddEquation, AlwaysDepth, Color, CustomBlending, DataTexture, DoubleSide, DstColorFactor, LessEqualDepth, LinearMipmapLinearFilter, Matrix3, MeshStandardMaterial, NoColorSpace, NormalBlending,
  OneFactor, RGBAFormat, ShaderMaterial, TextureLoader, Vector2, Vector3, Vector4, ZeroFactor, type IUniform, type Texture,
} from 'three'
import { withBase } from '../utils/assets'

/**
 * De qué está hecho cada cosa con la que llega un pueblo. La primera versión
 * pintaba los cuerpos de un color liso con luz propia y todos parecían juguetes
 * de plástico; el propietario pidió que fueran muy realistas. Aquí cada materia
 * tiene relieve, vetas, poros, manchas y su propio brillo, y se calcula en la
 * propia pieza: no hay texturas que descargar ni que se estiren.
 *
 * Todas comparten programa. Uno por materia habrían sido veinte tirones la
 * primera vez que alguien saca una criatura.
 */
interface Recipe {
  /** Manchas del color por unidad, a lo ancho, a lo alto y a lo hondo: la madera corre a lo largo de un eje. */
  readonly grain: readonly [number, number, number]
  /** Cuánto cambia el color entre lo claro y lo oscuro de esas manchas. */
  readonly tone: number
  /** Altura del relieve, en unidades de mundo. */
  readonly relief: number
  /** Grietas o vetas: cuántas, qué anchas, qué hondas (en relieves) y de qué color. */
  readonly cracks?: readonly [often: number, wide: number, deep: number, ink: string, tint: number]
  /** Estira esas vetas a lo largo de un eje: en el agua que corre, la espuma va a hilos; redonda parecía mármol. */
  readonly streak?: readonly [number, number, number]
  readonly pores?: readonly [often: number, rare: number, deep: number]
  /** Óxido, musgo, hollín: color, cuánto se repite, a partir de dónde sale y cuánto tapa. */
  readonly stain?: readonly [ink: string, often: number, rare: number, cover: number]
  readonly rough: readonly [number, number]
  readonly metal?: number
  /** Cuánto refleja el cielo y la luz grande de la izquierda. */
  readonly shine?: number
  /** Luz propia: la justa para que se lea de noche sin volverse plana. También en los metales: en los tableros oscuros el oro era barro. */
  readonly own?: number
  /** Lo que deja pasar la luz: un pétalo, el hielo, la cera. */
  readonly through?: number
  readonly rim?: number
  /** Lo que se ve a través de la pieza de frente (0–1, menos es más limpio). Sin él es maciza. */
  readonly clear?: number
  /** Al deshacerse, cuánto de menudo son los trozos que faltan: 1 es polvo; por debajo, manchas grandes, como el deshielo. */
  readonly crumb?: number
  /** El agua corre: cuánto se desplaza su dibujo, en unidades por entrada. */
  readonly flow?: readonly [number, number, number]
}

const MATTER = {
  basalt: { grain: [5, 5, 5], tone: 0.48, relief: 0.020, cracks: [2.3, 0.17, 0.9, '#050404', 0.7], pores: [26, 0.66, 0.5], rough: [0.62, 0.95], shine: 0.40 },
  granite: { grain: [6, 6, 6], tone: 0.38, relief: 0.018, cracks: [2.6, 0.05, 0.9, '#1d1a17', 0.65], pores: [34, 0.62, 0.55], stain: ['#4d5a31', 3.1, 0.64, 0.5], rough: [0.72, 0.98], shine: 0.22 },
  limestone: { grain: [3, 15, 3], tone: 0.30, own: 0.42, relief: 0.016, cracks: [2.2, 0.045, 0.9, '#4a3520', 0.55], pores: [22, 0.60, 0.8], stain: ['#6b4f2e', 2.4, 0.58, 0.45], rough: [0.80, 1], shine: 0.16 },
  marble: { grain: [2.4, 2.4, 2.4], tone: 0.14, relief: 0.004, cracks: [1.7, 0.16, 0.05, '#7d8494', 0.55], rough: [0.16, 0.40], shine: 0.75, through: 0.10, own: 0.36 },
  brick: { grain: [8, 8, 8], tone: 0.36, relief: 0.018, cracks: [4.2, 0.05, 0.7, '#3b2618', 0.5], pores: [30, 0.58, 0.8], rough: [0.84, 1], shine: 0.10 },
  earth: { grain: [9, 9, 9], tone: 0.55, relief: 0.040, pores: [17, 0.55, 0.9], rough: [0.92, 1], shine: 0.06 },
  sand: { grain: [30, 30, 30], tone: 0.14, relief: 0.004, pores: [80, 0.62, 0.5], rough: [0.90, 1], shine: 0.12, own: 0.40, rim: 0.03 },
  /** Madera: la fibra corre a lo largo de X; `along` la gira. */
  wood: { grain: [2.2, 30, 30], tone: 0.46, relief: 0.012, cracks: [1.4, 0.05, 0.8, '#1c0f06', 0.6], rough: [0.52, 0.84], shine: 0.34, own: 0.40 },
  bark: { grain: [20, 4.5, 20], tone: 0.58, relief: 0.034, cracks: [5.5, 0.16, 1.1, '#150c05', 0.75], stain: ['#5c7a2e', 3.4, 0.56, 0.7], rough: [0.84, 1], shine: 0.16, own: 0.46, rim: 0.20 },
  iron: { grain: [9, 9, 9], tone: 0.34, relief: 0.010, pores: [30, 0.62, 0.7], stain: ['#6d3414', 4.6, 0.52, 0.75], rough: [0.38, 0.72], metal: 0.95, shine: 1.05 },
  steel: { grain: [3, 52, 52], tone: 0.20, relief: 0.0035, pores: [22, 0.74, 0.5], rough: [0.16, 0.42], metal: 1, shine: 1.35 },
  brass: { grain: [11, 11, 11], tone: 0.24, relief: 0.007, pores: [18, 0.70, 0.6], stain: ['#3c4a35', 4.2, 0.66, 0.5], rough: [0.16, 0.44], metal: 1, shine: 1.5 },
  gold: { grain: [8, 8, 8], tone: 0.16, relief: 0.005, rough: [0.10, 0.30], metal: 1, shine: 1.7 },
  ice: { grain: [3, 3, 3], tone: 0.26, relief: 0.018, cracks: [3.4, 0.075, 0.4, '#f6fcff', 0.95], pores: [15, 0.68, 0.5], rough: [0.03, 0.24], shine: 1.25, through: 0.46, rim: 0.55, clear: 0.34 },
  crystal: { grain: [5, 5, 5], tone: 0.30, relief: 0.002, cracks: [2.6, 0.08, 0.0, '#ffffff', 0.35], rough: [0.02, 0.12], shine: 1.9, through: 0.62, rim: 0.5, clear: 0.58 },
  bone: { grain: [12, 5, 12], tone: 0.34, own: 0.34, relief: 0.010, cracks: [7, 0.06, 0.8, '#3d2a16', 0.6], pores: [38, 0.64, 0.6], stain: ['#5b3f20', 3.2, 0.52, 0.55], rough: [0.50, 0.80], shine: 0.35, through: 0.06 },
  shell: { grain: [4, 4, 4], tone: 0.12, relief: 0.005, pores: [44, 0.58, 0.9], rough: [0.34, 0.62], shine: 0.55, through: 0.16 },
  leaf: { grain: [7, 24, 7], tone: 0.34, relief: 0.006, rough: [0.34, 0.62], shine: 0.55, through: 0.50 },
  petal: { grain: [16, 5, 5], tone: 0.14, relief: 0.003, rough: [0.50, 0.76], shine: 0.30, through: 0.55 },
  /** Carne de seta: lisa, húmeda y con luz por dentro. */
  flesh: { grain: [5, 5, 5], tone: 0.20, relief: 0.006, rough: [0.20, 0.48], shine: 0.70, through: 0.50 },
  cloth: { grain: [24, 24, 24], tone: 0.10, relief: 0.003, stain: ['#8a7450', 2.1, 0.62, 0.22], rough: [0.90, 1], shine: 0.08, through: 0.30, own: 0.34 },
  rope: { grain: [34, 9, 34], tone: 0.44, relief: 0.010, rough: [0.88, 1], shine: 0.10, own: 0.40 },
  lacquer: { grain: [6, 6, 6], tone: 0.10, relief: 0.001, rough: [0.05, 0.16], shine: 1.25 },
  feather: { grain: [7, 44, 7], tone: 0.18, relief: 0.004, rough: [0.56, 0.84], shine: 0.24, through: 0.34, own: 0.42 },
  /** Tinta y brea: negra y mojada, se lee por lo que refleja. */
  ink: { grain: [4, 4, 4], tone: 0.30, relief: 0.014, rough: [0.03, 0.14], shine: 1.7, rim: 0.35 },
  chitin: { grain: [7, 7, 7], tone: 0.18, relief: 0.004, rough: [0.10, 0.28], metal: 0.45, shine: 1.45 },
  scales: { grain: [34, 34, 34], tone: 0.26, relief: 0.008, rough: [0.12, 0.34], metal: 0.5, shine: 1.35 },
  paper: { grain: [22, 22, 22], tone: 0.10, relief: 0.003, stain: ['#4a3722', 2.6, 0.60, 0.42], rough: [0.86, 1], shine: 0.08, through: 0.08 },
  silk: { grain: [70, 5, 70], tone: 0.14, relief: 0.002, rough: [0.34, 0.56], shine: 0.55, through: 0.20 },
  fur: { grain: [5, 44, 44], tone: 0.62, relief: 0.020, rough: [0.72, 0.96], shine: 0.16, rim: 0.30 },
  /** El agua lleva la espuma en las vetas: blancas, anchas y corriendo hacia abajo. */
  water: { grain: [5, 3, 5], tone: 0.34, relief: 0.030, cracks: [3.6, 0.20, -0.5, '#f2fffb', 0.80], rough: [0.02, 0.16], shine: 1.5, through: 0.55, rim: 0.35, clear: 0.72, flow: [0, 1.5, -0.5] },
  moon: { grain: [3.4, 3.4, 3.4], tone: 0.44, relief: 0.030, pores: [7, 0.60, 1.0], rough: [0.95, 1], shine: 0, own: 1.15, rim: 0.12 },
  obsidian: { grain: [4, 4, 4], tone: 0.24, relief: 0.004, cracks: [3.1, 0.07, 0.3, '#6a4a9c', 0.35], rough: [0.03, 0.16], shine: 1.6, rim: 0.40 },
} as const satisfies Readonly<Record<string, Recipe>>
export type Matter = keyof typeof MATTER

const NOISE = /* glsl */`
  float grit_(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float lump_(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
    return mix(mix(mix(grit_(i), grit_(i + vec3(1., 0., 0.)), f.x), mix(grit_(i + vec3(0., 1., 0.)), grit_(i + vec3(1., 1., 0.)), f.x), f.y),
      mix(mix(grit_(i + vec3(0., 0., 1.)), grit_(i + vec3(1., 0., 1.)), f.x), mix(grit_(i + vec3(0., 1., 1.)), grit_(i + vec3(1., 1., 1.)), f.x), f.y), f.z);
  }`
/** La luz grande viene de arriba a la izquierda en todos los tableros: la que se añade aquí entra por el mismo lado. */
const KEY = 'vec3(-.5215, .7422, .4212)'

const fragmentHead = /* glsl */`
  varying vec3 vBody, vLaid, vCell; varying float vMirror;
  uniform vec3 rimColor, grain, streak, crackInk, stainInk, floorTint, floorGlow, burnInk, flow;
  uniform vec4 cracks, pores, stain, gloss, own;
  uniform float relief, tone, veins, heat, worn, crumb, clear, floorOn, clock, burning; uniform sampler2D floorMap; uniform mat3 floorUv;
  float tone_, fine_, crack_, stain_, pore_, high_, hollow_, ember_, slab_;
  ${NOISE}
  /** Lo que se repite más deprisa que los píxeles se borra: la bandera chisporroteaba como un televisor sin antena. */
  float keep_(float often) { return 1. - smoothstep(.28, .85, often); }
  float pace_(vec3 p) { vec3 w = fwidth(p); return max(w.x, max(w.y, w.z)); }
  /** Un cielo de mentira para los brillos: suelo oscuro, horizonte claro y una ventana grande a la izquierda. Sin algo que reflejar, el latón es una mancha amarilla. */
  vec3 studio_(vec3 r, float rough) {
    vec3 c = mix(vec3(.085, .070, .056), vec3(.36, .39, .46), smoothstep(-.30, .28, r.y));
    c = mix(c, vec3(.70, .78, .92), smoothstep(.15, .95, r.y));
    float line = abs(r.y - .06) * mix(8., 2.6, rough);
    c += vec3(.46, .42, .35) * exp(-line * line) * (1. - rough * .6) * .6;
    c += vec3(1., .92, .80) * pow(max(dot(r, ${KEY}), 0.), mix(70., 4., rough)) * mix(3.4, .55, rough);
    return c + rimColor * pow(max(dot(r, vec3(.77, .23, -.60)), 0.), mix(26., 4., rough)) * mix(.9, .25, rough);
  }`

const COLOR_STEP = /* glsl */`#include <color_fragment>
  {
    // Entre losa y losa hay una junta por la que se ve lo de abajo: lo que esperaba hundido asomaba como un marco.
    if (vCell.y < -.004 && max(abs(vCell.x), abs(vCell.z)) > .455) discard;
    vec3 at = vBody + flow * clock, q = at * grain; float w = pace_(q);
    tone_ = (lump_(q) - .5) * .56 * keep_(w) + (lump_(q * 2.07 + 3.1) - .5) * .29 * keep_(w * 2.07) + (lump_(q * 4.3 + 7.7) - .5) * .15 * keep_(w * 4.3);
    tone_ = clamp(tone_ * 1.75 + .5, 0., 1.);
    fine_ = .5 + (lump_(q * 3.3 + 5.) - .5) * keep_(w * 3.3);
    float split = abs(lump_(at * streak * cracks.x + tone_ * .55) - .5) * 2.;
    crack_ = cracks.w * (1. - smoothstep(0., cracks.y, split));
    pore_ = pores.w * smoothstep(pores.y, pores.y + .14, lump_(at * pores.x + 3.)) * keep_(pace_(at * pores.x));
    high_ = (tone_ - .5) + (fine_ - .5) * .4 - crack_ * cracks.z - pore_ * pores.z;
    // La sombra de los huecos, según lo hondos que sean: a una tela le salían las mismas manchas que a una roca.
    hollow_ = mix(1., clamp(.72 + high_ * .75, .22, 1.06), clamp(.12 + relief * 60., 0., 1.));
    slab_ = floorOn > .5 && floorOn < 1.5 ? step(.5, vLaid.z) : 0.;
    if (floorOn > 1.5) diffuseColor.rgb *= textureLod(floorMap, (floorUv * vec3(.5, .5, 1.)).xy, 5.).rgb * floorTint * 1.5;
    else if (floorOn > .5) diffuseColor.rgb = mix(diffuseColor.rgb * textureLod(floorMap, (floorUv * vec3(.5, .5, 1.)).xy, 5.).rgb * floorTint * 1.35, texture2D(floorMap, (floorUv * vec3(vLaid.xy, 1.)).xy).rgb * floorTint, slab_);
    ember_ = burning * smoothstep(.07, .42, vColor.r - vColor.b * 1.3) * (1. - slab_);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.032, .024, .022), ember_);
    stain_ = stain.z * smoothstep(stain.y, stain.y + .17, lump_(at * stain.x + 11.) + (1. - hollow_) * .22) * (1. - slab_);
    diffuseColor.rgb *= mix(1., mix(1. - tone, 1. + tone * .75, tone_) * mix(1., hollow_, .8), 1. - slab_ * .9);
    diffuseColor.rgb = mix(diffuseColor.rgb, crackInk, clamp(crack_ * veins, 0., 1.) * (1. - slab_));
    diffuseColor.rgb = mix(diffuseColor.rgb, stainInk * mix(.55, 1.3, fine_), stain_);
    // Se deshace en polvo por donde es más floja, no toda a la vez.
    if (worn > 0. && lump_(at * crumb * 7. + 2.) * .6 + lump_(at * crumb * 19.) * .4 < worn * 1.2 - .1) discard;
  }`

const NORMAL_STEP = /* glsl */`#include <normal_fragment_maps>
  {
    // Una pieza reflejada (la otra hoja de la puerta) enseña la cara contraria y recibía la luz por detrás.
    normal *= vMirror;
    vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px);
    float det = dot(px, r1) * faceDirection * vMirror, bump = high_ * relief * (1. - slab_ * .8);
    // Con tope: una pieza lejana junta muchos poros en un píxel y el relieve se volvía nieve.
    float most = length(px) * 1.1, up = clamp(dFdx(bump), -most, most), down = clamp(dFdy(bump), -most, most);
    vec3 tilt = abs(det) * normal - sign(det) * (up * r1 + down * r2);
    normal = dot(tilt, tilt) > 1e-20 ? normalize(tilt) : normal;
  }`

const LIGHT_STEP = /* glsl */`#include <emissivemap_fragment>
  {
    vec3 eye = normalize(vViewPosition), key = normalize((viewMatrix * vec4(${KEY}, 0.)).xyz);
    float nv = clamp(abs(dot(normal, eye)), 0., 1.), lit = clamp(dot(normal, key) * .62 + .38, 0., 1.);
    lit *= lit;
    // La luz propia también tiene lado: igual por todas partes borraba el volumen.
    totalEmissiveRadiance += diffuseColor.rgb * (1. - metalnessFactor * .4) * own.x * (.14 + 1.55 * lit);
    totalEmissiveRadiance += diffuseColor.rgb * own.y * (.34 + .66 * pow(1. - nv, 1.5)) * (.55 + .45 * tone_);
    vec3 bounce = inverseTransformDirection(reflect(-eye, normal), viewMatrix), f0 = mix(vec3(.045), diffuseColor.rgb, metalnessFactor);
    vec3 mirror = f0 + (max(vec3(1. - roughnessFactor), f0) - f0) * pow(1. - nv, 5.), glare = mirror * studio_(bounce, roughnessFactor) * gloss.w * mix(1., hollow_, .8) * (1. - slab_);
    totalEmissiveRadiance += glare + rimColor * pow(1. - nv, 3.4) * own.z * (.3 + .7 * lit);
    if (slab_ > .5) totalEmissiveRadiance += diffuseColor.rgb * floorGlow;
    float hot = heat * max(ember_ * (.35 + .95 * tone_), crack_ * own.w);
    // Casi sin verde: el revelado de la mesa aclara lo muy brillante y la lava salía color crema.
    totalEmissiveRadiance += burnInk * (hot + hot * hot * .24) + vec3(.10, .075, .03) * hot * hot;
    if (clear > 0.) diffuseColor.a = clamp(vColor.a * mix(clear, 1., pow(1. - nv, 1.7)) + crack_ * veins * .45 + max(glare.r, glare.b) * .8 + (1. - hollow_) * .25, 0., 1.);
  }`

/** La losa de cada casilla, para que lo que se rompe sea el suelo que se está viendo. */
export interface FloorLook { readonly map: Texture | null; readonly uv: Matrix3; readonly tint: Color; readonly glow: Color }
const plain = (() => {
  const texture = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, RGBAFormat)
  texture.needsUpdate = true
  return texture
})()
/** El banco de pruebas no tiene losas: una piedra parda. */
export const BARE_FLOOR: FloorLook = { map: null, uv: new Matrix3(), tint: new Color('#857e72'), glow: new Color(0, 0, 0) }

export interface MatterOptions {
  /** La madera y el acero tienen fibra: hacia dónde corre. */
  readonly along?: 'x' | 'y' | 'z'
  /** `slab` lleva el dibujo de la losa por arriba; `chip` solo su color. */
  readonly floor?: 'slab' | 'chip'
  /** Cuánto arden sus grietas cuando la pieza está caliente (0–1). */
  readonly veinsBurn?: number
  /** Lo que lleva color cálido es lumbre: negro en frío y encendido con `heat`. Sin esto, el cobre y la madera se quedaban negros. */
  readonly embers?: boolean
  /** De qué color arde; sin decir nada, como la lava. */
  readonly burn?: string
  /** Tela o hierba al viento: cuánto, cuántas ondas, qué deprisa y si sube (`y`) o sale hacia un lado (`x`). */
  readonly sway?: readonly [much: number, waves: number, fast: number, from: 'x' | 'y']
  /** Las copias van en fila y el dibujo sigue de una a otra: cuánto separa a cada una, a lo largo de X. */
  readonly chain?: number
  /** Cambia un punto de la receta para esta pieza. */
  readonly tweak?: Partial<Recipe>
}
export interface MatterKnobs { readonly heat: IUniform<number>; readonly worn: IUniform<number>; readonly clock: IUniform<number>; readonly setFloor: (floor: FloorLook) => void }
export type MatterMaterial = MeshStandardMaterial & { userData: { knobs: MatterKnobs } }

const OFF = new Vector4(0, 1, 0, 0)
export const matterMaterial = (matter: Matter, rim: string, { along = 'x', floor, veinsBurn = 0, embers = false, burn, sway, chain, tweak }: MatterOptions = {}): MatterMaterial => {
  const recipe: Recipe = { ...MATTER[matter], ...tweak }
  const { grain: [gx, gy, gz], cracks, pores, stain, rough: [smooth, rough], metal = 0, shine = 0.3, own = 0.28, through = 0, rim: edge = 0.12, clear = 0, flow = [0, 0, 0], streak = [1, 1, 1] } = recipe
  const material = new MeshStandardMaterial({ vertexColors: true, transparent: clear > 0, side: DoubleSide, roughness: 1, metalness: metal }) as MatterMaterial
  // Three dibuja dos veces lo translúcido de dos caras, con un programa para cada una: serían dos tirones más.
  material.forceSinglePass = true
  const uniforms = {
    rimColor: { value: new Color(rim) }, grain: { value: along === 'y' ? new Vector3(gy, gx, gz) : along === 'z' ? new Vector3(gy, gz, gx) : new Vector3(gx, gy, gz) },
    streak: { value: new Vector3(...streak) }, tone: { value: recipe.tone }, relief: { value: recipe.relief },
    cracks: { value: cracks ? new Vector4(cracks[0], cracks[1], cracks[2], 1) : OFF }, crackInk: { value: new Color(cracks?.[3] ?? '#000000') }, veins: { value: cracks?.[4] ?? 0 },
    pores: { value: pores ? new Vector4(pores[0], pores[1], pores[2], 1) : OFF },
    stain: { value: stain ? new Vector4(stain[1], stain[2], stain[3], 0) : OFF }, stainInk: { value: new Color(stain?.[0] ?? '#000000') },
    gloss: { value: new Vector4(smooth, rough, metal, shine) }, own: { value: new Vector4(own, through, edge, veinsBurn) },
    heat: { value: 0 }, worn: { value: 0 }, crumb: { value: recipe.crumb ?? 1 }, clock: { value: 0 }, clear: { value: clear }, burning: { value: embers ? 1 : 0 },
    burnInk: { value: burn ? new Color(burn).multiplyScalar(1.7) : new Color(1.9, 0.235, 0.014) }, flow: { value: new Vector3(...flow) },
    floorOn: { value: floor === 'slab' ? 1 : floor === 'chip' ? 2 : 0 }, floorMap: { value: plain as Texture }, floorUv: { value: new Matrix3() }, floorTint: { value: new Color(BARE_FLOOR.tint) }, floorGlow: { value: new Color(0, 0, 0) },
    apart: { value: chain === undefined ? new Vector3(1.37, 0.61, 0.93) : new Vector3(-chain, 0, 0) },
    sway: { value: sway ? new Vector4(sway[0], sway[1], sway[2], sway[3] === 'y' ? 1 : 0) : new Vector4() },
  }
  material.userData.knobs = {
    heat: uniforms.heat, worn: uniforms.worn, clock: uniforms.clock,
    setFloor: (look) => { uniforms.floorMap.value = look.map ?? plain; uniforms.floorUv.value.copy(look.uv); uniforms.floorTint.value.copy(look.tint); uniforms.floorGlow.value.copy(look.glow) },
  }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 laid; varying vec3 vBody, vLaid, vCell; varying float vMirror; uniform vec4 sway; uniform vec3 apart; uniform float clock;\nfloat wind_(vec3 p) { return mix(p.x, p.y, sway.w) * sway.y - clock * sway.z + p.y * .9 * (1. - sway.w); }')
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        if (sway.x > 0.) { float a = wind_(position), far_ = abs(mix(position.x, position.y, sway.w)); objectNormal.x -= (1. - sway.w) * objectNormal.z * sway.x * far_ * sway.y * (cos(a) + cos(a * 2.3 + 1.)); }`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        {
          vec4 stands_ = vec4(transformed, 1.);
          #ifdef USE_INSTANCING
            stands_ = instanceMatrix * stands_;
          #endif
          vCell = mat3(modelMatrix) * stands_.xyz / length(modelMatrix[1].xyz);
        }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vLaid = laid;
        // Cada copia lleva su propio trozo de dibujo: veinte eslabones con la misma mancha parecían de molde.
        vBody = position; vMirror = 1.;
        #ifdef USE_INSTANCING
          vMirror = determinant(mat3(instanceMatrix)) < 0. ? -1. : 1.;
          vBody += float(gl_InstanceID) * apart;
        #endif
        if (sway.x > 0.) { float a = wind_(position), far_ = abs(mix(position.x, position.y, sway.w)); transformed += mix(vec3(0., 0., 1.), vec3(1., 0., .4), sway.w) * (sin(a) + .45 * sin(a * 2.3 + 1.)) * sway.x * far_; }`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>${fragmentHead}`)
      .replace('#include <color_fragment>', COLOR_STEP)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = slab_ > .5 ? .82 : clamp(mix(gloss.x, gloss.y, fine_ * .55 + tone_ * .45) + crack_ * .2 + stain_ * .4, .03, 1.);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = gloss.z * (1. - stain_) * (1. - slab_);')
      .replace('#include <normal_fragment_maps>', NORMAL_STEP)
      .replace('#include <emissivemap_fragment>', LIGHT_STEP)
  }
  material.customProgramCacheKey = () => 'materia-de-entrada'
  return material
}

// --- Luz, humo y tinta ---------------------------------------------------

/** Qué dibujo del atlas lleva una bocanada (ver tools/efectos/hornear-humo.mjs). */
export type Puff = 'dust' | 'flame' | 'smoke' | 'splash'
const SHEET: Readonly<Record<Puff, readonly [first: number, count: number]>> = { dust: [0, 4], flame: [4, 4], smoke: [8, 4], splash: [12, 4] }
export const SMOKE_ATLAS = '/assets/terrain/humo-atlas-v1.webp'
let atlas: Texture | undefined
/** Mientras llega el dibujo, las bocanadas no se ven: mejor eso que un cuadrado blanco. */
const smokeAtlas = (): Texture => {
  if (!atlas) {
    atlas = typeof document === 'undefined' ? plain : new TextureLoader().load(withBase(SMOKE_ATLAS))
    atlas.colorSpace = NoColorSpace
    atlas.minFilter = LinearMipmapLinearFilter
  }
  return atlas
}

/** De qué está hecha una pieza de luz, humo o tinta. */
export interface VeilLook {
  /** 0 suma luz; 1 tapa lo de detrás. */
  readonly solid: number
  /** Dibujo que la deshace: manchas a lo largo y a lo ancho, hacia dónde corren y cuánto muerden (0–1). */
  readonly grain?: readonly [number, number]
  readonly drift?: readonly [number, number]
  readonly bite?: number
  /** Redonda y blanda: chispas, fogonazos y sombras. Con nombre, una bocanada con volumen del atlas. */
  readonly puff?: true | Puff
  /** Solo en bocanadas: nacen ardiendo y se quedan en humo. */
  readonly burns?: boolean
  /** Solo en llamas: arden en violeta y con la punta negra. Tiñendo las de siempre salían marrones, que su rojo no se quita multiplicando. */
  readonly cold?: boolean
  /** Solo en bocanadas: su opacidad recién nacida. Lo que baje de ahí es edad, y con la edad se abren en jirones en vez de transparentarse. */
  readonly thick?: number
  /** Luz que cae sobre lo que hay debajo: aclara su dibujo en vez de taparlo, como una luz de verdad. */
  readonly lights?: boolean
}

const veilVertex = /* glsl */`
  attribute vec4 color;
  varying vec4 vInk; varying vec2 vAt; varying float vWhich, vHigh;
  void main() {
    // La última fila de la matriz de cada copia no sirve para colocarla: por ahí viajan su tinte y cuánto se ve.
    vInk = color * vec4(instanceMatrix[0].w, instanceMatrix[1].w, instanceMatrix[2].w, instanceMatrix[3].w);
    vAt = uv; vWhich = float(gl_InstanceID);
    vec3 spot = (instanceMatrix * vec4(position, 1.)).xyz;
    vHigh = spot.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(spot, 1.);
  }`
/** Un solo programa para toda la luz, el humo y la tinta de los treinta pueblos: cada uno propio habría sido otro tirón la primera vez. */
const veilFragment = /* glsl */`
  varying vec4 vInk; varying vec2 vAt; varying float vWhich, vHigh;
  uniform float time, bite, solid, puff, reveal, burns, thick, lights, cold; uniform vec2 grain, drift, sheet; uniform sampler2D smoke;
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
  }
  void main() {
    float a = vInk.a; vec3 ink = vInk.rgb;
    if (puff > 1.5) {
      float which = sheet.x + mod(vWhich * 3. + floor(vWhich / sheet.y), sheet.y), life = clamp(a / thick, 0., 1.);
      bool flame = sheet.x > 3.5 && sheet.x < 4.5; vec2 at = vAt;
      // El dibujo está quieto: lo que da vida a la llama es el aire, que la retuerce hacia arriba.
      if (flame) at.x += ((noise(vec2(at.x * 2.4 + vWhich * 3.7, at.y * 2.2 - time * 11.)) - .5) * .34 + (noise(vec2(at.x * 6. + vWhich, at.y * 5. - time * 19.)) - .5) * .13) * at.y;
      vec4 s = texture2D(smoke, (vec2(mod(which, 4.), 3. - floor(which / 4.)) + clamp(at, .012, .988)) / 4.);
      if (flame) {
        // Del rojo oscuro de las puntas al amarillo del corazón. Con más verde en las puntas parecían palomitas.
        float f = clamp((s.r - (1. - life) * .62) / (1. - (1. - life) * .30), 0., 1.);
        ink *= mix(vec3(3.6 * pow(f, 1.5), 2.2 * pow(f, 3.1), .62 * pow(f, 6.5)), vec3(1.25 * pow(f, 2.3) + .03 * f, 1.15 * pow(f, 5.6), 3.3 * pow(f, 1.7) + .05 * f), cold);
        a = smoothstep(.03, .42, f) * min(1., thick) * smoothstep(-.02, .06, vHigh);
      } else {
        float cut = (1. - life) * .66;
        a = smoothstep(cut, cut + .78 - .30 * (1. - life), s.a) * min(1., thick) * smoothstep(0., .22, life);
        // Y no se corta contra la losa: una bocanada plana clavada en el suelo dejaba una raya.
        a *= sheet.x < 11.5 ? smoothstep(-.03, .20, vHigh) : 1.;
        // En el polvo, cada bocanada apenas tiene luz y sombra propias: con ellas, cada una era una bola.
        float key = sheet.x < .5 ? mix(.52, s.r, .42) : s.r, sky = sheet.x < .5 ? mix(.74, s.b, .45) : s.b;
        ink = ink * (sky * vec3(.50, .54, .62) + key * vec3(1.14, 1.07, .97)) + mix(vec3(.5), ink, .5) * s.g * (sheet.x > 11.5 ? .75 : .16);
        float fire = burns * smoothstep(.34, .80, life);
        ink = mix(ink, vec3(3.0 * pow(s.r, 1.2), .85 * pow(s.r, 2.3), .07 * pow(s.r, 4.)) + vec3(.30, .028, .002), clamp(fire * (.45 + s.a), 0., 1.));
      }
    } else if (puff > .5) {
      float d = length(vAt * 2. - 1.);
      a *= pow(smoothstep(1., 0., d), 1.6);
    } else if (bite > 0.) {
      // Cada copia muerde por otro sitio: ocho franjas de nieve con el mismo dibujo se leían como una reja.
      vec2 at = vAt * grain + vWhich * vec2(3.7, 1.9);
      float n = noise(at + drift * time) * .62 + noise(at * 2.1 - drift * time * .6 + 4.) * .38;
      a *= mix(1., smoothstep(.30, .66, n), bite);
    }
    a *= smoothstep(reveal, reveal - .12, vAt.x);
    if (a < .004) discard;
    if (lights > .5) { gl_FragColor = vec4(ink * a, 0.); return; }
    gl_FragColor = vec4(ink, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    // Por encima de 1 deslumbra, pero no tapa más.
    gl_FragColor = vec4(gl_FragColor.rgb * a, min(a, 1.) * solid);
  }`

export const veilMaterial = ({ solid, grain = [1, 1], drift = [0, 0], bite = 0, puff, burns = false, cold = false, thick = 1, lights = false }: VeilLook) => new ShaderMaterial({
  vertexShader: veilVertex, fragmentShader: veilFragment, transparent: true, premultipliedAlpha: true, depthWrite: false, side: DoubleSide,
  // Multiplicar por lo que ya hay pintado: el dibujo de la losa se aclara y no se pierde.
  ...(lights ? { blending: CustomBlending, blendEquation: AddEquation, blendSrc: DstColorFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor } : { blending: NormalBlending }),
  uniforms: {
    time: { value: 0 }, reveal: { value: 2 }, solid: { value: solid }, bite: { value: bite }, puff: { value: typeof puff === 'string' ? 2 : puff ? 1 : 0 },
    burns: { value: burns ? 1 : 0 }, cold: { value: cold ? 1 : 0 }, thick: { value: thick }, lights: { value: lights ? 1 : 0 }, sheet: { value: new Vector2(...(typeof puff === 'string' ? SHEET[puff] : [0, 1])) }, smoke: { value: smokeAtlas() },
    grain: { value: new Vector2(...grain) }, drift: { value: new Vector2(...drift) },
  },
})

// --- El agujero ----------------------------------------------------------

export interface PitLook {
  /** Cuánto mide de radio (o de medio lado) con todo abierto, y lo hondo que es. */
  readonly wide: number; readonly deep: number
  readonly square?: boolean
  /** Pared arriba y abajo, y fondo. */
  readonly walls: readonly [string, string]; readonly bottom: string
  /** Lo que arde en el fondo y sube por las paredes. */
  readonly glow?: string
  /** El fondo es cielo: estrellas. */
  readonly stars?: boolean
}
const pitVertex = /* glsl */`
  varying vec3 vAt, vFrom;
  void main() { vAt = position; vFrom = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`
/**
 * Un hueco de verdad en la losa: se mira hacia dentro rayo a rayo y se ven la
 * pared de enfrente y el fondo. Un círculo negro pintado en el suelo se leía
 * como una mancha.
 */
const pitFragment = /* glsl */`
  varying vec3 vAt, vFrom;
  uniform mat4 projectionMatrix, modelViewMatrix;
  uniform float time, open, wide, deep, square, glowing, stars, sunk; uniform vec3 wallHigh, wallLow, bottom, glow;
  ${NOISE}
  float rim(vec2 p) {
    float a = atan(p.y, p.x), ragged = square > .5 ? 0. : .085 * sin(a * 5. + 1.) + .055 * sin(a * 11. + 2.3) + .035 * sin(a * 19.);
    return (square > .5 ? max(abs(p.x), abs(p.y)) : length(p)) - wide * open * (1. + ragged);
  }
  void main() {
    float edge = rim(vAt.xz);
    if (edge > 0.) discard;
    vec3 way = normalize(vAt - vFrom), at = vAt; float leap = deep / max(.05, -way.y) / 20.; bool wall = false;
    for (int i = 0; i < 20; i++) { at += way * leap; if (rim(at.xz) > 0.) { wall = true; break; } }
    // Un paso fino más: a saltos, la pared salía con escalones.
    if (wall) { vec3 back = at - way * leap; for (int i = 0; i < 4; i++) { vec3 half_ = (back + at) * .5; if (rim(half_.xz) > 0.) at = half_; else back = half_; } }
    float down = clamp(-at.y / deep, 0., 1.); vec3 c;
    float rough = lump_(at * vec3(9., 15., 9.)) * .6 + lump_(at * vec3(21., 33., 21.)) * .4;
    if (wall) {
      c = mix(wallHigh, wallLow, down) * mix(.45, 1.35, rough) * mix(1., .22, down);
      // La pared del fondo recibe la luz; la de este lado queda en sombra.
      c *= .55 + .9 * smoothstep(.2, -.6, at.z / max(.1, wide));
    } else c = bottom * mix(.5, 1.3, rough);
    if (glowing > 0.) {
      float crust = lump_(vec3(at.xz * 6. + vec2(time * .35, 0.), time * .5)) * .6 + lump_(vec3(at.xz * 13. - time * .2, time * .7)) * .4;
      c = wall ? c + glow * pow(down, 1.5) * 1.5 * (.5 + rough) : mix(glow * vec3(1.9, 1.15, .7), bottom, smoothstep(.44, .60, crust));
      c += glow * .22 * (1. - down);
    }
    if (stars > .5 && !wall) { vec2 s = at.xz * 24.; vec3 cell = vec3(floor(s), 3.); float lit = step(.86, grit_(cell)); c += vec3(.8, .75, 1.) * lit * smoothstep(.32, .0, length(fract(s) - .5)) * (1.2 + sin(time * 9. + grit_(cell + 5.) * 40.)); c += vec3(.28, .09, .5) * lump_(vec3(at.xz * 3.4, time * .4)); }
    // El borde se ensombrece: si no, el recorte se veía a dientes de sierra.
    gl_FragColor = vec4(c * smoothstep(.004, -.030, edge), 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    // Lo que asoma por el hueco se ve hasta el canto de abajo de la losa. Más hondo, asomarían las tripas de la mesa.
    vec4 mouth = projectionMatrix * modelViewMatrix * vec4(vAt + way * (min(-at.y, sunk) / max(.05, -way.y)), 1.);
    gl_FragDepth = sunk > 0. ? mouth.z / mouth.w * .5 + .5 : gl_FragCoord.z;
  }`
/** `sunk` es el grueso de la losa que atraviesa; sin él, el hueco está de pie en el aire. */
export const pitMaterial = ({ wide, deep, square = false, walls: [high, low], bottom, glow, stars = false }: PitLook, sunk = 0) => new ShaderMaterial({
  vertexShader: pitVertex, fragmentShader: pitFragment, side: DoubleSide, depthFunc: sunk ? AlwaysDepth : LessEqualDepth,
  uniforms: {
    time: { value: 0 }, open: { value: 0 }, wide: { value: wide }, deep: { value: deep }, square: { value: square ? 1 : 0 }, glowing: { value: glow ? 1 : 0 }, stars: { value: stars ? 1 : 0 }, sunk: { value: sunk },
    wallHigh: { value: new Color(high) }, wallLow: { value: new Color(low) }, bottom: { value: new Color(bottom) }, glow: { value: new Color(glow ?? '#000000') },
  },
})
