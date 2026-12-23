import {
  Color, MeshDepthMaterial, MeshStandardMaterial, Vector2,
  type IUniform, type Texture, type WebGLProgramParametersWithUniforms,
} from 'three'
import { NEXUS_CHARGE, NEXUS_HEART } from './nexusTimeline'

export interface NexusUniforms extends Record<string, IUniform> {
  readonly uTrozos: IUniform<Texture | null>
  readonly uTextura: IUniform<Texture | null>
  readonly uPiedra: IUniform<Color>
  readonly uRemate: IUniform<Color>
  readonly uMetal: IUniform<Color>
  readonly uTinte: IUniform<Color>
  readonly uAlarma: IUniform<Color>
  /** Daño ya suavizado: 0 intacto, 1 sin Vida. */
  readonly uDano: IUniform<number>
  /** Empujón del último golpe y de qué lado vino. */
  readonly uGolpe: IUniform<number>
  readonly uLado: IUniform<Vector2>
  /** Segundos de derrumbe; negativo mientras siga en pie. */
  readonly uCaida: IUniform<number>
  readonly uTiempo: IUniform<number>
  readonly uAgonia: IUniform<number>
  readonly uEnergia: IUniform<number>
  /** 0 con movimiento reducido: la corona no se mece. */
  readonly uVivo: IUniform<number>
}

export const createNexusUniforms = (): NexusUniforms => ({
  uTrozos: { value: null }, uTextura: { value: null },
  uPiedra: { value: new Color('#78818a') }, uRemate: { value: new Color('#a0a4a3') },
  uMetal: { value: new Color('#61342e') }, uTinte: { value: new Color('#ff702c') }, uAlarma: { value: new Color('#ff2314') },
  uDano: { value: 0 }, uGolpe: { value: 0 }, uLado: { value: new Vector2(0, 1) }, uCaida: { value: -1 },
  uTiempo: { value: 0 }, uAgonia: { value: 0 }, uEnergia: { value: 1 }, uVivo: { value: 1 },
})

const PIECES = /* glsl */`
  attribute vec4 _trozo;
  uniform highp sampler2D uTrozos;
  uniform float uDano, uGolpe, uCaida, uTiempo, uAgonia, uVivo;
  uniform vec2 uLado;
  varying vec4 vTrozo;
  varying vec3 vSitio;
  varying float vCede;
  varying vec3 vVista;
  mat3 girar(vec3 e, float a) {
    float s = sin(a), c = cos(a), k = 1.0 - c;
    return mat3(k*e.x*e.x+c, k*e.x*e.y+e.z*s, k*e.z*e.x-e.y*s,
      k*e.x*e.y-e.z*s, k*e.y*e.y+c, k*e.y*e.z+e.x*s,
      k*e.z*e.x+e.y*s, k*e.y*e.z-e.x*s, k*e.z*e.z+c);
  }
  void moverTrozo(inout vec3 p, inout vec3 n) {
    int fila = int(_trozo.w + 0.5);
    vec4 centro = texelFetch(uTrozos, ivec2(0, fila), 0);
    vec4 dato = texelFetch(uTrozos, ivec2(1, fila), 0);
    vec4 suelo = texelFetch(uTrozos, ivec2(2, fila), 0);
    vec3 eje = texelFetch(uTrozos, ivec2(3, fila), 0).xyz;
    float semilla = dato.y;
    float flota = suelo.w;
    vTrozo = vec4(_trozo.x / 255.0, _trozo.y / 255.0, floor(_trozo.z / 32.0 + 0.5), semilla);
    vSitio = p;
    vec3 corazon = vec3(0.0, mix(0.45, ${NEXUS_HEART.toFixed(2)}, flota), 0.0);
    vec3 fuera = normalize(centro.xyz - corazon + vec3(0.0001, 0.02, (semilla - 0.5) * 0.12 * flota));
    float cede = smoothstep(dato.x, dato.x + 0.17, uDano);
    vCede = cede;
    // Agrietarse: cada trozo se separa un dedo y se ladea; por la junta sale la luz.
    float abre = cede * mix(0.016, 0.05, semilla) * mix(1.0, 1.7, flota);
    float cara = dot(normalize(fuera.xz + 0.0001), uLado);
    float empuje = uGolpe * mix(0.45, 1.0, semilla) * (0.65 + 0.45 * cara) * mix(0.6, 1.25, max(flota, step(0.75, centro.y)));
    vec3 aparta = fuera * (abre + empuje * 0.13);
    float angulo = (semilla - 0.5) * (cede * 0.24 + empuje * 0.9);
    aparta += eje * sin(uTiempo * (31.0 + semilla * 22.0) + semilla * 40.0) * uAgonia * uVivo * 0.007;
    float suelta = smoothstep(dato.z, dato.z + 0.035, uDano);
    float reposo = centro.w * 0.55 - 0.075;
    if (uCaida < 0.0) {
      if (suelta > 0.0) {
        // Se desprende: cae en arco a un lado y allí se queda, salvo que el Nexo se cure.
        vec3 tierra = vec3(suelo.x, reposo, suelo.y);
        vec3 dest = mix(centro.xyz, tierra, vec3(suelta, suelta * suelta, suelta)) + vec3(0.0, sin(suelta * 3.14159) * 0.28, 0.0);
        aparta = mix(aparta, dest - centro.xyz, min(1.0, suelta * 6.0));
        angulo += suelo.z * suelta * 2.0;
        vCede = 1.0 - suelta * 0.86;
      }
    } else {
      float carga = clamp(uCaida / ${NEXUS_CHARGE.toFixed(2)}, 0.0, 1.0);
      float t = max(0.0, uCaida - ${NEXUS_CHARGE.toFixed(2)} - semilla * 0.05);
      vCede = 1.0;
      if (suelta > 0.99) {
        // Lo que ya estaba en el suelo da un salto con la onda.
        float brinco = clamp(t / 0.42, 0.0, 1.0);
        aparta = vec3(suelo.x + sign(suelo.x) * 0.16 * brinco, reposo + sin(brinco * 3.14159) * 0.22, suelo.y) - centro.xyz;
        angulo = suelo.z * 2.0 + brinco * (semilla - 0.5) * 2.4;
        vCede = 0.14;
      } else {
        // Se encoge hacia el corazón temblando, y revienta.
        aparta = mix(aparta, (corazon - centro.xyz) * 0.10 * carga, carga);
        aparta += eje * sin(uCaida * (52.0 + semilla * 30.0)) * 0.018 * carga * step(t, 0.0) * uVivo;
        float lejos = mix(0.7, 2.1, fract(semilla * 7.31)) * mix(0.72, 1.25, flota);
        vec3 v = vec3(fuera.x * lejos, mix(1.3, 3.5, fract(semilla * 3.77)) + flota * 1.5, fuera.z * lejos * 0.62);
        float g = 7.2;
        float alto = max(0.0, centro.y + aparta.y - reposo);
        float llega = (v.y + sqrt(v.y * v.y + 2.0 * g * alto)) / g;
        float vuelo = min(t, llega);
        float bote = clamp((t - llega) / 0.26, 0.0, 1.0);
        aparta += vec3(v.x * vuelo, v.y * vuelo - 0.5 * g * vuelo * vuelo, v.z * vuelo);
        aparta += vec3(v.x, 0.0, v.z) * 0.10 * (1.0 - (1.0 - bote) * (1.0 - bote));
        aparta.y += sin(bote * 3.14159) * 0.075 * (1.0 - centro.w);
        angulo += suelo.z * (vuelo * 2.6 + bote * 0.25);
      }
    }
    mat3 giro = girar(eje, angulo);
    p = centro.xyz + aparta + giro * (p - centro.xyz);
    n = giro * n;
    if (flota > 0.5 && uCaida < ${NEXUS_CHARGE.toFixed(2)} && suelta < 0.02) {
      // La corona no se apoya en nada: se mece y mira a los lados. Herida, se ladea.
      float quieta = uCaida < 0.0 ? 1.0 : 1.0 - uCaida / ${NEXUS_CHARGE.toFixed(2)};
      mat3 mira = girar(vec3(0.0, 1.0, 0.0), sin(uTiempo * 0.55) * 0.30 * uVivo * quieta) * girar(vec3(0.0, 0.0, 1.0), uDano * uDano * 0.17 * quieta);
      p = corazon + mira * (p - corazon) + vec3(0.0, (sin(uTiempo * 1.25) * 0.032 * uVivo - uDano * uDano * 0.10) * quieta, 0.0);
      n = mira * n;
    }
  }
`

const SURFACE_HEAD = /* glsl */`
  varying vec4 vTrozo;
  varying vec3 vSitio;
  varying float vCede;
  varying vec3 vVista;
  uniform sampler2D uTextura;
  uniform vec3 uPiedra, uRemate, uMetal, uTinte, uAlarma;
  uniform float uEnergia, uAgonia, uTiempo, uDano;
  float ruidoNexo(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    vec4 h = fract(sin(vec4(0.0, 57.0, 113.0, 170.0) + dot(i, vec3(1.0, 57.0, 113.0))) * 43758.5453);
    vec4 k = fract(sin(vec4(1.0, 58.0, 114.0, 171.0) + dot(i, vec3(1.0, 57.0, 113.0))) * 43758.5453);
    vec4 x = mix(h, k, f.x); vec2 y = mix(x.xz, x.yw, f.y); return mix(y.x, y.y, f.z);
  }
  // Runas del zócalo: una cenefa grabada que se enciende de izquierda a derecha con la Vida.
  float runasNexo(vec2 s) {
    vec2 q = s / vec2(1.18, 0.80);
    float r = (length(q) - 0.735) / 0.135;
    if (r < 0.0 || r > 1.0) return 0.0;
    float a = atan(q.x, q.y) / 6.28318 * 34.0;
    float celda = floor(a);
    vec2 g = vec2(fract(a) * 4.0 - 0.5, r * 4.0);
    vec2 c = floor(g), f = fract(g);
    if (c.x < 0.0 || c.x > 2.0) return 0.0;
    float h = fract(sin(dot(vec3(celda, c), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
    float raya = h < 0.38 ? step(abs(f.x - 0.5), 0.2) : h < 0.68 ? step(abs(f.y - 0.5), 0.2) : h < 0.8 ? step(abs(f.x - f.y), 0.22) : 0.0;
    return raya;
  }
  // Textura proyectada por los tres ejes: el modelo no lleva coordenadas y así pesa menos.
  vec3 tallaNexo(vec3 p, vec3 n, float escala) {
    vec3 w = pow(abs(n), vec3(4.0)); w /= w.x + w.y + w.z;
    return texture2D(uTextura, p.zy * escala).rgb * w.x + texture2D(uTextura, p.xz * escala).rgb * w.y + texture2D(uTextura, p.xy * escala).rgb * w.z;
  }
`

const vertex = (shader: WebGLProgramParametersWithUniforms, lit: boolean) => {
  shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${PIECES}`)
  if (lit) {
    shader.vertexShader = shader.vertexShader
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(normal);\nvec3 sitioTrozo = position;\nmoverTrozo(sitioTrozo, objectNormal);')
      .replace('#include <begin_vertex>', 'vec3 transformed = sitioTrozo;\nvVista = (modelMatrix * vec4(sitioTrozo, 1.0)).xyz - cameraPosition;')
  } else {
    shader.vertexShader = shader.vertexShader
      .replace('#include <begin_vertex>', 'vec3 transformed = position;\nvec3 sinUso = vec3(0.0, 1.0, 0.0);\nmoverTrozo(transformed, sinUso);')
  }
}

/** Un material para todo el Nexo: piedra del escenario, metal y cristal de la facción y el corazón que asoma por las grietas. */
export const createNexusMaterial = (uniforms: NexusUniforms): MeshStandardMaterial => {
  const material = new MeshStandardMaterial({ color: '#ffffff', roughness: 1, metalness: 1 })
  material.name = 'nexo'
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    vertex(shader, true)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${SURFACE_HEAD}`)
      .replace('#include <map_fragment>', /* glsl */`
        float esPiedra = step(vTrozo.z, 0.5);
        float esMetal = step(abs(vTrozo.z - 1.0), 0.5);
        float esCristal = step(abs(vTrozo.z - 2.0), 0.5);
        float esDentro = step(abs(vTrozo.z - 3.0), 0.5);
        float esCanal = step(3.5, vTrozo.z);
        vec3 caraNexo = normalize(cross(dFdx(vSitio), dFdy(vSitio)));
        vec3 veta = tallaNexo(vSitio, caraNexo, 1.35);
        float grano = dot(veta, vec3(0.333));
        float filo = smoothstep(0.52, 0.86, vTrozo.x);
        float hondo = 1.0 - smoothstep(0.18, 0.5, vTrozo.x);
        vec3 piedra = mix(uPiedra, uRemate, smoothstep(0.1, 0.75, vSitio.y)) * (0.42 + grano * 1.15) * (1.0 + filo * 0.55 - hondo * 0.45);
        vec3 metal = uMetal * (0.75 + grano * 0.8) * (1.0 - hondo * 0.55);
        metal = mix(metal, mix(uMetal * 2.1, vec3(0.92, 0.88, 0.80), 0.42), filo * 0.85);
        vec3 peligro = mix(uTinte, uAlarma, uAgonia * 0.75);
        diffuseColor.rgb = piedra * (esPiedra + esDentro * 0.55) + metal * esMetal + peligro * peligro * 0.30 * esCristal + peligro * 0.10 * esCanal;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(0.92 * (esPiedra + esDentro) + (0.52 - filo * 0.24 + hondo * 0.3 - grano * 0.12) * esMetal + 0.13 * esCristal + 0.6 * esCanal, 0.05, 1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = 0.82 * esMetal + 0.02;')
      .replace('#include <normal_fragment_maps>', /* glsl */`
        {
          // Relieve fino de la piedra y del metal colado, sacado de la misma textura.
          float alto = grano * (esPiedra * 0.030 + esDentro * 0.035 + esMetal * 0.007);
          vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
          vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1);
          normal = normalize(abs(det) * normal - sign(det) * (dFdx(alto) * r1 + dFdy(alto) * r2));
        }`)
      .replace('#include <emissivemap_fragment>', /* glsl */`
        {
          float canto = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
          float hondura = 1.0 - smoothstep(0.02, 0.42, length(vSitio.xz * vec2(0.55, 0.9)));
          float corriente = 0.62 + 0.38 * sin(uTiempo * 1.9 - vSitio.y * 6.0 + vSitio.x * 3.0);
          // Lo encendido va de izquierda a derecha y retrocede con cada golpe; el borde parpadea.
          float medida = (vSitio.x / 1.18 + 1.0) * 0.5 - (1.0 - uDano);
          float viva = 1.0 - smoothstep(-0.03, 0.02, medida + (ruidoNexo(vec3(uTiempo * 5.0, 3.0, 1.0)) - 0.5) * 0.05 * step(0.01, uDano));
          // El cristal guarda la luz dentro: más viva en las aristas y con vetas que se mueven.
          vec3 mira = normalize(vVista);
          // Dos capas a distinta hondura: al moverse la cámara se nota que la llama está dentro.
          vec3 capa = vSitio + mira * 0.12;
          float onda = ruidoNexo(capa * 5.0 + vec3(0.0, -uTiempo * 0.4, 0.0));
          float hilo = 1.0 - abs(2.0 * ruidoNexo(capa * vec3(8.0, 5.0, 8.0) + vec3(onda * 1.6, -uTiempo * 0.7, 0.0)) - 1.0);
          float hondoHilo = 1.0 - abs(2.0 * ruidoNexo((vSitio + mira * 0.30) * vec3(13.0, 8.0, 13.0) + vec3(uTiempo * 0.2, -uTiempo, onda)) - 1.0);
          float dentro = pow(hilo, 4.0) * 0.7 + pow(hondoHilo, 5.0) * 0.45 + onda * 0.22;
          float nucleo = 1.0 - smoothstep(0.05, 1.0, length((vSitio - vec3(0.0, ${NEXUS_HEART.toFixed(2)}, 0.0)) / vec3(0.60, 0.52, 9.0)));
          nucleo = mix(0.45, nucleo, step(0.8, vSitio.y) * step(abs(vSitio.x), 0.62));
          float llama = 0.05 + 0.34 * canto * canto + nucleo * (0.16 + 0.85 * dentro) + 0.16 * filo;
          float apagon = mix(1.0, 0.35 + 0.65 * step(0.45, ruidoNexo(vec3(uTiempo * 7.0, vTrozo.w * 9.0, 1.0))), smoothstep(0.55, 0.95, uDano));
          totalEmissiveRadiance += peligro * llama * uEnergia * esCristal * apagon;
          totalEmissiveRadiance += mix(peligro, vec3(1.0), 0.4) * nucleo * nucleo * dentro * dentro * uEnergia * 0.75 * esCristal * apagon;
          // Por dentro arde: cuanto más cerca del corazón, más. Los trozos sueltos se enfrían.
          float brasa = pow(ruidoNexo(vSitio * 17.0), 2.0);
          totalEmissiveRadiance += (peligro * (0.16 + hondura * 0.75 + brasa * 0.8) + vec3(1.0, 0.92, 0.8) * hondura * hondura * brasa * 0.4) * uEnergia * vCede * vCede * esDentro;
          totalEmissiveRadiance += peligro * corriente * uEnergia * 1.35 * esCanal * viva;
          float arriba = step(0.8, abs(caraNexo.y)) * step(0.13, vSitio.y) * step(vSitio.y, 0.2);
          totalEmissiveRadiance += peligro * runasNexo(vSitio.xz) * arriba * esPiedra * (0.05 + viva * (0.38 + 0.3 * corriente)) * uEnergia;
        }`)
      .replace('#include <aomap_fragment>', /* glsl */`
        float sombraNexo = mix(0.22, 1.0, vTrozo.y);
        reflectedLight.indirectDiffuse *= sombraNexo;
        reflectedLight.indirectSpecular *= sombraNexo * sombraNexo;
        reflectedLight.directDiffuse *= mix(0.62, 1.0, vTrozo.y);`)
  }
  return material
}

export const createNexusShadow = (uniforms: NexusUniforms): MeshDepthMaterial => {
  const material = new MeshDepthMaterial()
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    vertex(shader, false)
  }
  return material
}
