# Comparativa visual de batalla con Crónicas Argon

Revisión local del 1 de diciembre de 2026. Alcance: batalla y presentación visual. No se trasladan modos de juego. Argon se usa como referencia, sin modificarlo. Los cambios de esta revisión permanecen en local para poder probarlos antes de publicar.

## Qué conserva mejor Crónicas del Nexo

- Nueve estilos de ataque según la criatura o el arma, frente al recorrido de ataque más general de Argon.
- Coreografía de hechizos con sellos, rutas, zonas de impacto y varios hechizos emblemáticos propios.
- Firmas de facción y reacciones a daño y muerte para el catálogo ampliado de facciones.

## Qué ofrece Argon que conviene incorporar o estudiar

1. **Final de partida visible.** Argon hace estallar el Nexo vencido; Nexo no mostraba un efecto específico para el evento de victoria. **Integrado en local:** dos ondas y una cúpula breve, sin luz dinámica.
2. **Escudo y guardia legibles.** Argon desvía los golpes con una cúpula. **Integrado en local:** cúpula y anillo breve sobre la pieza; se conserva el impacto actual.
3. **Vínculo vital con origen y destino.** Argon lleva energía desde el golpe hasta el Nexo sanado. **Integrado en local:** cuatro motas en el evento de curación por Vínculo Vital, que conserva la posición de la carta de origen.
4. **Invocación según arquetipo y entrada de cartas únicas.** En Argon el portal, brote o peso de la invocación depende del tipo de facción. **Integrado en local:** cuatro marcas fugaces rodean a las cartas únicas sin tapar su ilustración. Nexo ya tiene sello, aterrizaje, rareza y firma de facción; añadir otra capa general por arquetipo requiere medir antes si aporta claridad o solo aumenta el coste.
5. **Poder de comandante que nace en su altar.** Argon lo representa como una onda por el campo. **Integrado en local:** pulso breve desde el Nexo al centro del tablero, además de la coreografía que ya tenía el hechizo. La forma particular por comandante queda pendiente.
6. **Empuje de Marea con estela de agua.** El desplazamiento forzado tiene una ola en Argon. **Integrado en local:** los empujes de Marea anuncian sus rutas en la secuencia de batalla y una cresta ligera recorre las casillas afectadas; los pasos voluntarios no reciben esta ola. Los empujes en área comparten un solo evento para evitar una espera por cada pieza.
7. **Petardazo en cadena.** Argon dibuja mechas entre casillas. **Integrado en local:** cada daño por Petardazo traza un arco desde la casilla de la explosión a la víctima usando el efecto de viaje existente, sin crear un sistema nuevo de partículas.
8. **Curación y daño al Nexo con lectura distinta.** **Ya existía en Nexo:** `HealingLight` dibuja una columna verde al curar, `NexusShock` responde al daño y `NexusFractures` conserva grietas según la Vida perdida. El Vínculo Vital añadido en esta revisión hace visible el trayecto de la curación. No duplicar estas capas con los equivalentes de Argon.
9. **Cicatrices y reacción del terreno.** Argon deja marcas temporales tras ataques y hechizos. **Ya existía en Nexo:** `BattleSkies.tsx` conserva cicatrices por turnos con un límite de cantidad; también hay respuesta de casillas y escombros. No añadir una segunda capa equivalente.
10. **Gobernador de calidad adaptativa.** Argon ajusta la resolución durante la partida. **Ya existía en Nexo:** `Board3D.tsx` usa `PerformanceMonitor` para bajar y restaurar el DPR del lienzo sin cambiar la nitidez de los textos. No duplicar el gobernador. Queda medir ambos juegos en la misma máquina y escena para afinar umbrales si se observa un problema real.
11. **Frontera entre facciones.** Argon mezcla los colores de ambos bandos en la línea central. **Integrado en local:** la línea fija de Nexo pasa a ser una costura animada de una sola malla con ambos colores. La Caldera conserva su río de lava. Se evitó añadir las esquirlas de Argon porque el tablero lleno ya registra muchas llamadas de dibujo.

## Criterio de aceptación para los pendientes

Comparar a 1920 × 1080 y 1366 × 768, con tablero lleno y varios hechizos o ataques seguidos. Mantener el giro de cámara, la lectura de las cartas y las animaciones del invitado en multijugador. Si un efecto aumenta los tirones o tapa las cartas, reducirlo o descartarlo.

## Medición de este lote

`e2e/fluidez.spec.ts`, 32 cartas, escenario Sanctuary, calidad media, navegador Chromium con Radeon integrada; una ejecución por tamaño. El percentil 95 de los intervalos entre fotogramas fue 30 ms en mesa quieta, 60 ms durante combate y 50 ms durante hechizo a 1920 × 1080. A 1366 × 768 fueron 60, 80 y 60 ms respectivamente. La escena registró 477 llamadas de dibujo; las decisiones medidas de IA quedaron por debajo de 1 ms. Es una muestra puntual, no una comparación controlada con Argon ni con la versión anterior.

Los nuevos efectos de empuje y entrada única no se activan en esa sonda. Estas pausas aconsejan evitar una segunda capa general de invocación por arquetipo y más luces o partículas por ahora. La siguiente mejora de fluidez debe atacar las llamadas de dibujo y medirse con un combate equivalente antes y después.

Tras sustituir la línea central por una malla única, la sonda de 1366 × 768 contó 476 llamadas de dibujo frente a 477 antes. Su percentil 95 de mesa quieta fue 30 ms frente a 60 ms en la primera ejecución, pero la resolución efectiva del lienzo también cambió entre ejecuciones y los picos de combate siguieron presentes; estos dos datos no permiten atribuir una mejora de FPS a la nueva línea. Sí verifican que el cambio no añade llamadas de dibujo sostenidas.

## Segunda pasada: lo que aún faltaba de Argon

- **Descarte público consultable:** Argon tiene un relicario 3D que abre las cartas caídas de cada bando. Nexo solo mostraba contadores. Se añadió una ventana consultable desde ambos contadores, con copias agrupadas e inspección de la carta completa. Se eligió una ventana ligera para no aumentar las llamadas de dibujo del tablero.
- **Precarga del rival elegido y el escenario:** Argon anticipa ilustraciones de ambos mazos y suelo en tiempo ocioso. Nexo ya precargaba el módulo 3D y unas pocas cartas propias; ahora anticipa también panorama y suelo del escenario elegido, más comandante, fuente y cinco diseños del rival cuando está elegido. El sorteo aleatorio sigue sin precargar todas las facciones.
- **Superficie viva:** Argon añade hasta seis charcos, ondas de pisada y huellas temporales, además de un relicario de unidades hundidas. Nexo ya tiene materiales propios, marcas de terreno y efectos de paso, pero no estas tres señales concretas. Son candidatos visuales, pendientes de medir porque la escena actual ya registra unas 476 llamadas de dibujo.
- **Teatro por arquetipo y poder específico de comandante:** Argon tiene variantes de invocación, Renacer, Perforar y Formación. Nexo ya presenta Renacer y Perforar en el duelo. El pulso de comandante ahora varía su silueta y ritmo por familia de facción reutilizando las mismas dos mallas; falta una identidad visual individual para cada comandante y variantes adicionales de invocación. Priorizar una por vez y solo conservarla si mejora la lectura en batalla llena.
- **Calidad y precarga:** ambos juegos ajustan resolución y cargan escenarios por módulos. No se debe duplicar el gobernador. Lo útil de Argon es su coordinación de precarga, que se incorporó parcialmente arriba.
