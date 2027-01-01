import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { CARDS, COMMANDERS } from './game'

/**
 * F98 · erratas en los textos que ve el jugador.
 *
 * No es un corrector: busca descuidos seguros (una tilde que falta en una
 * palabra que sin ella no existe, una palabra repetida, un signo sin abrir).
 * Lo ambiguo —«esta», «mas», «solo»— se deja a la persona.
 */
const UNACCENTED = `accion|facion|faccion|tambien|aqui|asi|despues|dano|danos|dueno|duena|ano|anos|senor|senora|numero|pagina|paginas|energia|todavia|eleccion|posicion|direccion|duracion|curacion|proteccion|ilustracion|coleccion|configuracion|opcion|sesion|version|conexion|ningun|segun|algun|jamas|ademas|traves|detras|facil|dificil|arbol|arboles|corazon|dragon|leon|campeon|baston|razon|cancion|estacion|maldicion|invocacion|animacion|informacion|habilidad?es especiales|generico|magico|magica|magicos|magicas|tactico|tactica|tacticas|epico|epica|rapido|rapida|vacio|vacia|dia|dias|guia|caida|raiz|raices|ultimo|ultima|ultimos|ultimas|unico|unica|unicas|unicos|minimo|minima|maximo|maxima|critico|critica|proximo|proxima|exito|movil|debil|debiles|fragil|util|inutil|heroe|heroes|oceano|craneo|relampago|petalo|espiritu|espiritus|mitica|miticas|mitico|cronica|cronicas|titulo|titulos|simbolo|musica|publico|deposito|ejercito|ejercitos|limite|limites|angel|angeles|jardin|guardian|capitan|ladron|carbon|bufalo|cupula|boveda|tumulo|nomada|nomadas|oraculo|habil|telon|rincon|tension|explosion|legion|mision|misiones?z|ocasion|vision|precision|decision|pequeno|pequena|montana|montanas|sueno|suenos|extrano|extrana|manana|ensena|companero|companeros|hazana|espana|cuidate|quedate|volvera|podra|sera|estara|tendra|vencera|caera|podras|seras|tendras`.split('|').filter((word) => /^[a-z]+$/.test(word))
const MISSING_ACCENT = new RegExp(`(?<![\\p{L}\\d_./-])(${UNACCENTED.join('|')})(?![\\p{L}\\d_/-])`, 'iu')
const REPEATED = /(?<!\p{L})(\p{L}{2,}) \1(?!\p{L})/iu
const RULES: readonly (readonly [string, (text: string) => boolean])[] = [
  ['falta una tilde o una eñe', (text) => MISSING_ACCENT.test(text)],
  ['palabra repetida', (text) => REPEATED.test(text)],
  ['espacio antes de un signo', (text) => /\p{L} [,;.](?:\s|$)/u.test(text)],
  ['dos espacios seguidos', (text) => /\p{L} {2,}\p{L}/u.test(text)],
  ['puntos suspensivos con tres puntos', (text) => /\p{L}\.\.\.(?!\p{L})/u.test(text)],
  ['pregunta o exclamación sin abrir', (text) => (/\p{L}\?/u.test(text) && !text.includes('¿')) || (/\p{L}!/u.test(text) && !text.includes('¡'))],
]
const faults = (text: string) => RULES.filter(([, broken]) => broken(text)).map(([name]) => name)

const sources = (folder: string): string[] => readdirSync(folder).flatMap((name) => {
  const path = join(folder, name)
  if (statSync(path).isDirectory()) return sources(path)
  return /\.tsx?$/.test(name) && !/\.test\.|\.d\.ts$/.test(name) ? [path] : []
})

/** Frases escritas para leerse: texto suelto de JSX y cadenas de varias palabras que no son código. */
const sentences = (path: string): { text: string; line: number }[] => {
  const source = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true, path.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const found: { text: string; line: number }[] = []
  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node) || (ts.isJsxAttribute(node) && /^(className|d|style|transform|sizes|points|viewBox|src|href|to)$/.test(node.name.getText(source)))) return
    if (ts.isJsxText(node) || ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      const text = ts.isJsxText(node) ? node.text.replace(/\s*\n\s*/g, ' ') : node.text
      // El código incrustado (sombreadores, CSS, rutas, reglas de búsqueda) lleva símbolos que una frase no lleva,
      // y las listas de cartas van por su identificador: «el-sargento-que-huyo».
      if (/\p{L} +\p{L}/u.test(text) && !/[{};=<>|]|\/\/|\w\(|--|[a-z]+(?:-[a-z]+){2,}/.test(text)) found.push({ text: text.trim(), line: source.getLineAndCharacterOfPosition(node.getStart()).line + 1 })
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return found
}

describe('F98 · erratas', () => {
  it('la regla reconoce los descuidos y respeta lo correcto', () => {
    expect(faults('Roba una carta y haz 2 de dano')).toHaveLength(1)
    expect(faults('El el Nexo cae')).toHaveLength(1)
    expect(faults('Seguro que sí?')).toHaveLength(1)
    expect(faults('¿Seguro? Haz 2 de daño, y también cura.')).toEqual([])
  })

  it('la interfaz', () => {
    const root = join(process.cwd(), 'src')
    const wrong = sources(root).flatMap((path) => sentences(path).flatMap(({ text, line }) => faults(text).map((fault) => `${relative(root, path)}:${line} · ${fault} · ${text.slice(0, 90)}`)))
    expect(wrong).toEqual([])
  }, 60_000)

  it('las cartas y los comandantes', () => {
    const wrong = [...CARDS, ...COMMANDERS].flatMap((entry) => Object.values(entry).filter((value): value is string => typeof value === 'string' && value.includes(' '))
      .flatMap((text) => faults(text).map((fault) => `${entry.id} · ${fault} · ${text.slice(0, 90)}`)))
    expect(wrong).toEqual([])
  })
})
