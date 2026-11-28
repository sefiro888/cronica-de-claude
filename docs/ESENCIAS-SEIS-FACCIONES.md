# Esencias de las seis facciones: propuesta de trabajo

Estos nombres e identidades son propuestas para la integración. Todavía no están registradas en el motor, ni sus cartas o indicadores se pueden jugar. El coste impreso y la validación deben usar los mismos datos de coste; no asignar efectos ocultos a la esencia.

Hay una primera lámina vectorial de los seis símbolos en `public/assets/icons/esencias-seis-facciones.svg`, en el orden de la tabla. Es una propuesta sin conexión a la interfaz: aún debe revisarse a tamaño de coste y adaptarse al sistema de iconos del juego.

| Facción | Esencia propuesta | Símbolo propuesto | Tratamiento visual |
| --- | --- | --- | --- |
| Horda | Ceniza | Huella de guerra blanca sobre una brasa | Carbón, ceniza y rojo óxido; no confundir con la llama de Furia. |
| Corsarios | Bruma | Farol dentro de una espiral abierta | Verde pálido, hierro y cristal empañado; no representar una ola como Marea. |
| Hongos | Micelio | Tres filamentos conectados por un nudo | Marfil luminoso y violeta profundo; formas orgánicas, sin símbolos de infección. |
| Enanos | Umbral | Llave tallada bajo un arco de piedra | Bronce envejecido y piedra azul oscura; sin engranajes de Forja. |
| Centauros | Horizonte | Punta de flecha sobre dos líneas curvas de viento | Ámbar de la llanura y cuero oscuro; silueta legible a tamaño pequeño. |
| Minotauros | Laberinto | Senda angular con una abertura entre dos astas | Bronce rojizo y piedra oscura; diferenciarlo del símbolo de Olimpo. |

## Funcionamiento propuesto

Cada fuente produce una unidad de la esencia de su facción al agotarse, siguiendo las reglas comunes de fuentes del juego. Los costes específicos requieren la esencia correspondiente; la parte genérica sigue las reglas normales del motor. Ninguna fuente aplica por sí sola niebla, trofeos, micelio, puertas o carga: esos efectos deben aparecer expresamente en la carta que los concede. Los diseños de las seis fuentes y sus costes deben verificarse contra la implementación real y el equilibrio.

## Pendiente para implementarlas

Registrar los seis identificadores de facción en los tipos; incorporar símbolos propios accesibles en la carta, la reserva y los costes; crear y validar las fuentes y los mazos; comprobar pagos mixtos, guardados y multijugador; verificar legibilidad y evitar depender únicamente del color. El esquema de costes ya deriva las claves permitidas de los identificadores registrados, pero eso **no registra las nuevas facciones por sí solo**. Todo sigue pendiente hasta que existan pruebas de partida.
