import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { AdditiveBlending, Color, DoubleSide, Mesh, PlaneGeometry, ShaderMaterial as ThreeShaderMaterial, type ShaderMaterial } from 'three'
import type { AnimationEvent, FactionId } from '../game'
import type { CastImpact } from './castImpact'
import { aidsOf, FIREWORK_SPELL } from './aidFx'
import { EmblematicSpell } from './EmblematicSpell'
import { emblematicSpell } from './emblematicSpells'
import { assignedEffect } from './elements'
import { spellKindFor } from './spellStyle'
import { SPELL_INSCRIPTIONS, spellChoreography } from './spellScene'

const planeVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`

const sealFragment = /* glsl */ `
  varying vec2 vUv;
  uniform float progress, spokes, materialKind, house, warning, delay, still;
  uniform vec3 ink, gold;
  float stroke(float d, float width) {
    return 1. - smoothstep(width, width + .009, abs(d));
  }
  void main() {
    vec2 p = (vUv - .5) * 2.;
    float r = length(p);
    float a = atan(p.y, p.x) + 3.141593;
    float t = progress - delay;
    float sector = a * spokes / 6.283185;
    float teeth = abs(fract(sector) - .5);
    float flutes = sin(a * spokes);
    float edge = mix(r, max(abs(p.x), abs(p.y)), step(.5, materialKind) * (1. - step(1.5, materialKind)));
    float ring = stroke(edge - .81, .008) + stroke(edge - .72, .008);
    float weave = stroke(r - (.54 + .09 * flutes + .025 * sin(a * house)), .009);
    float alphabet = stroke(teeth - (.18 + .12 * sin(floor(sector) * house)), .015) * smoothstep(.60,.63,r) * (1. - smoothstep(.71,.74,r));
    float crystal = stroke(teeth, .024) * smoothstep(.39,.44,r) * (1. - smoothstep(.67,.69,r));
    float petals = stroke(r - (.31 + .15 * abs(flutes)), .008);
    float trim = mix(crystal, petals, step(1.5, materialKind));
    float center = stroke(abs(p.x) + abs(p.y) - .22, .01);
    if (house == 10.) {
      vec2 q = abs(p);
      center = stroke(max(q.x, q.y) - .33, .012) * step(.06, abs(q.x - q.y) + q.x * q.y)
        + stroke(max(abs(p.x + .08), abs(p.y - .055)) - .20, .012) + stroke(max(q.x, q.y) - .092, .012);
    } else if (house == 8.) {
      center = stroke(teeth, .022) * (1. - smoothstep(.40, .44, r))
        + stroke(teeth - .21 * abs(sin(r * 19.)), .020) * smoothstep(.17,.22,r) * (1. - smoothstep(.41,.46,r));
    } else if (house == 15.) {
      center = stroke(abs(sin(a * 1.5 + r * 12.)) - .22, .029) * smoothstep(.05,.11,r) * (1. - smoothstep(.4,.48,r));
    }
    float scan = still > .5 ? 1. : smoothstep(0., .2, t - edge * .10 + .08);
    float trace = (ring + weave + alphabet + trim + center) * scan;
    float swell = still > .5 ? 0. : exp(-144. * (t - .66) * (t - .66));
    float ripple = stroke(r - clamp((t - .55) * 3.7, 0., 1.), .016) * swell;
    float aura = (1. - smoothstep(.17,.94,r)) * (.12 + .24 * swell);
    float life = still > .5 ? .9 : smoothstep(0., .11, t) * (1. - smoothstep(.76, .98, progress));
    vec3 metal = mix(ink, vec3(1., .23, .08), warning * .32);
    vec3 color = mix(metal, gold, clamp(trace * .7 + ripple * .5, 0., 1.));
    gl_FragColor = vec4(color, min(1., (trace * .87 + ripple * .8 + aura) * life));
    #include <colorspace_fragment>
  }
`

const descentFragment = /* glsl */ `
  varying vec2 vUv;
  uniform float progress, delay, materialKind, house;
  uniform vec3 ink, gold;
  void main() {
    float t = progress - delay;
    float y = vUv.y;
    float x = vUv.x * 2. - 1.;
    float plunge = smoothstep(.33, .68, t);
    float tip = 1. - plunge;
    float lengthwise = smoothstep(-.045, .03, y - tip) * (1. - smoothstep(.21,.49,y-tip));
    float braid = sin(y * (10. + house) + progress * 16.);
    float fork = .08 + .29 * abs(sin(y * 19. + house));
    float jagged = exp(-31. * abs(abs(x) - fork)) + exp(-39. * abs(x - braid * .09));
    float scripture = exp(-26. * abs(abs(x) - .28)) * (.4 + .6 * step(.44, fract(y * (9. + house * .3))));
    float tendrils = exp(-26. * abs(x - braid * .34)) + exp(-28. * abs(x + braid * .25));
    float filaments = materialKind < .5 ? jagged : materialKind < 1.5 ? scripture : tendrils;
    float heart = exp(-21. * abs(x));
    float mist = exp(-4.5 * x*x) * (.15 + .08 * sin(y * 57. + progress * 14.));
    float veil = (filaments * .76 + heart * .83 + mist) * lengthwise;
    float life = smoothstep(.33,.43,t) * (1. - smoothstep(.68,.86,t));
    gl_FragColor = vec4(mix(ink, gold, clamp(filaments*.43 + heart*.66, 0., 1.)), veil * life);
    #include <colorspace_fragment>
  }
`

/**
 * Las dos superficies de la coreografía (sello y descenso) se compilaban con el primer hechizo de la partida: dos programas nuevos en
 * pleno lanzamiento. Estos testigos los mantienen preparados desde el reposo.
 */
let choreographyKeepers: Mesh[] | undefined
export function choreographyWarmup(): Mesh[] {
  if (choreographyKeepers) return choreographyKeepers
  const plane = new PlaneGeometry(1, 1)
  const make = (vertexShader: string, fragmentShader: string) => new Mesh(plane, new ThreeShaderMaterial({
    uniforms: {
      ink: { value: new Color() }, gold: { value: new Color() }, progress: { value: 0 }, still: { value: 0 },
      spokes: { value: 0 }, materialKind: { value: 0 }, house: { value: 0 }, warning: { value: 0 }, delay: { value: 0 },
    },
    vertexShader, fragmentShader, side: DoubleSide, transparent: true, depthWrite: false, blending: AdditiveBlending,
  }))
  choreographyKeepers = [make(planeVertex, sealFragment), make(planeVertex, descentFragment)]
  return choreographyKeepers
}

export function SpellChoreography({ event, impact, faction, reducedMotion }: {
  event: AnimationEvent
  impact?: CastImpact
  faction: FactionId
  reducedMotion: boolean
}) {
  const scene = useMemo(() => spellChoreography(event, impact), [event, impact])
  const clock = useRef<number | null>(null)
  const sigils = useRef<(ShaderMaterial | null)[]>([])
  const descents = useRef<(ShaderMaterial | null)[]>([])
  const [ink, gold, spokes, materialKind, house] = SPELL_INSCRIPTIONS[faction]
  const palette = useMemo(() => ({ ink: { value: new Color(ink) }, gold: { value: new Color(gold) } }), [ink, gold])
  const emblematic = emblematicSpell(event.cast?.sourceId)
  // Con efecto propio ya cae lo suyo sobre cada objetivo (ver EventEffects): el velo de luz encima lo tapaba.
  const area = Boolean(!emblematic && event.cast && !assignedEffect(event.cast.sourceId) && spellKindFor(event.cast.sourceId, event.cast.kind) === 'storm')
  const aided = useMemo(() => new Set(aidsOf(event, impact).map(({ at }) => at.join(','))), [event, impact])
  const sites = useMemo(() => scene ? [
    { at: scene.origin, tone: 'neutral', nexus: true },
    // A quien recibe ayuda ya le sale su escena del suelo (ver Moments.tsx): con el sello encima se tapaban.
    ...scene.sites.filter(({ at }) => at.join(',') !== scene.origin.join(',') && (reducedMotion || !aided.has(at.join(',')))),
  ].map((site, index) => ({
    ...site,
    uniforms: {
      ...palette, progress: { value: reducedMotion ? .55 : 0 }, still: { value: Number(reducedMotion) },
      spokes: { value: spokes }, materialKind: { value: materialKind }, house: { value: house },
      warning: { value: Number(site.tone === 'harm') }, delay: { value: index === 0 ? 0 : .08 + .12 * index / scene.sites.length },
    },
  })) : [], [scene, aided, palette, reducedMotion, spokes, materialKind, house])
  useFrame(({ clock: frame }) => {
    if (reducedMotion) return
    clock.current ??= frame.elapsedTime
    const t = Math.min(1, (frame.elapsedTime - clock.current) * 1000 / event.durationMs)
    for (const material of sigils.current) if (material) material.uniforms.progress!.value = t
    for (const material of descents.current) if (material) material.uniforms.progress!.value = t
  })
  if (!scene) return null

  return (
    <group name="coreografia-hechizo" userData={{ faction, targets: scene.sites.length, routes: scene.routes.length, fireworks: event.cast?.sourceId === FIREWORK_SPELL && !reducedMotion }}>
      {sites.map(({ at, nexus, uniforms }, index) => (
        <mesh key={at.join(',')} position={[at[0], .17, at[1]]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
          <planeGeometry args={nexus ? [1.7, 1.7] : [1.05, 1.05]} />
          <shaderMaterial ref={(material) => { sigils.current[index] = material }} uniforms={uniforms} vertexShader={planeVertex} fragmentShader={sealFragment}
            side={DoubleSide} transparent depthWrite={false} blending={AdditiveBlending} />
        </mesh>
      ))}
      {area && !reducedMotion && sites.slice(1).filter(({ tone }) => tone === 'harm' || tone === 'control').map(({ at, uniforms }, index) => (
        <group key={at.join(',')} position={[at[0], 1.43, at[1]]}>
          {[0, Math.PI / 2].map((angle, plane) => (
            <mesh key={angle} rotation={[0, angle, 0]} raycast={() => null}>
              <planeGeometry args={[.86, 2.56]} />
              <shaderMaterial ref={(material) => { descents.current[index * 2 + plane] = material }} uniforms={uniforms}
                vertexShader={planeVertex} fragmentShader={descentFragment} side={DoubleSide} transparent depthWrite={false} blending={AdditiveBlending} />
            </mesh>
          ))}
        </group>
      ))}
      {emblematic && !reducedMotion && <EmblematicSpell event={event} scene={scene} faction={faction} />}
    </group>
  )
}
