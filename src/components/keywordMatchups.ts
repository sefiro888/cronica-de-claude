/**
 * Tabla de combinaciones y contrarios (F29). Cada línea está comprobada contra
 * el motor en keywordMatchups.test.ts: si una regla cambia, falla la prueba
 * antes de que el glosario mienta.
 */
export interface KeywordMatchup {
  readonly id: string
  readonly combo: string
  readonly relation: 'gana' | 'combina'
  readonly detail: string
}

export const KEYWORD_MATCHUPS: readonly KeywordMatchup[] = [
  { id: 'perforar-guardia', combo: 'Perforar ▸ Guardia', relation: 'gana', detail: 'Guardia te obliga a atacarla, pero si la destruyes el daño que sobra pasa al Nexo enemigo si el comandante está dentro. Con el Nexo vacío, no pasa.' },
  { id: 'alcance-cuerpo', combo: 'Alcance 2 o más ▸ Cuerpo a cuerpo', relation: 'gana', detail: 'Quien ataca a distancia no recibe contragolpe, ni siquiera si la defensora también dispara.' },
  { id: 'cobertura-alcance', combo: 'Cobertura ▸ Alcance 2 o más', relation: 'gana', detail: 'La casilla con parapeto quita 1 de daño a los ataques a distancia. El cuerpo a cuerpo la ignora.' },
  { id: 'silencio-guardia', combo: 'Silencio ▸ Guardia', relation: 'gana', detail: 'Una unidad silenciada pierde sus palabras clave: mientras dure, su Guardia no te retiene.' },
  { id: 'contagio-renacer', combo: 'Contagio ▸ Renacer', relation: 'gana', detail: 'Aunque vuelva a la mano de su dueño, si muere infectada deja un Zombi Contagiado al servicio de quien la infectó.' },
  { id: 'congelar-contragolpe', combo: 'Congelar no evita el contragolpe', relation: 'gana', detail: 'Una unidad congelada no se mueve ni ataca, pero devuelve el golpe si la atacas cuerpo a cuerpo por delante o por sus diagonales delanteras.' },
]
