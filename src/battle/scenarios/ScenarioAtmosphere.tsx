import type { ScenarioId } from '../../store/preferences'
import { usePreferences } from '../../store/preferences'
import { useScenarioLight } from '../../store/scenarioMood'
import { ScenarioBorderLife } from './ScenarioBorderLife'

interface Atmosphere {
  readonly background: string
  readonly fog: readonly [string, number, number]
}

const ATMOSPHERE: Readonly<Record<Exclude<ScenarioId, 'auto'>, Atmosphere>> = {
  'aether-citadel': { background: '#7c8da8', fog: ['#90a1b5', 16, 48] },
  caldera: { background: '#20242d', fog: ['#35343c', 18, 49] },
  sanctuary: { background: '#121e28', fog: ['#253742', 20, 52] },
  duna: { background: '#d8c5a8', fog: ['#d4bd97', 22, 60] },
  fimbul: { background: '#17232e', fog: ['#263b4a', 21, 57] },
  grove: { background: '#20291d', fog: ['#46513e', 20, 52] },
  shore: { background: '#34464f', fog: ['#7b9094', 22, 65] },
  'puerto-corsarios': { background: '#152b36', fog: ['#48636a', 18, 53] },
  'puerta-profunda': { background: '#211e1b', fog: ['#4d4035', 18, 52] },
  'caverna-micelio': { background: '#201c30', fog: ['#443450', 18, 52] },
  'llanura-centauros': { background: '#534639', fog: ['#a18a69', 20, 58] },
  'laberinto-minotauros': { background: '#47312d', fog: ['#8c6759', 20, 55] },
  'bastion-orcos': { background: '#241d20', fog: ['#493537', 18, 53] },
  foundry: { background: '#25292c', fog: ['#4d5151', 20, 55] },
  'jade-court': { background: '#647b87', fog: ['#8dabad', 22, 60] },
  'wheel-ghat': { background: '#344966', fog: ['#6e87a3', 22, 60] },
  'solar-court': { background: '#b5b9ae', fog: ['#c5c6b6', 24, 63] },
  'bestiary-ravine': { background: '#49574f', fog: ['#83958b', 22, 58] },
  'valle-colosos': { background: '#332a22', fog: ['#6d5840', 22, 58] },
  'bastion-alba': { background: '#7d8a9c', fog: ['#a19e99', 18, 55] },
  'acropolis-olimpo': { background: '#7d9eb5', fog: ['#9caeb9', 18, 55] },
  'baluarte-tercios': { background: '#80878d', fog: ['#9e9b8f', 18, 55] },
  'umbral-vacio': { background: '#211338', fog: ['#392359', 18, 55] },
  'cripta-plaga': { background: '#253633', fog: ['#4a5a48', 18, 55] },
  'desguace-goblin': { background: '#383940', fog: ['#555351', 18, 55] },
  'lago-kalevala': { background: '#344c67', fog: ['#58778e', 18, 55] },
  'ciudadela-alba': { background: '#9e8f77', fog: ['#cdb796', 20, 58] },
  'corte-de-las-lamparas': {background: '#15263a', fog: ['#29435b', 18, 54]},
  'claro-de-la-luna': {background: '#101824', fog: ['#253447', 15, 48]},
  'carcel-grillete': { background: '#1c2430', fog: ['#334154', 18, 52] },
}

/** Debe ser hijo directo de Scene, fuera del grupo que gira para el invitado.
 * Un attach dentro de ese grupo creaba Group.background/Group.fog: Three no
 * los lee, dejaba el fondo negro y no aplicaba ninguna niebla de escenario. */
export function ScenarioAtmosphere({ scenario }: { readonly scenario: ScenarioId }) {
  const actual = scenario === 'auto' ? 'sanctuary' : scenario
  const profile = ATMOSPHERE[actual]
  const { mood } = useScenarioLight()
  const quality = usePreferences((state) => state.graphicsQuality)
  const reducedMotion = usePreferences((state) => state.reducedMotion)
  const tint = mood === 'moonlight' ? '#26394f' : mood === 'dusk' ? '#60566c' : mood === 'dawn' ? '#a7a0a0' : undefined
  return <>
    <color attach="background" args={[tint ?? profile.background]} />
    <fog attach="fog" args={[tint ?? profile.fog[0], profile.fog[1], profile.fog[2]]} />
    <ScenarioBorderLife scenario={actual} quality={quality} reducedMotion={reducedMotion} />
  </>
}
