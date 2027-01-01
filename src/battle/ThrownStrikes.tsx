import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, CanvasTexture, DoubleSide, PlaneGeometry, QuadraticBezierCurve3, Quaternion, SRGBColorSpace, Vector3, type Camera, type Group, type Mesh, type MeshBasicMaterial, type MeshStandardMaterial, type Sprite } from 'three'
import type { StyleProps } from './AttackStyles'
import { clamp01, phase, soft, useMaterial, useProgress } from './BodyStrikes'
import { HIT, LAUNCH } from './elementShaders'
import { ElementStrike } from './ElementStrike'
import { glowTexture } from './textures'
import { boulderModel, mix, streakModel } from './weaponModels'

/**
 * Lo que se lanza con la mano o con una máquina y se reconoce por su silueta:
 * rocas, bombas y redes. Comparten el reloj de los elementos para que
 * la explosión de una bomba salga justo al tocar la casilla.
 */
function useThrow({ from, to, durationMs }: Pick<StyleProps, 'from' | 'to' | 'durationMs'>, height: number) {
  const start = useRef<number | null>(null)
  const [fromX, fromZ] = from
  const [toX, toZ] = to
  const path = useMemo(() => new QuadraticBezierCurve3(
    new Vector3(fromX, 0.95, fromZ), new Vector3((fromX + toX) / 2, height, (fromZ + toZ) / 2), new Vector3(toX, 0.55, toZ),
  ), [fromX, fromZ, toX, toZ, height])
  const at = useMemo(() => new Vector3(), [])
  const aim = useMemo(() => new Vector3(), [])
  /** Avance del suceso y del vuelo; coloca el objeto y lo apunta hacia donde va. */
  const fly = (object: Group | null) => {
    start.current ??= performance.now()
    const progress = clamp01((performance.now() - start.current) / Math.max(1, durationMs))
    const flight = phase(progress, LAUNCH, HIT)
    if (object) {
      path.getPoint(flight, at)
      path.getTangent(flight, aim)
      object.position.copy(at)
      object.lookAt(aim.add(at))
    }
    return { progress, flight, at }
  }
  return { fly, path }
}

/** Cascotes que saltan al romperse: los mismos siempre, repartidos en abanico. */
function Rubble({ to, clock, size, count, material }: { readonly to: readonly [number, number]; readonly clock: () => number; readonly size: number; readonly count: number; readonly material: MeshStandardMaterial }) {
  const group = useRef<Group>(null)
  useFrame(() => {
    const t = phase(clock(), HIT, HIT + 0.38)
    group.current?.children.forEach((chip, index) => {
      const turn = (index / count) * Math.PI * 2 + index * 0.9
      const fling = 0.55 + ((index * 0.37) % 1) * 0.75
      chip.visible = t > 0 && t < 1
      chip.position.set(Math.cos(turn) * fling * t, 0.15 + (0.5 + ((index * 0.61) % 1) * 1.1) * t - 1.9 * t * t, Math.sin(turn) * fling * t)
      chip.rotation.set(t * 9 + index, t * 7 * (index % 2 ? 1 : -1), index)
      chip.scale.setScalar(size * (0.18 + ((index * 0.43) % 1) * 0.24) * (1 - t * t * 0.7))
    })
  })
  return <group ref={group} position={[to[0], 0.72, to[1]]}>
    {Array.from({ length: count }, (_, index) => <mesh key={index} geometry={boulderModel()} material={material} visible={false} renderOrder={9} />)}
  </group>
}

/** Azar fijo: las mismas chispas en cada golpe, y sin que tiemblen al volver a dibujar. */
const chance = (index: number, salt: number) => { const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453; return value - Math.floor(value) }

/**
 * Chispas que se sueltan por el camino y caen apagándose: las de una mecha o las
 * de la pólvora. `from` y `until` son el tramo del suceso en que saltan, y
 * `origin` dice de dónde sale la que nace en cada momento (de 0 a 1).
 */
export function Sparks({ clock, from, until, origin, count, size, fling, life = 0.16, push = [0, 0, 0] }: {
  readonly clock: () => number; readonly from: number; readonly until: number; readonly origin: (birth: number, out: Vector3) => void
  readonly count: number; readonly size: number; readonly fling: number; readonly life?: number; readonly push?: readonly [number, number, number]
}) {
  const group = useRef<Group>(null)
  const place = useMemo(() => new Vector3(), [])
  useFrame(() => {
    const p = clock()
    group.current?.children.forEach((spark, index) => {
      const birth = index / count
      const age = (p - from - birth * (until - from)) / (life * (0.6 + 0.8 * chance(index, 1)))
      spark.visible = age > 0 && age < 1
      if (!spark.visible) return
      origin(birth, place)
      const rush = fling * (0.35 + chance(index, 2)) * (1 - Math.pow(1 - age, 2))
      const turn = chance(index, 3) * Math.PI * 2
      spark.position.set(place.x + Math.cos(turn) * rush + push[0] * rush, place.y + Math.sin(turn) * rush + push[1] * rush - fling * 0.9 * age * age, place.z + (chance(index, 4) - 0.5) * rush)
      spark.scale.setScalar(size * (1 - age) * (0.5 + chance(index, 5)))
    })
  })
  return <group ref={group}>{Array.from({ length: count }, (_, index) => (
    <sprite key={index} visible={false} renderOrder={10}><spriteMaterial map={glowTexture('ember')} transparent blending={AdditiveBlending} depthWrite={false} depthTest={false} /></sprite>
  ))}</group>
}

/** Pedrusco que gira por el aire, aplasta y se rompe en cascotes. */
export function RockThrow(props: StyleProps) {
  const { from, to, tone, durationMs, weight } = props
  const { fly } = useThrow(props, 2.5)
  const clock = useProgress(durationMs)
  const rock = useRef<Group>(null)
  const body = useRef<Mesh>(null)
  const stone = useMaterial(tone, { shine: 0.06, glow: 0.3 })
  const size = 0.25 + weight * 0.13
  useFrame(() => {
    const { progress, flight } = fly(rock.current)
    if (!rock.current || !body.current) return
    rock.current.visible = flight > 0 && flight < 1
    body.current.rotation.set(progress * 11, progress * 7, 0)
  })
  return <>
    <group ref={rock} visible={false}>
      <mesh ref={body} geometry={boulderModel()} material={stone} scale={size} renderOrder={9} />
      <mesh geometry={streakModel()} rotation={[0, -Math.PI / 2, 0]} scale={[1.5, size * 16, size * 16]} position={[0, 0, -size * 0.4]} renderOrder={8}>
        <meshBasicMaterial color="#b59d78" vertexColors transparent opacity={0.35} depthWrite={false} />
      </mesh>
    </group>
    <ElementStrike element="smoke" from={from} to={to} durationMs={durationMs} weight={weight * 0.5} shape="puff" />
    <ElementStrike element="crush" from={from} to={to} durationMs={durationMs} weight={0.4 + weight * 0.6} shape="blow" />
    <Rubble to={to} clock={clock} size={0.5 + weight * 0.3} count={7 + Math.round(weight * 5)} material={stone} />
  </>
}

/** Bomba negra con la mecha encendida: vuela en parábola soltando chispas y revienta en fuego, humo y metralla. */
export function BombThrow(props: StyleProps) {
  const { from, to, tone, durationMs, weight } = props
  const { fly, path } = useThrow(props, 3.1)
  const clock = useProgress(durationMs)
  const bomb = useRef<Group>(null)
  const body = useRef<Group>(null)
  const fuse = useRef<Sprite>(null)
  const flash = useRef<Sprite>(null)
  const scrap = useMaterial(tone, { shine: 0.5, metal: 0.5, glow: 0.5 })
  const size = 1.25 + weight * 0.5
  const wake = useMemo(() => (birth: number, out: Vector3) => { path.getPoint(birth, out); out.y += 0.22 }, [path])
  const core = useMemo(() => (_: number, out: Vector3) => { out.set(to[0], 0.78, to[1]) }, [to])
  useFrame(() => {
    const { progress, flight } = fly(bomb.current)
    if (!bomb.current || !body.current) return
    bomb.current.visible = flight > 0 && flight < 1
    body.current.rotation.x = progress * 9
    fuse.current?.scale.setScalar(0.34 + 0.20 * Math.abs(Math.sin(progress * 90)))
    if (!flash.current) return
    const burst = phase(progress, HIT - 0.01, HIT + 0.12)
    flash.current.visible = burst > 0 && burst < 1
    flash.current.scale.setScalar(0.7 + burst * (2.4 + weight))
    flash.current.material.opacity = Math.pow(1 - burst, 1.6)
  })
  return <>
    <group ref={bomb} visible={false}>
      <mesh geometry={streakModel()} rotation={[0, -Math.PI / 2, 0]} scale={[1.5, size * 2.6, size * 2.6]} position={[0, 0.06, -0.05]} renderOrder={8}>
        <meshBasicMaterial color="#ff8b32" vertexColors transparent opacity={0.55} blending={AdditiveBlending} depthWrite={false} />
      </mesh>
      <group ref={body} scale={size}>
        <mesh renderOrder={9}>
          <sphereGeometry args={[0.16, 22, 18]} />
          <meshStandardMaterial color="#2b2b33" metalness={0.65} roughness={0.28} emissive="#1a1a22" emissiveIntensity={0.7} />
        </mesh>
        <mesh position={[0, 0.17, 0]} renderOrder={9}>
          <cylinderGeometry args={[0.045, 0.055, 0.07, 12]} />
          <meshStandardMaterial color="#b0904a" metalness={0.7} roughness={0.35} />
        </mesh>
        <mesh position={[0.02, 0.25, 0]} rotation={[0, 0, -0.3]} renderOrder={9}>
          <cylinderGeometry args={[0.013, 0.013, 0.12, 6]} />
          <meshStandardMaterial color="#e6d5aa" />
        </mesh>
        <sprite ref={fuse} position={[0.045, 0.32, 0]} renderOrder={11}>
          <spriteMaterial map={glowTexture('ember')} transparent blending={AdditiveBlending} depthWrite={false} />
        </sprite>
      </group>
    </group>
    <Sparks clock={clock} from={LAUNCH} until={HIT} origin={wake} count={40} size={0.17} fling={0.42} life={0.15} />
    <ElementStrike element="smoke" from={from} to={to} durationMs={durationMs} weight={weight} shape="burst" />
    <ElementStrike element="fire" from={from} to={to} durationMs={durationMs} weight={0.6 + weight * 0.4} shape="burst" />
    <ElementStrike element="crush" from={from} to={to} durationMs={durationMs} weight={0.3 + weight * 0.5} shape="blow" />
    <Sparks clock={clock} from={HIT} until={HIT + 0.03} origin={core} count={26} size={0.22} fling={1.5} life={0.30} />
    <Rubble to={to} clock={clock} size={0.34} count={9} material={scrap} />
    <sprite ref={flash} visible={false} position={[to[0], 0.9, to[1]]} renderOrder={11}>
      <spriteMaterial map={glowTexture('gold')} color="#fff3cf" transparent blending={AdditiveBlending} depthWrite={false} depthTest={false} />
    </sprite>
  </>
}

let netTexture: CanvasTexture | undefined
/** Cáñamo trenzado en rombos, con nudo en cada cruce. En círculos y radios (la primera versión) era una telaraña. */
const netMap = (): CanvasTexture => {
  if (netTexture) return netTexture
  const canvas = document.createElement('canvas')
  canvas.width = 384
  canvas.height = 512
  const context = canvas.getContext('2d')!
  context.lineCap = 'round'
  const rope = (x1: number, y1: number, x2: number, y2: number, thick: number) => {
    const line = (color: string, wide: number, dash: readonly number[] = []) => {
      context.strokeStyle = color; context.lineWidth = wide; context.setLineDash([...dash])
      context.beginPath(); context.moveTo(x1, y1); context.lineTo(x2, y2); context.stroke()
    }
    line('#33240f', thick + 4); line('#d8bd84', thick); line('#8a6c39', thick * 0.5, [3, 7]); context.setLineDash([])
  }
  const step = 64
  for (let k = -8; k <= 14; k += 1) { rope(k * step, 0, k * step + 512, 512, 6); rope(k * step, 0, k * step - 512, 512, 6) }
  for (let row = 0; row <= 16; row += 1) for (let column = 0; column <= 6; column += 1) {
    const x = column * step + (row % 2 ? step / 2 : 0), y = row * step / 2
    context.fillStyle = '#33240f'; context.beginPath(); context.arc(x, y, 10, 0, Math.PI * 2); context.fill()
    context.fillStyle = '#ecd5a0'; context.beginPath(); context.arc(x - 1, y - 2, 6.5, 0, Math.PI * 2); context.fill()
  }
  // Relinga: la cuerda gruesa del borde, de donde cuelgan los plomos.
  for (const [x1, y1, x2, y2] of [[8, 8, 376, 8], [376, 8, 376, 504], [376, 504, 8, 504], [8, 504, 8, 8]] as const) rope(x1, y1, x2, y2, 11)
  netTexture = new CanvasTexture(canvas)
  netTexture.colorSpace = SRGBColorSpace
  netTexture.anisotropy = 8
  return netTexture
}

const NET = { columns: 14, rows: 18, wide: 0.70, high: 0.94 } as const
/** Medio ancho y medio alto de una carta: de ahí hacia fuera la red se dobla hacia atrás y la abraza. */
const HUG = { wide: 0.47, high: 0.67 } as const
/** Vértices de la relinga que llevan plomo. */
const LEADS = (() => {
  const at = (column: number, row: number) => row * (NET.columns + 1) + column
  const { columns, rows } = NET
  return [at(0, 0), at(7, 0), at(columns, 0), at(0, 6), at(columns, 6), at(0, 12), at(columns, 12), at(0, rows), at(7, rows), at(columns, rows)]
})()
const facing = new Quaternion()
const way = new Vector3()
const end = new Vector3()

/** Sale hecha un ovillo, se abre en el aire con los bordes rezagados y se cierra sobre la carta como un puño. */
export function NetThrow(props: StyleProps) {
  const { from, to, durationMs, weight } = props
  const { fly } = useThrow(props, 2.2)
  const holder = useRef<Group>(null)
  const leads = useRef<Group>(null)
  const net = useRef<Mesh>(null)
  const shade = useRef<Mesh>(null)
  const cloth = useMemo(() => new PlaneGeometry(2, 2, NET.columns, NET.rows), [])
  const rest = useMemo(() => Float32Array.from(cloth.getAttribute('position').array), [cloth])
  useEffect(() => () => cloth.dispose(), [cloth])
  const towards = (camera: Camera) => {
    end.set(to[0], 0.74, to[1])
    if ((camera as { isOrthographicCamera?: boolean }).isOrthographicCamera) camera.getWorldDirection(way).negate()
    else way.copy(camera.position).sub(end).normalize()
    end.addScaledVector(way, 0.5)
    // Hacia dónde vuela, visto en pantalla.
    return way.set(to[0] - from[0], 0, to[1] - from[1]).applyQuaternion(facing.copy(camera.quaternion).invert()).normalize()
  }
  useFrame(({ camera }) => {
    const { progress, flight, at } = fly(holder.current)
    if (!holder.current || !net.current || !shade.current) return
    const shown = flight > 0
    holder.current.visible = shown
    if (!shown) return
    const course = towards(camera)
    holder.current.position.copy(at).lerp(end, flight * flight)
    holder.current.quaternion.copy(camera.quaternion)
    const open = soft(phase(flight, 0.18, 0.88))
    const land = soft(phase(progress, HIT - 0.03, HIT + 0.08))
    const settle = phase(progress, HIT + 0.06, HIT + 0.30)
    const time = progress * 11
    const grow = mix(0.17, 1, open)
    const points = cloth.getAttribute('position')
    for (let index = 0; index < points.count; index += 1) {
      const u = rest[index * 3]!, v = rest[index * 3 + 1]!
      const r = Math.hypot(u, v)
      const turn = (1 - open) * (2.4 * r + time * 1.6)
      const px = u * NET.wide * grow, py = v * NET.high * grow
      let x = px * Math.cos(turn) - py * Math.sin(turn)
      let y = px * Math.sin(turn) + py * Math.cos(turn)
      // Los bordes pesan y llegan tarde.
      const lag = (1 - land) * open * r * r * 0.34
      x -= course.x * lag
      y -= course.y * lag
      let z = (0.07 * Math.sin(u * 5 + time * 2.4) + 0.06 * Math.cos(v * 6 - time * 2)) * (1 - land * 0.9)
      if (land > 0) {
        const overX = Math.max(0, Math.abs(x) - HUG.wide), overY = Math.max(0, Math.abs(y) - HUG.high)
        // La presa forcejea un momento antes de rendirse.
        const tug = Math.sin(progress * 130 + v * 3) * 0.020 * (1 - settle)
        x = mix(x, Math.sign(x) * (Math.min(Math.abs(x), HUG.wide) + overX * 0.20), land) + tug * land
        y = mix(y, Math.sign(y) * (Math.min(Math.abs(y), HUG.high) + overY * 0.20), land) - 0.035 * land * (1 - u * u) * (1 - v) * 0.5
        z -= (overX + overY) * 1.2 * land
      }
      points.setXYZ(index, x, y, z)
    }
    points.needsUpdate = true
    leads.current?.children.forEach((lead, index) => lead.position.fromBufferAttribute(points as never, LEADS[index]!))
    const fade = 1 - phase(progress, 0.84, 1)
    ;(net.current.material as MeshBasicMaterial).opacity = fade
    ;(shade.current.material as MeshBasicMaterial).opacity = fade * 0.45 * (0.3 + 0.7 * land)
    leads.current!.visible = fade > 0.4
  })
  return <>
    <group ref={holder} visible={false}>
      {/* Su propia sombra, un poco caída: sin ella parecía pintada en la carta. */}
      <mesh ref={shade} geometry={cloth} position={[0.03, -0.045, -0.02]} renderOrder={8}>
        <meshBasicMaterial map={netMap()} color="#000000" transparent depthWrite={false} depthTest={false} side={DoubleSide} />
      </mesh>
      <mesh ref={net} geometry={cloth} renderOrder={9}>
        <meshBasicMaterial map={netMap()} transparent depthWrite={false} depthTest={false} side={DoubleSide} />
      </mesh>
      <group ref={leads}>{LEADS.map((lead) => <mesh key={lead} renderOrder={10}>
        <sphereGeometry args={[0.036, 12, 10]} />
        <meshStandardMaterial color="#8d939c" metalness={0.7} roughness={0.35} emissive="#3a3f47" emissiveIntensity={0.7} depthTest={false} />
      </mesh>)}</group>
    </group>
    <ElementStrike element="sand" from={from} to={to} durationMs={durationMs} weight={weight * 0.4} shape="burst" />
  </>
}
