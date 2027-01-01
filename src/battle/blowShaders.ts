import type { BlowMark, StrikeMatter } from './elements'

/**
 * La marca de los golpes cuerpo a cuerpo sobre quien los recibe: el tajo, el
 * zarpazo, los dientes, el agujero y el mazazo. Comparten reloj y programas con
 * los elementos (ver elementShaders.ts) para que un sabueso de brasa pueda
 * morder y quemar a la vez. Las fauces, los cuernos y los picos que las hacen
 * son cuerpos con volumen y están en BodyStrikes.tsx.
 *
 * `p` va de -1 a 1 (la marca mide unas dos cartas), `r` y `g` son distancia y
 * ángulo al centro, `t` el tiempo desde el golpe, de 0 a 1.
 */
const TURN = /* glsl */ `mat2 turnBy(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }`

/**
 * Dónde entra cada uña de un ave y cómo tira de la carta. Lo usan el dibujo y la
 * garra de TalonStrike.tsx: si no coinciden, la herida se abre sola.
 */
export const TALON = {
  holes: [[-0.335, -0.235], [0.060, -0.480], [0.375, -0.200], [0.205, 0.330]],
  /** Tramo de `t` en que tira, y cuánto sube. */
  from: 0.13, until: 0.40, rise: 0.27,
} as const
const vec = ([x, y]: readonly [number, number]) => `vec2(${x.toFixed(3)}, ${y.toFixed(3)})`

const MARK: Readonly<Record<BlowMark, string>> = {
  slash: /* glsl */ `
    float blade = 0., swath = 0.;
    for (int i = 0; i < 3; i++) {
      float k = float(i), born = k * .15, lt = (t - born) / .32;
      if (lt < 0. || k > 1.5 && heavy < .55) continue;
      float run = 1. - pow(1. - min(lt, 1.), 3.), dry = smoothstep(.7, 2.1, lt);
      float lean = (k < .5 ? -.62 : k < 1.5 ? .66 : -.05) + (fract(seed * (3. + k * 5.)) - .5) * .24;
      vec2 q = turnBy(lean) * p;
      if (k > .5 && k < 1.5) q.x = -q.x;
      // La hoja describe un arco; por dentro arrastra el brillo del acero.
      float bow = q.y - .17 + .40 * q.x * q.x, tips = 1. - smoothstep(.40, .96, abs(q.x));
      float behind = mix(-1.1, 1.1, run) - q.x, swept = smoothstep(0., .06, behind);
      float w = (.026 + heavy * .014) * sqrt(tips);
      blade = max(blade, smoothstep(w, w * .2, abs(bow)) * swept * (1. - dry));
      float open = (.40 + heavy * .10) * tips, under = clamp(-bow / max(open, .001), 0., 1.);
      float streak = .35 + .65 * smoothstep(.25, .8, noise(vec2(q.x * 1.6 + k * 5., bow * 34.)));
      float veil = step(bow, 0.) * step(.001, open) * pow(1. - under, 1.15) * streak * swept * exp(-max(behind, 0.) * mix(.35, 1.5, min(lt, 1.))) * (1. - smoothstep(.7, 1.9, lt));
      swath = max(swath, veil);
    }
    solid = mix(mid, hot, clamp(blade + swath * .5, 0., 1.)); a = max(blade, swath * .78);
    glow = hot * blade * .8 + mid * swath * .55;`,
  claw: /* glsl */ `
    float gash = 0., rim = 0.;
    for (int i = 0; i < 4; i++) {
      float k = float(i), lt = (t - k * .012) / .22;
      if (lt < 0.) continue;
      float run = 1. - pow(1. - min(lt, 1.), 2.4);
      vec2 q = turnBy(.50) * p;
      float long_ = .88 - abs(k - 1.4) * .13, yy = (q.y + (k - 1.5) * .06) / long_;
      float x = q.x - (k - 1.5) * .27 - sin(q.y * 2.1 + .4) * .08 - (noise(vec2(q.y * 8., k * 5. + seed * 9.)) - .5) * .06;
      // Cuatro desgarros con los bordes rotos que se abren de arriba abajo.
      float cut = mix(1.05, -1.05, run), on = step(abs(yy), 1.) * step(cut, yy);
      float open = pow(max(0., 1. - yy * yy), .75) * (.060 + heavy * .030) * smoothstep(0., .35, yy - cut) * (.65 + .7 * noise(vec2(q.y * 19., k * 9.)));
      float d = abs(x) - open;
      gash = max(gash, smoothstep(.012, -.012, d) * on * step(.005, open));
      rim = max(rim, exp(-abs(d) * 36.) * on * smoothstep(.0, .03, open));
    }
    float live = 1. - smoothstep(.55, 1., t), heat = 1. - smoothstep(.08, .6, t);
    solid = mix(ink, mid * .5, rim * .4); a = max(gash * .94, rim * .35) * live;
    glow = (hot * pow(rim, 2.5) * (.25 + heat) + mid * rim * (.45 + heat * .7)) * live;`,
  talon: /* glsl */ `
    // Las cuatro uñas entran hondas; al tirar hacia arriba cada agujero se alarga en un desgarro.
    float gash = 0., rim = 0., crack = 0., pull = ${TALON.rise.toFixed(3)} * smoothstep(${TALON.from.toFixed(3)}, ${TALON.until.toFixed(3)}, t);
    for (int i = 0; i < 4; i++) {
      float k = float(i);
      vec2 q = p - (i == 0 ? ${vec(TALON.holes[0])} : i == 1 ? ${vec(TALON.holes[1])} : i == 2 ? ${vec(TALON.holes[2])} : ${vec(TALON.holes[3])});
      q.x += (noise(vec2(q.y * 9., k * 5. + seed * 9.)) - .5) * .05 * smoothstep(0., .06, q.y);
      float along = clamp(q.y / max(pull, .001), 0., 1.), R = (.044 + heavy * .020) * smoothstep(0., .05, t) * mix(1.1, .22, along * along) * (.66 + .68 * noise(vec2(q.y * 23., k * 7. + seed * 5.)));
      float d = length(q - vec2(0., along * pull)) - R;
      // El filo arde por fuera y el fondo queda negro: encendido entero parecía una salchicha.
      gash = max(gash, smoothstep(.010, -.010, d)); rim = max(rim, d > 0. ? exp(-d * 30.) : exp(d * 95.));
      // Grietas cortas alrededor de cada uña: la carta cede.
      float ga = atan(q.y, q.x), far = R + .11 + .07 * hash(k + seed * 3.);
      for (int j = 0; j < 4; j++) {
        float at = (float(j) + hash(k * 4. + float(j)) * .8) * 1.5708, len_ = length(q);
        crack = max(crack, smoothstep(.014 * (1. - len_ / far) + .003, 0., abs(atan(sin(ga - at), cos(ga - at)) * len_ - jag(len_ * 16., k + float(j)) * .05)) * step(R * .8, len_) * step(len_, far * smoothstep(0., .07, t)));
      }
    }
    float live = 1. - smoothstep(.60, 1., t), heat = 1. - smoothstep(.10, .62, t), pop = 1. - smoothstep(0., .24, t);
    // mid es aquí el color de las plumas que saltan; la herida es roja en todas las aves.
    vec3 sore = vec3(1., .09, .03);
    solid = mix(ink, sore * .5, rim * .4); a = max(max(gash * .95, crack * .8), rim * .35) * live;
    glow = (hot * pow(rim, 2.5) * (.3 + heat) + sore * (rim * (.4 + heat * .7) + crack * .3 * heat)) * live + hot * ring(r, .22 + sqrt(t) * 1.05, .035) * pop * (.45 + heavy * .5);`,
  bite: /* glsl */ `
    // Dos arcos de agujeros enfrentados; los de los colmillos, más hondos y desgarrados hacia fuera.
    float pit = 0., lip = 0.;
    for (int i = 0; i < 2; i++) {
      float up = i == 0 ? 1. : -1.;
      for (int j = -3; j <= 3; j++) {
        float k = float(j), fang = step(abs(abs(k) - 2.), .5), R = (.040 + .040 * fang) * (1. + heavy * .3) * (.85 + .3 * hash(k + up * 5. + seed * 3.));
        vec2 q = p - vec2(k * .135, up * (.30 - k * k * .017)); q.y *= up;
        float d = length(q * vec2(1.5, q.y > 0. ? .55 - fang * .18 : 1.)) + (noise(p * 26. + k) - .5) * .022;
        pit = max(pit, smoothstep(.012, -.012, d - R)); lip = max(lip, exp(-abs(d - R) * 40.));
      }
    }
    float live = (1. - smoothstep(.62, 1., t)) * smoothstep(0., .03, t), heat = 1. - smoothstep(.06, .6, t), snap = smoothstep(0., .03, t) * (1. - smoothstep(.04, .26, t));
    solid = mix(ink, mid * .5, lip * .4); a = max(pit * .95, lip * .35) * live;
    glow = (hot * pow(lip, 3.) * (.2 + heat) + mid * lip * (.35 + heat * .7)) * live
      + (hot * exp(-abs(p.y) * 26.) * exp(-p.x * p.x * 5.) + mid * exp(-abs(p.y) * 8.) * exp(-p.x * p.x * 4.) * .6) * snap;`,
  pierce: /* glsl */ `
    // Un agujero con los bordes levantados, astillas alrededor y el chispazo del choque.
    float R = (.055 + heavy * .115) * smoothstep(0., .05, t), edge = R * (.78 + .44 * around(g, 1.6, seed * 9.));
    float hole = smoothstep(.016, -.016, r - edge), lip = exp(-abs(r - edge - .012) * 46.) * smoothstep(0., .04, t), crack = 0.;
    for (int i = 0; i < 7; i++) {
      float k = float(i), at = (k + hash(k + seed * 4.) * .8) / 7. * 2. * PI, far = edge + (.16 + hash(k + 2.) * .30) * (.7 + heavy * .6) * smoothstep(0., .08, t);
      float d = abs(atan(sin(g - at), cos(g - at)) * r - jag(r * 11., k + 2.) * .07);
      crack = max(crack, smoothstep(.022 * (1. - r / far) + .004, 0., d) * step(edge, r) * step(r, far));
    }
    float live = 1. - smoothstep(.62, 1., t), heat = 1. - smoothstep(.02, .5, t), pop = 1. - smoothstep(0., .22, t);
    float star = (exp(-abs(p.x) * 30. - abs(p.y) * 4.5) + exp(-abs(p.y) * 30. - abs(p.x) * 4.5)) * pop;
    solid = mix(ink, mid * .55, lip * (1. - hole) * .8); a = max(max(hole * .96, crack * .9), lip * .55) * live;
    glow = (hot * pow(lip, 2.) * .8 * heat + mid * (lip * .5 + crack * .25) * heat) * live * (1. - hole * .9) + hot * star * (.35 + heavy * .5) + mid * ring(r, .08 + t * 1.5, .03) * pop * (.4 + heavy * .6);`,
  crush: /* glsl */ `
    float crack = 0., lip = 0., grow = smoothstep(0., .10, t);
    for (int i = 0; i < 9; i++) {
      float k = float(i), at = (k + hash(k + seed * 6.) * .8) / 9. * 2. * PI, far = (.42 + hash(k + 1.) * .5) * (1. + heavy * .15);
      float d = abs(atan(sin(g - at), cos(g - at)) * r - jag(r * 7., k + 2.) * .16), w = .050 * (1. - r / far) + .004;
      float on = step(r, far * grow);
      crack = max(crack, smoothstep(w, w * .4, d) * on); lip = max(lip, smoothstep(w * 2.6, w, d) * on);
      // Un anillo de grietas une los radios: piedra rota y no una estrella.
      crack = max(crack, smoothstep(.018, .004, abs(r - far * .48 - jag(g * 3. + k, k) * .05)) * step(abs(sin((g - at) * .5)), .20) * on);
    }
    float pit = smoothstep(.20 + heavy * .06, .10, r + noise(p * 9.) * .10) * grow;
    crack = max(crack, pit);
    float live = 1. - smoothstep(.6, 1., t), heat = 1. - smoothstep(0., .4, t);
    float wave = ring(r, .1 + sqrt(t) * 1.0, .07 * (1. - t) + .012) * (1. - t) * (1. - t) * smoothstep(.0, .07, t);
    solid = mix(ink, mid, lip * (1. - crack) * .8); solid = mix(solid, hot, wave); a = max(max(crack * .95, lip * .5) * live, wave * .55);
    glow = mid * (lip * heat * .28 + wave * .7) + mix(mid, hot, .4) * (exp(-r * r * 20.) * pow(heat, 5.) * .5 + wave * .35);`,
  spirit: /* glsl */ `
    // Una calavera que asoma y se deshace en humo.
    vec2 q = (p - vec2(0., .05)) / (.72 + .30 * smoothstep(0., .5, t)); q.x += sin(q.y * 9. + time * 7.) * .02 * smoothstep(.2, .8, t);
    float top = length((q - vec2(0., .14)) / vec2(.38, .36)) - 1., jaw = max(abs(q.x) - .20 + (-.18 - q.y) * .14, abs(q.y + .25) - .15);
    float head = min(top * .36, jaw), eye = min(length((vec2(abs(q.x), q.y) - vec2(.155, .08)) / vec2(.105, .115)), 9.) - 1.;
    float nose = max(abs(q.x) - (.055 - (q.y + .12) * .5) , abs(q.y + .10) - .05), teeth = smoothstep(.016, .004, abs(fract(q.x * 9.) - .5) / 9. ) * step(abs(q.y + .30), .07) * step(abs(q.x), .17);
    float bone = smoothstep(.015, -.02, head) * smoothstep(-.10, .12, eye) * smoothstep(-.005, .012, nose) * (1. - teeth * .8);
    float gone = smoothstep(.25, .95, t), eaten = smoothstep(gone * 1.25 - .25, gone * 1.25, noise(q * 6. + vec2(0., time)) );
    float live = smoothstep(0., .1, t) * eaten * (1. - smoothstep(.75, 1., t)), halo = exp(-max(0., head) * 9.) * (1. - smoothstep(.3, .9, t)) * smoothstep(0., .1, t);
    solid = mix(ink, mix(mid, hot, .45), bone); a = (smoothstep(.02, -.02, head) * .92) * live + halo * .3;
    glow = (hot * bone * .16 + mid * smoothstep(.0, -.6, eye) * .45) * live + mid * halo * .22;`,
}

/** Lo que salta: chispas de acero, esquirlas de piedra, gotas de luz y jirones. */
const SPARK = 'float m = smoothstep(.13, .0, abs(q.x)) * smoothstep(1., .1, abs(q.y)); glow = mix(mid, hot, m * (1. - l)) * m * fade * 1.5;'
const TEAR = 'float m = smoothstep(.20, .02, abs(q.x) * (1.2 + q.y * .8)) * smoothstep(1., .5, abs(q.y)); solid = mid * .8; a = m * .5 * fade; glow = mix(mid, hot, m * m * (1. - l)) * m * fade * .9;'
/** Plumón: el cañón claro, las barbas a los lados y la punta deshilachada. */
const DOWN = `float w = .34 * sqrt(max(0., 1. - q.y * q.y)) * (1. - .35 * step(0., q.y) * q.y), side = abs(q.x), comb = .62 + .38 * sin((q.y * 2.2 - side * 2.6) * 24.);
    float m = smoothstep(.05, -.04, side - w * (.86 + .14 * comb)) * step(abs(q.y), 1.), shaft = smoothstep(.055, .0, side) * step(-.98, q.y);
    solid = mix(mix(ink, mid, .45 + .35 * comb + .2 * k), hot, max(shaft, step(.62, k) * .35)); a = m * .94 * fade; glow = hot * shaft * .18 * fade;`
const STONE = `float e = max(max(abs(q.x) * 1.05 + abs(q.y) * .45, abs(q.y) * .95 + abs(q.x) * .25), abs(q.x - q.y * .35)); float m = smoothstep(.66, .60, e + (k - .5) * .12);
    solid = mix(ink, mix(mid, hot, .25), .25 + .5 * step(0., q.y + q.x * .5) + .25 * k); a = m * (1. - smoothstep(.75, 1., l));`
const WISP = 'float n = noise(q * 2.2 + k * 9. + l * 3.), m = smoothstep(.95, .2, d + n * .5); solid = mix(ink, mid, .6); a = m * .42 * fade; glow = mid * m * m * .3 * fade;'

export const BLOW_MARK: Readonly<Record<BlowMark, string>> = MARK
export const BLOW_DUST: Readonly<Record<BlowMark, string>> = { slash: SPARK, pierce: SPARK, claw: TEAR, talon: DOWN, bite: TEAR, crush: STONE, spirit: WISP }
export const BLOW_TOOLS = TURN

/** Tres ánimas que cruzan una detrás de otra, siempre de pie y mirando a quien juega. */
export const SPIRIT_RIBBON = /* glsl */ `
    float ghost = 0., face = 0., veil = 0.;
    for (int i = 0; i < 3; i++) {
      float k = float(i), bb = b - k * .60 - .05, env = smoothstep(0., .6, s) * smoothstep(-.1, .6, len - s);
      float yy = y - (sin(s * 2. + k * 2.1 - time * 5.) * .16 + (k - 1.) * .07) * env, R = (.19 + heavy * .04) * (1. - k * .12);
      float w = bb < 0. ? sqrt(max(0., R * R - bb * bb)) : R * (1. - .18 * smoothstep(0., .25, bb)) * clamp(1.05 - bb / 1.05, 0., 1.);
      w *= 1. + (noise(vec2(bb * 6. - time * 7., k * 4. + step(0., yy) * 3.)) - .5) * .9 * smoothstep(.1, .5, bb);
      // Por delante manda la distancia al círculo: con la altura el halo se cortaba en vertical.
      float d = bb < 0. ? length(vec2(bb, yy)) - R : abs(yy) - w, in_ = smoothstep(.016, -.016, d) * step(.006, w) * (1. - smoothstep(.45, 1.05, bb));
      // La cara se orienta con la pantalla: tumbada según el vuelo no se reconocía.
      vec2 e = vec2(-bb * vFlow.x - yy * vFlow.y, -bb * vFlow.y + yy * vFlow.x) / R;
      float hole = min(min(length((e - vec2(.34, .12)) / vec2(.20, .27)), length((e - vec2(-.34, .12)) / vec2(.20, .27))), length((e - vec2(0., -.46)) / vec2(.17, .28)));
      face = max(face * (1. - in_), in_ * smoothstep(1.1, .8, hole));
      ghost = max(ghost, in_); veil = max(veil, exp(-max(d, 0.) * 13.) * (bb < 0. ? 1. : smoothstep(0., .06, w)) * (1. - smoothstep(.3, 1.1, bb)));
    }
    solid = mix(mix(ink, mid, .62), ink, face); a = (ghost * .78 + veil * .22) * leave;
    glow = (mid * ghost * .30 + hot * ghost * (1. - face) * .30 + mid * veil * .35) * (1. - face * .85) * leave;`

interface BlowLook { readonly ink: string; readonly mid: string; readonly hot: string; readonly width: number; readonly arc: number; readonly grain: number; readonly reach: number; readonly fall: number; readonly spin: number; readonly shed: number; readonly crowd?: number }
const base = { width: 0.5, arc: 1.2, shed: 0 }
export const BLOW_LOOK: Readonly<Record<BlowMark, BlowLook>> = {
  slash: { ...base, crowd: 0.6, ink: '#141a26', mid: '#a9c6e8', hot: '#fffaf0', grain: 0.17, reach: 1.15, fall: 1.5, spin: 0 },
  pierce: { ...base, crowd: 0.38, ink: '#150d0a', mid: '#ffb868', hot: '#fff8e8', grain: 0.14, reach: 0.95, fall: 1.7, spin: 0 },
  claw: { ...base, ink: '#1c0407', mid: '#ff4326', hot: '#ffe0bd', grain: 0.17, reach: 0.95, fall: 1.9, spin: 0 },
  talon: { ...base, crowd: 0.42, ink: '#1c0407', mid: '#ff5a2c', hot: '#ffe8c8', grain: 0.19, reach: 1.05, fall: 0.42, spin: 2.2 },
  bite: { ...base, ink: '#1c0407', mid: '#ff4326', hot: '#fff3dc', grain: 0.17, reach: 0.95, fall: 1.9, spin: 0 },
  crush: { ...base, crowd: 0.75, ink: '#1f1813', mid: '#c9a06a', hot: '#fff0d6', grain: 0.14, reach: 1.1, fall: 2.3, spin: 5 },
  spirit: { ink: '#0b1c2c', mid: '#86d9e6', hot: '#f2fffb', width: 0.75, arc: 1.35, grain: 0.3, reach: 0.85, fall: -0.7, spin: 1, shed: 0.3, crowd: 0.4 },
}

/** El acero toma el color del pueblo de quien pega y el plumón, el de su ave; los demás golpes son de carne, cuerno o piedra. */
export const TINTED: ReadonlySet<StrikeMatter> = new Set<StrikeMatter>(['slash', 'talon'])
