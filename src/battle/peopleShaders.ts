import type { FactionId } from '../game'
import type { ElementKind } from './elements'

/**
 * La firma de cada pueblo sobre sus golpes. El propietario pidió (1 ene.) que el
 * fuego de Furia no fuera el de los Genios: el elemento se reconoce igual, pero
 * encima lleva lo de su gente —la costra de lava, la cadena del Grillete, las
 * runas de Fimbul— y, al golpear, sus motas y su emblema.
 *
 * Va aparte del elemento a propósito: catorce elementos por treinta pueblos
 * serían cientos de programas; así cada pueblo suma dos a la partida.
 */
interface PeopleStrike {
  /** Lo oscuro, lo propio y lo claro de su paleta. */
  readonly ink: string; readonly own: string; readonly lit: string
  /** Motas: tamaño, alcance, caída (negativa: sube) y giro. */
  readonly grain: number; readonly reach: number; readonly fall: number; readonly spin: number
  /** Cuánto arrastra hacia su color lo que lanza (0–1). */
  readonly pull: number
  /**
   * Lo que acompaña al golpe por el camino. `b` es la distancia por detrás de la
   * cabeza, `s` desde quien lanza, `y` al eje y `uy` igual pero hacia arriba de
   * la pantalla; `on` apaga los extremos.
   */
  readonly ribbon: string
  /** Una mota: `q` va de -1 a 1 ya girado, `P` sin girar (la Y baja), `l` su vida y `k` su azar. */
  readonly mote: string
}

export const PEOPLE_STRIKE: Readonly<Record<FactionId, PeopleStrike>> = {
  // Lava con costra negra que se agrieta; suelta cuajarones.
  fury: {
    ink: '#1a0402', own: '#ff5a14', lit: '#ffd257', grain: 0.17, reach: 1.05, fall: 1.5, spin: 1.5, pull: 0.5,
    ribbon: `float n = fbm(vec2(b * 4.2 - time * 4.5, y * 9. + 3.)), w = .23 * (1. - smoothstep(0., 2., b)), in_ = smoothstep(w, w * .5, abs(y)) * step(0., b) * leave;
      solid = rgb(.045, .008, .004); a = smoothstep(.47, .60, n) * in_ * .92; glow = lit * smoothstep(.07, .0, abs(n - .46)) * in_ * 1.1;`,
    mote: 'float e = d + (noise(q * 3. + k * 9.) - .5) * .55, m = smoothstep(.66, .56, e), c = smoothstep(.55, .1, e + .3 * noise(q * 5. + k)); solid = rgb(.06, .012, .006); a = m * fade; glow = mix(own, lit, c * (1. - l)) * c * m * fade * 1.7 * (1. - l * .6);',
  },
  // Prismas que giran ensartados.
  arcane: {
    ink: '#1b1f6b', own: '#6aa8ff', lit: '#e6f6ff', grain: 0.21, reach: 1.05, fall: 0.2, spin: 2, pull: 0.3,
    ribbon: `float n_ = floor(b / .40); vec2 q = turnBy(.5 + n_ + time * 2.) * vec2(b - (n_ + .5) * .40, y - sin(n_ * 2.4 + seed * 9.) * .20);
      float e = abs(q.x) * 2.1 + abs(q.y), m = smoothstep(.165, .15, e), edge = smoothstep(.03, .0, abs(e - .145)) + smoothstep(.012, .0, abs(q.x)) * m;
      solid = mix(own, lit, step(0., q.x) * .6); a = m * .75 * on; glow = lit * edge * .8 * on;`,
    mote: 'float e = abs(q.x) * 2.3 + abs(q.y) - .86, m = smoothstep(.05, -.05, e); solid = mix(own, lit, step(0., q.x) * .7); a = m * .88 * fade; glow = lit * (m * .22 + smoothstep(.09, .0, abs(q.x)) * m * .6 + smoothstep(.09, .0, abs(e)) * .5) * fade;',
  },
  // Hojas que revolotean a los lados; flores al golpear.
  nature: {
    ink: '#1f3d12', own: '#6fbf3c', lit: '#f6ffc0', grain: 0.19, reach: 1, fall: 0.5, spin: 3, pull: 0.3,
    ribbon: `float n_ = floor(b / .27), sd = mod(n_, 2.) * 2. - 1.; vec2 q = turnBy(n_ * 1.7 + time * 5. * sd) * vec2(b - (n_ + .5) * .27, y - sd * (.22 + .06 * sin(time * 7. + n_)));
      float w = .046 * (1. - pow(q.y / .11, 2.)), m = smoothstep(.008, -.008, abs(q.x) - w) * step(abs(q.y), .11);
      solid = mix(own, lit, .15 + .5 * step(0., q.x)); a = m * .95 * on;`,
    mote: 'float fl = .44 + .30 * cos(atan(q.y, q.x) * 5.), m = smoothstep(.05, -.05, d - fl), c = smoothstep(.22, .14, d); solid = mix(mix(rgb(1., .62, .78), rgb(1., .97, .9), step(.5, k)), rgb(1., .78, .12), c); solid *= .72 + .28 * smoothstep(.1, .6, d); a = m * .97 * fade;',
  },
  // Vidriera: cristales de colores emplomados.
  order: {
    ink: '#5a3a08', own: '#ffd15c', lit: '#fff8dc', grain: 0.19, reach: 1, fall: 0.9, spin: 3, pull: 0.35,
    // Una ojiva de cristal que deja pasar la luz: con los paños opacos y de un solo tono parecía cartulina recortada.
    ribbon: `vec2 cell = vec2(b * 4.8, y * 8.6) + seed * 5., g = shards(cell); float w = .21 * clamp(1.1 - b / 2.2, 0., 1.) * pow(clamp(b * 3.2, 0., 1.), .62), in_ = smoothstep(w, w - .012, abs(y)) * step(0., b);
      vec3 pane = g.y < .28 ? rgb(.86, .05, .13) : g.y < .54 ? rgb(.07, .24, .95) : g.y < .70 ? rgb(.04, .58, .38) : own;
      float lead = smoothstep(.085, .035, g.x), rim = smoothstep(.022, .008, abs(abs(y) - w + .014)) * in_, vein = .45 + .9 * noise(cell * vec2(1.3, 4.5) + g.y * 40.), deep = .30 + 1.15 * smoothstep(.02, .55, g.x);
      float sweep = pow(.5 + .5 * sin(b * 2.6 - time * 10. + y * 7.), 8.);
      solid = mix(mix(pane * .4, rgb(.09, .06, .05), lead), mix(own, lit, .35), rim); a = in_ * mix(.42, .96, max(lead, rim)) * on;
      glow = ((pane * vein * deep * 1.15 + mix(pane, lit, .7) * sweep * .55) * (1. - lead) * (1. - rim) + own * rim * .45) * in_ * on;`,
    mote: 'vec3 pane = k < .3 ? rgb(.86, .05, .13) : k < .55 ? rgb(.07, .24, .95) : k < .7 ? rgb(.04, .58, .38) : own; float e = max(max(abs(q.x) * .9 + q.y * .5, -q.y * .95), abs(q.x) * .6 - q.y * .3) - .5, m = smoothstep(.04, -.04, e), lead = smoothstep(-.13, -.07, e), deep = .35 + 1.3 * smoothstep(-.12, -.5, e), shine = smoothstep(.10, .0, abs(q.x * .7 + q.y - .12)); solid = mix(pane * .4, mix(own, rgb(.2, .12, .05), .35), lead); a = m * mix(.5, .96, lead) * fade; glow = (pane * deep + lit * shine * .5) * m * (1. - lead) * fade;',
  },
  // Tinta que se retuerce; plumas de cuervo.
  shadow: {
    ink: '#0b0414', own: '#8a3fe0', lit: '#eecbff', grain: 0.23, reach: 1, fall: 0.35, spin: 1.6, pull: 0.3,
    ribbon: `float m = 0., rim = 0.;
      for (int i = 0; i < 4; i++) { float k = float(i), sd = mod(k, 2.) * 2. - 1.; float yy = sd * (.09 + .07 * k) * sin(clamp(b, 0., 3.) * (2. + k * .7) - time * 6. + k * 2.), w = .032 * clamp(1. - b / (1.5 + k * .4), 0., 1.) * step(0., b), dd = abs(y - yy) - w; m = max(m, smoothstep(.008, -.008, dd) * step(.002, w)); rim = max(rim, exp(-max(dd, 0.) * 40.) * smoothstep(0., .02, w)); }
      solid = ink; a = m * .95 * on; glow = (own * rim * (1. - m) * .8 + lit * pow(rim, 6.) * (1. - m) * .3) * on;`,
    mote: 'float bend = q.y * q.y * .16, w = .27 * sqrt(max(0., 1. - q.y * q.y)) * (.72 + .28 * step(.35, fract(q.y * 4. + abs(q.x) * 2.))) * smoothstep(1., .55, q.y), e = abs(q.x - bend) - w, m = smoothstep(.04, -.03, e), sp = smoothstep(.05, .01, abs(q.x - bend)) * step(abs(q.y), .95); solid = mix(ink, own, .10 + .22 * step(0., q.x - bend)); a = max(m, sp) * .97 * fade; glow = (own * smoothstep(.10, .0, abs(e)) * step(abs(q.y), .9) * .35 + lit * sp * .25) * fade;',
  },
  // El espacio partido en lonchas que no encajan.
  void: {
    ink: '#0a0216', own: '#a23cff', lit: '#f0dcff', grain: 0.19, reach: 1.1, fall: 0, spin: 2.5, pull: 0.55,
    ribbon: `float cut_ = floor(s * 5.), band = step(.40, hash(cut_ * 1.7 + floor(time * 8.))), slip = (hash(cut_ + floor(time * 10.)) - .5) * .46, w = .05 + .10 * hash(cut_ + 3.);
      float yy = y - slip, m = smoothstep(w, w - .012, abs(yy)) * band, edge = smoothstep(.016, .0, abs(abs(yy) - w)) * band;
      solid = ink; a = m * .82 * on; glow = (lit * edge * .9 + own * m * .16) * on;`,
    mote: 'float sq = max(abs(q.x), abs(q.y)), m = smoothstep(.09, .02, abs(sq - .52)) * step(-.42, q.x + q.y * .6), c = smoothstep(.20, .12, max(abs(q.x - .42), abs(q.y + .42))); solid = ink; a = (smoothstep(.62, .5, sq) * .55 + m * .4) * fade; glow = (own * m * .9 + lit * (m * .5 + c * .9)) * fade;',
  },
  // Cortina de arena dorada; la cruz de la vida.
  duna: {
    ink: '#5e3a10', own: '#e0a040', lit: '#fff2c0', grain: 0.23, reach: 1, fall: 0.9, spin: 0.7, pull: 0.45,
    ribbon: `vec2 gq = vec2(s * 74., (uy + time * 1.7) * 52.); float drop = -uy + .04, grain_ = hash2(floor(gq)), thread = noise(vec2(s * 26., 4.));
      float m = step(.40, grain_) * smoothstep(.62, .30, length(fract(gq) - .5)) * smoothstep(.30, .60, thread) * smoothstep(0., .05, drop) * smoothstep(.60, .1, drop) * on;
      solid = mix(own, lit, grain_); a = m * .95; glow = lit * m * .25;`,
    mote: 'float loop = abs(length((P - vec2(0., -.44)) / vec2(.74, 1.)) - .33), m = smoothstep(.13, .07, loop); m = max(m, step(abs(P.x), .095 + .05 * smoothstep(.3, .9, P.y)) * step(-.14, P.y) * step(P.y, .88)); m = max(m, step(abs(P.y - .06), .095 + .05 * abs(P.x)) * step(abs(P.x), .52)); solid = mix(own, lit, .35 + .4 * step(P.x, 0.)); a = m * fade; glow = lit * m * .45 * (1. - l) * fade;',
  },
  // Runas que se graban por el camino.
  fimbul: {
    ink: '#0e2f52', own: '#6fd0ff', lit: '#f4ffff', grain: 0.23, reach: 1, fall: 0.3, spin: 0.5, pull: 0.3,
    ribbon: `float n_ = floor(b / .34), k = hash(n_ + floor(seed * 90.)), dd = rune(vec2(b - (n_ + .5) * .34, uy) / .17, k) * .17;
      float m = smoothstep(.020, .008, dd); solid = ink; a = (smoothstep(.055, .01, dd) * .55) * on; glow = (lit * m * 1.1 + own * exp(-dd * 26.) * .45) * on;`,
    mote: 'float dd = rune(vec2(P.x, -P.y) / .78, fract(k * 7.3)); float m = smoothstep(.17, .07, dd); solid = ink; a = smoothstep(.42, .1, dd) * .6 * fade; glow = (lit * m * .95 + own * exp(-dd * 5.) * .35) * fade;',
  },
  // La rueda que gira; pétalos de loto.
  samsara: {
    ink: '#5c1030', own: '#ff8a3c', lit: '#ffe3a6', grain: 0.20, reach: 1, fall: 0.35, spin: 2, pull: 0.45,
    ribbon: `float m = 0.;
      for (int i = 0; i < 3; i++) { float k = float(i), R = .29 * (1. - k * .26); vec2 q = turnBy((time * 8. + k) * (mod(k, 2.) * 2. - 1.)) * vec2(b - .10 - k * .52, y); float r = length(q), g = atan(q.y, q.x);
        float w = smoothstep(.020, .005, abs(r - R)) + smoothstep(.013, .003, abs(r - R * .78)) + smoothstep(.018, .005, abs(r - R * .24)) + smoothstep(.016, .004, abs(sin(g * 4.)) * r * .25) * step(R * .24, r) * step(r, R * .78) + smoothstep(.02, .005, abs(r - R * 1.12)) * step(.55, abs(cos(g * 8.)));
        m = max(m, min(w, 1.) * (1. - k * .28)); }
      solid = ink; a = m * .6 * leave; glow = (lit * m * .8 + own * m * .5) * leave;`,
    mote: 'float u = q.y * .5 + .5, w = .40 * sin(PI * pow(clamp(u, 0., 1.), .7)), m = smoothstep(.04, -.04, abs(q.x) - w) * step(abs(q.y), 1.); solid = mix(rgb(1., .30, .52), rgb(1., .90, .86), smoothstep(.1, .9, u)); solid *= .86 + .14 * step(0., q.x); a = m * .96 * fade;',
  },
  // Trazo de pincel y nubes doradas; monedas con su agujero cuadrado.
  jade: {
    ink: '#062c22', own: '#2fcf96', lit: '#fff0b4', grain: 0.19, reach: 1, fall: 1.1, spin: 0.6, pull: 0.35,
    ribbon: `float u = clamp(b / 2.3, 0., 1.), w = .17 * smoothstep(-.03, .18, b) * (1.1 - u), hair = noise(vec2(b * 1.3, y * 60.)) * .6 + noise(vec2(b * 3.4, y * 130.)) * .4;
      float stroke = smoothstep(w, w - .03, abs(y)) * smoothstep(.18 + u * .55, .30 + u * .55, hair);
      float n_ = floor(b / .46), sd = mod(n_, 2.) * 2. - 1.; vec2 q = vec2(b - (n_ + .5) * .46, (y - sd * .17) * sd); float r = length(q), g = atan(q.y, q.x);
      float curl = smoothstep(.013, .004, abs(fract(r / .062 - g / (2. * PI)) - .5) * .062) * smoothstep(.155, .14, r);
      solid = mix(ink, own, .25 * hair); a = stroke * .88 * on; glow = lit * curl * .95 * on; a = max(a, curl * .5 * on);`,
    mote: 'float turn_ = .35 + .65 * abs(cos(l * 7. + k * 9.)), r = length(vec2(P.x / turn_, P.y)), h = max(abs(P.x / turn_), abs(P.y)); float m = smoothstep(.84, .78, r) * smoothstep(.22, .28, h), edge = smoothstep(.10, .03, abs(r - .74)) + smoothstep(.08, .02, abs(h - .30)); solid = mix(mix(own * .55, lit, .35), lit, edge * .8); a = m * fade; glow = lit * edge * m * .4 * fade;',
  },
  // Greca de oro; hojas de laurel.
  olimpo: {
    ink: '#5a3d08', own: '#ffcf4f', lit: '#fffbe2', grain: 0.19, reach: 1, fall: 0.7, spin: 3, pull: 0.4,
    ribbon: `float dd = 9.;
      for (int i = 0; i < 2; i++) { float sd = float(i) * 2. - 1.; vec2 c = vec2(fract(b / .24) * 6., (y * sd - .11) / .024); 
        dd = min(dd, min(min(seg(c, vec2(0., 0.), vec2(0., 5.)), seg(c, vec2(0., 5.), vec2(4., 5.))), min(min(seg(c, vec2(4., 5.), vec2(4., 2.)), seg(c, vec2(4., 2.), vec2(2., 2.))), min(seg(c, vec2(2., 2.), vec2(2., 3.4)), seg(c, vec2(0., 0.), vec2(6., 0.)))))); }
      float m = smoothstep(.62, .30, dd); solid = ink; a = m * .55 * on; glow = mix(own, lit, .55) * m * .95 * on;`,
    mote: 'float w = .30 * (1. - q.y * q.y) * (1. - q.y * .25), m = smoothstep(.05, -.03, abs(q.x) - w) * step(abs(q.y), 1.), vein = smoothstep(.05, .01, abs(q.x)); solid = mix(own * .62, lit, .25 + .5 * step(0., q.x)); solid = mix(solid, ink, vein * .5); a = m * .97 * fade; glow = lit * m * .18 * fade;',
  },
  // Disco solar con sus rayos y filo de obsidiana.
  sol: {
    ink: '#1a1420', own: '#ffae22', lit: '#fff7b8', grain: 0.20, reach: 1.1, fall: 1.1, spin: 4, pull: 0.4,
    ribbon: `vec2 q = turnBy(time * 2.5) * vec2(b - .12, y); float r = length(q), g = atan(q.y, q.x), ray = abs(fract(g / (2. * PI) * 12.) - .5) * 2.;
      float sun = smoothstep(.015, -.015, r - (.17 + .16 * ray)) * smoothstep(-.012, .012, r - .155) + smoothstep(.016, .004, abs(r - .13)) + smoothstep(.014, .004, abs(r - .07));
      float n_ = floor(b / .15), x = b - (n_ + .5) * .15, tooth = smoothstep(.01, -.01, abs(x) * .85 + abs(abs(y) - .21) * 1. - .060) * step(.5, b);
      solid = mix(own, ink, tooth); a = max(min(sun, 1.) * .6 * leave, tooth * .95 * on); glow = (mix(own, lit, .6) * min(sun, 1.) * .9) * leave + lit * tooth * step(0., x) * .22 * on;`,
    mote: 'float e = max(max(q.x * .95 + q.y * .38, -q.x * .8 + q.y * .55), -q.y * .92 - q.x * .25) - .42, m = smoothstep(.03, -.03, e), rim = smoothstep(.13, .02, abs(e + .05)); solid = mix(ink, rgb(.34, .38, .52), smoothstep(-.1, .5, q.x + q.y)); a = m * fade; glow = (own * rim * .8 + lit * pow(rim, 4.) * .5) * smoothstep(.09, .0, e) * fade;',
  },
  // Huellas de la bestia que corre al lado; plumas.
  bestiario: {
    ink: '#33280f', own: '#d9a13a', lit: '#fff0c0', grain: 0.24, reach: 1, fall: 0.3, spin: 1.4, pull: 0.3,
    ribbon: `float n_ = floor(s / .36), sd = mod(n_, 2.) * 2. - 1.; vec2 q = vec2(s - (n_ + .5) * .36, y - sd * .17) / .11;
      float pad = length((q + vec2(.35, 0.)) / vec2(.62, .72)) - 1.;
      for (int i = 0; i < 4; i++) { float at = (float(i) - 1.5) * .62; pad = min(pad, length((q - vec2(cos(at) * .78 - .18, sin(at) * 1.02)) / vec2(.27, .22)) - 1.); }
      float m = smoothstep(.12, -.08, pad) * step(s, go * len - .1) * smoothstep(2.3, 1.2, b); solid = ink; a = m * .6; glow = mix(own, lit, .5) * m * .95 * (1. - gone);`,
    mote: 'float bend = q.y * q.y * .18, w = .26 * sqrt(max(0., 1. - q.y * q.y)) * (.78 + .22 * step(.3, fract(q.y * 5. + abs(q.x) * 2.5))), e = abs(q.x - bend) - w, m = smoothstep(.05, -.03, e), sp = smoothstep(.05, .01, abs(q.x - bend)) * step(abs(q.y), .96); solid = mix(mix(rgb(.36, .19, .07), own, smoothstep(.5, -.6, q.y)), lit, max(sp, step(.62, q.y) * .6)); a = max(m, sp) * .97 * fade;',
  },
  // Moscas.
  plaga: {
    ink: '#141a06', own: '#9fd11f', lit: '#efffa0', grain: 0.17, reach: 1.1, fall: -0.2, spin: 0, pull: 0.3,
    ribbon: `float body_ = 0., wing = 0.;
      for (int i = 0; i < 9; i++) { float k = float(i); vec2 q = vec2(b, y) - vec2(k * .22 + sin(time * 9. + k * 5.) * .10, sin(time * 11. + k * 3.7) * .26);
        body_ = max(body_, smoothstep(1., .7, length(q / vec2(.040, .020)))); float flap = .5 + .5 * sin(time * 70. + k * 3.); wing = max(wing, smoothstep(1., .5, length(vec2(q.x - .006, abs(q.y) - .030) / vec2(.018, .014 + .024 * flap)))); }
      solid = mix(lit, ink, body_); a = max(body_, wing * .55) * on; glow = own * wing * .25 * on;`,
    mote: 'vec2 z = turnBy(sin(l * 18. + k * 9.) * .9 + k * 6.) * P; float flap = .5 + .5 * sin(l * 190. + k * 20.), body_ = smoothstep(1., .75, length(z / vec2(.17, .34))), head = smoothstep(1., .75, length((z - vec2(0., -.38)) / vec2(.13, .12))), wing = smoothstep(1., .55, length((vec2(abs(z.x), z.y) - vec2(.30, .06)) / vec2(.30 * (.5 + .5 * flap), .40))); solid = mix(lit, mix(ink, own, .18 * step(z.x, 0.)), max(body_, head)); a = max(max(body_, head), wing * .5) * fade; glow = own * wing * .2 * fade;',
  },
  // Escamas de ola y burbujas.
  marea: {
    ink: '#053247', own: '#35cfd6', lit: '#e6fffb', grain: 0.19, reach: 1, fall: -0.7, spin: 0, pull: 0.35,
    ribbon: `vec2 g = vec2(b * 4.2, uy * 9. + 20.); float row = floor(g.y); g.x += mod(row, 2.) * .5; vec2 u = vec2(fract(g.x) - .5, fract(g.y)); float r = length(vec2(u.x, u.y * .55));
      float arc = smoothstep(.055, .015, abs(r - .44)) + smoothstep(.045, .012, abs(r - .29)) * .8 + smoothstep(.04, .01, abs(r - .14)) * .6, w = .25 * clamp(1. - b / 2.1, 0., 1.);
      float m = min(arc, 1.) * smoothstep(w, w - .05, abs(y)) * step(0., b); solid = own; a = m * .5 * on; glow = lit * m * .75 * on;`,
    mote: 'float rim = smoothstep(.09, .02, abs(d - .62)), film = smoothstep(.62, .2, d), shine = smoothstep(.16, .06, length(P - vec2(-.24, -.26))) + smoothstep(.34, .0, length(P - vec2(.2, .28))) * .35 * step(d, .6); solid = mix(own, lit, rim); a = (rim * .8 + film * .16 + shine * .5) * fade; glow = lit * (rim * .35 + shine * .8) * fade;',
  },
  // Engranajes en marcha.
  forja: {
    ink: '#2a1206', own: '#ff9838', lit: '#fff2d0', grain: 0.20, reach: 1, fall: 1.5, spin: 4, pull: 0.35,
    ribbon: `float m = 0., edge = 0.;
      for (int i = 0; i < 3; i++) { float k = float(i), sd = mod(k, 2.) * 2. - 1., R = .20 * (1. - k * .2); vec2 q = vec2(b - .10 - k * .36, y - sd * k * .05); float dd = cog(turnBy(time * 6. * sd + k * .4) * q / R) * R;
        m = max(m, smoothstep(.006, -.006, dd)); edge = max(edge, smoothstep(.016, .002, abs(dd))); }
      solid = mix(ink, rgb(.52, .33, .16), .55); a = m * .9 * leave; glow = (lit * edge * .55 + own * edge * .55) * leave;`,
    mote: 'float dd = cog(q / .74), m = smoothstep(.05, -.05, dd), edge = smoothstep(.13, .02, abs(dd)); solid = mix(rgb(.30, .16, .07), rgb(.86, .60, .30), .35 + .4 * (q.x * .5 - P.y * .5 + .5)); a = m * fade; glow = (own * edge * .55 + lit * pow(edge, 3.) * .3) * (1. - l * .6) * fade;',
  },
  // Mecha que chisporrotea; tuercas.
  goblins: {
    ink: '#25300a', own: '#b9ea2f', lit: '#fff59a', grain: 0.18, reach: 1.15, fall: 1.4, spin: 6, pull: 0.25,
    ribbon: `float m = 0., beat = floor(time * 22.), hot_ = 0.;
      for (int i = 0; i < 9; i++) { float k = float(i), at = (hash(k + beat) - .5) * 2.9, far = .15 + hash(k * 3. + beat) * .50; vec2 q = turnBy(at) * vec2(b - .05, y); float line_ = smoothstep(.014, .002, abs(q.y)) * step(0., q.x) * step(q.x, far); m = max(m, line_ * (1. - q.x / far)); hot_ = max(hot_, smoothstep(.030, .006, length(q - vec2(far, 0.)))); }
      float core = exp(-dot(vec2(b, y), vec2(b, y)) * 90.); solid = own; a = m * .5 * leave; glow = (mix(own, lit, m) * m * 1.3 + lit * (hot_ + core * 1.3)) * leave;`,
    mote: 'float six = mod(atan(q.y, q.x), PI / 3.) - PI / 6., hx = d * cos(six), m = smoothstep(.68, .62, hx) * smoothstep(.30, .36, d), edge = smoothstep(.10, .02, abs(hx - .62)) + smoothstep(.08, .02, abs(d - .36)); solid = mix(rgb(.30, .30, .26), rgb(.78, .76, .62), .4 + .4 * (q.x * .4 - P.y * .5 + .4)); solid = mix(solid, own, edge * .35); a = m * fade; glow = lit * edge * m * .22 * fade;',
  },
  // Aspa de Borgoña y humo de pólvora.
  tercios: {
    ink: '#3b120c', own: '#e0492e', lit: '#ffe7b8', grain: 0.20, reach: 1, fall: 0.6, spin: 1, pull: 0.25,
    ribbon: `float n_ = floor(b / .44); vec2 q = vec2(b - (n_ + .5) * .44, y); float x = abs(abs(q.x) - abs(q.y)) * .7071, along = length(q);
      float knot = smoothstep(.030, .018, abs(abs(abs(q.x) - abs(q.y)) * .7071 - .03) + abs(fract(along / .085) - .5) * .05), m = max(smoothstep(.022, .012, x), knot * .8) * smoothstep(.205, .18, max(abs(q.x), abs(q.y)));
      solid = own; a = m * .9 * on * (1. - n_ * .16); glow = (own * m * .5 + lit * smoothstep(.008, .0, x) * m * .4) * on;`,
    mote: 'float x = abs(abs(q.x) - abs(q.y)) * .7071, m = smoothstep(.15, .09, x + .05 * step(.5, fract(d * 4.5))) * smoothstep(.72, .64, max(abs(q.x), abs(q.y))); solid = own; a = m * fade; glow = (own * .35 + lit * smoothstep(.05, .0, x) * .35) * m * fade;',
  },
  // Doblones.
  corsarios: {
    ink: '#06302c', own: '#4fd8b4', lit: '#f2ffe0', grain: 0.17, reach: 1.05, fall: 1.9, spin: 0, pull: 0.35,
    ribbon: `float n_ = floor(b / .24), face_ = abs(cos(time * 8. + n_ * 1.9)); vec2 q = vec2(b - (n_ + .5) * .24, y - (hash(n_ + 2.) - .5) * .42) / .068; q.x /= max(.18, face_);
      float r = length(q), m = smoothstep(1., .9, r), edge = smoothstep(.16, .05, abs(r - .76)); solid = mix(rgb(.85, .52, .10), rgb(1., .86, .38), .5 + q.y * .4); a = m * on; glow = rgb(1., .9, .55) * (edge * .45 + pow(face_, 20.) * .7) * m * on;
      float mist = smoothstep(.45, .85, fbm(vec2(b * 2. - time * 1.5, y * 4.))) * smoothstep(.40, .05, abs(y)); a = max(a, mist * .34 * on); solid = mix(mix(own, lit, .6), solid, m);`,
    mote: 'float turn_ = max(.14, abs(cos(l * 17. + k * 9.))), r = length(vec2(P.x / turn_, P.y)), m = smoothstep(.80, .74, r), edge = smoothstep(.10, .03, abs(r - .62)), mark = smoothstep(.10, .04, abs(abs(P.x / turn_) - abs(P.y)) * .7) * step(r, .44); solid = mix(rgb(.80, .46, .08), rgb(1., .85, .36), .5 - P.y * .5); solid = mix(solid, rgb(.55, .30, .04), max(edge, mark) * .55); a = m * fade; glow = rgb(1., .92, .6) * m * (pow(turn_, 24.) * .8 + .05) * fade;',
  },
  // Micelio que se ramifica; setas que brillan.
  hongos: {
    ink: '#24164a', own: '#9b74e0', lit: '#b8ffe8', grain: 0.21, reach: 0.95, fall: -0.3, spin: 0, pull: 0.3,
    ribbon: `float web = 0., node = 0., front = go * len;
      for (int i = 0; i < 5; i++) { float k = float(i), yy = (noise(vec2(s * 2.4 + k * 7., k)) - .5) * .9 * smoothstep(0., .5, s) * smoothstep(0., .4, len - s); web = max(web, smoothstep(.016, .004, abs(y - yy))); vec2 q = vec2(fract(s * 3.2 + k * .2) - .5, 0.) / 3.2; node = max(node, smoothstep(.034, .010, length(vec2(q.x, y - yy)))); }
      float grown = step(s, front) * (1. - gone); solid = mix(ink, own, .7); a = max(web * .75, node) * grown * .8; glow = (own * web * .55 + lit * node * 1.1) * grown;`,
    mote: 'vec2 z = P; z.x += sin(l * 6. + k * 9.) * .06; float cap = smoothstep(.05, -.03, length(z / vec2(.66, .52) - vec2(0., -.20)) - 1.) * step(z.y, .04), stem = step(abs(z.x), .13 + .05 * z.y) * step(.02, z.y) * step(z.y, .72), dot_ = smoothstep(.13, .07, min(length(z - vec2(-.26, -.24)), min(length(z - vec2(.20, -.34)), length(z - vec2(.34, -.10))))); solid = mix(mix(own * .9, ink, z.y * .8 + .4), rgb(.92, .88, .80), stem * (1. - cap)); a = max(cap, stem) * fade; glow = (lit * dot_ * cap * .95 + own * cap * .25 + lit * exp(-d * d * 3.) * .10) * fade;',
  },
  // Lacería de oro; pepitas.
  enanos: {
    ink: '#3a2010', own: '#e8a040', lit: '#fff0c0', grain: 0.17, reach: 1, fall: 2, spin: 4, pull: 0.3,
    ribbon: `float p1 = sin(b * 9.) * .12, p2 = -p1, over = step(0., cos(b * 9.)), d1 = abs(y - p1) / sqrt(1. + pow(cos(b * 9.) * 1.08, 2.)), d2 = abs(y - p2) / sqrt(1. + pow(cos(b * 9.) * 1.08, 2.));
      float b1 = smoothstep(.034, .026, d1), b2 = smoothstep(.034, .026, d2), first = over > .5 ? b1 : b2, dd = first > .01 ? (over > .5 ? d1 : d2) : (over > .5 ? d2 : d1), band = max(b1, b2);
      solid = mix(ink, own, smoothstep(.030, .018, dd)); solid = mix(solid, lit, smoothstep(.010, .003, dd) * .8); a = band * .95 * on; glow = lit * smoothstep(.009, .0, dd) * band * .35 * on;`,
    mote: 'vec2 g = shards(q * 1.8 + k * 9.); float e = d + (noise(q * 2.2 + k * 7.) - .5) * .35, m = smoothstep(.66, .60, e); solid = mix(mix(rgb(.48, .24, .06), own, .5), lit, g.y * .75); a = m * fade; glow = lit * m * step(.72, g.y) * .5 * (1. - l) * fade;',
  },
  // El galope: rachas largas y herraduras.
  centauros: {
    ink: '#4a3312', own: '#d9a84e', lit: '#fff6d0', grain: 0.20, reach: 1.05, fall: 1, spin: 3, pull: 0.3,
    ribbon: `float streak = smoothstep(.84, .96, noise(vec2(s * .9 - time * 8., y * 46.))) * smoothstep(.36, .15, abs(y)) * on;
      float n_ = floor(s / .40), sd = mod(n_, 2.) * 2. - 1.; vec2 q = vec2(s - (n_ + .5) * .40, y - sd * .17) / .10; vec2 z = vec2(abs(q.y), q.x - .15); float bow = z.y > 0. ? length(z) - .62 : z.x - .62 - z.y * .2, shoe = smoothstep(.20, .10, abs(bow)) * step(-.95, z.y);
      float m = shoe * step(s, go * len - .1) * smoothstep(2.2, 1.1, b) * (1. - gone); solid = mix(ink, own, .4); a = max(m * .8, streak * .5); glow = lit * (m * .55 + streak * .6);`,
    mote: 'vec2 z = vec2(abs(q.x), q.y + .12); float bow = z.y < 0. ? length(z) - .50 : z.x - .50 + z.y * .22, m = smoothstep(.17, .12, abs(bow)) * step(z.y, .80), hole = smoothstep(.06, .03, abs(bow)) * step(.45, fract((z.y < 0. ? atan(z.x, -z.y) * .5 : .79 + z.y) * 3.4)) * step(z.y, .66); solid = mix(rgb(.36, .33, .30), rgb(.86, .82, .74), .4 - P.y * .4 + P.x * .2); solid = mix(solid, ink, hole * .7); a = m * fade; glow = lit * m * .12 * fade;',
  },
  // Los muros del laberinto.
  minotauros: {
    ink: '#3a150a', own: '#d2693c', lit: '#ffe0a0', grain: 0.20, reach: 1, fall: 1.6, spin: 2, pull: 0.3,
    ribbon: `vec2 g = vec2(b / .105, y / .105 + .5), c = floor(g), u = fract(g) - .5; float side_ = step(.5, hash2(c + floor(seed * 50.)));
      float wall_ = smoothstep(.17, .09, mix(abs(u.y + .5 - step(0., u.y)), abs(u.x + .5 - step(0., u.x)), side_)), rows = step(abs(c.y), 2.) ; float m = wall_ * rows * smoothstep(.30, .22, abs(y));
      solid = ink; a = m * .7 * on; glow = mix(own, lit, .55) * m * .85 * on;`,
    mote: 'float sq = max(abs(q.x), abs(q.y)), m = smoothstep(.10, .05, abs(sq - .62)) * (1. - step(.38, q.x) * step(abs(q.y - .36), .16)); m = max(m, smoothstep(.10, .05, abs(sq - .30)) * (1. - step(q.x, -.1) * step(abs(q.y), .14))); solid = mix(ink, own, .55); a = (m * .9 + smoothstep(.72, .6, sq) * .35) * fade; glow = mix(own, lit, .6) * m * .6 * fade;',
  },
  // Dientes de pintura de guerra; colmillos.
  orcos: {
    ink: '#1c0d08', own: '#d8431f', lit: '#ffc080', grain: 0.19, reach: 1.05, fall: 1.7, spin: 4, pull: 0.35,
    ribbon: `float rough = (noise(vec2(b * 9., y * 30.)) - .5) * .05, tooth = .13 + .15 * abs(fract(b * 4.2 + .1) * 2. - 1.) * clamp(1.1 - b / 2., 0., 1.);
      float m = smoothstep(.012, -.012, abs(y) + rough - tooth) * smoothstep(-.02, .02, abs(y) + rough * 1.5 - .125) * step(0., b), hair = step(.22, noise(vec2(b * 3., y * 70.)));
      solid = mix(ink, own, .72); a = m * hair * .92 * on; glow = (own * .35 + lit * smoothstep(.03, .0, abs(abs(y) + rough - tooth)) * .5) * m * on;`,
    mote: 'float u = clamp(q.y * .5 + .5, 0., 1.), c = (u - .5) * (u - .5) * 1.5 - .2, w = .24 * (1. - u) * smoothstep(0., .06, u), m = smoothstep(.035, -.035, abs(q.x - c) - w) * step(abs(q.y), .98); solid = mix(rgb(.97, .90, .72), rgb(.50, .28, .12), smoothstep(.35, .0, u)); solid *= .74 + .26 * step(c, q.x); a = m * fade;',
  },
  // Aurora boreal sobre el camino; gotas de ámbar.
  kalevala: {
    ink: '#1d3a4a', own: '#7fe6c8', lit: '#ffe6ae', grain: 0.18, reach: 1, fall: 0.6, spin: 1, pull: 0.3,
    ribbon: `float wave = sin(s * 2.6 - time * 2.) * .05, h = (uy - wave + .02) / .62, ray = .45 + .55 * noise(vec2(s * 11. + time * 1.4, 2.)), veil_ = smoothstep(0., .05, h) * pow(max(0., 1. - h), 1.5) * ray * smoothstep(-.1, .3, b) * clamp(1. - b / 2.8, 0., 1.) * leave;
      vec3 sky = mix(rgb(.15, 1., .62), rgb(.70, .28, 1.), smoothstep(.1, .8, h)); float hem = smoothstep(.03, .0, abs(h - .03)) * on; solid = sky; a = veil_ * .30; glow = sky * (veil_ * .95 + hem * .35);`,
    mote: 'float w = P.y > 0. ? length(vec2(P.x, P.y)) - .52 : max(0., abs(P.x) - .52 * clamp(1. + P.y * 1.05, 0., 1.)), m = P.y > 0. ? smoothstep(.04, -.04, w) : smoothstep(.06, .0, w) * step(-.95, P.y); float in_ = length(P - vec2(.08, .16)); solid = mix(rgb(1., .66, .12), rgb(.62, .25, .02), smoothstep(.0, .55, in_)); a = m * .95 * fade; glow = (rgb(1., .72, .2) * smoothstep(.5, .0, in_) * .5 + rgb(1., .97, .86) * smoothstep(.16, .05, length(P - vec2(-.18, -.02)))) * m * fade;',
  },
  // Huellas de tres dedos; caracolas fósiles.
  colosos: {
    ink: '#2c2a14', own: '#c9963e', lit: '#ffe9b0', grain: 0.22, reach: 1, fall: 1.8, spin: 2, pull: 0.25,
    ribbon: `float n_ = floor(s / .46), sd = mod(n_, 2.) * 2. - 1.; vec2 q = vec2(s - (n_ + .5) * .46, y - sd * .15) / .15; float foot = length((q + vec2(.55, 0.)) / vec2(.42, .34)) - 1.;
      for (int i = -1; i <= 1; i++) { vec2 z = turnBy(-float(i) * .62) * (q + vec2(.45, 0.)); float long_ = i == 0 ? 1.45 : 1.15; foot = min(foot, max(abs(z.y) / (.20 * clamp(1.12 - z.x / long_, 0., 1.) + .001) - 1., max(-z.x, z.x - long_) * 8.)); }
      float m = smoothstep(.15, -.15, foot) * step(s, go * len - .12) * smoothstep(2.4, 1.3, b) * (1. - gone); solid = ink; a = m * .75; glow = mix(own, lit, .35) * m * .8;`,
    mote: 'float a_ = atan(q.y, q.x), turnsIn = log(max(d, .06) / .78) / .42 * -1., sp = abs(fract(turnsIn - a_ / (2. * PI)) - .5) * 2., m = smoothstep(.84, .78, d), rib = .5 + .5 * sin(a_ * 22. + d * 9.); solid = mix(rgb(.38, .24, .10), rgb(.96, .84, .58), smoothstep(.10, .55, sp) * (.72 + .28 * rib)); a = m * fade; glow = lit * smoothstep(.75, 1., sp) * m * .10 * fade;',
  },
  // Dos cintas de seda grana ribeteadas de oro; estrellas.
  alba: {
    ink: '#5c1426', own: '#e0384a', lit: '#ffe29a', grain: 0.19, reach: 1.05, fall: 0.5, spin: 1.5, pull: 0.3,
    ribbon: `float m = 0., gold = 0., lit_2 = 0.;
      for (int i = 0; i < 2; i++) { float sd = float(i) * 2. - 1., ph = b * 4.4 - time * 8. + float(i) * 1.6, yy = sin(ph) * .13 * smoothstep(0., .4, b) + sd * .09, w = (.050 + .028 * cos(ph * 1. + .8)) * clamp(1.2 - b / 2.4, 0., 1.) * step(0., b), dd = abs(y - yy) - w; m = max(m, smoothstep(.006, -.006, dd)); gold = max(gold, smoothstep(.016, .006, abs(dd + .012)) * step(.01, w)); lit_2 = max(lit_2, smoothstep(.0, 1., cos(ph + .5)) * smoothstep(.006, -.006, dd)); }
      solid = mix(mix(ink, own, .45 + .55 * lit_2), lit, gold); a = m * .96 * on; glow = (lit * gold * .45 + own * lit_2 * .12) * on;`,
    mote: 'float at = mod(atan(q.x, -q.y) + PI / 5., 2. * PI / 5.) - PI / 5.; vec2 z = vec2(abs(sin(at)), cos(at)) * d; float e = (z.x * .951 + (z.y - .74) * .55), m = smoothstep(.04, -.04, max(e, z.x * .809 + z.y * .588 - .62)); solid = mix(own, lit, .75 + .25 * step(0., sin(at))); solid *= .82 + .18 * step(0., sin(at)); a = m * fade; glow = lit * m * (.28 + .3 * (1. - l)) * fade;',
  },
  // La cadena; eslabones partidos.
  grillete: {
    ink: '#15181c', own: '#98a4b0', lit: '#ffd8d0', grain: 0.19, reach: 1.05, fall: 2, spin: 4, pull: 0.3,
    ribbon: `float yy = y - sin(s * 3. - time * 5.) * .05 * clamp(b, 0., 1.), at = b - .16, best = 9., lift = 0.;
      for (int i = 0; i < 2; i++) { float side_ = float(i), n_ = floor(at / .34 - side_ * .5 + .5), x = at - (n_ + side_ * .5) * .34; if (n_ < 0.) continue;
        // Uno de frente, hueco, y el siguiente de canto: así se lee la cadena.
        float dd = side_ < .5 ? abs(length(vec2(max(0., abs(x) - .075), yy)) - .082) - .027 : length(vec2(max(0., abs(x) - .115), yy)) - .032; if (dd < best) { best = dd; lift = side_; } }
      float shackle = max(abs(length(vec2(b - .02, yy)) - .17) - .036, -(b + .02 + .11 - abs(yy) * .2)); best = min(best, shackle);
      float m = smoothstep(.006, -.006, best), shade = smoothstep(0., -.022, best) * (.50 + .50 * smoothstep(-.10, .10, uy));
      solid = mix(ink, own, shade); solid = mix(solid, rgb(.97, .98, 1.), smoothstep(-.014, -.024, best) * smoothstep(.0, .06, uy + lift * .03) * .6); a = m * clamp(1. - b / 2.9, 0., 1.) * 1.5 * leave; glow = lit * smoothstep(.010, .0, abs(best)) * .12 * on;`,
    mote: 'float dd = abs(length(vec2(q.x, max(0., abs(q.y) - .30))) - .38) - .115, m = smoothstep(.04, -.04, dd) * (1. - step(.1, q.x) * step(abs(q.y - .1), .15)); solid = mix(ink, own, smoothstep(0., -.10, dd) * (.55 + .45 * step(P.y, q.x))); a = m * fade; glow = rgb(.9, .14, .14) * smoothstep(.10, .0, abs(q.y - .1) - .12) * step(.1, q.x) * m * .7 * fade;',
  },
  // Hélice de oro y estrellas de la lámpara.
  genios: {
    ink: '#06333a', own: '#28c8bf', lit: '#ffe08a', grain: 0.19, reach: 1.1, fall: -0.45, spin: 0.8, pull: 0.5,
    ribbon: `float e = .19 * smoothstep(0., .5, b), ph = b * 6.5 - time * 10., h1 = smoothstep(.024, .005, abs(y - sin(ph) * e)), h2 = smoothstep(.016, .003, abs(y - sin(ph + 2.1) * e * 1.3));
      float n_ = floor(b * 3.2), tw = .5 + .5 * sin(time * 16. + n_ * 3.); vec2 q = vec2(fract(b * 3.2) - .5, 0.) / 3.2; q.y = y - (hash(n_ + 4.) - .5) * .52;
      float st = (exp(-abs(q.x) * 90. - abs(q.y) * 22.) + exp(-abs(q.y) * 90. - abs(q.x) * 22.)) * tw; solid = own; a = (h1 + h2 * .5) * .5 * on; glow = (lit * (h1 * .9 + h2 * .55) + lit * st * 1.9) * on;`,
    mote: 'float m = exp(-abs(q.x) * 15. - abs(q.y) * 2.6) + exp(-abs(q.y) * 15. - abs(q.x) * 2.6); vec2 z = turnBy(.7854) * q; m += (exp(-abs(z.x) * 20. - abs(z.y) * 5.) + exp(-abs(z.y) * 20. - abs(z.x) * 5.)) * .6; m *= smoothstep(1., .7, d); solid = own; a = exp(-d * d * 6.) * .3 * fade; glow = mix(own, lit, clamp(m * 1.5, 0., 1.)) * m * 1.25 * fade * (.65 + .35 * sin(l * 30. + k * 20.));',
  },
  // Tres zarpazos paralelos detrás de una luna en cuarto.
  licantropos: {
    ink: '#1a2238', own: '#a9bce8', lit: '#f6f9ff', grain: 0.20, reach: 1, fall: -0.15, spin: 0.6, pull: 0.45,
    ribbon: `float rake = 0.;
      for (int i = -1; i <= 1; i++) { float k = float(i), yy = y - k * .15 - sin(b * 3. + k) * .02, w = .026 * pow(clamp(1. - abs(b - 1.15 - k * .1) / (.85), 0., 1.), .6) * (.6 + .6 * noise(vec2(b * 14., k * 4.))); rake = max(rake, smoothstep(w, w * .3, abs(yy)) * step(.002, w)); }
      vec2 q = vec2(b - .10, uy); float moon = smoothstep(.235, .222, length(q)) * smoothstep(.182, .198, length(q - vec2(.085 * sign(vFlow.x), .06))); 
      solid = mix(own, lit, .6); a = max(rake * .8 * on, moon * .95 * leave); glow = (lit * rake * .5 + own * rake * .3) * on + lit * (moon * .55 + exp(-length(q) * 7.) * .18) * leave;`,
    mote: 'float m = smoothstep(.74, .67, d) * smoothstep(.52, .60, length(q - vec2(.27, -.15))); solid = mix(own, lit, .65 - q.x * .3); a = m * fade; glow = (lit * m * .45 + own * exp(-d * d * 3.5) * .16) * fade;',
  },
}

/** Lo que comparten varias firmas: un color, un trazo, las runas y una rueda dentada. */
export const PEOPLE_TOOLS = /* glsl */ `
  // El programa trabaja en luz lineal: sin esta cuenta, el rojo de una vidriera salía rosa.
  vec3 rgb(float r, float g, float b) { return pow(vec3(r, g, b), vec3(2.2)); }
  float seg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.)); }
  float rune(vec2 p, float k) {
    if (k < .25) return min(seg(p, vec2(-.35, -1.), vec2(-.35, 1.)), min(seg(p, vec2(-.35, 1.), vec2(.45, .45)), seg(p, vec2(-.35, .35), vec2(.45, -.2))));
    if (k < .5) return min(seg(p, vec2(-.35, -1.), vec2(-.35, 1.)), min(seg(p, vec2(-.35, .8), vec2(.4, .3)), seg(p, vec2(.4, .3), vec2(-.35, -.2))));
    if (k < .75) return min(seg(p, vec2(0., -1.), vec2(0., 1.)), min(seg(p, vec2(0., 1.), vec2(-.5, .4)), seg(p, vec2(0., 1.), vec2(.5, .4))));
    return min(seg(p, vec2(-.5, -1.), vec2(.5, 1.)), seg(p, vec2(-.5, 1.), vec2(.5, -1.)));
  }
  float cog(vec2 p) { float r = length(p), teeth = step(.5, fract(atan(p.y, p.x) / (2. * PI) * 9.)); return max(r - (.80 + .20 * teeth), .34 - r); }
`

/** Elementos que un pueblo lleva de otra manera: su fuego, su rayo o su agua se reconocen al instante. */
const OWN_MATTER: Readonly<Partial<Record<FactionId, Readonly<Partial<Record<ElementKind, readonly [ink: string, mid: string, hot: string]>>>>>> = {
  fury: { fire: ['#3a0500', '#ff4808', '#ffd044'] },
  genios: { fire: ['#04303a', '#16b8b0', '#ffe9a8'], lightning: ['#05363c', '#3fe0d4', '#fff3c4'], smoke: ['#0c2a33', '#3f97a0', '#e6dcb0'], wind: ['#1c5a60', '#9ff0e4', '#fff6d2'] },
  samsara: { fire: ['#6b0d3a', '#ff5a3c', '#ffd9a0'] },
  sol: { fire: ['#5a2500', '#ffab1f', '#fffbd0'], light: ['#7a3c00', '#ffb020', '#fffbd8'] },
  enanos: { fire: ['#5a1c06', '#ff8c2a', '#fff2c4'] },
  orcos: { fire: ['#1d0f0c', '#e23a16', '#ffb36a'] },
  void: { fire: ['#16022a', '#a02cff', '#ffd6ff'], poison: ['#1e0836', '#b04cff', '#e6ff9a'] },
  goblins: { fire: ['#4a2a06', '#ffb31f', '#f7ff9e'], lightning: ['#21340a', '#b8f03a', '#fdffe0'] },
  forja: { fire: ['#3a1005', '#ff7a1c', '#ffffff'], smoke: ['#2a2420', '#8e8378', '#efe6d8'] },
  olimpo: { lightning: ['#4a3208', '#ffd257', '#fffef0'] },
  corsarios: { lightning: ['#06343a', '#58e6c8', '#f2fff8'], water: ['#06382f', '#2fb594', '#eafff2'] },
  licantropos: { lightning: ['#1b2544', '#b4c8ff', '#ffffff'], shadow: ['#0a0f1e', '#5c74b8', '#dfe8ff'], frost: ['#24344f', '#a8c4ea', '#f6faff'] },
  tercios: { smoke: ['#2c2622', '#948779', '#f0e4cc'] },
  kalevala: { frost: ['#1a4a5c', '#8fe8dc', '#fff6dc'], shadow: ['#0a1620', '#3f7f96', '#d6fff2'] },
  grillete: { shadow: ['#0c0506', '#a8202c', '#ffd0c8'], poison: ['#20240a', '#98a81e', '#f0ffae'] },
  jade: { water: ['#05402f', '#26b98a', '#f4ffe2'], poison: ['#4a0d0a', '#e0482e', '#ffd2a0'] },
  marea: { water: ['#043a4c', '#17b4c4', '#e6fffb'] },
  alba: { light: ['#7a1c2c', '#ffb64a', '#fff6de'] },
  hongos: { shadow: ['#140a30', '#6f4bd0', '#b8ffe8'], arcane: ['#2a1a5e', '#9a78f0', '#c8fff0'] },
  bestiario: { poison: ['#243608', '#a8c81e', '#f6ffb0'], water: ['#0a3a4e', '#3a9ec0', '#f0fbff'] },
}
export const ownMatter = (people: FactionId | undefined, element: string) => (people ? OWN_MATTER[people]?.[element as ElementKind] : undefined)
