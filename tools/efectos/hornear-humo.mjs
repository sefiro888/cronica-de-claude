// node tools/efectos/hornear-humo.mjs [salida.webp]
//
// Hornea el atlas de polvo, fuego, humo y salpicaduras de las entradas: 4×4
// dibujos de 256 px calculados aquí mismo, volumen a volumen, con su luz y su
// propia sombra.
// Calcularlo al jugar habría sido imposible (cada bocanada recorre miles de
// puntos de niebla); así la mesa solo pega el dibujo y lo tiñe.
//
// Canales: rojo, la luz que le llega de arriba a la izquierda (como en todos los
// tableros); verde, la que se cuela por detrás y enciende el borde; azul, la del
// cielo; alfa, lo espeso que es. Fila 1, polvo; fila 2, llamas (en rojo, lo
// calientes que están en cada punto); fila 3, humo en jirones; fila 4,
// salpicaduras de agua.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { chromium } = require('@playwright/test')
const sharp = require('sharp')
const out = process.argv[2] ?? 'public/assets/terrain/humo-atlas-v1.webp'
const SIDE = 256

const shader = `#version 300 es
precision highp float;
uniform float seed, kind; uniform vec2 corner; out vec4 color;
float hash(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
vec3 hash3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
// Celdas: el relieve de coliflor que tiene el polvo de verdad.
float cells(vec3 p) { vec3 i = floor(p), f = fract(p); float d = 1.; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 g = vec3(x, y, z); vec3 r = g + hash3(i + g) - f; d = min(d, dot(r, r)); } return 1. - sqrt(d); }
float puffs(vec3 p) { return cells(p) * .62 + cells(p * 2.1 + 3.) * .26 + cells(p * 4.3 + 9.) * .12; }
float thick(vec3 p) {
  vec3 q = p + vec3(seed * 13.7, seed * 5.1, seed * 9.3);
  if (kind < .5) {
    // Bulto por dentro y deshilachado por fuera. Con el canto limpio, diez bocanadas juntas parecían bolas de algodón.
    float body = .86 - length(p * vec3(.96, 1.16 + .28 * hash(vec3(seed)), 1.)) * (1. + .34 * (noise(q * 1.1) - .5));
    vec3 w = q * 1.5 + vec3(fbm(q * 1.5 + 3.), fbm(q * 1.5 + 7.), fbm(q * 1.5 + 11.)) * 1.5;
    return smoothstep(.02, .74, body + (puffs(q * 1.9) - .62) * .46 + (fbm(w * 1.5) - .48) * 1.15);
  }
  // Jirones: la misma niebla, estirada y retorcida dos veces. Con una sola quedaba una bola.
  vec3 w = q * 1.15 + vec3(fbm(q * 1.3), fbm(q * 1.3 + 4.), fbm(q * 1.3 + 8.)) * 2.1;
  vec3 k = w + vec3(fbm(w * 1.1 + 2.), fbm(w * 1.1 + 6.), 0.) * 1.7;
  float body = .92 - length(p * vec3(1. + .25 * hash(vec3(seed, 2., 1.)), 1., 1.1)), strand = fbm(k * vec3(1.7, 1.1, 1.4));
  return smoothstep(.50, .66, strand + (body - .45) * .30) * smoothstep(.0, .42, body) * .85;
}
/** Lengua de fuego: ancha abajo y rota en puntas hacia arriba. Con un contorno liso parecía la llama de una vela de tarta. */
float flame(vec3 p) {
  float h = p.y * .5 + .5; vec3 from = vec3(seed * 3.7, -seed * 5.3, seed * 1.9);
  float sway = (noise(vec3(seed, p.y * 1.5, 2.)) - .5) * .95 * h;
  vec3 q = vec3((p.x + sway) * 2.5, p.y * 1.15, p.z * 2.5) + from;
  // Retorcida sobre sí misma: de ahí salen las puntas que se despegan.
  q += (vec3(fbm(q * 1.2 + 3.), fbm(q * 1.2 + 9.) * .6, fbm(q * 1.2 + 15.)) - vec3(.5, .3, .5)) * 2.3 * (.25 + h);
  float tongue = fbm(q * vec3(1.35, .85, 1.35)), lick = fbm(q * vec3(3.1, 1.7, 3.1) + 5.);
  float r = length(vec2(p.x + sway, p.z)) / (.16 + .40 * smoothstep(-.06, .22, h) * pow(1. - h * .78, .9));
  float body = 1. - r * .80 + (tongue - .47) * (1.1 + 2.7 * h) + (lick - .5) * (.3 + 1.0 * h) - h * h * .62;
  return smoothstep(.0, .55, body) * smoothstep(1., .82, h) * smoothstep(.02, .36, h);
}
float veil(vec3 p, vec3 to, float reach) { float s = 0.; for (int i = 1; i <= 9; i++) s += thick(p + to * reach * (float(i) - .5) / 9.); return exp(-s * reach / 9. * (kind < .5 ? 4.6 : 7.5)); }
float smin(float a, float b, float k) { float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
float bar(vec3 p, vec3 a, vec3 b, float ra, float rb) { vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h) - mix(ra, rb, h); }
float crown(vec3 p) {
  const float LOW = -.74; float a = atan(p.z, p.x), r = length(p.xz), h = p.y - LOW;
  float ragged = .25 + .13 * noise(vec3(cos(a) * 2.6 + seed * 3., sin(a) * 2.6, seed)) + .05 * noise(vec3(cos(a) * 8., sin(a) * 8., seed + 4.));
  float ring = .25 + h * .55 + h * h * .35, d = max(abs(r - ring) * .8 - mix(.030, .010, h / .4), max(-h, h - ragged));
  for (int i = 0; i < 19; i++) {
    vec3 g = hash3(vec3(float(i) * 2.3, seed * 4.7, 5.)), e = hash3(vec3(float(i) * 5.1, seed * 2.9, 1.));
    float turn = (float(i) + (g.x - .5) * 1.1) / 19. * 6.2832, out_ = .22 + .40 * g.y, high = .30 + .92 * g.z * g.z + .18 * e.x; vec3 way = vec3(cos(turn), 0., sin(turn)), curl = vec3(-way.z, 0., way.x) * (e.y - .5) * .22;
    vec3 from = way * .33 + vec3(0., LOW + .17, 0.), mid = way * (.36 + out_ * .45) + vec3(0., LOW + .17 + high * .58, 0.) + curl * .4, tip = way * (.38 + out_) + vec3(0., LOW + .17 + high * .80, 0.) + curl;
    d = smin(d, smin(bar(p, from, mid, .030, .013), bar(p, mid, tip, .012, .005 + .007 * e.y), .03), .055);
    // La gota de la punta y otra que ya se ha soltado.
    d = smin(d, length(p - tip) - (.013 + .024 * e.z * e.z), .022);
    d = min(d, length((p - tip - way * (.05 + .16 * e.y) - vec3(0., .02 + .20 * e.z, 0.)) * vec3(1., .86, 1.)) - (.006 + .019 * g.x * g.x));
    d = min(d, length(p - mid - curl * 2. - way * .09 * g.z - vec3(0., .12 * e.x, 0.)) - (.005 + .012 * e.y));
  }
  // Charco del pie.
  return smin(d, max(length(p.xz) - .46 - .10 * noise(vec3(p.xz * 5., seed)), abs(p.y - LOW) - .012), .05);
}
void main() {
  vec2 uv = (gl_FragCoord.xy - corner) / ${SIDE}. * 2. - 1.; uv.y = uv.y;
  const vec3 KEY = normalize(vec3(-.52, .74, .42)), BACK = normalize(vec3(.66, .30, -.69)), SKY = vec3(0., 1., 0.);
  if (kind > 2.5) {
    float heat = 0., most = 0.;
    for (int i = 0; i < 64; i++) { float d = flame(vec3(uv, 1. - 2. * (float(i) + .5) / 64.)); heat += d; most = max(most, d); }
    heat = 1. - exp(-heat / 64. * 5.);
    color = vec4(heat, most, heat * heat, smoothstep(.02, .30, heat));
    return;
  }
  if (kind > 1.5) {
    // Agua: una corona que se abre y se rompe en hilos y gotas. Dibujadas sueltas, las gotas parecían cápsulas.
    const float TILT = .62; vec3 rd = vec3(0., -sin(TILT), -cos(TILT)), up = vec3(0., cos(TILT), -sin(TILT)); vec4 sum = vec4(0.);
    // Cuatro muestras por punto: los hilos son más finos que un píxel.
    for (int s = 0; s < 4; s++) {
      vec2 at = uv + (vec2(s % 2, s / 2) - .5) / ${SIDE}.;
      vec3 ro = vec3(at.x, 0., 0.) + up * (at.y + .12) - rd * 1.6, p = ro; float t = 0.; bool hit = false;
      for (int i = 0; i < 90; i++) { p = ro + rd * t; float d = crown(p); if (d < .0025) { hit = true; break; } t += d * .7; if (t > 3.4) break; }
      if (!hit) continue;
      vec2 e = vec2(.004, 0.); vec3 n = normalize(vec3(crown(p + e.xyy) - crown(p - e.xyy), crown(p + e.yxy) - crown(p - e.yxy), crown(p + e.yyx) - crown(p - e.yyx)));
      float edge = pow(1. - abs(dot(n, -rd)), 2.2); vec3 bounce = reflect(rd, n);
      float shine = pow(max(0., dot(bounce, KEY)), 42.) * 1.4 + pow(max(0., dot(bounce, normalize(vec3(.2, .9, .3)))), 9.) * .30, foam = smoothstep(.46, .78, fbm(p * 21. + seed)) * smoothstep(-.30, -.72, p.y) * .6;
      float a = clamp(.40 + .60 * edge + shine + foam * .6, 0., 1.);
      sum += vec4(vec3(min(1., .16 + .30 * max(0., dot(n, KEY)) + shine + foam * .6), edge, .30 + .55 * max(0., n.y) + foam * .3) * a, a) / 4.;
    }
    color = vec4(sum.rgb / max(sum.a, .001), sum.a * smoothstep(1., .94, abs(uv.x)));
    return;
  }
  float left = 1.; vec3 light = vec3(0.);
  const int STEPS = 72;
  for (int i = 0; i < STEPS; i++) {
    vec3 p = vec3(uv, 1. - 2. * (float(i) + .5) / float(STEPS));
    float d = thick(p);
    if (d < .004) continue;
    float a = 1. - exp(-d * 2. / float(STEPS) * (kind < .5 ? 4.4 : 6.2));
    light += left * a * vec3(veil(p, KEY, .85), veil(p, BACK, .7), .18 + .82 * veil(p, SKY, .9));
    left *= 1. - a;
    if (left < .01) break;
  }
  float a = 1. - left;
  color = vec4(light / max(a, .001), a * smoothstep(1., .9, length(uv)));
}`

const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu'] })
const page = await browser.newPage()
const pixels = await page.evaluate(async ({ shader, SIDE }) => {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = SIDE * 4
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: false, preserveDrawingBuffer: true, alpha: true, antialias: false })
  const make = (type, source) => { const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s }
  const program = gl.createProgram(); gl.attachShader(program, make(gl.VERTEX_SHADER, '#version 300 es\nvoid main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(p, 0., 1.); }')); gl.attachShader(program, make(gl.FRAGMENT_SHADER, shader)); gl.linkProgram(program); gl.useProgram(program)
  gl.enable(gl.SCISSOR_TEST); gl.disable(gl.BLEND)
  const at = (name) => gl.getUniformLocation(program, name), dot = new Uint8Array(4)
  for (let row = 0; row < 4; row += 1) for (let column = 0; column < 4; column += 1) {
    const x = column * SIDE, y = (3 - row) * SIDE
    gl.uniform2f(at('corner'), x, y); gl.uniform1f(at('seed'), row * 4 + column + 1); gl.uniform1f(at('kind'), [0, 3, 1, 2][row])
    // A tiras: un dibujo entero de una vez bloqueaba la gráfica.
    for (let strip = 0; strip < 8; strip += 1) { gl.scissor(x, y + strip * SIDE / 8, SIDE, SIDE / 8); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); await new Promise((r) => setTimeout(r, 4)) }
  }
  const data = new Uint8Array(SIDE * 4 * SIDE * 4 * 4); gl.readPixels(0, 0, SIDE * 4, SIDE * 4, gl.RGBA, gl.UNSIGNED_BYTE, data)
  let text = ''; for (let i = 0; i < data.length; i += 0x8000) text += String.fromCharCode(...data.subarray(i, i + 0x8000)); return btoa(text)
}, { shader, SIDE })
await browser.close()
const raw = Buffer.from(pixels, 'base64')
// WebGL cuenta las filas de abajo arriba.
await sharp(raw, { raw: { width: SIDE * 4, height: SIDE * 4, channels: 4 } }).flip().webp({ quality: 88, alphaQuality: 92, exact: true, effort: 6 }).toFile(out)
console.log(out)
