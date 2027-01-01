/**
 * Qué números enseña el paginador: la primera, la última y las de alrededor.
 * Siempre siete casillas cuando hay más: si variaran, «Siguiente» se movería
 * bajo el ratón a mitad de una tanda de clics.
 */
export const pagerPages = (page: number, count: number): readonly (number | 'gap')[] => {
  const run = (from: number, length: number) => Array.from({ length }, (_, index) => from + index)
  if (count <= 7) return run(0, count)
  if (page <= 3) return [...run(0, 5), 'gap', count - 1]
  if (page >= count - 4) return [0, 'gap', ...run(count - 5, 5)]
  return [0, 'gap', page - 1, page, page + 1, 'gap', count - 1]
}
