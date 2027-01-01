import { BLOW_DUST, BLOW_LOOK, BLOW_MARK, BLOW_TOOLS, SPIRIT_RIBBON } from './blowShaders'
import type { ElementKind, StrikeMatter } from './elements'
import { PEOPLE_STRIKE, PEOPLE_TOOLS } from './peopleShaders'
import type { FactionId } from '../game'

/**
 * La materia de cada elemento. Son tres dibujos por golpe —la cinta que viaja,
 * las partículas que suelta y la marca que deja en la casilla— para que salga
 * igual de barato un rayo que una nube de esporas. Cada elemento compila su
 * propio programa (ver `elementWarmup`): uno solo con catorce ramas tardaba en
 * prepararse aunque en la partida solo hubiese fuego.
 */

/**
 * Momento de la salida y del golpe dentro del suceso, de 0 a 1. Los programas
 * lo llevan escrito; quien necesite golpear antes (una embestida cuerpo a
 * cuerpo) estira el reloj por fuera con `strikeClock`.
 */
export const LAUNCH = 0.12
export const HIT = 0.56
export const strikeClock = (progress: number, hitAt: number): number => progress <= hitAt
  ? (progress / Math.max(0.001, hitAt)) * HIT
  : HIT + ((progress - hitAt) / Math.max(0.001, 1 - hitAt)) * (1 - HIT)

interface ElementLook {
  /** Cuerpo oscuro, color propio y luz más viva. */
  readonly ink: string; readonly mid: string; readonly hot: string
  /** Media anchura de la cinta, en casillas. */
  readonly width: number
  /** Altura de la curva entre quien lanza y quien recibe. */
  readonly arc: number
  /** Partículas: tamaño, alcance del estallido, caída (negativa: sube) y giro. */
  readonly grain: number; readonly reach: number; readonly fall: number; readonly spin: number
  /** Parte de las motas que se suelta por el camino (máximo 0,4): con demasiadas no se ve lo que viaja. */
  readonly shed: number
  /** Parte de las motas que salta al golpear (1 si no se dice): con todas, una cornada es una pedrea. */
  readonly crowd?: number
}

export const ELEMENT_LOOK: Readonly<Record<StrikeMatter, ElementLook>> = {
  ...BLOW_LOOK,
  lightning: { ink: '#0b1a5e', mid: '#5aa2ff', hot: '#f3fbff', width: 0.95, arc: 1.3, grain: 0.13, reach: 1.15, fall: 1.1, spin: 0, shed: 0.12 },
  fire: { ink: '#8c1604', mid: '#ff6a12', hot: '#ffe9a0', width: 0.55, arc: 1.5, grain: 0.15, reach: 0.95, fall: -0.75, spin: 2, shed: 0.4 },
  frost: { ink: '#14538f', mid: '#7ed6ff', hot: '#f4feff', width: 0.5, arc: 1.15, grain: 0.17, reach: 0.95, fall: 0.5, spin: 3, shed: 0.12, crowd: 0.5 },
  water: { ink: '#08426f', mid: '#1f9fd6', hot: '#e8fbff', width: 0.5, arc: 1.65, grain: 0.14, reach: 1, fall: 2.1, spin: 0, shed: 0.3 },
  poison: { ink: '#1d3a08', mid: '#7ecb12', hot: '#eaff8c', width: 0.5, arc: 1.75, grain: 0.17, reach: 0.75, fall: -0.45, spin: 0, shed: 0.18, crowd: 0.65 },
  light: { ink: '#7a4a08', mid: '#ffc94a', hot: '#fffbe6', width: 0.5, arc: 1.1, grain: 0.2, reach: 0.9, fall: -0.6, spin: 1, shed: 0.3, crowd: 0.7 },
  shadow: { ink: '#0d0418', mid: '#7a2bd6', hot: '#e4b2ff', width: 0.6, arc: 1.35, grain: 0.24, reach: 0.8, fall: -0.35, spin: 1, shed: 0.25, crowd: 0.75 },
  arcane: { ink: '#21157a', mid: '#6f74ff', hot: '#eaf0ff', width: 0.6, arc: 1.4, grain: 0.2, reach: 0.95, fall: -0.3, spin: 2, shed: 0.12, crowd: 0.55 },
  sand: { ink: '#6d4718', mid: '#d79f4c', hot: '#fff0c2', width: 0.7, arc: 1.15, grain: 0.07, reach: 1.15, fall: 0.9, spin: 0, shed: 0.4 },
  wind: { ink: '#3d6b78', mid: '#bfe9ee', hot: '#ffffff', width: 0.75, arc: 1.2, grain: 0.2, reach: 1.1, fall: -0.5, spin: 4, shed: 0.06, crowd: 0.45 },
  nature: { ink: '#173d10', mid: '#55ad33', hot: '#d6ff94', width: 0.5, arc: 1.2, grain: 0.19, reach: 0.9, fall: 0.7, spin: 4, shed: 0.2, crowd: 0.7 },
  song: { ink: '#6b2350', mid: '#ff8fc4', hot: '#fff3de', width: 0.8, arc: 1.2, grain: 0.25, reach: 0.9, fall: -0.9, spin: 0.6, shed: 0.14, crowd: 0.6 },
  spore: { ink: '#3c2d6e', mid: '#79dfc0', hot: '#f5ffe4', width: 0.65, arc: 1.5, grain: 0.15, reach: 0.95, fall: -0.4, spin: 1, shed: 0.3 },
  smoke: { ink: '#201f26', mid: '#85818c', hot: '#dedad4', width: 0.7, arc: 1.35, grain: 0.42, reach: 0.8, fall: -0.7, spin: 1, shed: 0.4 },
}

const COMMON = /* glsl */ `
  #define PI 3.14159265
  #define LAUNCH ${LAUNCH.toFixed(3)}
  #define HIT ${HIT.toFixed(3)}
  uniform float progress, time, seed, heavy, veil, power, strength, wall;
  float hash(float n) { return fract(sin(n * 127.1 + 3.7) * 43758.5453); }
  float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash2(i), hash2(i + vec2(1., 0.)), f.x), mix(hash2(i + vec2(0., 1.)), hash2(i + vec2(1., 1.)), f.x), f.y);
  }
  float fbm(vec2 p) { return noise(p) * .52 + noise(p * 2.1 + 7.) * .28 + noise(p * 4.3 + 19.) * .2; }
  // Quebrado y no curvo: con ruido suave un rayo parece una serpentina.
  ${BLOW_TOOLS}
  float jag(float x, float k) { float i = floor(x); return mix(hash(i + k * 17.3), hash(i + 1. + k * 17.3), x - i) - .5; }
  // Ruido que da la vuelta entera: con el ángulo a pelo se veía la costura a la izquierda de la marca.
  float around(float g, float f, float z) { return noise(vec2(cos(g), sin(g)) * f + z); }
  // Caras de cristal: distancia a la junta, azar de la cara.
  vec2 shards(vec2 q) {
    vec2 n = floor(q), u = fract(q); float d1 = 9., d2 = 9., id = 0.;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 o = vec2(float(i), float(j)), c = o + vec2(hash2(n + o), hash2(n + o + 31.)) - u; float d = dot(c, c);
      if (d < d1) { d2 = d1; d1 = d; id = hash2(n + o + 7.); } else if (d < d2) d2 = d;
    }
    return vec2(sqrt(d2) - sqrt(d1), id);
  }
  // Regueros que bajan por la carta cuando está de pie, con su gota al final.
  float drips(vec2 p, float t, float n, float from) {
    float c = floor(p.x * n), x = fract(p.x * n) - .5, h = hash(c + seed * 13.), top = from + (h - .5) * .22;
    float end = top - (.22 + h * .78) * sqrt(clamp(t * 1.7 - h * .2, 0., 1.)), w = .13 + .10 * smoothstep(top, end, p.y);
    float stem = smoothstep(w, w - .09, abs(x)) * step(end, p.y) * step(p.y, top);
    // Solo sobre la carta: fuera de ella caían del aire.
    return max(stem, smoothstep(.27, .17, length(vec2(x, (p.y - end) * n)))) * step(.34, h) * wall * step(.01, t) * step(abs(c + .5) / n, .40);
  }
`

/** El color va en luz propia (\`glow\`) y en cuerpo (\`solid\` con \`a\`): sin cuerpo, ni el humo ni la sombra se ven sobre un suelo claro. */
const OUTPUT = /* glsl */ `
    a = clamp(a, 0., 1.);
    vec3 lit_ = linearToOutputTexel(vec4(max(glow, 0.), 1.)).rgb * power;
    // La luz también tapa algo de lo que hay detrás: solo sumando, sobre una carta clara cualquier color acababa en blanco.
    float cover_ = min(1., max(lit_.r, max(lit_.g, lit_.b))) * veil;
    gl_FragColor = vec4(linearToOutputTexel(vec4(solid, 1.)).rgb * a + lit_, a + (1. - a) * cover_);
`

export const ribbonVertex = /* glsl */ `
  attribute vec2 band;
  uniform vec3 p0, p1, p2;
  uniform float halfWidth, flare;
  varying vec2 vBand, vFlow;
  void main() {
    float t = band.x, u = 1. - t;
    vec3 at = u * u * p0 + 2. * u * t * p1 + t * t * p2;
    vec3 along = u * (p1 - p0) + t * (p2 - p1);
    vec4 view = modelViewMatrix * vec4(at, 1.);
    vec3 turn = (modelViewMatrix * vec4(along, 0.)).xyz;
    // Perpendicular en pantalla: la cinta mira siempre a la cámara y no se ve de canto.
    vec2 flow = turn.xy * -view.z + view.xy * turn.z;
    vFlow = normalize(flow + 1e-5);
    vec2 side = vec2(-vFlow.y, vFlow.x);
    view.xy += side * band.y * halfWidth * mix(1., flare, t) * (flare > 1. ? 1. : 1. - .55 * smoothstep(.72, 1., t));
    vBand = band;
    gl_Position = projectionMatrix * view;
  }
`

/**
 * Cuerpo de cada cinta. `vFlow` es el rumbo en pantalla. Disponibles: \`s\` distancia desde quien lanza, \`b\`
 * distancia por detrás de la cabeza, \`y\` distancia al eje (todo en casillas),
 * \`go\` viaje 0–1, \`gone\` tiempo desde el golpe 0–1 y \`body(R,T)\`, que vale 1
 * en el eje del proyectil y 0 en su borde.
 */
type Travelling = ElementKind | 'spirit'
const RIBBON: Readonly<Record<Travelling, string>> = {
  spirit: SPIRIT_RIBBON,
  lightning: /* glsl */ `
    float beat = floor(time * 16.) + seed * 31.;
    float reach = smoothstep(LAUNCH, LAUNCH + .14, progress) * (len + .4);
    float pin = smoothstep(0., .55, s) * smoothstep(0., .55, len - s);
    #define PATH(q) ((jag((q) * 1.7, beat) * .74 + jag((q) * 5.3, beat + 3.) * .30 + jag((q) * 13., beat + 9.) * .10) * pin)
    float off = PATH(s);
    float slope = (PATH(s + .03) - off) / .03;
    float d = abs(y - off) / sqrt(1. + slope * slope);
    float core = smoothstep(.055 + heavy * .03, .012, d);
    float halo = .030 / (d + .030);
    for (int i = 0; i < 5; i++) {
      float k = float(i), from = (k + .2 + hash(k + beat) * .7) / 5.4 * len;
      float l = s - from, reachB = .5 + hash(k * 3. + beat) * .9;
      if (l < 0. || l > reachB) continue;
      float aim = hash(k * 7. + beat) > .5 ? 1. : -1.;
      float yb = PATH(from) + aim * l * (.35 + hash(k + 11.) * .55) + jag(l * 9., beat + k) * .16;
      float db = abs(y - yb), thin = 1. - l / reachB;
      core = max(core, smoothstep(.034, .006, db) * thin * .85);
      halo += .012 / (db + .022) * thin;
    }
    // Tres descargas seguidas, como un rayo de verdad, y no una luz fija.
    float pulse = 0.;
    for (int i = 0; i < 3; i++) { float at = progress - (LAUNCH + .12 + float(i) * .19); pulse += step(0., at) * exp(-at * 10.); }
    float env = step(s, reach) * (1. - smoothstep(.70, .92, progress)) * (.34 + .9 * min(1., pulse)) * (.8 + .2 * hash(beat));
    halo *= pow(1. - abs(v), 1.5);
    solid = mix(ink, hot, core);
    a = (core * .95 + halo * .42) * env;
    glow = (hot * core * 1.7 + mid * halo * 1.05) * env;`,
  fire: /* glsl */ `
    float R = .20 + heavy * .08;
    float n = fbm(vec2(b * 3.2 - time * 6.5, y * 6. + seed * 9.));
    float f = body(R, 1.9) + (n - .52) * (1.35 - .4 * step(b, .1));
    f = clamp(f, 0., 1.);
    float flame = smoothstep(.02, .55, f);
    solid = mix(ink, mid, smoothstep(.15, .6, f));
    a = flame * .9;
    glow = mid * flame * flame * .75 + hot * pow(f, 3.) * 1.25;`,
  frost: /* glsl */ `
    // Una lanza de hielo con dos caras; detrás, aliento helado.
    float lanceL = 1.25, w = (.19 + heavy * .05) * (b < .22 ? clamp(b / .22, 0., 1.) : clamp(1. - (b - .22) / (lanceL - .22), 0., 1.));
    float inside = b > 0. && mode < 1.5 ? smoothstep(0., .02, w - abs(y)) : 0.;
    float facet = y > w * .15 ? .95 : .45 + .25 * step(.5, fract(b * 5. + y * 4.));
    float mist = clamp(body(.26, 2.1) + (fbm(vec2(b * 2.2 - time * 2., y * 5.)) - .5) * 1.5, 0., 1.);
    float glint = step(.93, hash2(floor(vec2(s * 26., y * 26.)) + floor(time * 9.))) * mist;
    solid = mix(mix(ink, mid, .75), mix(ink, mix(mid, hot, .55), facet), inside);
    a = max(mist * .30, inside * .97);
    glow = mid * mist * .16 + hot * glint * .9 + hot * inside * (.02 + .55 * smoothstep(.02, 0., abs(y - w * .15)));
    a *= leave; glow *= leave;`,
  water: /* glsl */ `
    float sway = sin(b * 6. - time * 10.) * .055 * clamp(b, 0., 1.);
    y += sway;
    float R = .19 + heavy * .07;
    float e = body(R, 2.3) + (noise(vec2(b * 5. - time * 7., y * 8.)) - .5) * .55;
    float mass = smoothstep(.02, .14, e);
    float foam = mass * smoothstep(.38, .05, e) + mass * smoothstep(.74, .86, noise(vec2(b * 9. - time * 12., y * 20.)));
    float shine = smoothstep(.06, .0, abs(y + R * .38 + sin(b * 9. - time * 8.) * .02)) * mass;
    solid = mix(mix(ink, mid, .35 + .65 * clamp(e, 0., 1.)), hot, clamp(foam * .85, 0., 1.));
    a = mass * .93;
    glow = hot * (shine * .55 + foam * .2) + mid * mass * .12;`,
  poison: /* glsl */ `
    // Goterones que se estiran y se pegan unos a otros.
    float field = 0., eye = 0.;
    for (int i = 0; i < 6; i++) {
      float k = float(i), r = (.17 + heavy * .05) * (1. - k * .12);
      vec2 c = vec2(k * .27 + sin(time * 5. + k * 2.) * .05, sin(time * 6. + k * 1.9) * .06 * k * .6);
      vec2 q = vec2(b - .1, y) - c;
      field += r * r / (dot(q, q) + .004);
      eye = max(eye, smoothstep(r * .32, r * .18, length(q - vec2(-r * .3, r * .35))));
    }
    if (mode > 1.5) field = .6 + body(.3, 2.) * 2.2 + (fbm(vec2(s * 4. - time * 7., y * 7.)) - .5) * 2.2;
    float mass = smoothstep(.92, 1.08, field) * leave;
    float rim = mass * smoothstep(1.75, 1.05, field);
    solid = mix(mid, ink, rim * .85);
    a = mass * .95;
    glow = (hot * eye * .8 + mid * .22 * (1. - rim)) * mass + mid * .16 * smoothstep(.3, 1., field) * leave;`,
  light: /* glsl */ `
    float front = smoothstep(LAUNCH, LAUNCH + .2, progress) * (len + .3);
    float on = smoothstep(0., .35, front - s) * (1. - smoothstep(.62, .96, progress));
    float thin = mix(1., .35, gone);
    float core = exp(-pow(y / (.045 * thin + heavy * .02), 2.));
    float halo = exp(-abs(y) * 9.) * (1. - abs(v));
    float rays = (.5 + .5 * sin(y * 46. + sin(s * .8) * 2.)) * exp(-abs(y) * 6.) * (1. - abs(v));
    float glint = pow(noise(vec2(s * 2.4 - time * 11., 3.)), 5.) * 2.4;
    solid = mix(ink, hot, core);
    a = (core * .8 + halo * .34) * on;
    glow = (hot * core * (1.1 + glint) + mid * (halo * .75 + rays * .34)) * on;`,
  shadow: /* glsl */ `
    float dark = 0., rim = 0.;
    for (int i = 0; i < 4; i++) {
      float k = float(i), env = smoothstep(0., .8, s) * smoothstep(-.1, .7, len - s);
      float yy = sin(s * (1.7 + k * .35) + k * 1.9 - time * (4. + k)) * (.08 + .07 * k) * env;
      float w = (.085 + heavy * .03) * (1. - .14 * k) * clamp(1. - max(b, 0.) / 2.6, 0., 1.) * smoothstep(-.03, .22, b);
      float d = abs(y - yy) - w * (.7 + .6 * noise(vec2(s * 6. - time * 5., k)));
      dark = max(dark, smoothstep(.02, -.01, d) * step(.001, w));
      rim = max(rim, exp(-max(d, 0.) * 22.) * smoothstep(.0, .05, w));
    }
    float haze = clamp(body(.34, 2.4) + (fbm(vec2(b * 2. - time * 3., y * 5.)) - .55) * 1.3, 0., 1.);
    solid = ink;
    a = max(dark * .97, haze * .62) * leave;
    glow = (mid * rim * (1. - dark) * .95 + hot * pow(rim, 6.) * (1. - dark) * .5) * leave;`,
  arcane: /* glsl */ `
    float env = smoothstep(0., .5, s) * smoothstep(-.1, .5, len - s), tail = clamp(1. - b / 2.5, 0., 1.) * smoothstep(-.02, .26, b) * leave;
    float w1 = sin(s * 4.2 - time * 9.) * .24 * env;
    float strand = exp(-abs(y - w1) * 30.) + exp(-abs(y + w1) * 30.);
    // Signos cuadrados que giran ensartados en las dos hebras.
    vec2 q = vec2(fract(b * 1.35) - .5, y) / vec2(1.35, 1.);
    float turn = time * 4. + floor(b * 1.35), c = cos(turn), sn = sin(turn);
    q = mat2(c, -sn, sn, c) * q;
    float sq = max(abs(q.x), abs(q.y));
    float glyph = smoothstep(.022, .004, abs(sq - .135)) + smoothstep(.07, .05, abs(q.x) + abs(q.y));
    float ball = exp(-dot(vec2(b - .08, y), vec2(b - .08, y)) * 62.) * leave;
    solid = ink;
    a = (strand * .55 + glyph * .6) * tail + ball * .5 + exp(-abs(y) * 5.) * tail * .42;
    glow = (mid * strand * .9 + hot * glyph * .9 + mid * exp(-abs(y) * 8.) * .22) * tail + (hot * ball * 1.5);`,
  sand: /* glsl */ `
    float e = body(.36 + heavy * .1, 2.9);
    float streak = noise(vec2(s * 2.6 - time * 13., y * 24.)) * .6 + noise(vec2(s * 6. - time * 19., y * 46.)) * .4;
    float mass = clamp(e * 1.2 + (streak - .5) * 1.7, 0., 1.);
    vec2 bit = vec2((s - time * 7.) * 48., y * 48.);
    float grains = step(.78, hash2(floor(bit))) * smoothstep(.5, .22, length(fract(bit) - .5)) * smoothstep(0., .3, e + .15);
    solid = mix(ink, mid, clamp(streak * 1.5, 0., 1.));
    solid = mix(solid, hot, grains * .8);
    a = max(smoothstep(.08, .6, mass) * .82, grains * .9) * leave;
    glow = hot * grains * .16 * leave;`,
  wind: /* glsl */ `
    float cut = 0.;
    for (int i = 0; i < 4; i++) {
      float k = float(i), at = k * .46, half_ = .46 + heavy * .14 - k * .06;
      float curve = b - at - y * y * (1.9 + k * .4);
      float thick = .085 * (1. - pow(min(1., abs(y) / half_), 2.));
      cut = max(cut, smoothstep(thick, 0., abs(curve)) * step(abs(y), half_) * (1. - k * .2));
    }
    float flow = smoothstep(.80, .97, noise(vec2(s * 1.1 - time * 9., y * 15. + sin(s * 1.6) * 1.2))) * smoothstep(-.1, .3, b) * clamp(1. - b / 3., 0., 1.) * (1. - abs(v));
    float mass = max(cut, flow * .75) * leave;
    if (mode > 1.5) mass = max(mass, smoothstep(.55, .9, noise(vec2(s * 1.4 - time * 11., y * 12.))) * smoothstep(0., .4, body(.4, 2.)));
    solid = mix(ink, hot, smoothstep(.1, .8, mass));
    a = mass * .92;
    glow = mid * mass * .38 + hot * pow(mass, 3.) * .3;`,
  nature: /* glsl */ `
    float front = go * (len + .05), grown = front - s, dry = 1. - smoothstep(.35, 1., gone);
    float env = smoothstep(0., .5, s) * smoothstep(0., .4, len - s);
    float y1 = sin(s * 3.4 + seed) * .11 * env, y2 = -sin(s * 3.4 + seed + .5) * .12 * env;
    float w1 = .052 * clamp(grown * 1.6, 0., 1.) * (1. + heavy * .5), w2 = w1 * .62;
    float stem = smoothstep(w1, w1 - .014, abs(y - y1)) * step(.004, w1);
    float stem2 = smoothstep(w2, w2 - .012, abs(y - y2)) * step(.004, w2);
    float cell = floor(s / .27), side = mod(cell, 2.) * 2. - 1.;
    vec2 q = vec2(s - (cell + .5) * .27, (y - y1) * side);
    float size = clamp((grown - .15) * 2., 0., 1.);
    q = vec2(q.x * .8 - q.y * .6 + .02, q.x * .6 + q.y * .8 - .145 * size);
    float leaf = size < .05 ? 0. : smoothstep(1., .86, length(q / (vec2(.055, .125) * size)) + abs(q.x) * 2.);
    float vein = smoothstep(.012, .002, abs(q.x)) * leaf;
    float lit = smoothstep(-w1, w1, y - y1);
    solid = mix(mix(ink, mid, .25 + lit * .6), mix(ink, mid, .6), stem2 * (1. - stem));
    solid = mix(solid, mix(mid, hot, .25 + .35 * step(0., q.x)), leaf * (1. - stem));
    solid = mix(solid, ink, vein * .5);
    a = max(max(stem, stem2), leaf) * dry * step(0., grown);
    glow = mid * a * .12 + hot * exp(-pow((grown - .05) * 7., 2.)) * exp(-abs(y - y1) * 16.) * .9 * (1. - smoothstep(0., .2, gone));`,
  song: /* glsl */ `
    // Frentes de onda que se abren al avanzar, sobre un pentagrama que vibra.
    float spread = .24 + .5 * clamp(s / max(len, .1), 0., 1.), ring = 0.;
    for (int i = 0; i < 5; i++) {
      float k = float(i), curve = b - k * .36 - y * y * .95;
      ring = max(ring, smoothstep(.062, .016, abs(curve)) * smoothstep(spread, spread * .55, abs(y)) * (1. - k * .15));
    }
    float stave = 0.;
    for (int i = -2; i <= 2; i++) stave += smoothstep(.011, .003, abs(y - float(i) * .075 - sin(s * 3. - time * 12. + float(i) * .3) * .05));
    stave *= smoothstep(0., .3, b) * clamp(1. - b / 2.6, 0., 1.);
    float mass = max(ring, stave * .6) * leave;
    solid = mix(ink, mid, ring);
    a = mass * .7;
    glow = (mid * ring * .75 + hot * (pow(ring, 3.) * .6 + stave * .4)) * leave;`,
  spore: /* glsl */ `
    float e = body(.36 + heavy * .08, 2.5);
    float mist = clamp(e + (fbm(vec2(b * 2. - time * 2., y * 5.)) - .5) * 1.3, 0., 1.);
    float puff = 0., heart = 0.;
    for (int i = 0; i < 2; i++) {
      float scale = i == 0 ? 5. : 9.;
      vec2 g = vec2((s - time * (1.2 + float(i))) * scale, y * scale + float(i) * 3.7), c = floor(g);
      vec2 q = fract(g) - .5 - (vec2(hash2(c), hash2(c + 7.)) - .5) * .5;
      float r = length(q), keep = step(.35, hash2(c + 3.));
      puff = max(puff, smoothstep(.34, .12, r) * keep);
      heart = max(heart, smoothstep(.13, .03, r) * keep);
    }
    puff *= smoothstep(0., .35, e + .1); heart *= smoothstep(0., .35, e + .1);
    solid = mix(ink, mid, puff);
    a = max(mist * .5, puff * .75) * leave;
    glow = (mid * puff * .35 + hot * heart * .95 + mid * mist * .1) * leave;`,
  smoke: /* glsl */ `
    float e = body(.36 + heavy * .1, 2.9);
    float n = fbm(vec2(b * 2.1 - time * 2.6, y * 4.2 + seed * 5.)), n2 = fbm(vec2(b * 4. - time * 4., y * 8. + 9.));
    float mass = smoothstep(.05, .75, e + (n - .48) * 1.8);
    solid = mix(ink, mid, clamp(n2 * 1.5 - .2 + y * .9, 0., 1.));
    solid = mix(solid, hot, smoothstep(.62, .9, n2 + y * .5) * .55);
    a = mass * .9 * leave;`,
}

export const travels = (element: StrikeMatter): element is Travelling => element in RIBBON

const ribbonProgram = (body: string, tools = ''): string => /* glsl */ `
  ${COMMON}
  ${tools}
  uniform vec3 ink, mid, hot;
  uniform float len, halfWidth, flare, mode;
  varying vec2 vBand, vFlow;
  float gS, gB, gY, gV, gGo, gGone;
  float body(float R, float T) {
    if (mode > 1.5) {
      float back = smoothstep(.60, .98, progress) * (len + .6);
      float e = min(gGo * (len + .35) - gS, gS - back + .12 * step(progress, .6));
      return min(1. - abs(gV) * 1.15, e * 1.6) * .95;
    }
    float shut = 1. - smoothstep(0., .4, gGone);
    R *= shut; T *= max(.05, shut);
    float w = gB < 0. ? sqrt(max(0., R * R - gB * gB)) : R * pow(max(0., 1. - gB / T), .7);
    return w < .004 ? -1. : 1. - abs(gY) / w;
  }
  void main() {
    float v = vBand.y, s = vBand.x * len, y = v * halfWidth * mix(1., flare, vBand.x) * (flare > 1. ? 1. : 1. - .55 * smoothstep(.72, 1., vBand.x));
    float go = clamp((progress - LAUNCH) / (HIT - LAUNCH), 0., 1.); go = mix(go, go * go, .35);
    float gone = clamp((progress - HIT) / (1. - HIT), 0., 1.);
    float b = go * len - s;
    float leave = mode > 1.5 ? 1. : 1. - smoothstep(.05, .5, gone);
    gS = s; gB = b; gY = y; gV = v; gGo = go; gGone = gone;
    vec3 solid = ink, glow = vec3(0.); float a = 0.;
    // En su propio bloque: un dibujo que usaba un nombre de aquí fuera dejaba el programa entero sin compilar.
    {
    ${body}
    }
    // Los bordes de la cinta nunca se ven: un corte recto delataría el plano.
    float edge = smoothstep(1., .86, abs(v)) * step(LAUNCH, progress) * smoothstep(0., .16, s + .02) * smoothstep(0., .14, len - s + .02);
    a *= edge; glow *= edge;
    ${OUTPUT}
  }
`
export const ribbonFragment = (element: Travelling): string => ribbonProgram(RIBBON[element])
/** En un aliento el chorro sigue saliendo: la firma corre con él y se apaga por detrás. */
const ALONG = /* glsl */ `
    float uy = vFlow.x < 0. ? -y : y, on = mode > 1.5
      ? smoothstep(0., .12, b) * smoothstep(0., .5, s - smoothstep(.60, .98, progress) * (len + .6) + .2 * step(progress, .6)) * .8
      : smoothstep(-.02, .08, b) * clamp(1. - b / 2.5, 0., 1.) * leave;`
export const peopleRibbonFragment = (people: FactionId): string => ribbonProgram(`
    #define own mid
    #define lit hot
    ${ALONG}
    ${PEOPLE_STRIKE[people].ribbon}`, PEOPLE_TOOLS)

/** Marca en la casilla. \`r\` y \`g\` en casillas desde el centro y ángulo; \`t\` desde el golpe, 0–1. */
const GROUND: Readonly<Record<StrikeMatter, string>> = {
  ...BLOW_MARK,
  lightning: /* glsl */ `
    float beat = floor(time * 14.), f = 0.;
    for (int i = 0; i < 7; i++) {
      float k = float(i), at = (k + hash(k + seed * 5.) * .7) / 7. * 2. * PI, far = .45 + hash(k + 3.) * .5;
      float d = abs(atan(sin(g - at), cos(g - at))) * r - abs(jag(r * 9., k + beat)) * .11;
      f = max(f, smoothstep(.03, .0, abs(d)) * step(r, far) * (1. - r / far));
      f = max(f, .02 / (abs(d) + .03) * step(r, far) * (1. - r / far) * .6);
    }
    float live = (1. - smoothstep(.15, .6, t)) * (.6 + .4 * hash(beat));
    float scorch = smoothstep(.5, .05, r + noise(p * 7.) * .22) * (1. - smoothstep(.55, 1., t));
    solid = ink * .35; a = scorch * .6;
    glow = (mid * f + hot * f * f) * live * 1.2 + mid * ring(r, t * 1.5, .035) * (1. - t) * .8;`,
  fire: /* glsl */ `
    float spread = .28 + .62 * sqrt(t), n = fbm(p * 4.5 - vec2(0., time * 1.6));
    float f = clamp((1. - r / spread) * 1.3 + (n - .5) * 1.5, 0., 1.) * (1. - smoothstep(.45, 1., t));
    float coal = smoothstep(.62, .2, r + n * .2) * (1. - smoothstep(.7, 1., t));
    solid = mix(ink * .12, mid, smoothstep(.2, .7, f)); a = max(coal * .7, smoothstep(.1, .5, f) * .8);
    glow = mid * f * .7 + hot * pow(f, 3.) + mid * ring(r, t * 1.5, .07) * (1. - t);`,
  frost: /* glsl */ `
    float grow = smoothstep(0., .30, t), six = mod(g + PI / 6., PI / 3.) - PI / 6., live = 1. - smoothstep(.62, 1., t);
    vec2 face = shards(p * 4.4 + seed * 7.), q = vec2(cos(six), abs(sin(six))) * r;
    float front = grow * (.98 + heavy * .1), crust = smoothstep(front, front - .12, r + (face.y - .5) * .42), seam = smoothstep(.09, .01, face.x);
    float c = smoothstep(.016 * (1.2 - q.x), .0, q.y - .004) * step(q.x, grow * .84);
    for (int i = 1; i <= 4; i++) {
      float at = float(i) * .16, l = q.x - at;
      c = max(c, smoothstep(.013, .003, abs(q.y - l * 1.35)) * step(0., l) * step(l, .15 - abs(float(i) - 2.) * .03) * step(at, grow * .84));
    }
    // Cada cara del hielo refleja a su aire: es lo que lo hace parecer helado y no pintado.
    float glint = pow(max(0., sin(time * 4. + face.y * 50.)), 14.) * crust;
    solid = mix(mix(ink, mid, .25 + face.y * .7), hot, max(seam * .85, c)); a = max(crust * (.40 + .34 * face.y + seam * .25), c * .95) * live;
    glow = (hot * (c * .45 + seam * crust * .30 + glint * .55) + mid * crust * .10) * live + mid * ring(r, t * 1.5, .04) * (1. - t) * .7;`,
  water: /* glsl */ `
    float live = 1. - smoothstep(.5, 1., t), lobes = around(g, 2.6, seed * 9.) * .6 + around(g, 6., seed * 5. + 3.) * .4, far = (.16 + .84 * sqrt(t)) * (.55 + .75 * lobes);
    float sheet = smoothstep(.03, -.02, r - far) * smoothstep(far - .46, far, r), lipW = smoothstep(.045, .0, abs(r - far + .02)), f = 0.;
    for (int i = 0; i < 3; i++) f = max(f, ring(r + sin(g * 7. + time * 3.) * .012, t * 1.35 - float(i) * .15, .020) * (1. - float(i) * .25));
    float caust = smoothstep(.60, .80, noise(p * 7. + vec2(time * 1.3, -time))), wet = max(sheet * (.55 + .45 * caust), drips(p, t, 9., -.10) * .85);
    solid = mix(mix(ink, mid, .55 + caust * .4), hot, clamp(lipW * .9 + f * .5, 0., 1.)); a = max(max(wet * .72, lipW * .85), f * .55) * live;
    glow = hot * (lipW * .30 + f * .25 + caust * sheet * .22) * live + mid * wet * .10 * live;`,
  poison: /* glsl */ `
    float edge = .62 * smoothstep(0., .3, t) + sin(g * 5. + seed) * .06 + sin(g * 3. - 1.) * .07;
    float run = drips(p, t, 7., -.28), pool = max(smoothstep(.03, -.02, r - edge), run), rim = smoothstep(-.14, -.0, r - edge) * smoothstep(.03, -.02, r - edge), pop = 0., film = 0.;
    for (int i = 0; i < 7; i++) {
      float k = float(i), life = fract(time * (.9 + hash(k) * .7) + hash(k + 5.));
      vec2 c = vec2(cos(k * 2.4), sin(k * 2.4)) * (.12 + hash(k + 2.) * .34);
      float d = length(p - c), R = life * .13;
      pop = max(pop, smoothstep(.02, .004, abs(d - R)) * (1. - life)); film = max(film, smoothstep(R, R * .6, d) * (1. - life));
    }
    float live = 1. - smoothstep(.6, 1., t);
    solid = mix(mix(mid, ink, .35), ink, rim); a = pool * .85 * live;
    glow = (hot * pop * .8 + mid * (film * .3 + .12)) * pool * live;`,
  light: /* glsl */ `
    float live = (1. - smoothstep(.25, 1., t)) * smoothstep(0., .06, t);
    float ray = pow(.5 + .5 * cos(g * 12. + time * .8), 14.) + pow(.5 + .5 * cos(g * 12. + PI - time * .5), 26.) * .6;
    ray *= smoothstep(1., .1, r / (.5 + .5 * sqrt(t)));
    float disc = exp(-r * r * 9.);
    solid = ink; a = (ray * .3 + ring(r, .62, .012) * .3) * live;
    glow = (mid * ray * .85 + hot * disc * .9 + mid * (ring(r, .62, .02) + ring(r, .7, .01)) + hot * ring(r, t * 1.4, .05) * .6) * live;`,
  shadow: /* glsl */ `
    float shut = 1. - smoothstep(.55, 1., t), open = .74 * smoothstep(0., .22, t) * (1. - .55 * smoothstep(.45, 1., t));
    float arms = around(g + r * 3. - time * 2., 1.7, r * 2. + time * .8 + seed * 5.);
    float hole = smoothstep(.07, -.03, r - open * (.72 + arms * .5)), rim = exp(-abs(r - open * (.72 + arms * .5)) * 20.);
    solid = ink; a = hole * .92 * shut;
    glow = (mid * rim * .85 + hot * pow(rim, 5.) * .4) * shut;`,
  arcane: /* glsl */ `
    float live = smoothstep(0., .1, t) * (1. - smoothstep(.5, 1., t)), turn = t * 1.6;
    vec2 q = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * p, z = mat2(.7071, -.7071, .7071, .7071) * q;
    float box = max(abs(q.x), abs(q.y)), box2 = max(abs(z.x), abs(z.y));
    float f = line(r - .80, .012) + line(r - .69, .008) + line(box - .49, .010) + line(box2 - .49, .010) + line(r - .26, .009);
    float cell = floor((g + PI + turn * .6) / (PI / 8.)), mark = fract((g + PI + turn * .6) / (PI / 8.)) - .5;
    f += line(mark * .28 - (hash(cell) - .5) * .10, .012) * step(.71, r) * step(r, .785) + line(r - .745, .01) * step(hash(cell + 4.), .5) * step(abs(mark), .3);
    solid = ink; a = (f * .5 + smoothstep(.85, .2, r) * .24) * live;
    glow = (mid * f + hot * f * f * .4 + mid * ring(r, t * 1.5, .05) * .8) * live;`,
  sand: /* glsl */ `
    float whirl = g + log(r + .08) * 2.6 - time * 7., st = around(whirl, 2.3, r * 15.) * .6 + around(whirl, 5.2, r * 29.) * .4;
    float live = 1. - smoothstep(.45, 1., t), m = smoothstep(.36, .72, st) * smoothstep(.98, .5, r / (.55 + .45 * sqrt(t))) * smoothstep(.02, .2, r);
    solid = mix(ink, hot, st * .9); a = m * .92 * live;`,
  wind: /* glsl */ `
    float whirl = fract((g + log(r + .05) * 3.2 - time * 9.) / (2. * PI) * 3.) - .5;
    float live = 1. - smoothstep(.4, 1., t), m = smoothstep(.13, .0, abs(whirl)) * smoothstep(.98, .45, r / (.5 + .5 * sqrt(t))) * smoothstep(.08, .3, r);
    solid = mix(ink, hot, m); a = m * .7 * live; glow = mid * m * .35 * live + mid * ring(r, t * 1.5, .04) * (1. - t) * .5;`,
  nature: /* glsl */ `
    float live = 1. - smoothstep(.6, 1., t), grow = .9 * smoothstep(0., .4, t), f = 0., lf = 0.;
    for (int i = 0; i < 7; i++) {
      float k = float(i), at = k / 7. * 2. * PI + seed + sin(r * 7. + k * 2.) * .28, d = abs(atan(sin(g - at), cos(g - at))) * r;
      f = max(f, smoothstep(.042 * (1.1 - r), .004, d) * step(r, grow * (.7 + .3 * hash(k))));
      vec2 tip = vec2(cos(at), sin(at)) * grow * (.62 + .2 * hash(k + 2.)), q = p - tip;
      float c = cos(at + .8), sn = sin(at + .8); q = vec2(q.x * c + q.y * sn, q.y * c - q.x * sn);
      lf = max(lf, smoothstep(1., .8, length(q / vec2(.12, .05))) * step(.4, grow));
    }
    solid = mix(mix(ink, mid, .35), mix(mid, hot, .35), lf); a = max(f, lf) * .96 * live; glow = mid * a * .12 + mid * ring(r, t * 1.5, .05) * (1. - t) * .5;`,
  song: /* glsl */ `
    float f = 0.;
    for (int i = 0; i < 4; i++) { float x = t * 1.5 - float(i) * .2; f = max(f, ring(r + sin(g * 12. + time * 10.) * .008, x, .03) * step(0., x) * (1. - clamp(x, 0., 1.))); }
    solid = ink; a = f * .45; glow = mid * f * .9 + hot * f * f * .7;`,
  spore: /* glsl */ `
    float live = 1. - smoothstep(.55, 1., t), grow = .9 * smoothstep(0., .45, t), dots = 0., web = 0.;
    for (int i = 0; i < 11; i++) {
      float k = float(i); vec2 c = vec2(cos(k * 2.4), sin(k * 2.4)) * sqrt((k + .6) / 11.) * .82;
      float on = step(length(c), grow), d = length(p - c);
      dots = max(dots, smoothstep(.075, .03, d) * on);
      vec2 u = normalize(c); web = max(web, smoothstep(.018, .002, abs(p.x * u.y - p.y * u.x) + noise(p * 11.) * .012) * step(0., dot(p, u)) * step(r, length(c)) * on);
    }
    float mist = smoothstep(.8, .1, r + noise(p * 4. + time) * .3);
    solid = mix(ink, mid, dots); a = max(mist * .45, max(dots * .85, web * .6)) * live; glow = (hot * dots * .45 + mid * web * .5) * live;`,
  smoke: /* glsl */ `
    float at = .22 + .62 * sqrt(t), n = around(g, 1.8, r * 2.4 - time * .9) * .55 + around(g, 4.1, r * 4. - time * 1.4) * .45, m = smoothstep(.34, .0, abs(r - at * .8) - n * .2);
    float live = 1. - smoothstep(.3, 1., t);
    solid = mix(ink, hot, n); a = m * .62 * live;`,
}

export const groundVertex = /* glsl */ `
  uniform float facing, span;
  uniform vec2 nudge;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    // Un tajo se ve sobre la carta y de frente; una quemadura, tumbada en la casilla.
    vec4 view = facing > .5 ? modelViewMatrix * vec4(0., 0., 0., 1.) + vec4(position.xy * span + nudge, 0., 0.) : modelViewMatrix * vec4(position * span, 1.);
    gl_Position = projectionMatrix * view;
  }
`

export const groundFragment = (element: StrikeMatter): string => /* glsl */ `
  ${COMMON}
  uniform vec3 ink, mid, hot;
  varying vec2 vUv;
  float ring(float r, float at, float w) { float d = (r - at) / w; return exp(-d * d); }
  float line(float d, float w) { return smoothstep(w, w * .2, abs(d)); }
  void main() {
    vec2 p = (vUv - .5) * 2.;
    float r = length(p), g = atan(p.y, p.x), t = clamp((progress - HIT) / (1. - HIT), 0., 1.);
    if (progress < HIT || r > 1.) discard;
    vec3 solid = ink, glow = vec3(0.); float a = 0.;
    {
    ${GROUND[element]}
    }
    float soft = smoothstep(1., .84, r) * strength;
    a *= soft; glow *= soft;
    ${OUTPUT}
  }
`

const f = (value: number) => value.toFixed(3)

type Flight = Pick<ElementLook, 'grain' | 'reach' | 'fall' | 'spin' | 'shed' | 'crowd'>
const dustProgram = ({ grain, reach, fall, spin, shed, crowd = 1 }: Flight): string => {
  return /* glsl */ `
  ${COMMON}
  attribute vec4 dust;
  uniform vec3 p0, p1, p2;
  uniform float pixels, trail;
  uniform vec2 nudge;
  varying vec3 vMote;
  varying vec2 vTurn;
  void main() {
    vec3 at, going = vec3(0., 1., 0.); float life, size = ${f(grain)} * (.55 + dust.z * .9);
    if (dust.x < 0.) {
      // Fogonazo de la salida y del golpe: un solo punto grande cada uno.
      float hit = step(dust.x, -1.5);
      life = (progress - mix(LAUNCH - .05, HIT - .01, hit)) / mix(.2, .30, hit);
      at = mix(p0, p2, hit); size = mix(.75, 1.5 + heavy * .6, hit) * (.5 + .5 * sqrt(clamp(life, 0., 1.)));
    } else if (dust.x < .4) {
      if (dust.x > ${f(shed)} * trail) { gl_Position = vec4(2., 2., 2., 1.); return; }
      // Lo que se va desprendiendo por el camino.
      float t = dust.y, u = 1. - t;
      life = (progress - (LAUNCH + (HIT - LAUNCH) * t)) / (.20 + dust.z * .2);
      float k = clamp(life, 0., 1.);
      at = u * u * p0 + 2. * u * t * p1 + t * t * p2;
      at += (vec3(dust.w, dust.z, fract(dust.w * 7.3)) - .5) * (.18 + k * .55);
      at.y -= ${f(fall)} * .3 * k * k;
    } else {
      if (fract(dust.y * 13.7) > ${f(crowd)}) { gl_Position = vec4(2., 2., 2., 1.); return; }
      float turn = dust.y * 6.28318, up = .25 + dust.w * .95;
      // De frente no hay fondo: hacia arriba salía una corona aplastada y no un estallido.
      vec3 way = mix(vec3(cos(turn), up, sin(turn)), vec3(cos(turn) * .92, sin(turn) * .92 + .16, 0.), wall);
      life = (progress - HIT) / ((1. - HIT) * (.5 + dust.z * .5));
      float k = clamp(life, 0., 1.), out_ = 1. - (1. - k) * (1. - k);
      at = p2 + way * ${f(reach)} * (.4 + dust.w * .75) * (1. + heavy * .35) * out_;
      at.y -= ${f(fall)} * .9 * k * k;
      going = way * (1. - k) - vec3(0., ${f(fall)} * .9 * k, 0.);
    }
    float show = step(0., life) * step(life, 1.) * (dust.x < 0. && dust.x > -1.5 ? trail : 1.);
    ${spin === 0 ? `// Una chispa o una gota apuntan hacia donde van; al azar parecían confeti.
    vec2 heading = (modelViewMatrix * vec4(going, 0.)).xy; float a = 1.5707963 - atan(heading.y, heading.x);`
    : `float a = (dust.z - .5) * 6. + clamp(life, 0., 1.) * ${f(spin)} * (dust.w > .5 ? 1. : -1.);`}
    vTurn = vec2(cos(a), sin(a));
    vMote = vec3(clamp(life, 0., 1.), dust.w, dust.x < 0. ? 1. : 0.);
    vec4 view = modelViewMatrix * vec4(at, 1.); view.xy += nudge;
    gl_Position = show > .5 ? projectionMatrix * view : vec4(2., 2., 2., 1.);
    // Con la cámara plana del duelo la distancia no encoge nada.
    gl_PointSize = max(2., size * pixels / mix(1., -view.z, step(.5, -projectionMatrix[2][3])));
  }
`
}

export const dustVertex = (element: StrikeMatter): string => dustProgram(ELEMENT_LOOK[element])
export const peopleDustVertex = (people: FactionId): string => dustProgram({ ...PEOPLE_STRIKE[people], shed: 0.4 })

/** Forma de cada mota. \`q\` va de -1 a 1 ya girado, \`l\` es su vida y \`k\` su azar. */
const DUST: Readonly<Record<StrikeMatter, string>> = {
  ...BLOW_DUST,
  lightning: 'float m = smoothstep(.12, .0, abs(q.x + sin(q.y * 7. + k * 9.) * .16)) * smoothstep(1., .3, abs(q.y)); glow = (hot * m + mid * exp(-d * d * 5.) * .5) * fade * (.5 + .5 * step(.4, fract(l * 9. + k)));',
  fire: `float ember = exp(-d * d * 34.) + exp(-d * d * 7.) * .28, lick = smoothstep(1., 0., d + (noise(q * 2.2 + vec2(k * 9., l * 5.)) - .5) * .8) * smoothstep(1., .1, abs(P.x) * 1.4);
    float big = step(k, .24), m = mix(ember * (.55 + .45 * sin(l * 30. + k * 40.)), lick * lick, big); glow = mix(mid, hot, mix(ember, lick * (1. - l) * .5, big)) * m * fade * mix(1.7, .6, big); solid = ink; a = m * mix(.3, .16, big) * fade;`,
  frost: `float six = mod(atan(q.y, q.x) + PI / 6., PI / 3.) - PI / 6.; vec2 z = vec2(cos(six), abs(sin(six))) * d;
    float m = k > .45 ? max(smoothstep(.12, .02, z.y) * step(z.x, .92), smoothstep(.1, .02, abs(z.y - (z.x - .42) * 1.1)) * step(.42, z.x) * step(z.x, .74)) : smoothstep(.06, .0, abs(q.x) * 1.9 + abs(q.y) * .62 - .52);
    solid = mix(mid, hot, .5 + .5 * step(0., q.x)); a = m * .9 * fade; glow = hot * m * .35 * fade;`,
  water: 'vec2 z = vec2(P.x, P.y); float w = z.y > 0. ? .42 : .42 * clamp(1. + z.y * .95, 0., 1.); float m = smoothstep(.06, -.04, length(vec2(z.x, max(0., z.y))) - w) * step(-1., z.y); solid = mix(mid, hot, smoothstep(.1, -.35, z.x)); a = m * .9 * fade; glow = hot * smoothstep(.16, .04, length(z - vec2(-.14, .14))) * .7 * fade;',
  poison: 'float m = smoothstep(.72, .66, d), rim = m * smoothstep(.42, .68, d); solid = mix(mid, ink, rim * .6); a = (m * .38 + rim * .6) * fade; glow = (hot * smoothstep(.2, .08, length(P - vec2(-.26, -.28))) + mid * rim * .35) * fade;',
  light: 'float m = exp(-abs(P.x) * 13. - abs(P.y) * 2.4) + exp(-abs(P.y) * 13. - abs(P.x) * 2.4) + exp(-d * d * 16.); m *= smoothstep(1., .6, d); glow = mix(mid, hot, clamp(m, 0., 1.)) * m * fade * (.6 + .4 * sin(l * 26. + k * 9.));',
  shadow: 'float w = .21 * (1. - q.y * q.y), e = abs(q.x + sin(q.y * 3.1 + k * 9. + l * 5.) * .24) - w, m = smoothstep(.05, -.05, e) * step(abs(q.y), 1.); solid = ink; a = m * .92 * fade; glow = (mid * exp(-abs(e) * 13.) + hot * exp(-abs(e) * 34.) * .5) * step(abs(q.y), .96) * (1. - q.y * q.y) * .8 * fade;',
  arcane: 'float e = abs(q.x) * 1.35 + abs(q.y); float m = smoothstep(.16, .04, abs(e - .74)), c = smoothstep(.72, .1, e); solid = ink; a = smoothstep(.95, .8, e) * .7 * fade; glow = (mid * m * 1.2 + hot * c * c * .8) * fade;',
  sand: 'float m = smoothstep(.95, .55, d); solid = mix(mid, hot, k); a = m * fade;',
  wind: 'float m = smoothstep(.16, .0, abs(length(q - vec2(.0, -.55)) - 1.)) * smoothstep(.95, .3, abs(q.x)); solid = hot; a = m * .6 * fade; glow = mid * m * .5 * fade;',
  nature: 'float w = .44 * (1. - q.y * q.y) * (1. + q.y * .3); float m = smoothstep(.05, -.03, abs(q.x) - w) * step(abs(q.y), 1.); solid = mix(mix(ink, mid, .55 + k * .45), hot, step(0., q.x) * .3); solid = mix(solid, ink, smoothstep(.07, .02, abs(q.x)) * .55); a = m * .96 * fade;',
  song: `vec2 z = vec2(P.x + .08, -P.y); float head = smoothstep(1., .82, length((z - vec2(-.24, -.52)) * mat2(.9, .42, -.42, .9) / vec2(.34, .24)));
    float m = max(head, smoothstep(.07, .03, abs(z.x - .05)) * step(-.5, z.y) * step(z.y, .74)); m = max(m, smoothstep(.10, .03, abs(z.y - .74 + (z.x - .05) * .85)) * step(.05, z.x) * step(z.x, .5));
    if (k > .6) m = max(m, smoothstep(.10, .03, abs(z.y - .48 + (z.x - .05) * .85)) * step(.05, z.x) * step(z.x, .46)); solid = ink; a = smoothstep(.9, .2, d) * .32 * fade; glow = mix(mid, hot, k) * m * 1.15 * fade;`,
  spore: 'float m = smoothstep(.8, .2, d), c = smoothstep(.34, .16, d); solid = mix(ink, mid, .5 + .5 * k); a = m * .6 * fade; glow = (hot * c * .9 + mid * m * .2) * fade;',
  smoke: 'float n = fbm(q * 1.7 + k * 11. + l), m = smoothstep(.95, .3, d + (n - .5) * .7); solid = mix(ink, hot, clamp(n * 1.1 - q.y * .25, 0., 1.)); a = m * .62 * fade;',
}

/** Humo y sombra no estallan en luz: su fogonazo es tenue o parecería una bombilla. */
const FLASH: Readonly<Partial<Record<StrikeMatter, number>>> = {
  slash: 0.3, pierce: 0.07, claw: 0.25, talon: 0.3, bite: 0.2, crush: 0.6, spirit: 0.2, smoke: 0, shadow: 0.35, sand: 0.2, poison: 0.45, nature: 0.35, spore: 0.4, wind: 0.4, water: 0.4, song: 0.45, lightning: 1.1, light: 0.95, fire: 1, frost: 0.55, arcane: 0.55 }

const moteProgram = (body: string, flash_: number, tools = ''): string => /* glsl */ `
  ${COMMON}
  ${tools}
  uniform vec3 ink, mid, hot;
  uniform float flash;
  varying vec3 vMote;
  varying vec2 vTurn;
  void main() {
    vec2 P = (gl_PointCoord - .5) * 2., q = mat2(vTurn.x, -vTurn.y, vTurn.y, vTurn.x) * P;
    float d = length(P), l = vMote.x, k = vMote.y;
    if (d > 1.) discard;
    // Nacen apagadas: todas juntas en el centro sumaban un pegote blanco.
    vec3 solid = ink, glow = vec3(0.); float a = 0., fade = smoothstep(.02, .24, l) * (1. - smoothstep(.55, 1., l));
    if (vMote.z > .5) {
      float burst = exp(-d * d * 4.5) * (1. - l) * (1. - l) * smoothstep(1., .7, d);
      float spikes = exp(-abs(P.x) * 16. - abs(P.y) * 3.) + exp(-abs(P.y) * 16. - abs(P.x) * 3.);
      glow = (mid * burst * .8 + hot * (burst * burst + spikes * burst * .9)) * ${f(flash_)} * flash;
    } else { ${body} }
    ${OUTPUT}
  }
`
export const dustFragment = (element: StrikeMatter): string => moteProgram(DUST[element], FLASH[element] ?? 0.6)
export const peopleDustFragment = (people: FactionId): string => moteProgram(`
    #define own mid
    #define lit hot
    ${PEOPLE_STRIKE[people].mote}`, 0, PEOPLE_TOOLS)

/** El emblema de quien golpea, marcado a fuego: canal rojo, el trazo; verde, su resplandor. */
export const sealFragment = /* glsl */ `
  ${COMMON}
  uniform vec3 ink, mid, hot;
  uniform sampler2D mark;
  varying vec2 vUv;
  void main() {
    float t = clamp((progress - HIT) / (1. - HIT), 0., 1.) - .05;
    if (t <= 0.) discard;
    vec2 size = (vUv - .5) * mix(.78, 1., smoothstep(0., .12, t)) + .5;
    vec4 drawn = texture2D(mark, size);
    // Se graba de dentro afuera, al rojo, y se enfría en el color de su gente.
    float cut = smoothstep(0., .18, smoothstep(0., .26, t) * .95 - length(vUv - .5)), live = cut * (1. - smoothstep(.50, .95, t)) * strength, cool = smoothstep(.04, .45, t);
    vec3 solid = ink, glow = (mix(vec3(1.), hot, cool) * drawn.r * 1.15 + mid * drawn.g * mix(1.1, .5, cool)) * live;
    float a = (drawn.r * .9 + drawn.g * .42) * live;
    ${OUTPUT}
  }
`
