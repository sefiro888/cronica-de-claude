import {
  AdditiveBlending, Color, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, PointLight, Points, SphereGeometry, Vector3,
  type BufferGeometry, type Material, type Texture,
} from 'three'
import type { FactionId } from '../../game'
import { NEXUS_FORMS } from '../nexusForms'
import {
  createBeamMaterial, createBlastMaterial, createEnergyUniforms, createGroundMaterial, createParticleGeometry, createParticleMaterial, createShieldMaterial, GROUND_SIZE,
} from './energyMaterials'
import { createNexusMaterial, createNexusShadow, createNexusUniforms } from './nexusMaterial'
import type { NexusModel } from './nexusModel'
import { fallEnergy, heartbeat, NEXUS_CHARGE, NEXUS_SETTLED, strikeForce, strikePulse } from './nexusTimeline'

export interface NexusStone { readonly base: string; readonly crown: string; readonly map: Texture }

export interface NexusFrame {
  /** Reloj en segundos y lo que ha pasado desde el fotograma anterior. */
  readonly seconds: number
  readonly delta: number
  readonly damage: number
  readonly agony: number
  /** Segundos de derrumbe; negativo mientras siga en pie. */
  readonly fall: number
  /** Se apaga y se desmorona, sin explosión: nadie lo ha golpeado. */
  readonly quiet?: boolean
  readonly reducedMotion: boolean
  readonly reduceFlashes: boolean
  /** Alto del lienzo en píxeles reales. */
  readonly pixels: number
}

let shared: { ground: PlaneGeometry; shield: SphereGeometry; blast: PlaneGeometry; beam: PlaneGeometry; column: CylinderGeometry; particles: BufferGeometry } | undefined
const geometries = () => shared ??= {
  ground: new PlaneGeometry(...GROUND_SIZE).rotateX(-Math.PI / 2),
  shield: new SphereGeometry(1, 40, 24),
  blast: new PlaneGeometry(22, 22).rotateX(-Math.PI / 2),
  beam: new PlaneGeometry(1, 9).translate(0, 4.5, 0),
  column: new CylinderGeometry(0.16, 0.34, 4.2, 20, 1, true),
  particles: createParticleGeometry(),
}

/** La luz que sube del Nexo. De frente se ve y por los cantos se apaga: lisa, sobre un suelo claro era una tira de papel pegada. */
const columnMaterial = () => {
  const material = new MeshBasicMaterial({ transparent: true, opacity: 0.05, blending: AdditiveBlending, depthWrite: false, side: DoubleSide })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying float vFront, vRise;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvFront = abs(dot(normalize(normalMatrix * normal), normalize(-mvPosition.xyz))); vRise = uv.y;')
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFront, vRise;')
      .replace('#include <opaque_fragment>', 'diffuseColor.a *= 1.5 * pow(vFront, 1.7) * smoothstep(1., .45, vRise);\n#include <opaque_fragment>')
  }
  material.customProgramCacheKey = () => 'columna-del-nexo'
  return material
}

const ALARM = new Color('#ff2a1a')
/** Dónde se dibuja la energía del golpe cuando nadie dice de dónde vino. */
const ABOVE = new Vector3(0.1, 1, 0.35).normalize()

/**
 * El Nexo entero como un solo objeto: monumento, suelo, escudo, chispas, haz y
 * columna de luz. React solo le dice en qué estado está; aquí se decide cómo
 * se ve cada fotograma. Siete dibujos como mucho (cuatro en reposo) y una sola
 * luz que nunca aparece ni desaparece: sumar luces en mitad de la partida
 * obliga a recompilar la escena.
 */
export class NexusRig {
  readonly root = new Group()
  private readonly monument = createNexusUniforms()
  private readonly energy = createEnergyUniforms()
  private readonly light = new PointLight('#ffffff', 2.4, 4.6, 2)
  private readonly column: Mesh<BufferGeometry, MeshBasicMaterial>
  private readonly shield: Mesh
  private readonly blast: Mesh
  private readonly beam: Mesh
  private readonly tint = new Color()
  private readonly now = new Color()
  private readonly owned: Material[]
  private struckAt = -99
  private force = 0
  private shown: number | undefined

  constructor(model: NexusModel, faction: FactionId) {
    const shape = geometries()
    const energy = this.energy
    const surface = createNexusMaterial(this.monument)
    const shadow = createNexusShadow(this.monument)
    this.tint.set(NEXUS_FORMS[faction].tint)
    this.monument.uTrozos.value = model.pieces
    this.monument.uMetal.value.set(NEXUS_FORMS[faction].metal)
    this.monument.uTinte.value.copy(this.tint)

    const statue = new Mesh(model.geometry, surface)
    statue.name = 'nexo-monumento'
    statue.customDepthMaterial = shadow
    statue.castShadow = true
    statue.receiveShadow = true
    statue.userData.form = NEXUS_FORMS[faction].name
    const ground = new Mesh(shape.ground, createGroundMaterial(energy))
    ground.position.y = 0.025
    this.shield = new Mesh(shape.shield, createShieldMaterial(energy))
    this.shield.scale.set(1.5, 1.72, 1.12)
    this.shield.position.y = 0.3
    this.blast = new Mesh(shape.blast, createBlastMaterial(energy))
    this.blast.position.y = 0.32
    this.beam = new Mesh(shape.beam, createBeamMaterial(energy))
    this.beam.position.y = 1
    this.column = new Mesh(shape.column, columnMaterial())
    this.column.position.y = 2.6
    const sparks = new Points(shape.particles, createParticleMaterial(energy))
    sparks.renderOrder = 3
    this.light.position.set(0, 2.05, 0.35)

    this.root.add(statue, ground, this.column, this.shield, this.blast, this.beam, sparks, this.light)
    this.owned = [surface, shadow, ground.material, this.shield.material as Material, this.blast.material as Material, this.beam.material as Material, this.column.material, sparks.material]
    for (const child of this.root.children) {
      // Los trozos se mueven en la gráfica: la caja que calcula Three no los sigue.
      child.frustumCulled = false
      child.raycast = () => {}
    }
    this.shield.visible = this.blast.visible = this.beam.visible = false
  }

  /** El zócalo se talla en la piedra del escenario. */
  carve(stone: NexusStone): void {
    this.monument.uTextura.value = stone.map
    this.monument.uPiedra.value.set(stone.base)
    this.monument.uRemate.value.set(stone.crown)
  }

  /** `from` va del centro del Nexo al atacante, en el suelo; sin él, el golpe cae de arriba. */
  strike(seconds: number, amount: number, from?: readonly [number, number]): void {
    this.struckAt = seconds
    this.force = strikeForce(amount)
    const point = this.energy.uPunto.value
    if (from) point.set(from[0], 0, from[1]).normalize().multiplyScalar(0.9).setY(0.42).normalize()
    else point.copy(ABOVE)
    this.monument.uLado.value.set(point.x, point.z).normalize()
  }

  update({ seconds, delta, damage, agony, fall, quiet, reducedMotion, reduceFlashes, pixels }: NexusFrame): void {
    // Una partida recuperada enseña su daño de golpe; a partir de ahí, cada cambio se ve llegar.
    this.shown = this.shown === undefined || reducedMotion ? damage : this.shown + (damage - this.shown) * (1 - Math.exp(-delta * 5))
    const since = reducedMotion ? 99 : seconds - this.struckAt
    const push = strikePulse(since) * this.force
    const beat = reducedMotion || fall >= 0 ? 0 : heartbeat(seconds, agony)
    const energy = fallEnergy(fall, quiet)
    const time = reducedMotion ? 2 : seconds
    this.now.copy(this.tint).lerp(ALARM, agony * 0.45 + beat * 0.3 * agony)

    const monument = this.monument
    monument.uDano.value = this.shown
    monument.uGolpe.value = push
    monument.uCaida.value = fall
    monument.uTiempo.value = time
    monument.uAgonia.value = agony
    monument.uVivo.value = reducedMotion ? 0 : 1
    monument.uEnergia.value = energy + (fall < 0 ? Math.max(0, push) * 1.1 + beat * 0.9 * agony : 0)

    const shared = this.energy
    shared.uTinte.value.copy(this.now)
    shared.uTiempo.value = time
    shared.uDano.value = this.shown
    shared.uAgonia.value = agony
    shared.uDesde.value = Math.max(0, since)
    shared.uFuerza.value = since < 1.6 ? this.force : 0
    shared.uCaida.value = fall
    shared.uBrillo.value = quiet && fall >= 0 ? 0.08 : reduceFlashes ? 0.25 : 1
    shared.uAlto.value = pixels

    this.shield.visible = fall < 0 && since >= 0 && since < 1.3
    this.blast.visible = this.beam.visible = !quiet && fall >= NEXUS_CHARGE && fall < NEXUS_SETTLED - 2
    const glow = since < 0.9 ? 1 - since / 0.9 : 0
    this.column.material.color.copy(this.now)
    this.column.material.opacity = 0.025 + (1 - this.shown) * 0.03 + glow * 0.22 * (reduceFlashes ? 0.4 : 1)
    this.column.visible = fall < NEXUS_CHARGE
    this.light.color.copy(this.now)
    this.light.intensity = fall < 0
      ? 1.5 + (1 - this.shown) * 1.1 + glow * 4.5 * this.force + beat * 2.6 * agony
      : quiet ? energy * 2 : Math.min(reduceFlashes ? 3 : 15, 2 + energy * 3.4) * (fall > NEXUS_CHARGE ? Math.max(0.12, Math.exp(-(fall - NEXUS_CHARGE) * 1.1)) : 1)
  }

  dispose(): void {
    for (const material of this.owned) material.dispose()
  }
}
