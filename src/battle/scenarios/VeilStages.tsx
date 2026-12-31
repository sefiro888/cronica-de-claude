import { useGLTF } from '@react-three/drei'
import { useMemo } from 'react'
import { CubicBezierCurve3, LatheGeometry, TubeGeometry, Vector2, Vector3 } from 'three'
import type { GraphicsQuality } from '../../store/preferences'
import { withBase } from '../../utils/assets'
import { withKtx2 } from '../ktx2'
import { StoneMasonry } from './architecture/StoneArchitecture'

type Point = [number, number, number]
interface StageProps { readonly quality: GraphicsQuality; readonly reducedMotion: boolean }

/** Fuera del borde de 5,2: estas piezas no ocupan casillas ni ocultan cartas. */
function Relic({ scene, kind = 'ruina', position, scale = 2.5, rotation = 0 }: {
  scene: 'corte-de-las-lamparas' | 'claro-de-la-luna'; kind?: 'ruina' | 'cobertura'; position: Point; scale?: number; rotation?: number
}) {
  const { scene: original } = useGLTF(withBase(`/assets/obstacles/${scene}-${kind}.glb`), false, false, withKtx2)
  const copy = useMemo(() => original.clone(true), [original])
  // El visor de obstáculos comparte los materiales; no modificarlos ni liberarlos desde el decorado.
  return <group position={position} rotation={[0, rotation, 0]} scale={scale} dispose={null}><primitive object={copy} /></group>
}

function Lamp({ position }: { position: Point }) {
  return <group position={position}>
    <mesh castShadow><cylinderGeometry args={[.18, .24, .45, 8]} /><meshStandardMaterial color="#9c7139" metalness={.7} roughness={.4} /></mesh>
    <mesh position={[0, .03, -.18]}><sphereGeometry args={[.08, 12, 8]} /><meshStandardMaterial color="#87e5db" emissive="#35c9ba" emissiveIntensity={1.8} /></mesh>
    <mesh position={[0, .32, 0]}><coneGeometry args={[.27, .23, 8]} /><meshStandardMaterial color="#b68a44" metalness={.7} roughness={.4} /></mesh>
  </group>
}

function Dome({ position, scale = 1 }: { position: Point; scale?: number }) {
  const geometry = useMemo(() => new LatheGeometry([[0, 0], [.98, 0], [.99, .15], [.88, .43], [.58, .77], [.28, 1.03], [.04, 1.28], [0, 1.4]].map(([x, y]) => new Vector2(x, y)), 40), [])
  return <group position={position} scale={scale}>
    <mesh geometry={geometry} castShadow><meshStandardMaterial color="#20365e" roughness={.36} metalness={.23} /></mesh>
    {Array.from({ length: 8 }, (_, i) => <mesh key={i} position={[0, .5, 0]} rotation={[0, i * Math.PI / 4, .45]}>
      <torusGeometry args={[.74, .018, 6, 32, Math.PI]} /><meshStandardMaterial color="#b99453" metalness={.7} roughness={.4} />
    </mesh>)}
    <mesh position={[0, 1.5, 0]}><coneGeometry args={[.06, .4, 8]} /><meshStandardMaterial color="#b99453" metalness={.7} roughness={.4} /></mesh>
  </group>
}

export function DjinnCourt({ quality }: StageProps) {
  return <group name="decorado-corte-genios">
    {[-1, 1].map(side => <group key={side}>
      <StoneMasonry quality={quality} blocks={[{position:[side * 6.8, .35, -4.5],size:[2.8, .7, 7]}]} color="#283c50" finish="granite" />
      {[-5.7, -2.0, 1.8].map(z => <Relic key={z} scene="corte-de-las-lamparas" position={[side * 6.5, .65, z]} rotation={side * -.22} scale={quality === 'low' ? 2.1 : 2.6} />)}
      <Dome position={[side * 7.4, 2.2, -7.2]} scale={1.35} />
      <mesh position={[side * 7.4, 1.1, -7.2]} castShadow receiveShadow><cylinderGeometry args={[1.3, 1.4, 2.2, 16]} /><meshStandardMaterial color="#263958" roughness={.62} /></mesh>
      {[-5, -1.5, 2.2].map(z => <Lamp key={z} position={[side * 5.55, .4, z]} />)}
    </group>)}
    <StoneMasonry quality={quality} blocks={[{position:[0, .3, -7.2],size:[10, .6, 2.6]}]} color="#253646" finish="granite" />
    <Relic scene="corte-de-las-lamparas" position={[-2.2, .55, -7.4]} scale={3.5} />
    <Relic scene="corte-de-las-lamparas" position={[2.2, .55, -7.4]} scale={3.5} rotation={.1} />
    {quality !== 'low' && <><pointLight position={[-6, 1.6, -2]} color="#38cabe" intensity={5} distance={7} /><pointLight position={[6, 1.6, -4]} color="#b1559c" intensity={4} distance={6} /></>}
  </group>
}

function DeadTree({ position, seed }: { position: Point; seed: number }) {
  const branches = useMemo(() => Array.from({ length: 7 }, (_, i) => {
    const side = i % 2 ? 1 : -1, height = .6 + i * .29
    const curve = new CubicBezierCurve3(new Vector3(0, .05, 0), new Vector3(.1 * Math.sin(seed), height * .8, 0), new Vector3(side * (.35 + i * .11), height + .25, Math.sin(seed + i) * .3), new Vector3(side * (.5 + i * .15), height + .7, Math.sin(seed + i) * .5))
    return new TubeGeometry(curve, 10, .075 - i * .007, 6, false)
  }), [seed])
  return <group position={position} rotation={[0, seed * .67, 0]}>
    {branches.map((geometry, i) => <mesh key={i} geometry={geometry} castShadow><meshStandardMaterial color={i % 2 ? '#292a2b' : '#343333'} roughness={.97} /></mesh>)}
    <mesh position={[0, .65, 0]} castShadow><cylinderGeometry args={[.1, .24, 1.4, 9]} /><meshStandardMaterial color="#24272b" roughness={.97} /></mesh>
  </group>
}

function Cabin({ position, rotation = 0 }: { position: Point; rotation?: number }) {
  return <group position={position} rotation={[0, rotation, 0]}>
    <StoneMasonry quality="medium" blocks={[{position:[0, .65, 0],size:[1.75, 1.3, 1.6]}]} color="#444b54" finish="granite" />
    <mesh position={[0, 1.7, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[1.65, 1.2, 4]} /><meshStandardMaterial color="#242c39" roughness={.9} /></mesh>
    {[-.4, .4].map(x => <mesh key={x} position={[x, .85, .81]}><planeGeometry args={[.26, .35]} /><meshStandardMaterial color="#e4a95c" emissive="#bc6929" emissiveIntensity={.7} /></mesh>)}
  </group>
}

export function LycanValley({ quality }: StageProps) {
  const trees = quality === 'low' ? 3 : 6
  return <group name="decorado-valle-licantropos">
    {[-1, 1].map(side => <group key={side}>
      {Array.from({ length: trees }, (_, i) => <DeadTree key={i} position={[side * (6.2 + i % 2 * 1.2), 0, -7 + i * 1.9]} seed={i + (side + 1) * 7} />)}
      <Cabin position={[side * 6.7, 0, -7.2]} rotation={side * -.35} />
      <Relic scene="claro-de-la-luna" position={[side * 5.9, 0, -3.2]} scale={2.2} rotation={side * .4} />
      <Relic scene="claro-de-la-luna" kind="cobertura" position={[side * 6, 0, 1.7]} scale={2.7} />
      {Array.from({ length: 8 }, (_, i) => <mesh key={i} position={[side * 5.6, .35 + i % 2 * .1, -6.5 + i * .9]} rotation={[0, 0, side * .06]} castShadow>
        <coneGeometry args={[.075, .9, 6]} /><meshStandardMaterial color="#292c32" metalness={.35} roughness={.8} />
      </mesh>)}
    </group>)}
    <Cabin position={[1.7, 0, -8.2]} />
    <Relic scene="claro-de-la-luna" position={[-1.8, 0, -7.2]} scale={3.1} />
    {quality !== 'low' && <pointLight position={[1.7, 1, -7.2]} color="#d58c46" intensity={4} distance={6} />}
  </group>
}
