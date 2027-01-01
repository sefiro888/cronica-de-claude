import { CARD_GLOSSARY, type GlossaryEntry } from '../components/GlossaryText'
import { keywordIdentity } from '../components/keywordIdentity'
import { nextRandom } from '../game'
import { NAMED_ABILITIES } from '../game/namedAbilities'

/**
 * Cuestionario de reglas (F26). Mezcla situaciones de partida y palabras
 * clave. Las definiciones salen del glosario, así que no pueden contradecirlo,
 * y cada situación tiene su comprobación en el motor (quiz.test.ts): si una
 * regla cambia, falla la prueba antes de que el cuestionario enseñe mal.
 */
export interface QuizQuestion {
  readonly id: string
  readonly prompt: string
  readonly options: readonly string[]
  readonly answer: number
  readonly why: string
}

export const QUIZ_LENGTH = 10
export const QUIZ_PASS = 8
const SITUATIONS_PER_ROUND = 4

/** La primera opción es siempre la correcta; se barajan al montar la ronda. */
interface Situation {
  readonly id: string
  readonly prompt: string
  readonly options: readonly [string, string, string]
  readonly why: string
}

export const SITUATIONS: readonly Situation[] = [
  { id: 'perforar-guardia', prompt: 'El comandante rival está dentro del Nexo. Tu unidad con Perforar destruye a una Guardia y le sobran 2 de daño. ¿Qué pasa con ellos?', options: ['Pasan al Nexo enemigo', 'Se pierden: la Guardia los absorbe', 'Dañan a la unidad que haya detrás'], why: 'Guardia obliga a atacarla, pero el daño que sobra al destruirla sigue hasta el Nexo.' },
  { id: 'alcance-cuerpo', prompt: 'Atacas desde dos casillas a una unidad que también dispara. ¿Te devuelve el golpe?', options: ['No: a distancia no hay contragolpe', 'Sí, porque también tiene alcance', 'Solo si sobrevive con toda su Vida'], why: 'El contragolpe solo existe cuerpo a cuerpo.' },
  { id: 'cobertura-alcance', prompt: 'Una unidad está sobre una casilla con Cobertura. ¿De qué la protege?', options: ['Quita 1 de daño a los ataques a distancia', 'Quita 1 de daño a cualquier ataque', 'Impide que la elijan como objetivo'], why: 'El parapeto solo sirve contra disparos: cuerpo a cuerpo no cuenta.' },
  { id: 'silencio-guardia', prompt: 'Silencias a una Guardia que retiene a tus unidades. ¿Qué cambia?', options: ['Puedes atacar a otras: ya no te retiene', 'Nada: Guardia no es una habilidad', 'Queda destruida al final del turno'], why: 'Una unidad silenciada pierde sus palabras clave mientras dura el efecto.' },
  { id: 'congelar-contragolpe', prompt: 'Atacas de frente y cuerpo a cuerpo a una unidad congelada. ¿Qué esperas?', options: ['Que te devuelva el golpe', 'Que no pueda responder', 'Que se descongele antes de recibirlo'], why: 'Congelar impide moverse y atacar, pero permite defenderse por delante y sus diagonales delanteras.' },
  { id: 'recien-llegada', prompt: 'Una unidad sin Impulso ni Golpe veloz acaba de entrar en juego. ¿Qué puede hacer este turno?', options: ['Nada: tiene que esperar a tu siguiente turno', 'Moverse, pero no atacar', 'Atacar, pero no moverse'], why: 'Impulso permite moverse al entrar y Golpe veloz, atacar. Sin ellos hay que esperar.' },
  { id: 'una-fuente', prompt: 'Tienes tres fuentes en la mano. ¿Cuántas puedes jugar este turno?', options: ['Una', 'Las tres', 'Tantas como unidades tengas en juego'], why: 'Se juega una fuente por turno: por eso conviene guardar alguna.' },
  { id: 'vida-nexo', prompt: '¿Cuándo pierdes la partida?', options: ['Cuando tu Nexo se queda sin Vida', 'Cuando te quedas sin unidades', 'Cuando te quedas sin fuentes'], why: 'Todo gira en torno al Nexo: se puede ganar sin una sola unidad en la mesa.' },
  { id: 'aturdir-mover', prompt: 'El rival aturde a tu mejor unidad. ¿Qué puedes hacer con ella en tu turno?', options: ['Moverla, pero no atacar', 'Atacar, pero no moverla', 'Ni moverla ni atacar'], why: 'Aturdir quita el ataque; Congelar quita las dos cosas.' },
]

// Las habilidades con nombre llevan su regla escrita detrás en todas las cartas: nadie necesita sabérselas de memoria.
const TERMS = CARD_GLOSSARY.filter(({ id }) => !['nexo', 'esencia', 'agotar', 'abrasar', 'volador'].includes(id) && !NAMED_ABILITIES.some((ability) => ability.id === id))

/** Tapa el propio término en su definición: si no, la pregunta se contestaría sola. */
const hideTerm = (entry: GlossaryEntry): string => {
  const words = [...entry.terms, ...entry.label.split(' / ')].sort((a, b) => b.length - a.length)
  return words.reduce((text, term) => text.replace(new RegExp(`(?<!\\p{L})${term}s?(?!\\p{L})`, 'giu'), '«…»'), entry.definition)
}

const dice = (seed: number) => {
  let state = seed
  return () => { const roll = nextRandom(state); state = roll.state; return roll.value }
}

const shuffled = <T,>(items: readonly T[], random: () => number): T[] => {
  const result = [...items]
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1))
    ;[result[index], result[other]] = [result[other]!, result[index]!]
  }
  return result
}

const asked = (id: string, prompt: string, right: string, wrong: readonly string[], why: string, random: () => number): QuizQuestion => {
  const options = shuffled([right, ...wrong], random)
  return { id, prompt, options, answer: options.indexOf(right), why }
}

export const buildQuiz = (seed: number): readonly QuizQuestion[] => {
  const random = dice(seed)
  const situations = shuffled(SITUATIONS, random).slice(0, SITUATIONS_PER_ROUND)
    .map(({ id, prompt, options, why }) => asked(id, prompt, options[0], options.slice(1), why, random))
  const words = shuffled(TERMS, random).slice(0, QUIZ_LENGTH - situations.length).map((entry) => {
    // Las trampas son de su misma familia: elegir por descarte no debe bastar.
    const family = keywordIdentity(entry.id).family
    const others = shuffled(TERMS.filter(({ id }) => id !== entry.id), random)
      .sort((a, b) => Number(keywordIdentity(b.id).family === family) - Number(keywordIdentity(a.id).family === family))
    return asked(entry.id, `¿Qué palabra se define así? ${hideTerm(entry)}`, entry.label, others.slice(0, 3).map(({ label }) => label), `${entry.label}: ${entry.definition}`, random)
  })
  return shuffled([...situations, ...words], random)
}
