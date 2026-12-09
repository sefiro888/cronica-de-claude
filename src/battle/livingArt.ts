import { CanvasTexture, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, Vector4, type WebGLProgramParametersWithUniforms } from 'three'

/**
 * Arte vivo de las míticas: la ilustración «respira» dentro de su ventana.
 *
 * La cara impresa trae el chasis de la facción y la ilustración dentro de una
 * ventana (`CardFrame.art`). Aquí solo se toca el muestreo DENTRO de esa
 * ventana: el arte se acerca y se aleja apenas un 2 % y deriva unas
 * milésimas, como si la escena tuviera aire. El chasis, el nombre y las
 * cifras impresas no se mueven, así que la carta sigue viéndose tal cual.
 *
 * Es un parche al shader estándar (`onBeforeCompile`), no un material nuevo:
 * conserva la luz, la sombra y el `alphaTest` de las demás fichas. Todas las
 * míticas comparten un único programa gracias a `customProgramCacheKey`, y
 * un guardián lo mantiene compilado desde el inicio de la batalla.
 */

/** Reloj común: una sola escritura por fotograma para todas las míticas. */
export const LIVING_ART_TIME = { value: 0 }

const chunk = (sampler: string, uv: string) => `
  vec2 livingUv_${sampler} = ${uv};
  vec2 livingMin_${sampler} = uLivingRect.xy;
  vec2 livingMax_${sampler} = uLivingRect.xy + uLivingRect.zw;
  if (all(greaterThan(${uv}, livingMin_${sampler})) && all(lessThan(${uv}, livingMax_${sampler}))) {
    vec2 centre = uLivingRect.xy + uLivingRect.zw * 0.5;
    float breath = 0.985 + sin(uLivingTime * 0.9 + uLivingPhase) * 0.012;
    vec2 drift = vec2(sin(uLivingTime * 0.37 + uLivingPhase), cos(uLivingTime * 0.29 + uLivingPhase * 1.3)) * uLivingRect.zw * 0.006;
    livingUv_${sampler} = clamp(centre + (${uv} - centre) * breath + drift, livingMin_${sampler}, livingMax_${sampler});
  }
`

/**
 * Prepara un material para que su arte respire. `rect` es la ventana del arte
 * en UV (x, y desde abajo, ancho, alto); `phase` desfasa cada carta.
 */
export const livingArtCompiler = (rect: Vector4, phase: number) => (shader: WebGLProgramParametersWithUniforms) => {
  shader.uniforms.uLivingRect = { value: rect }
  shader.uniforms.uLivingTime = LIVING_ART_TIME
  shader.uniforms.uLivingPhase = { value: phase }
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform vec4 uLivingRect;\nuniform float uLivingTime;\nuniform float uLivingPhase;')
    .replace('#include <map_fragment>', `#ifdef USE_MAP
${chunk('map', 'vMapUv')}
  diffuseColor *= texture2D( map, livingUv_map );
#endif`)
    .replace('#include <emissivemap_fragment>', `#ifdef USE_EMISSIVEMAP
${chunk('emissive', 'vEmissiveMapUv')}
  totalEmissiveRadiance *= texture2D( emissiveMap, livingUv_emissive ).rgb;
#endif`)
}

export const LIVING_ART_CACHE_KEY = () => 'living-art-v1'

/** Ventana del arte en UV a partir del rectángulo de `CardFrame.art` (y desde arriba). */
export const livingArtRect = (art: { x: number; y: number; width: number; height: number } | undefined): Vector4 =>
  art ? new Vector4(art.x, 1 - art.y - art.height, art.width, art.height) : new Vector4(0.04, 0.04, 0.92, 0.92)

let keeper: Mesh | undefined
/**
 * Material testigo con las mismas definiciones que la cara de una mítica
 * (mapa, emisión y `alphaTest`), para compilar su programa al empezar.
 */
export function livingArtWarmup(): Mesh {
  if (keeper) return keeper
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 4
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  const material = new MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', alphaTest: 0.5, roughness: 0.62 })
  material.onBeforeCompile = livingArtCompiler(livingArtRect(undefined), 0)
  material.customProgramCacheKey = LIVING_ART_CACHE_KEY
  keeper = new Mesh(new PlaneGeometry(1, 1), material)
  return keeper
}
