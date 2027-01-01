import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DoubleSide, IcosahedronGeometry, MeshStandardMaterial, Vector3, type IUniform } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/**
 * Cuernos, colmillos, picos, aguijones, flechas y arcos. Son formas con volumen
 * hechas aquí mismo, a base de «miembros»: un tubo que sigue una curva y cambia
 * de grosor y de color por el camino. Dibujados planos (la primera versión) una
 * dentellada parecía unos labios pintados y el propietario pidió rehacerlos.
 *
 * Todos miran hacia +X (hacia donde se golpea), con Y arriba y Z hacia quien
 * juega, y miden en casillas. La base se desvanece: no cuelga ningún animal de
 * detrás y un corte recto lo habría delatado.
 */
export type Point = readonly [number, number, number]
export type Shade = readonly [color: string, alpha?: number]

interface Limb {
  readonly path: readonly Point[]
  /** Grosor a lo largo del miembro, de 0 (base) a 1 (punta). */
  readonly radius: (u: number) => number
  readonly shade: (u: number) => Shade
  /** Achata la sección: 1 es redonda. */
  readonly flat?: number
  readonly sides?: number
  readonly rings?: number
}

const ink = new Color()
export const limb = ({ path, radius, shade, flat = 1, sides = 12, rings = 22 }: Limb): BufferGeometry => {
  const curve = new CatmullRomCurve3(path.map(([x, y, z]) => new Vector3(x, y, z)))
  const frames = curve.computeFrenetFrames(rings, false)
  const at = new Vector3()
  const position = new Float32Array((rings + 1) * sides * 3)
  const color = new Float32Array((rings + 1) * sides * 4)
  const index: number[] = []
  for (let i = 0; i <= rings; i += 1) {
    const u = i / rings
    const wide = Math.max(0.0004, radius(u))
    const [tint, alpha = 1] = shade(u)
    ink.set(tint)
    curve.getPoint(u, at)
    for (let j = 0; j < sides; j += 1) {
      const turn = (j / sides) * Math.PI * 2
      const a = Math.cos(turn) * wide
      const b = Math.sin(turn) * wide * flat
      const n = frames.normals[i]!
      const c = frames.binormals[i]!
      const k = i * sides + j
      position.set([at.x + n.x * a + c.x * b, at.y + n.y * a + c.y * b, at.z + n.z * a + c.z * b], k * 3)
      color.set([ink.r, ink.g, ink.b, alpha], k * 4)
      if (i < rings) {
        const next = i * sides + ((j + 1) % sides)
        index.push(k, k + sides, next, next, k + sides, next + sides)
      }
    }
  }
  // Extremos cerrados: por la boca del tubo se veía la carta a través del hocico.
  for (const [start, turn] of [[0, 1], [rings * sides, -1]] as const) for (let j = 1; j < sides - 1; j += 1) index.push(start, start + (turn > 0 ? j + 1 : j), start + (turn > 0 ? j : j + 1))
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(position, 3))
  geometry.setAttribute('color', new BufferAttribute(color, 4))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

export const join = (parts: readonly BufferGeometry[]): BufferGeometry => {
  const whole = mergeGeometries([...parts])
  for (const part of parts) part.dispose()
  return whole
}

export const mix = (a: number, b: number, t: number) => a + (b - a) * Math.max(0, Math.min(1, t))
export const blend = (stops: readonly (readonly [number, string])[], u: number): string => {
  const at = stops.findIndex(([edge]) => u <= edge)
  if (at <= 0) return stops[at === 0 ? 0 : stops.length - 1]![1]
  const [from, a] = stops[at - 1]!
  const [to, b] = stops[at]!
  return `#${new Color(a).lerp(new Color(b), (u - from) / (to - from)).getHexString()}`
}

/** Una sola copia de cada forma: se construyen la primera vez que alguien las usa. */
export const once = <T,>(make: () => T) => { let made: T | undefined; return () => (made ??= make()) }

/** Par de cuernos de toro: anchos y anillados en la base, de punta oscura y vueltos hacia arriba. */
export const hornsModel = once(() => {
  const horn = (side: 1 | -1) => limb({
    path: [[-1.00, 0.24, 0.14 * side], [-0.88, 0.22, 0.40 * side], [-0.56, 0.15, 0.60 * side], [-0.18, 0.20, 0.60 * side], [0.14, 0.36, 0.46 * side], [0.30, 0.55, 0.34 * side]],
    radius: (u) => 0.155 * Math.pow(1 - u, 0.62) * (1 + 0.07 * Math.sin(u * 88) * Math.max(0, 1 - u * 1.5)),
    shade: (u) => [blend([[0, '#4c3520'], [0.18, '#8a6a40'], [0.45, '#e2cb9a'], [0.72, '#f6ead0'], [0.88, '#8f7857'], [1, '#1d1611']], u), Math.min(1, u * 7)],
    sides: 14, rings: 64,
  })
  return join([horn(1), horn(-1)])
})

/** Pico de ave: la mandíbula de arriba, más larga, cae en gancho sobre la de abajo. */
export const beakModel = once(() => {
  const horn = (u: number): Shade => [blend([[0, '#3a2a18'], [0.16, '#b9741c'], [0.42, '#f0a52c'], [0.74, '#ffd271'], [0.92, '#7d5522'], [1, '#2a1a0c']], u), Math.min(1, u * 8)]
  const top = limb({
    path: [[-0.98, 0.10, 0], [-0.66, 0.13, 0], [-0.34, 0.10, 0], [-0.10, 0.04, 0], [0, -0.07, 0]],
    radius: (u) => 0.155 * Math.pow(1 - u, 0.70), shade: horn, flat: 0.72, sides: 14, rings: 34,
  })
  const nostril = limb({ path: [[-0.70, 0.185, 0.085], [-0.62, 0.180, 0.082], [-0.55, 0.165, 0.074]], radius: (u) => 0.018 * Math.sin(Math.PI * Math.min(1, u + 0.05)), shade: () => ['#20140a'], sides: 6, rings: 8 })
  const low = limb({
    path: [[-0.94, -0.02, 0], [-0.62, -0.05, 0], [-0.34, -0.045, 0], [-0.10, -0.03, 0]],
    radius: (u) => 0.100 * Math.pow(1 - u, 0.66), shade: horn, flat: 0.78, sides: 12, rings: 26,
  })
  return [join([top, nostril]), low] as const
})

/** Aguijón: bulbo rayado y una aguja curva y negra. */
export const stingModel = once(() => join([
  limb({
    path: [[-1.02, 0.20, 0], [-0.84, 0.17, 0], [-0.64, 0.10, 0], [-0.46, 0.04, 0]],
    radius: (u) => 0.19 * Math.pow(Math.sin(Math.PI * mix(0.16, 0.97, u)), 0.8), shade: (u) => [Math.floor(u * 7) % 2 ? '#e0a020' : '#1d1510', Math.min(1, u * 9)], sides: 16, rings: 42,
  }),
  limb({
    path: [[-0.56, 0.07, 0], [-0.36, 0.03, 0], [-0.16, 0.005, 0], [0, 0, 0]],
    radius: (u) => 0.062 * Math.pow(1 - u, 0.9), shade: (u) => [blend([[0, '#2b1a10'], [0.6, '#120c0a'], [1, '#6b4a2c']], u)], sides: 10, rings: 20,
  }),
]))

/** Flecha entera, de la muesca (-1) a la punta (0): astil, punta de hoja, ataduras y tres plumas. */
export const arrowModel = once(() => {
  const shaft = limb({ path: [[-1, 0, 0], [-0.6, 0, 0], [-0.1, 0, 0]], radius: () => 0.0165, shade: (u) => [u < 0.03 ? '#e9dcc0' : u > 0.9 ? '#5b3f22' : '#b58a54'], sides: 8, rings: 24 })
  const head = limb({ path: [[-0.16, 0, 0], [-0.08, 0, 0], [0.02, 0, 0]], radius: (u) => (u < 0.34 ? mix(0.02, 0.062, u / 0.34) : 0.062 * Math.pow((1 - u) / 0.66, 0.9)), shade: (u) => [blend([[0, '#6d7880'], [0.4, '#c9d3da'], [1, '#ffffff']], u)], flat: 0.34, sides: 4, rings: 18 })
  return join([shaft, head])
})
/** Las plumas van aparte: llevan el color de quien dispara. */
export const fletchingModel = once(() => join([0, 1, 2].map((turn) => {
  const a = (turn / 3) * Math.PI * 2 + 0.5
  const rows = 9
  const position = new Float32Array(rows * 2 * 3)
  const color = new Float32Array(rows * 2 * 4)
  const index: number[] = []
  for (let i = 0; i < rows; i += 1) {
    const u = i / (rows - 1)
    // Perfil de pluma recortada: alta atrás y afilada hacia delante, con muescas.
    const high = 0.016 + 0.095 * Math.pow(1 - u, 0.7) * (i % 3 === 1 ? 0.84 : 1) * Math.min(1, u * 9 + 0.35)
    const x = -0.96 + u * 0.26
    position.set([x, Math.cos(a) * 0.014, Math.sin(a) * 0.014, x - 0.035, Math.cos(a) * high, Math.sin(a) * high], i * 6)
    color.set([0.55, 0.55, 0.55, 1, 1, 1, 1, 1], i * 8)
    if (i < rows - 1) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(position, 3))
  geometry.setAttribute('color', new BufferAttribute(color, 4))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
})))

/** Arco recurvo de pie, con la empuñadura en el origen. La cuerda la tensa quien lo dibuja. */
export const BOW_TIPS = { x: -0.20, y: 0.62 } as const
export const bowModel = once(() => limb({
  path: [[-0.12, -0.68, 0], [-0.22, -0.60, 0], [-0.10, -0.38, 0], [0.03, -0.12, 0], [0.03, 0.12, 0], [-0.10, 0.38, 0], [-0.22, 0.60, 0], [-0.12, 0.68, 0]],
  radius: (u) => 0.016 + 0.024 * Math.sin(u * Math.PI), shade: (u) => [Math.abs(u - 0.5) < 0.07 ? '#3b2616' : Math.abs(u - 0.5) < 0.085 ? '#e6c270' : blend([[0, '#d9b070'], [0.25, '#8a5526'], [0.5, '#a5682f'], [0.75, '#8a5526'], [1, '#d9b070']], u)],
  flat: 0.7, sides: 8, rings: 64,
}))

/** Pelo o plumas a lo largo (`x`), pelo visto de frente (`z`), escamas, piel lisa, cuero cuarteado, piedra agrietada o acero pulido. */
export type Coat = 'x' | 'z' | 'scales' | 'skin' | 'leather' | 'stone' | 'steel'
/** Deja en `strand` lo claro que es cada punto. */
const SPIRIT_COAT: Readonly<Record<Coat, string>> = {
  x: 'float strand = spiritNoise(vec3(vBody.x * 4., vBody.yz * 30.)) * .7 + spiritNoise(vec3(vBody.x * 9., vBody.yz * 62.)) * .3;',
  // De frente el pelo nace en el hocico y se abre: con rayas a lo largo solo se veían motas.
  z: `vec2 away = vBody.xy - vec2(0., .30); float ray = atan(away.y, away.x), far_ = length(away);
        float strand = spiritNoise(vec3(cos(ray) * 15., sin(ray) * 15., far_ * 6. + vBody.z * 2.)) * .65 + spiritNoise(vec3(cos(ray) * 34., sin(ray) * 34., far_ * 9.)) * .35;`,
  scales: `vec2 plate = vec2(atan(vBody.x, vBody.y - .05) * 7., vBody.z * 15.); plate.x += step(1., mod(plate.y, 2.)) * .5;
        vec2 inPlate = vec2(fract(plate.x) - .5, fract(plate.y)); float strand = .28 + .62 * smoothstep(.62, .18, length(vec2(inPlate.x * 1.1, inPlate.y - .25))) + .12 * spiritNoise(vec3(floor(plate), 3.) * 3.1);`,
  skin: 'float strand = .58 + .16 * spiritNoise(vBody * vec3(7., 7., 3.)) + .08 * spiritNoise(vBody * 40.);',
  leather: `float fold_ = abs(spiritNoise(vBody * vec3(9., 7., 9.)) - .5), fold2 = abs(spiritNoise(vBody * vec3(19., 15., 19.) + 3.) - .5);
        float strand = (.50 + .24 * spiritNoise(vBody * 4.)) * (.62 + .38 * smoothstep(.0, .09, fold_)) * (.78 + .22 * smoothstep(.0, .10, fold2));`,
  // Grietas finas donde el ruido cruza su mitad; lisa parecía un guante de goma.
  stone: `float vein_ = abs(spiritNoise(vBody * 3.6) - .5), vein2 = abs(spiritNoise(vBody * 8.5 + 4.) - .5);
        float strand = (.40 + .30 * spiritNoise(vBody * 6.) + .22 * spiritNoise(vBody * 27.)) * smoothstep(.0, .045, vein_) * (.55 + .45 * smoothstep(.0, .05, vein2));`,
  steel: 'float strand = .46 + .34 * spiritNoise(vec3(vBody.x * 5., vBody.y * 64., 1.)) + .12 * spiritNoise(vec3(vBody.x * 20., vBody.y * 150., 4.));',
}

/** Reloj de las ánimas, común a todas: su humo se mueve aunque la cabeza esté quieta. */
export const spiritBreath: IUniform<number> = { value: 0 }
const SPIRIT_NOISE = `
  float spiritHash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float spiritNoise(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
    return mix(mix(mix(spiritHash(i), spiritHash(i + vec3(1., 0., 0.)), f.x), mix(spiritHash(i + vec3(0., 1., 0.)), spiritHash(i + vec3(1., 1., 0.)), f.x), f.y),
      mix(mix(spiritHash(i + vec3(0., 0., 1.)), spiritHash(i + vec3(1., 0., 1.)), f.x), mix(spiritHash(i + vec3(0., 1., 1.)), spiritHash(i + vec3(1., 1., 1.)), f.x), f.y), f.z);
  }`

/**
 * Hueso, cuerno y metal con luz propia (se tienen que ver también de noche) y
 * un filo de color en el borde. `rim` es el color del pueblo de quien pega.
 * `userData.sunkAt` esconde lo que pasa de esa X: en el duelo la carta es HTML
 * y no puede tapar la punta de una flecha clavada.
 */
export const bodyMaterial = (rim: string, options: {
  readonly shine?: number; readonly metal?: number; readonly glow?: number
  /** De qué está hecho por fuera. Las cabezas de ánima se deshacen además en humo por donde su color pierde opacidad. */
  readonly spirit?: Coat
} = {}): MeshStandardMaterial => {
  const { spirit } = options
  const material = new MeshStandardMaterial({
    vertexColors: true, transparent: true, side: DoubleSide, roughness: options.shine === undefined ? 0.38 : 1 - options.shine, metalness: options.metal ?? 0,
  })
  // La piedra va a facetas, como el pedrusco.
  if (spirit === 'stone') material.flatShading = true
  const uniforms: Record<string, IUniform> = { rimColor: { value: new Color(rim) }, ownLight: { value: options.glow ?? 0.34 }, sunkAt: { value: 99 }, breath: spiritBreath }
  material.userData.sunkAt = uniforms.sunkAt
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBody;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBody = position;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform vec3 rimColor; uniform float ownLight, sunkAt, breath; varying vec3 vBody;${spirit ? SPIRIT_NOISE : ''}`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vBody.x > sunkAt) discard;')
      .replace('#include <emissivemap_fragment>', spirit ? `#include <emissivemap_fragment>
        float facingEye = abs(dot(normal, normalize(vViewPosition)));
        ${SPIRIT_COAT[spirit]}
        float mist = spiritNoise(vBody * 5. + vec3(${spirit === 'x' ? '-breath * 2.6, breath * .7, 0.' : '0., breath * 1.6, -breath * 2.'})) * .62 + spiritNoise(vBody * 12. + vec3(breath, -breath * 1.7, breath)) * .38;
        // Un filo estrecho: más ancho, el lobo entero se teñía de verde y parecía de plástico.
        float edge = pow(1. - facingEye, ${spirit === 'x' ? '3.4' : '6.5'});
        diffuseColor.rgb *= ${spirit === 'steel' ? '.16 + strand * strand * 1.7' : '.30 + strand * strand * 2.4'};${spirit === 'skin' ? `
        diffuseColor.rgb = mix(vec3(.26, .30, .32), diffuseColor.rgb, smoothstep(-.10, .02, vBody.y - .33));` : ''}${spirit === 'steel' ? `
        // El brillo corre por la hoja; la madera y el cuero no lo llevan.
        float run_ = pow(max(0., 1. - abs(fract(vBody.x * .42 + vBody.y * .55 - breath * 1.3) - .5) * 8.), 3.);
        totalEmissiveRadiance += vec3(1., .97, .9) * run_ * .6 * smoothstep(.16, .5, dot(vColor.rgb, vec3(.333)));` : ''}
        totalEmissiveRadiance += diffuseColor.rgb * ownLight + rimColor * edge * (.4 + strand) * 1.25;
        // Detrás no hay cuerpo: la sombra se deshace en jirones.
        float smokeEnd = smoothstep(.0, .55, vColor.a * 1.45 - mist * (1.1 - vColor.a)) * smoothstep(.02, .5, vColor.a);
        totalEmissiveRadiance += rimColor * (1. - smokeEnd) * smokeEnd * .9;
        diffuseColor.a = opacity * smokeEnd;` : `#include <emissivemap_fragment>
        float facingEye = abs(dot(normal, normalize(vViewPosition)));
        totalEmissiveRadiance += diffuseColor.rgb * ownLight + rimColor * pow(1. - facingEye, 3.) * .75;`)
  }
  material.customProgramCacheKey = () => `cuerpo-de-golpe-${spirit ?? ''}`
  return material
}

/** Arcabuz de mecha: cañón de hierro con anillas, caja de madera y culata que baja. La boca queda en el origen. */
export const musketModel = once(() => join([
  limb({ path: [[-0.92, 0.02, 0], [-0.5, 0.02, 0], [0, 0.02, 0]], radius: (u) => 0.036 * (1 + (Math.abs(u - 0.34) < 0.02 || Math.abs(u - 0.66) < 0.02 || u > 0.97 ? 0.42 : 0)), shade: (u) => [Math.abs(u - 0.34) < 0.02 || Math.abs(u - 0.66) < 0.02 ? '#d2a550' : u > 0.975 ? '#15171b' : '#7d8894'], sides: 10, rings: 60 }),
  limb({ path: [[-1.34, -0.20, 0], [-1.12, -0.12, 0], [-0.9, -0.045, 0], [-0.5, -0.03, 0], [-0.16, -0.022, 0]], radius: (u) => (u < 0.3 ? 0.085 - u * 0.12 : 0.05), shade: (u) => [blend([[0, '#3c2110'], [0.2, '#7a4622'], [0.6, '#8f5730'], [1, '#5c3318']], u), Math.min(1, u * 9)], flat: 0.62, sides: 10, rings: 36 }),
  limb({ path: [[-0.80, 0.055, 0.03], [-0.84, 0.15, 0.03], [-0.76, 0.17, 0.03]], radius: () => 0.016, shade: () => ['#c9a24e'], sides: 6, rings: 10 }),
  limb({ path: [[-0.88, -0.06, 0], [-0.84, -0.15, 0], [-0.77, -0.07, 0]], radius: () => 0.010, shade: () => ['#c9a24e'], sides: 6, rings: 12 }),
]))

/** Lanza arrojadiza: asta larga, hoja de hierro con nervio y atadura de cuero. La punta queda en el origen. */
export const spearModel = once(() => join([
  limb({ path: [[-1.72, 0, 0], [-1, 0, 0], [-0.24, 0, 0]], radius: (u) => 0.024 - 0.006 * (1 - u), shade: (u) => [u > 0.86 ? (Math.floor(u * 90) % 2 ? '#e0c48c' : '#5d2f1c') : blend([[0, '#5a3c20'], [0.5, '#a27443'], [1, '#7d5a34']], u)], sides: 9, rings: 40 }),
  limb({ path: [[-0.30, 0, 0], [-0.16, 0, 0], [0, 0, 0]], radius: (u) => (u < 0.30 ? mix(0.022, 0.092, u / 0.30) : 0.092 * Math.pow((1 - u) / 0.70, 0.8)), shade: (u) => [blend([[0, '#5d6770'], [0.35, '#b9c5cd'], [1, '#ffffff']], u)], flat: 0.24, sides: 4, rings: 24 }),
]))

/** Púa de hueso: larga, curva y astillada en la base. */
export const quillModel = once(() => limb({
  path: [[-0.62, 0.05, 0], [-0.34, 0.03, 0], [-0.12, 0.01, 0], [0, 0, 0]], radius: (u) => 0.036 * Math.pow(1 - u, 0.7) * (1 + 0.18 * Math.sin(u * 30) * (1 - u)),
  shade: (u) => [blend([[0, '#4b3624'], [0.3, '#cdb68a'], [0.75, '#fff6e2'], [1, '#ffffff']], u), Math.min(1, u * 8)], sides: 7, rings: 22,
}))

/** Estela de velocidad: una aguja de luz que se pierde por detrás. */
export const streakModel = once(() => limb({ path: [[-1, 0, 0], [-0.5, 0, 0], [0, 0, 0]], radius: (u) => 0.05 * Math.pow(u, 0.8) * Math.sqrt(Math.max(0, 1 - Math.pow(u, 8))), shade: (u) => ['#ffffff', u * u * 0.9 * (1 - Math.pow(u, 6))], sides: 8, rings: 26 }))

const TAN = new Color('#b3a696')
/** Pedrusco: una esfera tosca con bultos y caras planas. */
export const boulderModel = once(() => {
  const geometry = new IcosahedronGeometry(1, 3)
  const at = geometry.getAttribute('position')
  const color = new Float32Array(at.count * 4)
  const point = new Vector3()
  for (let i = 0; i < at.count; i += 1) {
    point.fromBufferAttribute(at, i)
    const lump = 1 + 0.13 * Math.sin(point.x * 4.1 + 1.3) * Math.cos(point.y * 3.7) + 0.09 * Math.sin(point.z * 7.3 + point.x * 5.1) + 0.05 * Math.sin(point.y * 13 + point.z * 11)
    point.multiplyScalar(lump)
    at.setXYZ(i, point.x, point.y * 0.88, point.z)
    // Vetas suaves: alternando grises por cara parecía un tablero de ajedrez.
    const vein = 0.5 + 0.5 * Math.sin(point.x * 3.1 + Math.sin(point.y * 4.3) * 1.4) * Math.cos(point.z * 3.7 + point.y * 2.2)
    ink.set('#5d554c').lerp(TAN, vein * 0.75 + Math.max(0, point.y) * 0.25)
    color.set([ink.r, ink.g, ink.b, 1], i * 4)
  }
  geometry.setAttribute('color', new BufferAttribute(color, 4))
  geometry.computeVertexNormals()
  return geometry
})

/**
 * Cabezas de ánima: la sombra del animal que golpea, oscura y con el filo del
 * color de su pueblo. Solo el cuerno o el pico se leían como un objeto suelto.
 * La base se desvanece porque detrás no hay cuerpo.
 */
const fur = (dark: string, light: string) => (u: number): Shade => [blend([[0, dark], [0.5, light], [1, dark]], u), Math.min(1, u * 1.9)]

/** Testuz de toro: cuello ancho, frente baja y morro. Los cuernos van aparte. */
export const bullHeadModel = once(() => join([
  // Morrillo, testuz y hocico: el morro asoma por debajo del cuerno cercano o no se sabía qué animal era.
  limb({ path: [[-2.25, 0.02, 0], [-1.72, 0.20, 0], [-1.26, 0.20, 0], [-0.92, 0.02, 0], [-0.64, -0.24, 0], [-0.44, -0.44, 0]], radius: (u) => (u < 0.42 ? mix(0.50, 0.42, u / 0.42) : u < 0.8 ? mix(0.42, 0.19, (u - 0.42) / 0.38) : mix(0.19, 0.165, (u - 0.8) / 0.2)) * Math.sqrt(Math.max(0.02, 1 - Math.pow(u, 16))), shade: fur('#170e0b', '#3d2820'), flat: 0.88, sides: 22, rings: 48 }),
  // Belfo claro, ollar y boca.
  limb({ path: [[-0.60, -0.36, 0], [-0.48, -0.47, 0], [-0.38, -0.50, 0]], radius: (u) => 0.158 * Math.sin(Math.PI * mix(0.2, 0.86, u)), shade: () => ['#7a5c4c'], flat: 1.05, sides: 14, rings: 14 }),
  limb({ path: [[-0.47, -0.36, 0.11], [-0.42, -0.40, 0.145], [-0.39, -0.45, 0.12]], radius: (u) => 0.036 * Math.sin(Math.PI * mix(0.15, 0.9, u)), shade: () => ['#0b0605'], sides: 8, rings: 10 }),
  // Flequillo rizado y orejas.
  ...[0, 1, 2, 3, 4].map((row) => limb({ path: [[-1.16 + row * 0.07, 0.56 - row * 0.05, 0.10 - row * 0.03], [-1.00 + row * 0.06, 0.48 - row * 0.07, 0.20], [-0.90 + row * 0.07, 0.30 - row * 0.08, 0.24]], radius: (u) => 0.075 * Math.pow(1 - u, 0.6) * Math.min(1, 0.4 + u * 4), shade: () => ['#1f120d'], sides: 8, rings: 14 })),
  ...[1, -1].map((side) => limb({ path: [[-1.14, 0.14, 0.34 * side], [-1.24, 0.06, 0.54 * side], [-1.36, -0.08, 0.72 * side]], radius: (u) => 0.050 * Math.sin(Math.PI * mix(0.25, 1, u)), shade: () => ['#3a241b'], flat: 1.9, sides: 10, rings: 14 })),
  // Aro del hocico.
  limb({ path: Array.from({ length: 11 }, (_, index) => { const a = (index / 10) * Math.PI * 1.75 - 0.5; return [-0.33 + Math.sin(a) * 0.088, -0.60 - Math.cos(a) * 0.088, 0.03] as const }), radius: () => 0.021, shade: () => ['#f0c256'], sides: 8, rings: 34 }),
]))

/** Cabeza de ave: coronilla redonda y plumas de la nuca. El pico va aparte. */
export const birdHeadModel = once(() => join([
  limb({ path: [[-2.25, -0.34, 0], [-1.84, -0.12, 0], [-1.50, 0.06, 0], [-1.18, 0.13, 0], [-0.88, 0.06, 0]], radius: (u) => (u < 0.72 ? mix(0.27, 0.285, u / 0.72) : mix(0.285, 0.13, Math.pow((u - 0.72) / 0.28, 1.3))), shade: fur('#10141d', '#37445a'), flat: 0.84, sides: 20, rings: 40 }),
  // Cresta y plumas del cuello, planas y anchas: redondas parecían bigotes.
  ...[0, 1, 2, 3, 4, 5].map((row) => limb({ path: [[-1.16 - row * 0.15, 0.36 - row * 0.055, 0.04], [-1.34 - row * 0.16, 0.45 - row * 0.085, 0.03], [-1.58 - row * 0.17, 0.47 - row * 0.120, 0]], radius: (u) => 0.026 * Math.pow(Math.sin(Math.PI * mix(0.2, 1, u)), 0.7), shade: () => ['#26303f', 0.97 - row * 0.1], flat: 2.6, sides: 8, rings: 14 })),
  ...[0, 1, 2, 3].map((row) => limb({ path: [[-1.28 - row * 0.15, -0.10 - row * 0.05, 0.06], [-1.48 - row * 0.16, -0.24 - row * 0.065, 0.05], [-1.70 - row * 0.17, -0.34 - row * 0.085, 0.02]], radius: (u) => 0.026 * Math.pow(Math.sin(Math.PI * mix(0.2, 1, u)), 0.7), shade: () => ['#1b2431', 0.97 - row * 0.13], flat: 2.6, sides: 8, rings: 14 })),
]))

/** Abdomen listo; la avispa lleva además dos alas que apenas se ven. */
export const wingsModel = once(() => join([1, -1].map((side) => limb({
  path: [[-0.92, 0.30, 0.06 * side], [-1.14, 0.62, 0.16 * side], [-1.52, 0.86, 0.24 * side], [-1.72, 0.84, 0.26 * side]],
  radius: (u) => 0.20 * Math.pow(Math.sin(Math.PI * mix(0.04, 1, u)), 0.7), shade: () => ['#dff3ff', 0.34], flat: 0.06, sides: 14, rings: 20,
}))))

/** Redondea la punta de un hocico en su primer tramo. */
export const roundTip = (u: number, span: number) => u >= span ? 1 : Math.sqrt(Math.max(0, 1 - Math.pow(1 - u / span, 2)))
