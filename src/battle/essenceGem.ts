import { BufferAttribute, BufferGeometry, MeshStandardMaterial, Vector3 } from 'three'

/**
 * La gema de Esencia. Era un octaedro de color liso, sin luz ni sombra: a la
 * distancia de la mesa se leía como una llama recortada en papel. Ahora está
 * tallada y cada cara recibe la luz a su manera.
 */

/** Cinturas de la talla: [altura, radio]. Más gruesa por debajo del centro, como un cuarzo. */
const RINGS: readonly (readonly [number, number])[] = [[-0.56, 0.78], [-0.18, 1], [0.34, 0.86]]
const SIDES = 6

/** Cada cara lleva sus propios vértices: compartirlos redondearía las aristas. */
const cutGem = (): BufferGeometry => {
  // Medio paso de giro en cinturas alternas: las aristas se cruzan en vez de correr rectas de punta a punta.
  const rings = RINGS.map(([height, radius], level) => Array.from({ length: SIDES }, (_, side) => {
    const angle = ((side + (level % 2) * 0.5) / SIDES) * Math.PI * 2
    return new Vector3(Math.cos(angle) * radius, height, Math.sin(angle) * radius)
  }))
  const at = (level: number, side: number) => rings[level]![side % SIDES]!
  const faces: [Vector3, Vector3, Vector3][] = []
  const bottom = new Vector3(0, -1, 0), top = new Vector3(0, 1, 0)
  for (let side = 0; side < SIDES; side += 1) {
    faces.push([bottom, at(0, side), at(0, side + 1)], [top, at(RINGS.length - 1, side), at(RINGS.length - 1, side + 1)])
    for (let level = 0; level < RINGS.length - 1; level += 1) {
      const shifted = level % 2 === 1
      faces.push([at(level, side), at(level, side + 1), at(level + 1, shifted ? side + 1 : side)], [at(level + 1, side), at(level + 1, side + 1), at(level, shifted ? side : side + 1)])
    }
  }
  const points: number[] = []
  const edge = new Vector3(), other = new Vector3()
  for (const [a, b, c] of faces) {
    // La gema es convexa y está centrada: si la cara mira hacia el centro, es que va al revés.
    const inward = edge.subVectors(b, a).cross(other.subVectors(c, a)).dot(a) < 0
    for (const corner of inward ? [a, c, b] : [a, b, c]) points.push(corner.x, corner.y, corner.z)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(points), 3))
  geometry.computeVertexNormals()
  return geometry
}

/**
 * Cristal teñido con luz dentro. El color llega por copia (cada pueblo el suyo)
 * y la luz propia también sale de él: la gema gastada, que es casi gris, se
 * apaga sola sin otro material. La luz nace abajo y sube: en los tableros
 * oscuros, con la misma en toda la pieza, volvía a verse plana.
 */
const gemGlass = (): MeshStandardMaterial => {
  const glass = new MeshStandardMaterial({ roughness: 0.12, metalness: 0, envMapIntensity: 1.1 })
  glass.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vTall;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTall = position.y;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vTall;')
      // El color de dentro de una gema es más hondo que el de su brillo: con el mismo, el ámbar salía color mantequilla.
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
        // Al precalentar la mesa la gema todavía no tiene color por copia: sin esta salida, el programa no compilaba.
        #if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)
          vec3 tint_ = vColor.rgb;
        #else
          vec3 tint_ = vec3(.5);
        #endif
        vec3 deep_ = mix(tint_, tint_ * tint_, .8);
        diffuseColor.rgb = deep_ * .30;`)
      .replace('#include <emissivemap_fragment>', /* glsl */`#include <emissivemap_fragment>
        float face_ = clamp(dot(normal, normalize(vViewPosition)), 0., 1.);
        // Una ventana de luz arriba a la izquierda, como en el resto de la mesa: sin ella las caras no se distinguen.
        float lit_ = clamp(dot(normal, normalize(vec3(-.52, .62, .58))), 0., 1.);
        totalEmissiveRadiance += deep_ * (.05 + .50 * lit_ * lit_ * lit_ + .62 * face_ * face_ * smoothstep(.5, -.9, vTall));
        totalEmissiveRadiance += tint_ * pow(1. - face_, 3.) * .38;`)
  }
  glass.customProgramCacheKey = () => 'gema-esencia'
  return glass
}

let gem: BufferGeometry | undefined
let glass: MeshStandardMaterial | undefined
/** Una sola talla y un solo cristal para las reservas de los dos bandos. */
export const essenceGem = (): BufferGeometry => (gem ??= cutGem())
export const essenceGlass = (): MeshStandardMaterial => (glass ??= gemGlass())
