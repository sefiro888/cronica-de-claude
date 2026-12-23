import type { WebGLProgramParametersWithUniforms } from 'three'

/**
 * La colada ilumina desde abajo: la roca se enciende al acercarse a la lava y
 * se apaga hacia arriba, con las grietas más calientes que las caras. Con luces
 * puntuales harían falta decenas para lo mismo; aquí es una cuenta por píxel.
 */
export const lavaUnderlight = (shader: WebGLProgramParametersWithUniforms): void => {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vLavaPlace;\nvarying float vLavaUp;')
    .replace('#include <project_vertex>', `#include <project_vertex>
      vec4 lavaPlace = vec4(transformed, 1.);
      vec3 lavaFace = objectNormal;
      #ifdef USE_INSTANCING
        lavaPlace = instanceMatrix * lavaPlace;
        lavaFace = mat3(instanceMatrix) * lavaFace;
      #endif
      vLavaPlace = (modelMatrix * lavaPlace).xyz;
      vLavaUp = normalize(mat3(modelMatrix) * lavaFace).y;`)
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vLavaPlace;\nvarying float vLavaUp;')
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      // Una cara que mira al cielo no ve la lava: se queda oscura aunque esté baja.
      float lavaNear = (1. - smoothstep(-2.9, .1, vLavaPlace.y)) * (1. - .8 * smoothstep(.2, .85, vLavaUp));
      float lavaPore = 1. - smoothstep(.05, .5, dot(diffuseColor.rgb, vec3(.33)));
      totalEmissiveRadiance += mix(vec3(.62, .1, .015), vec3(1.5, .46, .07), lavaNear * lavaNear) * lavaNear * lavaNear * (.12 + lavaPore * .5);`)
}
