/**
 * Fiestas del calendario (idea G34). Van con el reloj del equipo, no necesitan
 * servidor y solo visten el juego: ni reglas ni premios. Se pueden apagar en
 * Ajustes.
 */
export type FestivalId = 'noche-blanca' | 'fuegos' | 'hogueras' | 'faroles'

export interface Festival {
  readonly id: FestivalId
  readonly name: string
  /** Cómo la cuentan los pueblos del Nexo. */
  readonly tale: string
  readonly from: readonly [month: number, day: number]
  readonly to: readonly [month: number, day: number]
}

/** Las cortas van delante: Fin de Año cae dentro de las fiestas de invierno y tiene que ganarles. */
export const FESTIVALS: readonly Festival[] = [
  { id: 'fuegos', name: 'La Noche de los Fuegos', from: [12, 31], to: [1, 1],
    tale: 'Goblins y artilleros de los Tercios guardan pólvora todo el año para esta noche. Es la única en la que apuntan al cielo.' },
  { id: 'noche-blanca', name: 'La Noche Blanca', from: [12, 8], to: [1, 7],
    tale: 'Cuando la nieve cubre el Nexo, los pueblos encienden luces en sus murallas para que nadie se pierda volviendo a casa. Ni siquiera el enemigo.' },
  { id: 'hogueras', name: 'La Noche de las Hogueras', from: [6, 20], to: [6, 26],
    tale: 'En la noche más corta se quema lo que ya no hace falta: estandartes rotos, mapas viejos y algún que otro rencor.' },
  { id: 'faroles', name: 'La Noche de los Faroles', from: [10, 25], to: [11, 2],
    tale: 'Un farol por cada caído, sea del bando que sea. Se sueltan juntos, y desde lejos no se distingue de quién es cada uno.' },
]

const dayOf = ([month, day]: readonly [number, number]): number => month * 100 + day

export const festivalAt = (date: Date): Festival | undefined => {
  const today = dayOf([date.getMonth() + 1, date.getDate()])
  return FESTIVALS.find(({ from, to }) => {
    const [start, end] = [dayOf(from), dayOf(to)]
    // Las que cruzan el año empiezan en diciembre y acaban en enero.
    return start <= end ? today >= start && today <= end : today >= start || today <= end
  })
}
