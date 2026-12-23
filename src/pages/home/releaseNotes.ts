/**
 * Mejora 144 · notas de versión visibles en Inicio. La entrada más reciente
 * va primero. Frases para jugadores, sin nombres de archivos.
 */
export interface ReleaseNote {
  readonly date: string
  readonly title: string
  readonly items: readonly string[]
}

export const RELEASE_NOTES: readonly ReleaseNote[] = [
  {
    date: '23 de diciembre de 2026',
    title: 'El despertar del Nexo',
    items: [
      'Mano nueva: si te quedas sin cartas en la mano, robas otras diez al momento, sea tu turno o el del rival. La regla vale igual para los dos.',
      'El Nexo de cada pueblo es ahora un monumento propio, con sus garras, columnas, cristales, olas o pagodas. Al recibir un golpe, su escudo se enciende justo donde le dan; pierde piedras de verdad según baja su Vida y, al caer, se traga la luz, revienta y deja un cráter.',
      'Los despojos de los orcos son por fin restos de batalla: escudo partido y hacha, yelmo con su espada clavada o un estandarte roto sobre calaveras. Al devorarlos, desaparecen en un remolino.',
      'Cada pueblo deja su huella en el tablero: puertas enanas de bronce que se abren de verdad, niebla corsaria que se arremolina, raíces y setas en la red de los hongos, tierra agrietada donde Furia abrasa y una poza donde duerme cada unidad hundida por el canto.',
      'Vuelve el duelo contra un amigo: crea una sala en Multijugador, pásale el enlace y jugad cada uno desde su ordenador.',
      'Entrar en batalla es cruzar una puerta: el campo de tu facción se parte en dos y detrás te espera el duelo.',
      'Las cartas que devuelves en la mano inicial vuelan al mazo, y el mazo se baraja delante de ti.',
      'El tablero respira: sombras de nubes, bruma que se aparta al pasar, llamas vivas y cada criatura espera a su manera.',
      'Las casillas a las que puedes ir se iluminan por el canto y dejan ver el suelo; los estandartes del campo llevan la Esencia de cada bando.',
      'Cada clase de criatura tiene su voz al entrar, y cada palabra clave suena a lo que hace.',
      'El retrato de tu comandante se raja cuando tu Nexo peligra y brilla cuando dominas. Subir de rango tiene su propia ceremonia.',
      'Fondos de escritorio de 2560 × 1440 con cualquier ilustración, desde la ficha de la carta.',
      'Misiones de cada día, temporadas con título, marco y dorso de cartas, y un desafío opcional en cada partida.',
      'Medallas en cada escenario, caminos de luz en el Atlas hacia los pueblos con los que has ganado y tu rango en forma de laurel junto al comandante.',
      'Un mazo temático por facción al llegar a Campeón con ella, con todas sus cartas.',
      'Un narrador pone voz escrita al comienzo de la batalla y a sus grandes giros. Se apaga en Ajustes.',
      'La batalla cabe entera en ventanas pequeñas: «Finalizar turno» siempre a la vista.',
      'Portada nueva: la gran pintura del Nexo cobra vida y los seis modos de juego te esperan tras su propia puerta, con lo que tienes a medias en cada uno.',
      'Ver una carta de cerca es otra cosa: aparece sobre su peana en el mundo de su facción, con su dorso, sus cifras en medallones y las reglas en pergamino. Pasa de una a otra con las flechas.',
      'Corregido el coste impreso en las cartas: en 22 facciones se veía menos del que de verdad se paga.',
      'Jugar es ahora una sala de duelo: tu comandante frente al rival y las 28 facciones a la vista para elegir por los dos.',
      'La Torre enseña el camino a la cima con la cara de cada rival, y la Liga presenta cada partido como un cara a cara.',
      'Presentación de cine al abrir el juego: vuelo hasta el Nexo, criaturas que cobran vida y el asedio de la torre. Puedes saltarla y volver a verla desde Ajustes.',
      'Descubrir una carta es otra cosa: cada facción estalla a su manera alrededor de la ilustración, y más cuanto más rara es la carta.',
      'Obstáculos nuevos en los 28 escenarios: cada uno tiene su ruina y su parapeto, y las ruinas se derrumban pieza a pieza.',
      'Dos facciones nuevas: Campeones del Alba y Proscritos del Grillete, con mazo, comandante, escenario y marco propios.',
      'Más de quinientas cartas por descubrir en sobres de facción: 2 sobres al ganar y 1 al perder.',
      'Las cartas repetidas dan Esquirlas, y con ellas forjas la carta que quieras.',
      'Ghorza, Memoria de la Pila, segunda comandante de la Horda de Ceniza: cura al Nexo cuando caen los suyos y roba cartas según tus Trofeos. Ahora también se elige comandante en Mazos.',
      'Saira, Flecha del Ocaso, y Maera, la del Farol: segundas comandantes de Centauros y Corsarios.',
      'Láminas alternativas: 27 cartas tienen una segunda ilustración. Se descubren con Esquirlas en su ficha, visten la carta en todo el juego y se coleccionan en su propia sala del Álbum.',
      'Diez ilustraciones antiguas limpias: fuera los marcos y los letreros en inglés que llevaban pintados.',
      'Mazos híbridos: suma a tu pueblo un aliado, con hasta doce cartas y diez fuentes suyas.',
      'La Sala de las Leyendas, en el Álbum: la carta más grande de cada pueblo, con su sobrenombre.',
      'Editor de mazos: crea, duplica, prueba y exporta tus propios mazos con las cartas descubiertas.',
      'Álbum por estanterías, con siluetas para lo que falta y un título y un marco al completar cada facción.',
      'La IA difícil y Maestro planea turnos enteros, protege lo valioso y aprende de cómo juegas. Se puede apagar y borrar en Ajustes.',
      'Rival espejo: juega contra tu propio mazo.',
      'En batalla: ataques claros de un toque, plan de turno para ensayar y ejecutar de golpe, y aviso de lo que saltará al ceder el turno.',
      'La bombilla te dice qué haría un experto y por qué.',
      'Aprender: partidas de ejemplo de cada facción, un cuestionario con premio y «Cómo funciona» en la ficha de cada carta.',
      'Trece reglas opcionales para la escaramuza: iniciativa, flanqueo, terreno elevado, reacciones, victoria por el centro y más. Están en Ajustes.',
      'Si cierras el juego a mitad de un ataque, al volver lo ves terminar.',
    ],
  },
  {
    date: '11 de diciembre de 2026',
    title: 'La Liga del Nexo',
    items: [
      'Nueva Liga: las 26 facciones, todos contra todos, y la Copa del Nexo para los ocho mejores, al mejor de tres.',
      'Los cristales de Esencia estallan al gastarse, cada facción a su manera.',
      'El botón «Rematar» ya funciona: escena de golpe de gracia y ataque automático al Nexo.',
      'Marcadores de daño, avisos de efecto y firma de facción más claros en combate.',
      'Música y sonidos nuevos en el menú principal.',
      'Ilustraciones: cada facción con el retrato de su comandante.',
    ],
  },
  {
    date: '10 de diciembre de 2026',
    title: 'Noche de mejoras',
    items: [
      'Minotauros y Orcos con todas sus cartas especiales en juego.',
      'Ruinas nuevas en la Acrópolis, la Corte Solar, el Bastión del Alba y la Caldera.',
      'Golpes, pasos y estados con sonidos grabados.',
      'Tecla J: ver todas tus jugadas posibles. Clic derecho: marcar casillas.',
      'Atajos de teclado configurables, alto contraste, mano ampliada e intensidad de efectos en Ajustes.',
      'La crónica explica por qué jugó así el rival, enseña el tablero de turnos pasados y la semilla de la partida.',
      'Puedes elegir el carácter del rival y ver un resumen de su mazo antes de jugar.',
      'Glosario con animaciones, consejos al descubrir una mecánica y un consejo tras cada derrota.',
      'Ctrl+K para buscar cualquier carta; estadísticas de tus partidas por carta en la Galería.',
      'Cinco logros ocultos por descubrir.',
      'Un comentarista anota en la crónica los golpes grandes, las bajas dobles y cuando un Nexo empieza a temblar.',
      'La IA de Enanos y Centauros ya no deja pasar un remate al alcance.',
      'En los finales, la IA mira tu respuesta y elimina antes la unidad que la mataría.',
      'Al terminar, una pregunta rápida: ¿te ha gustado la partida? (se guarda solo en tu navegador).',
      'En Mazos: jugadas memorables y el diario de tu comandante. En Jugar: tu rango con cada facción.',
    ],
  },
]
