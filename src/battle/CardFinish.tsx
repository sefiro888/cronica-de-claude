import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Color, DoubleSide, ExtrudeGeometry, MeshStandardMaterial, Path, Shape, Vector2, type ShaderMaterial } from 'three'
import { masonryTexture } from './textures'
import type { AnimationEvent } from '../game'
import { isScorchImpact, SCORCH_DURATION_MS, scorchAppearance } from './burnAppearance'

// El marco metálico 3D que rodeaba la carta (ribete, remaches y gemas) se
// retiró el 9 de diciembre de 2026: el propietario prefiere ver la carta
// impresa tal cual sobre el tablero. La propiedad la indica el resplandor del
// suelo en Board3D.

const plinthPoints = [
  [-0.4, -0.2], [0.4, -0.2], [0.46, -0.14], [0.46, 0.14],
  [0.4, 0.2], [-0.4, 0.2], [-0.46, 0.14], [-0.46, -0.14],
] as const
const plinthShape = (rim: boolean) => {
  const shape = new Shape(plinthPoints.map(([x, y]) => new Vector2(x, y)))
  if (rim) shape.holes.push(new Path(plinthPoints.map(([x, y]) => new Vector2(x * 0.9, y * 0.73)).reverse()))
  return shape
}
const plinthBody = new ExtrudeGeometry(plinthShape(false), {
  depth: 0.075, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 2, steps: 1,
})
const plinthRim = new ExtrudeGeometry(plinthShape(true), {
  depth: 0.009, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 1, steps: 1,
})

const plinthMaterials = new Map<string, MeshStandardMaterial>()
const plinthMaterial = (mine: boolean, rim: boolean) => {
  const key = `${mine}-${rim}`
  let material = plinthMaterials.get(key)
  if (!material) {
    material = rim
      ? new MeshStandardMaterial({ color: mine ? '#bc995f' : '#a36e60', metalness: 0.6, roughness: 0.66 })
      : new MeshStandardMaterial({ color: mine ? '#554938' : '#393d48', map: masonryTexture(), roughness: 0.88, metalness: 0.03 })
    plinthMaterials.set(key, material)
  }
  return material
}

/** Una estructura queda anclada a un zócalo tallado; conserva su carta entera. */
export function CardPlinth({ mine }: { mine: boolean }) {
  const material = plinthMaterial(mine, false)
  return <group position={[0, -0.075, 0.15]} rotation={[-Math.PI / 2, 0, 0]}>
    <mesh geometry={plinthBody} material={material} castShadow receiveShadow dispose={null} />
    <mesh geometry={plinthRim} position={[0, 0, 0.082]} castShadow receiveShadow dispose={null}
      material={plinthMaterial(mine, true)} />
  </group>
}

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = `
  varying vec2 vUv;
  uniform float uDamage;
  uniform float uFrozen;
  uniform float uInfected;
  uniform float uCursed;
  uniform float uChar;
  uniform float uEmbers;
  uniform float uTime;
  uniform vec3 uFrost;
  // Marca del último golpe según el arma (ver attackStyle.ts): 1 tajo,
  // 2 zarpazo, 3 aplastamiento, 4 impacto perforante. uMarkFresh es la parte
  // al rojo vivo (se apaga en ~0,7 s); uMarkScar, la cicatriz que queda
  // mientras la unidad siga herida.
  uniform float uMark;
  uniform float uMarkFresh;
  uniform float uMarkScar;
  uniform vec2 uMarkAt;
  float segment(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
    return length(pa - ba * h);
  }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f*f*(3.0-2.0*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
               mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
  }
  void main() {
    vec2 uv = vUv;
    float edge = min(min(uv.x,1.0-uv.x), min(uv.y,1.0-uv.y));
    float grain = noise(uv*95.0);
    float border = 1.0-smoothstep(0.015,0.12,edge);
    float chips = step(0.67,noise(uv*48.0))*border*uDamage;
    float fracture = abs(uv.x - (0.12 + uv.y*0.22 + noise(vec2(uv.y*22.0,4.0))*0.022));
    float crack = (1.0-smoothstep(0.001,0.005,fracture))*uDamage*0.75;
    float frost = uFrozen*(1.0-smoothstep(0.025,0.19,edge + noise(uv*22.0)*0.055));
    float crystals = step(0.72,noise(uv*75.0))*frost;
    float veins = 1.0-smoothstep(0.025,0.09,abs(noise(uv*18.0)-0.5));
    // En 1366 las venas finas se perdían: una pátina irregular en el borde
    // conserva el centro de la ilustración y permite distinguir el contagio.
    float infectionEdge = 1.0-smoothstep(0.045,0.16,edge + noise(uv*15.0)*0.025);
    float infection = uInfected*infectionEdge*(0.24+veins*0.72)*(0.92+sin(uTime*0.7)*0.08);
    float cursePath = abs(edge-(0.04+noise(uv*vec2(9.0,18.0))*0.045));
    float curseThread = (1.0-smoothstep(0.003,0.015,cursePath))*uCursed;
    float curse = uCursed*border*(0.48+veins*0.45);
    float charEdge = 1.0-smoothstep(0.035,0.13,edge+grain*0.025);
    float charred = uChar*charEdge;
    float emberLine = (1.0-smoothstep(0.003,0.016,abs(edge-(0.055+noise(uv*28.0)*0.035))))
      *step(0.58,grain)*uEmbers*(0.7+0.3*sin(uTime*5.0+uv.y*50.0));
    float mark = 0.0;
    vec2 m = uv - uMarkAt;
    float wobble = (noise(uv*40.0)-0.5)*0.012;
    if (uMark > 0.5 && uMark < 1.5) {
      // Tajo: dos cortes cruzados, más anchos en el centro que en las puntas.
      float a = segment(uv, uMarkAt + vec2(-0.3, 0.32), uMarkAt + vec2(0.3, -0.3));
      float b = segment(uv, uMarkAt + vec2(-0.26, -0.22), uMarkAt + vec2(0.24, 0.26));
      mark = max(1.0-smoothstep(0.004,0.013,a+wobble), (1.0-smoothstep(0.003,0.01,b+wobble))*0.8);
    } else if (uMark > 1.5 && uMark < 2.5) {
      // Zarpazo: tres desgarros paralelos.
      for (int i = 0; i < 3; i++) {
        vec2 o = vec2(float(i)-1.0, 0.0)*0.075;
        float d = segment(uv, uMarkAt + o + vec2(-0.12, 0.3), uMarkAt + o + vec2(0.12, -0.28));
        mark = max(mark, 1.0-smoothstep(0.004,0.012,d+wobble));
      }
    } else if (uMark > 2.5 && uMark < 3.5) {
      // Aplastamiento: estrella de grietas desde el punto del golpe.
      float r = length(m*vec2(1.0,0.75));
      float angle = atan(m.y, m.x);
      float rays = abs(fract(angle*1.27 + noise(vec2(r*9.0, angle))*0.25) - 0.5);
      mark = (1.0-smoothstep(0.012,0.04,rays*r*6.0)) * (1.0-smoothstep(0.18,0.42,r));
      mark = max(mark, (1.0-smoothstep(0.02,0.05,r))*0.9);
    } else if (uMark > 3.5) {
      // Perforante: orificio con grietas cortas alrededor.
      float r = length(m*vec2(1.0,0.75));
      float angle = atan(m.y, m.x);
      float rays = abs(fract(angle*0.95 + 0.3) - 0.5);
      mark = max(1.0-smoothstep(0.018,0.03,r), (1.0-smoothstep(0.01,0.03,rays*r*5.0))*(1.0-smoothstep(0.05,0.17,r)));
    }
    vec3 color = mix(vec3(0.08,0.055,0.04),uFrost,clamp(frost+crystals,0.0,1.0));
    color = mix(color,vec3(0.37,0.54,0.12),infection);
    color = mix(color,vec3(0.055,0.018,0.09),curse);
    color = mix(color,vec3(0.39,0.16,0.53),curseThread*0.8);
    color = mix(color,vec3(0.028,0.018,0.015),charred);
    color = mix(color,vec3(1.0,0.22,0.025),emberLine);
    color += crystals*0.22+grain*frost*0.13;
    // La marca recién hecha arde (blanco al rojo) y se enfría a cicatriz oscura.
    vec3 hot = mix(vec3(1.0,0.38,0.08), vec3(1.0,0.93,0.78), uMarkFresh);
    color = mix(color, mix(vec3(0.05,0.03,0.025), hot*1.6, uMarkFresh), mark);
    float alpha = clamp(chips*0.65+crack+frost*0.65+infection*0.8+curse*0.7+curseThread*0.7+charred*0.85+emberLine+mark*(uMarkScar+uMarkFresh),0.0,0.92);
    if(alpha<0.01) discard;
    gl_FragColor = vec4(color,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function CardSurfaceWear({ damage, frozen, infected, cursed, impact, reducedMotion, width = 0.816, height = 1.006, markKind = 0 }: {
  damage: number; frozen: boolean; infected: boolean; cursed: boolean; impact?: AnimationEvent; reducedMotion: boolean
  /** Arma del último golpe recibido: 0 ninguna, 1 tajo, 2 zarpazo, 3 aplastamiento, 4 perforante. */
  markKind?: number
  /** Tamaño de la cara: el desgaste se dibuja encima y no debe sobresalir de la carta. */
  width?: number; height?: number
}) {
  const materials = useRef<(ShaderMaterial | null)[]>([])
  const burn = useRef<{ id: string; startedAt: number } | null>(null)
  const markHit = useRef<{ id: string; startedAt: number; kind: number; at: [number, number] } | null>(null)
  const frameloop = useThree((state) => state.frameloop)
  const invalidate = useThree((state) => state.invalidate)
  useEffect(() => {
    if (impact && impact.type === 'damage' && markKind > 0 && markHit.current?.id !== impact.id) {
      // Punto del golpe estable por evento: repetir el render no lo mueve.
      const seed = [...impact.id].reduce((sum, char) => sum + char.charCodeAt(0), 0)
      markHit.current = { id: impact.id, startedAt: performance.now(), kind: markKind,
        at: [0.38 + (seed % 7) / 7 * 0.24, 0.56 + (seed % 5) / 5 * 0.18] }
    }
    if (impact && isScorchImpact(impact) && burn.current?.id !== impact.id) {
      burn.current = { id: impact.id, startedAt: performance.now() }
    }
    if (!burn.current || frameloop === 'always') return undefined
    // Con render bajo demanda no llegan fotogramas al extinguirse el hollín;
    // pedir uno al final evita que la marca quede congelada indefinidamente.
    const remaining = SCORCH_DURATION_MS - (performance.now() - burn.current.startedAt)
    if (remaining <= 0) { invalidate(); return undefined }
    const timer = window.setTimeout(invalidate, remaining + 20)
    invalidate()
    return () => window.clearTimeout(timer)
  }, [impact, frameloop, invalidate, markKind])
  const uniforms = useMemo(() => ({
    uDamage: { value: Math.max(0, Math.min(1, damage)) }, uFrozen: { value: frozen ? 1 : 0 },
    uInfected: { value: infected ? 1 : 0 }, uTime: { value: 0 }, uFrost: { value: new Color('#a7d6e5') },
    uCursed: { value: cursed ? 1 : 0 }, uChar: { value: 0 }, uEmbers: { value: 0 },
    uMark: { value: 0 }, uMarkFresh: { value: 0 }, uMarkScar: { value: 0 }, uMarkAt: { value: [0.5, 0.5] },
  }), [damage, frozen, infected, cursed])
  useFrame(({ clock }) => {
    const appearance = burn.current ? scorchAppearance(performance.now() - burn.current.startedAt) : undefined
    for (const material of materials.current) {
      if (material) {
        material.uniforms.uTime!.value = reducedMotion ? 0 : clock.elapsedTime
        material.uniforms.uChar!.value = appearance?.char ?? 0
        material.uniforms.uEmbers!.value = reducedMotion ? 0 : appearance?.embers ?? 0
        const hit = markHit.current
        material.uniforms.uMark!.value = hit?.kind ?? 0
        material.uniforms.uMarkAt!.value = hit?.at ?? [0.5, 0.5]
        material.uniforms.uMarkFresh!.value = hit && !reducedMotion ? Math.max(0, 1 - (performance.now() - hit.startedAt) / 700) : 0
        // La cicatriz se nota más cuanto más herida está la unidad.
        material.uniforms.uMarkScar!.value = hit ? 0.25 + Math.min(1, damage) * 0.35 : 0
      }
    }
  })
  if (damage <= 0 && !frozen && !infected && !cursed) return null
  return <>{[1, -1].map((side, index) => <mesh key={side} position={[0, side * 0.009, 0]} rotation={[-Math.PI / 2, side > 0 ? 0 : Math.PI, 0]}>
    <planeGeometry args={[width, height]} />
    <shaderMaterial ref={(material) => { materials.current[index] = material }} uniforms={uniforms}
      vertexShader={vertexShader} fragmentShader={fragmentShader} transparent depthWrite={false} side={DoubleSide} />
  </mesh>)}</>
}

const wardVertex = `
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec2 vUv;
  void main() {
    vec4 positionInView = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = -positionInView.xyz;
    vUv = uv;
    gl_Position = projectionMatrix * positionInView;
  }
`
const wardFragment = `
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec2 vUv;
  uniform float uStrength;
  uniform float uTime;
  void main() {
    float rim = pow(1.0-abs(dot(normalize(vNormal),normalize(vView))),2.8);
    vec2 cell = vUv*vec2(18.0,10.0);
    cell.x += mod(floor(cell.y),2.0)*0.5;
    vec2 tile = abs(fract(cell)-0.5);
    float facets = smoothstep(0.46,0.49,max(tile.x,tile.y));
    float sweep = pow(max(0.0,sin(vUv.y*16.0-uTime*0.8)),18.0);
    float alpha = rim*(0.28+uStrength*0.035)+facets*0.07+sweep*rim*0.18;
    vec3 color = mix(vec3(0.12,0.43,0.58),vec3(0.68,0.89,0.96),rim);
    gl_FragColor = vec4(color,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function CardWard({ strength, scale, reducedMotion }: { strength: number; scale: number; reducedMotion: boolean }) {
  const material = useRef<ShaderMaterial>(null)
  const uniforms = useMemo(() => ({ uStrength: { value: Math.min(strength, 5) }, uTime: { value: 0 } }), [strength])
  useFrame(({ clock }) => {
    if (material.current) material.current.uniforms.uTime!.value = reducedMotion ? 0 : clock.elapsedTime
  })
  return <mesh position={[0, 0.16, 0]} scale={scale}>
    <sphereGeometry args={[0.72, 24, 16]} />
    {/* El Fresnel concentra la luz en el borde: una esfera opaca azul tapaba
        el arte y se leía como plástico. El centro queda casi transparente. */}
    <shaderMaterial ref={material} uniforms={uniforms} vertexShader={wardVertex} fragmentShader={wardFragment}
      transparent depthWrite={false} side={DoubleSide} />
  </mesh>
}
