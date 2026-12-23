import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, CustomBlending, DoubleSide, OneFactor, OneMinusSrcAlphaFactor,
  ShaderMaterial, Vector3, type IUniform,
} from 'three'
import { NEXUS_CHARGE, NEXUS_HEART } from './nexusTimeline'

/** Lo que comparten todos los efectos de un Nexo; lo escribe `NexusMonument` una vez por fotograma. */
export interface EnergyUniforms extends Record<string, IUniform> {
  readonly uTinte: IUniform<Color>
  readonly uTiempo: IUniform<number>
  readonly uDano: IUniform<number>
  readonly uAgonia: IUniform<number>
  /** Segundos desde el último golpe encajado y su fuerza. */
  readonly uDesde: IUniform<number>
  readonly uFuerza: IUniform<number>
  /** Punto del escudo donde entró el golpe, visto desde el centro. */
  readonly uPunto: IUniform<Vector3>
  readonly uCaida: IUniform<number>
  /** 1 normal; menos con destellos reducidos. */
  readonly uBrillo: IUniform<number>
  /** Alto del lienzo en píxeles: de él sale el tamaño de cada chispa. */
  readonly uAlto: IUniform<number>
}

export const createEnergyUniforms = (): EnergyUniforms => ({
  uTinte: { value: new Color('#ff702c') }, uTiempo: { value: 0 }, uDano: { value: 0 }, uAgonia: { value: 0 },
  uDesde: { value: 99 }, uFuerza: { value: 0 }, uPunto: { value: new Vector3(0, 0.4, 1) }, uCaida: { value: -1 },
  uBrillo: { value: 1 }, uAlto: { value: 800 },
})

const CARGA = NEXUS_CHARGE.toFixed(2)
const CORAZON = NEXUS_HEART.toFixed(2)
/** Hollín y luz en la misma pasada: el color se suma y el alfa oscurece lo que hay debajo. */
const soot = { transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, premultipliedAlpha: true } as const
const FINISH = '#include <tonemapping_fragment>\n#include <colorspace_fragment>'
const UV = 'varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }'
const NOISE = /* glsl */`
  vec2 azar2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
  float ruido2(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(azar2(i).x, azar2(i + vec2(1, 0)).x, f.x), mix(azar2(i + vec2(0, 1)).x, azar2(i + vec2(1, 1)).x, f.x), f.y);
  }
`

/** Medidas del plano del suelo, en unidades de mundo. */
export const GROUND_SIZE = [6.4, 4.6] as const

/** Suelo alrededor del Nexo: grietas que crecen con el daño, onda de cada golpe y cráter al caer. */
export const createGroundMaterial = (uniforms: EnergyUniforms): ShaderMaterial => new ShaderMaterial({
  name: 'nexo-suelo', uniforms, ...soot, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  vertexShader: UV,
  fragmentShader: /* glsl */`
    varying vec2 vUv;
    uniform vec3 uTinte;
    uniform float uTiempo, uDano, uAgonia, uDesde, uFuerza, uCaida, uBrillo;
    ${NOISE}
    // Distancia al borde entre celdas: la red por la que se rompe la losa.
    float grietas(vec2 p) {
      vec2 n = floor(p), f = fract(p), mg = vec2(0.0), mr = vec2(0.0); float md = 8.0;
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(i, j), o = azar2(n + g), r = g + o - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; } }
      md = 8.0;
      for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 g = mg + vec2(i, j), o = azar2(n + g), r = g + o - f; if (dot(mr - r, mr - r) > 0.00001) md = min(md, dot(0.5 * (mr + r), normalize(r - mr))); }
      return md;
    }
    void main() {
      vec2 p = (vUv - 0.5) * vec2(${GROUND_SIZE[0].toFixed(1)}, ${GROUND_SIZE[1].toFixed(1)});
      float e = length(p / vec2(1.18, 0.80));
      float caido = step(${CARGA}, uCaida);
      float tras = max(0.0, uCaida - ${CARGA});
      vec2 torcido = p + (vec2(ruido2(p * 3.1), ruido2(p * 3.1 + 7.0)) - 0.5) * 0.34;
      float alcance = 0.9 + smoothstep(0.12, 1.0, uDano) * 1.15 + caido * min(1.0, tras * 9.0) * 0.9 + (ruido2(p * 1.7 + 3.0) - 0.5) * 0.5;
      float borde = grietas(torcido * 1.75);
      float cuerpo = smoothstep(alcance, alcance - 0.55, e) * step(0.12, uDano);
      float ancho = mix(0.012, 0.05, cuerpo) * (0.6 + uDano * 0.7);
      float raja = smoothstep(ancho, ancho * 0.3, borde) * cuerpo;
      float halo = smoothstep(0.24, 0.0, borde) * cuerpo;
      float ola = 0.65 + 0.35 * sin(uTiempo * 2.1 - e * 5.0);
      float vivo = caido > 0.5 ? 0.22 + 2.2 * exp(-tras * 1.25) : 0.75 + uAgonia * 0.5;
      vec3 luz = uTinte * (raja * 1.1 + halo * halo * 0.30) * ola * vivo * (0.35 + uDano * 0.75);
      // Hollín: poco mientras aguanta, un cráter cuando revienta.
      float mancha = smoothstep(1.9, 0.7, e + (ruido2(p * 2.6) - 0.5) * 0.9);
      float negro = max(raja * 0.85, mancha * (uDano * uDano * 0.42 + caido * min(1.0, tras * 5.0) * 0.5));
      // Onda del golpe a ras de suelo, con el frente mordido.
      float corre = 0.85 + uDesde * 3.6;
      float grosor = 0.10 + uDesde * 0.32;
      float frente = smoothstep(grosor, 0.0, abs(e - corre + (ruido2(p * 5.0) - 0.5) * 0.22)) * exp(-uDesde * 4.2) * step(uDesde, 1.2);
      luz += uTinte * frente * uFuerza * 1.5 * uBrillo;
      negro = max(negro, frente * uFuerza * 0.25);
      // Al cargar, el suelo se ilumina hacia el centro.
      float carga = clamp(uCaida / ${CARGA}, 0.0, 1.0) * (1.0 - caido);
      luz += uTinte * carga * carga * smoothstep(2.6, 0.9, e) * (0.45 + 0.55 * smoothstep(-0.2, 1.0, sin(e * 8.0 + uCaida * 24.0))) * 0.42;
      float lados = smoothstep(0.5, 0.36, abs(vUv.x - 0.5)) * smoothstep(0.5, 0.36, abs(vUv.y - 0.5));
      gl_FragColor = vec4(luz * lados, clamp(negro, 0.0, 0.9) * lados);
      ${FINISH}
    }`,
})

/** Escudo: solo se ve al recibir. La onda nace donde entró el golpe y enciende el panal a su paso. */
export const createShieldMaterial = (uniforms: EnergyUniforms): ShaderMaterial => new ShaderMaterial({
  name: 'nexo-escudo', uniforms, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
  vertexShader: /* glsl */`
    varying vec3 vP, vN, vV;
    void main() {
      vP = normalize(position); vec4 m = modelViewMatrix * vec4(position, 1.0);
      vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m;
    }`,
  fragmentShader: /* glsl */`
    varying vec3 vP, vN, vV;
    uniform vec3 uTinte, uPunto;
    uniform float uDesde, uFuerza, uDano, uBrillo;
    ${NOISE}
    float panal(vec2 p) {
      const vec2 s = vec2(1.0, 1.7320508);
      vec4 c = floor(vec4(p, p - vec2(0.5, 1.0)) / s.xyxy) + 0.5;
      vec4 h = vec4(p - c.xy * s, p - (c.zw + 0.5) * s);
      vec2 q = abs(dot(h.xy, h.xy) < dot(h.zw, h.zw) ? h.xy : h.zw);
      return max(dot(q, s * 0.5), q.x);
    }
    void main() {
      float arco = acos(clamp(dot(vP, normalize(uPunto)), -1.0, 1.0));
      float corre = uDesde * 4.6;
      float apaga = exp(-uDesde * 3.4);
      float frente = smoothstep(0.42, 0.0, abs(arco - corre)) * apaga;
      float punto = exp(-arco * arco * 9.0) * exp(-uDesde * 7.0);
      float canto = pow(1.0 - abs(dot(vN, vV)), 2.2);
      // El panal se dibuja alrededor del punto golpeado: así no se estira en ningún polo visible.
      vec3 centro = normalize(uPunto);
      vec3 lado = normalize(cross(vec3(0.0, 1.0, 0.001), centro));
      vec2 rumbo = vec2(dot(vP, lado), dot(vP, cross(centro, lado)));
      vec2 mapa = rumbo / max(0.0001, length(rumbo)) * arco * 5.6;
      float celda = smoothstep(0.40, 0.5, panal(mapa));
      float brillo = frente * (0.16 + celda * 0.95) + punto * 1.2 + canto * apaga * 0.55;
      // Cuanto menos Vida, más agujereado llega el escudo.
      float roto = ruido2(vP.xy * 4.2 + vP.z * 3.0);
      brillo *= mix(1.0, smoothstep(0.25, 0.6, roto), smoothstep(0.2, 0.9, uDano)) * smoothstep(-0.12, 0.1, vP.y);
      gl_FragColor = vec4((uTinte + vec3(1.0) * (punto + frente * celda) * 0.35) * brillo * uFuerza * uBrillo, 1.0);
      ${FINISH}
    }`,
})

/** Onda del derrumbe: barre el tablero entero una vez. */
export const createBlastMaterial = (uniforms: EnergyUniforms): ShaderMaterial => new ShaderMaterial({
  name: 'nexo-onda', uniforms, ...soot, depthTest: true, vertexShader: UV,
  fragmentShader: /* glsl */`
    varying vec2 vUv;
    uniform vec3 uTinte;
    uniform float uCaida, uBrillo;
    ${NOISE}
    void main() {
      vec2 p = (vUv - 0.5) * 2.0; float r = length(p); float t = max(0.0, uCaida - ${CARGA});
      float radio = 1.0 - exp(-t * 2.6); float fuerza = exp(-t * 2.4) * step(${CARGA}, uCaida);
      float rayo = ruido2(vec2(atan(p.y, p.x) * 6.0, r * 2.0 - t * 3.0));
      float frente = smoothstep(0.05, 0.0, abs(r - radio * 0.96)) + smoothstep(0.30, 0.0, radio * 0.96 - r) * step(r, radio * 0.96) * 0.35 * rayo;
      frente *= smoothstep(1.0, 0.82, r);
      gl_FragColor = vec4((uTinte * 1.4 + 0.25) * frente * fuerza * uBrillo, frente * fuerza * 0.35);
      ${FINISH}
    }`,
})

/** Haz que sale del corazón cuando revienta: sube, se abre y se corta. */
export const createBeamMaterial = (uniforms: EnergyUniforms): ShaderMaterial => new ShaderMaterial({
  name: 'nexo-haz', uniforms, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
  vertexShader: /* glsl */`
    varying vec2 vUv; uniform float uCaida;
    void main() {
      vUv = uv; float t = max(0.0, uCaida - ${CARGA});
      // Siempre de cara a la cámara, girando solo en vertical.
      vec4 pie = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      vec3 eje = normalize((modelViewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
      vec3 lado = normalize(cross(eje, normalize(-pie.xyz)));
      float ancho = 0.45 + 1.5 * exp(-t * 5.0) + t * 0.5;
      gl_Position = projectionMatrix * vec4(pie.xyz + eje * position.y + lado * position.x * ancho, 1.0);
    }`,
  fragmentShader: /* glsl */`
    varying vec2 vUv; uniform vec3 uTinte; uniform float uCaida, uBrillo;
    ${NOISE}
    void main() {
      float t = max(0.0, uCaida - ${CARGA}); float x = abs(vUv.x - 0.5) * 2.0;
      float vida = step(${CARGA}, uCaida) * exp(-t * 2.5);
      float sube = smoothstep(0.0, 0.08, t * 1.6 - vUv.y * 0.35);
      float fibra = 0.55 + 0.75 * ruido2(vec2(vUv.x * 9.0, vUv.y * 5.0 - t * 9.0));
      float cuerpo = pow(max(0.0, 1.0 - x), 1.6) * fibra + pow(max(0.0, 1.0 - x * 2.6), 2.0) * 1.5;
      // Se corta en jirones antes de apagarse.
      cuerpo *= smoothstep(t * 0.75 - 0.25, t * 0.75, ruido2(vec2(3.0, vUv.y * 11.0 - t * 4.0)) + 0.12);
      gl_FragColor = vec4(mix(uTinte, vec3(1.0), pow(max(0.0, 1.0 - x), 5.0) * 0.6) * cuerpo * sube * vida * (1.0 - vUv.y) * 1.8 * uBrillo, 1.0);
      ${FINISH}
    }`,
})

const SMOKE = 26
const EMBERS = 44
const BURST = 110
const FLASH = 1
export const NEXUS_PARTICLES = SMOKE + EMBERS + BURST + FLASH

/** Clase 0 humo · 1 ascuas · 2 chispas del golpe y del estallido · 3 fogonazo. */
export const createParticleGeometry = (): BufferGeometry => {
  const seed = new Float32Array(NEXUS_PARTICLES * 4)
  const kind = new Float32Array(NEXUS_PARTICLES)
  const chance = (index: number, salt: number) => { const x = Math.sin((index + 1) * salt) * 43758.5453; return x - Math.floor(x) }
  for (let index = 0; index < NEXUS_PARTICLES; index += 1) {
    kind[index] = index < SMOKE ? 0 : index < SMOKE + EMBERS ? 1 : index < SMOKE + EMBERS + BURST ? 2 : 3
    seed.set([chance(index, 12.9898), chance(index, 78.233), chance(index, 37.719), chance(index, 5.317)], index * 4)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(NEXUS_PARTICLES * 3), 3))
  geometry.setAttribute('aSemilla', new BufferAttribute(seed, 4))
  geometry.setAttribute('aClase', new BufferAttribute(kind, 1))
  return geometry
}

/** Humo, ascuas, chispas y fogonazo en una sola llamada de dibujo; todo se calcula en la gráfica. */
export const createParticleMaterial = (uniforms: EnergyUniforms): ShaderMaterial => new ShaderMaterial({
  name: 'nexo-chispas', uniforms, ...soot,
  vertexShader: /* glsl */`
    attribute vec4 aSemilla; attribute float aClase;
    uniform float uTiempo, uDano, uAgonia, uDesde, uFuerza, uCaida, uAlto, uBrillo;
    uniform vec3 uPunto;
    varying float vClase, vVida, vCalor, vGiro;
    void main() {
      vClase = aClase; vVida = 0.0; vCalor = 1.0; vGiro = aSemilla.x * 6.28 + uTiempo * (aSemilla.y - 0.5) * 1.4;
      vec3 p = vec3(0.0); float tam = 0.0;
      float a = aSemilla.x * 6.28318; float caido = step(${CARGA}, uCaida); float t = max(0.0, uCaida - ${CARGA});
      if (aClase < 0.5) {
        // Humo: sale por las grietas a partir de media Vida; al caer, la polvareda.
        float k = fract(uTiempo * (0.16 + aSemilla.z * 0.12) + aSemilla.w);
        float r = mix(0.25, 0.85, aSemilla.y);
        p = vec3(cos(a) * r + sin(uTiempo * 0.6 + a) * 0.12 * k, 0.45 + k * 2.0, sin(a) * r * 0.65);
        tam = 0.38 + k * 0.85;
        vVida = sin(k * 3.14159) * 0.36 * smoothstep(0.42, 0.95, uDano + (aSemilla.z - 0.5) * 0.25);
        if (uCaida >= 0.0) {
          float s = 1.0 - exp(-t * 2.2);
          p = vec3(cos(a) * (0.4 + s * (1.3 + aSemilla.y * 1.5)), 0.25 + s * (0.25 + aSemilla.z * 0.9) + t * 0.10, sin(a) * (0.3 + s * (0.8 + aSemilla.y)));
          tam = 0.7 + s * 1.5;
          vVida = caido * min(1.0, t * 7.0) * exp(-t * 0.62) * 0.62;
        }
        vCalor = caido * exp(-t * 3.2);
      } else if (aClase < 1.5) {
        // Ascuas: escapan del corazón cuando el cristal ya no cierra. Tras la caída quedan unas pocas.
        float k = fract(uTiempo * (0.22 + aSemilla.z * 0.3) + aSemilla.w);
        float r = mix(0.1, 0.62, aSemilla.y);
        float alto = caido > 0.5 ? 0.1 : mix(0.3, 1.25, aSemilla.z);
        r *= 1.0 + caido * 1.7;
        p = vec3(cos(a + k * 1.8) * r, alto + k * (1.0 + aSemilla.y * 0.8), sin(a + k * 1.8) * r * 0.7);
        tam = 0.055 * (1.0 - k * 0.6) * (0.7 + aSemilla.x);
        float hay = step(aSemilla.w, 0.06 + smoothstep(0.1, 1.0, uDano) * 0.94);
        vVida = sin(k * 3.14159) * hay * (caido > 0.5 ? exp(-t * 0.16) * step(aSemilla.x, 0.45) : 1.0);
      } else if (aClase < 2.5) {
        if (uCaida < 0.0) {
          // Esquirlas del golpe: salen del punto de entrada, hacia fuera y hacia arriba.
          float v = uDesde * mix(1.0, 1.7, aSemilla.w);
          vec3 fuera = normalize(uPunto + (aSemilla.xyz - 0.5) * vec3(1.9, 1.7, 1.9));
          p = vec3(0.0, 0.8, 0.0) + uPunto * vec3(0.95, 0.8, 0.8) + fuera * (1.0 - exp(-v * 3.6)) * mix(0.5, 1.75, aSemilla.y) - vec3(0.0, v * v * 1.7, 0.0);
          p.y = max(p.y, 0.05);
          tam = mix(0.045, 0.13, aSemilla.z * aSemilla.z) * (1.0 - min(1.0, v * 0.85));
          vVida = step(aSemilla.x, uFuerza * 0.72) * step(v, 1.15) * exp(-v * 1.7) * 1.5;
        } else if (caido < 0.5) {
          // Carga: todo lo que hay alrededor es tragado por el corazón, en espiral.
          float k = clamp(uCaida / ${CARGA} * 1.35 - aSemilla.w * 0.35, 0.0, 1.0); float q = k * k;
          float r = mix(2.7, 0.05, q) * (0.6 + aSemilla.y * 0.6); float g = a + q * 4.4;
          p = vec3(cos(g) * r, mix(aSemilla.z * 2.6, ${CORAZON}, q), sin(g) * r * 0.8);
          tam = 0.05 + 0.09 * q; vVida = smoothstep(0.0, 0.2, k) * (1.0 - smoothstep(0.94, 1.0, k)) * 1.3;
        } else {
          float s = 1.0 - exp(-t * 2.5); float sub = aSemilla.z * 2.0 - 0.55;
          vec3 fuera = normalize(vec3(cos(a), sub, sin(a) * 0.85));
          p = vec3(0.0, ${CORAZON} - 0.2, 0.0) + fuera * s * mix(1.4, 4.6, aSemilla.y) - vec3(0.0, t * t * 1.5, 0.0);
          p.y = max(p.y, 0.05);
          tam = mix(0.07, 0.20, aSemilla.w * aSemilla.w) * (1.0 - smoothstep(0.6, 2.2, t)); vVida = exp(-t * 1.15) * 1.7;
        }
      } else {
        // Fogonazo: pequeño con cada golpe, enorme al reventar.
        if (uCaida < 0.0) { p = vec3(0.0, 0.8, 0.0) + uPunto * vec3(1.0, 0.85, 0.85); tam = (0.7 + uFuerza * 0.9) * (0.6 + uDesde * 3.0); vVida = exp(-uDesde * 15.0) * uFuerza * uBrillo * 0.7; }
        else if (caido < 0.5) { float k = uCaida / ${CARGA}; p = vec3(0.0, ${CORAZON}, 0.0); tam = 0.8 + k * 1.3; vVida = k * k * 0.55 * uBrillo; }
        else { p = vec3(0.0, ${CORAZON} - 0.2, 0.0); tam = 3.4 + (1.0 - exp(-t * 8.0)) * 4.4; vVida = exp(-t * 4.6) * 1.6 * uBrillo; }
      }
      vec4 m = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * m;
      gl_PointSize = vVida > 0.003 ? tam * uAlto * projectionMatrix[1][1] * 0.5 / max(0.1, -m.z) : 0.0;
      if (vVida <= 0.003) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    }`,
  fragmentShader: /* glsl */`
    varying float vClase, vVida, vCalor, vGiro;
    uniform vec3 uTinte;
    ${NOISE}
    void main() {
      vec2 q = gl_PointCoord - 0.5; float d = length(q) * 2.0; if (d > 1.0) discard;
      if (vClase < 0.5) {
        vec2 g = vec2(q.x * cos(vGiro) - q.y * sin(vGiro), q.x * sin(vGiro) + q.y * cos(vGiro));
        float bola = smoothstep(1.0, 0.15, d + (ruido2(g * 5.0 + vGiro) - 0.5) * 0.7) * vVida;
        gl_FragColor = vec4((vec3(0.055, 0.05, 0.052) + uTinte * (vCalor * 0.40 + 0.02)) * bola, bola);
      } else if (vClase < 2.5) {
        // Esquirla: un rombo que gira, con el centro al blanco.
        vec2 g = vec2(q.x * cos(vGiro) - q.y * sin(vGiro), q.x * sin(vGiro) + q.y * cos(vGiro));
        float rombo = 1.0 - smoothstep(0.10, 0.34, abs(g.x) * 1.9 + abs(g.y));
        float halo = (1.0 - d) * (1.0 - d) * 0.45;
        gl_FragColor = vec4((uTinte * (rombo * 1.3 + halo) + rombo * rombo * 0.55) * vVida, 0.0);
      } else {
        float f = 1.0 - d; float raya = max(0.0, 1.0 - abs(q.y) * 26.0) * f + max(0.0, 1.0 - abs(q.x) * 34.0) * f * 0.5;
        gl_FragColor = vec4((uTinte * (f * f * 1.1 + raya * 0.8) + pow(f, 5.0) * 1.5) * vVida, 0.0);
      }
      ${FINISH}
    }`,
})
